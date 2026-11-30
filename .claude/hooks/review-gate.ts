import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';

type HookInput = {
  session_id?: string;
  cwd?: string;
  stop_hook_active?: boolean;
  last_assistant_message?: string;
  tool_input?: { command?: string };
};

type Review = { verdict: string; head: string };

const BASE_REF = 'origin/main';
const DEFAULT_BRANCHES = new Set(['main', 'master', 'HEAD']);
const REVIEWER_AGENT = 'code-reviewer';
const STATE_DIR = 'claude-review';
const VERDICTS = ['NO-GO', 'GO-with-changes', 'GO'] as const;

const GIT_PREFIX = String.raw`\bgit(?:\s+-C\s+(?:"[^"]+"|'[^']+'|\S+))?(?:\s+-c\s+\S+)*\s+`;
const COMMIT_PATTERN = new RegExp(`${GIT_PREFIX}commit\\b`);
const PUSH_PATTERN = new RegExp(`${GIT_PREFIX}push\\b`);
const PR_CREATE_PATTERN = /\bgh\s+pr\s+create\b/;
const GIT_DIR_PATTERN = /\bgit\s+-C\s+("[^"]+"|'[^']+'|\S+)/;
const CD_PATTERN = /(?:^|[;&|]\s*)cd\s+("[^"]+"|'[^']+'|\S+)\s*&&/;
const HEAD_LINE_PATTERN = /Reviewed-Head:\s*`?([0-9a-f]{40})`?/;
const VERDICT_PATTERN = /##\s*Verdict\s*\n+\s*[*_`]*(NO-GO|GO-with-changes|GO)\b/;

function git(dir: string, ...args: string[]): string | null {
  const result = Bun.spawnSync(['git', '-C', dir, ...args], { stderr: 'ignore' });
  return result.exitCode === 0 ? result.stdout.toString().trim() : null;
}

function unquote(token: string): string {
  const bare = token.replace(/^["']|["']$/g, '');
  return bare.startsWith('~') ? join(homedir(), bare.slice(1)) : bare;
}

function targetDir(command: string, cwd: string): string {
  const cd = command.match(CD_PATTERN);
  const base = cd ? resolve(cwd, unquote(cd[1])) : cwd;
  const gitDir = command.match(GIT_DIR_PATTERN);
  return gitDir ? resolve(base, unquote(gitDir[1])) : base;
}

function stateDir(repoDir: string): string | null {
  const common = git(repoDir, 'rev-parse', '--git-common-dir');
  if (!common) return null;
  const dir = join(isAbsolute(common) ? common : resolve(repoDir, common), STATE_DIR);
  mkdirSync(join(dir, 'heads'), { recursive: true });
  mkdirSync(join(dir, 'sessions'), { recursive: true });
  return dir;
}

function readReview(state: string, head: string): Review | null {
  const file = join(state, 'heads', head);
  return existsSync(file) ? { verdict: readFileSync(file, 'utf8').trim(), head } : null;
}

function sessionFile(state: string, sessionId: string): string {
  return join(state, 'sessions', sessionId.replace(/[^\w-]/g, '_'));
}

function trackCommit(input: HookInput): void {
  const command = input.tool_input?.command ?? '';
  if (!COMMIT_PATTERN.test(command) || !input.session_id || !input.cwd) return;
  const repo = git(targetDir(command, input.cwd), 'rev-parse', '--show-toplevel');
  const state = repo && stateDir(repo);
  if (!repo || !state) return;
  const file = sessionFile(state, input.session_id);
  const repos = new Set(existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean) : []);
  repos.add(repo);
  writeFileSync(file, `${[...repos].join('\n')}\n`);
}

function unreviewedBranch(repo: string, state: string): string | null {
  const branch = git(repo, 'rev-parse', '--abbrev-ref', 'HEAD');
  const head = git(repo, 'rev-parse', 'HEAD');
  if (!branch || !head || DEFAULT_BRANCHES.has(branch)) return null;
  if (git(repo, 'status', '--porcelain', '--untracked-files=no') !== '') return null;
  if (git(repo, 'rev-list', '--count', `${BASE_REF}..HEAD`) === '0') return null;
  return readReview(state, head) ? null : `${branch} (${head.slice(0, 7)}) in ${repo}`;
}

function blockStopUntilReviewed(input: HookInput): void {
  if (input.stop_hook_active || !input.session_id || !input.cwd) return;
  const state = stateDir(input.cwd);
  if (!state) return;
  const file = sessionFile(state, input.session_id);
  if (!existsSync(file)) return;
  const pending = readFileSync(file, 'utf8')
    .split('\n')
    .filter((repo) => repo && existsSync(repo))
    .map((repo) => unreviewedBranch(repo, state))
    .filter((entry): entry is string => entry !== null);
  if (pending.length === 0) return;
  const reason = [
    `Committed work on ${pending.join(', ')} has no code review for its current HEAD.`,
    `If the feature is finished, launch the ${REVIEWER_AGENT} subagent on it (repository path, branch, base ${BASE_REF}, what the feature does, the gates' real output) and report its findings before ending the turn.`,
    'If the feature is not finished yet, say so in one line and end the turn: the review runs once it is finished.',
  ].join(' ');
  console.log(JSON.stringify({ decision: 'block', reason }));
}

function recordReview(input: HookInput): void {
  const message = input.last_assistant_message ?? '';
  const head = message.match(HEAD_LINE_PATTERN)?.[1];
  const verdict = message.match(VERDICT_PATTERN)?.[1];
  if (!head || !verdict) {
    if (input.stop_hook_active) return;
    const reason =
      'Your report is not recorded: it needs the "## Verdict" section (GO, GO-with-changes or NO-GO) and, as its last line, "Reviewed-Head: <full SHA of the reviewed HEAD>". Send the complete report again in that format.';
    console.log(JSON.stringify({ decision: 'block', reason }));
    return;
  }
  const state = input.cwd && stateDir(input.cwd);
  if (state) writeFileSync(join(state, 'heads', head), `${verdict}\n`);
}

function denyPush(reason: string): void {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: reason,
      },
    }),
  );
}

function gatePublish(input: HookInput): void {
  const command = input.tool_input?.command ?? '';
  if (!input.cwd || !(PUSH_PATTERN.test(command) || PR_CREATE_PATTERN.test(command))) return;
  const repo = targetDir(command, input.cwd);
  const branch = git(repo, 'rev-parse', '--abbrev-ref', 'HEAD');
  const head = git(repo, 'rev-parse', 'HEAD');
  const state = stateDir(repo);
  if (!branch || !head || !state || DEFAULT_BRANCHES.has(branch)) return;
  const review = readReview(state, head);
  if (!review) {
    denyPush(
      `No code review recorded for ${branch} at ${head.slice(0, 7)}. Launch the ${REVIEWER_AGENT} subagent on this branch, report its findings to the user, then retry.`,
    );
    return;
  }
  if (review.verdict === VERDICTS[0]) {
    denyPush(
      `The last review of ${branch} at ${head.slice(0, 7)} is NO-GO. Fix its Critical findings, commit, and run the ${REVIEWER_AGENT} subagent again before publishing.`,
    );
  }
}

const handlers: Record<string, (input: HookInput) => void> = {
  'track-commit': trackCommit,
  stop: blockStopUntilReviewed,
  record: recordReview,
  gate: gatePublish,
};

const handler = handlers[process.argv[2] ?? ''];
if (!handler) {
  console.error(`Unknown mode "${process.argv[2]}". Expected one of: ${Object.keys(handlers).join(', ')}.`);
  process.exit(1);
}
handler(JSON.parse((await Bun.stdin.text()) || '{}') as HookInput);
