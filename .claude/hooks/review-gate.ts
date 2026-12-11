import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';

type HookInput = {
  session_id?: string;
  cwd?: string;
  stop_hook_active?: boolean;
  last_assistant_message?: string;
  agent_transcript_path?: string;
  tool_input?: { command?: string };
};

type GitAction = { kind: 'commit' | 'push' | 'pr'; dir: string; args: string[] };

type PublishedRef = { branch: string; head: string };

type ContentBlock = { type?: string; text?: string; input?: unknown };

type TranscriptEntry = { message?: { role?: string; content?: string | ContentBlock[] } };

const BASE_REF = 'origin/main';
const DEFAULT_BRANCHES = new Set(['main', 'master', 'HEAD']);
const REVIEWER_AGENT = 'code-reviewer';
const STATE_DIR = 'claude-review';
const NO_GO = 'NO-GO';

const SEGMENT_SEPARATORS = new Set([';', '\n', '&', '|', '(', ')']);
const GIT_OPTIONS_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path']);
const PUSH_OPTIONS_WITH_VALUE = new Set(['-o', '--push-option', '--repo', '--receive-pack', '--exec']);
const PUSH_FLAGS_WITHOUT_BRANCH = new Set(['--delete', '-d', '--tags']);
const PR_HEAD_OPTIONS = new Set(['--head', '-H']);
const ENV_ASSIGNMENT_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*=/;
const HEREDOC_PATTERN = /(<<-?\s*(['"]?)(\w+)\2)([^\n]*)\n[\s\S]*?\n[ \t]*\3[ \t]*(?=\n|$)/g;
const HEAD_LINE_PATTERN = /Reviewed-Head:\s*`?([0-9a-f]{40})`?/;
const VERDICT_PATTERN = /##\s*Verdict\s*\n+\s*[*_`]*(NO-GO|GO-with-changes|GO)\b/;
const REPORT_MARKER_PATTERN = /##\s*Verdict|Reviewed-Head:/;

function git(dir: string, ...args: string[]): string | null {
  const result = Bun.spawnSync(['git', '-C', dir, ...args], { stderr: 'ignore' });
  return result.exitCode === 0 ? result.stdout.toString().trim() : null;
}

function expandHome(path: string): string {
  return path === '~' || path.startsWith('~/') ? join(homedir(), path.slice(1)) : path;
}

function splitSegments(command: string): string[][] {
  const text = command.replace(HEREDOC_PATTERN, '$1$4');
  const segments: string[][] = [];
  let words: string[] = [];
  let word = '';
  let inWord = false;
  let quote: string | null = null;
  const endWord = () => {
    if (inWord) words.push(word);
    word = '';
    inWord = false;
  };
  const endSegment = () => {
    endWord();
    if (words.length > 0) segments.push(words);
    words = [];
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = null;
      else if (char === '\\' && quote === '"' && i + 1 < text.length) word += text[++i];
      else word += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      inWord = true;
    } else if (char === '\\' && i + 1 < text.length) {
      word += text[++i];
      inWord = true;
    } else if (char === ' ' || char === '\t') {
      endWord();
    } else if (SEGMENT_SEPARATORS.has(char)) {
      endSegment();
    } else {
      word += char;
      inWord = true;
    }
  }
  endSegment();
  return segments;
}

function parseGit(words: string[], dir: string): { repo: string; sub?: string; args: string[] } {
  let repo = dir;
  let i = 0;
  while (i < words.length && words[i].startsWith('-')) {
    if (words[i] === '-C' && words[i + 1]) repo = resolve(repo, expandHome(words[i + 1]));
    i += GIT_OPTIONS_WITH_VALUE.has(words[i]) ? 2 : 1;
  }
  return { repo, sub: words[i], args: words.slice(i + 1) };
}

function gitActions(command: string, cwd: string): GitAction[] {
  const actions: GitAction[] = [];
  let dir = cwd;
  for (const segment of splitSegments(command)) {
    const words = segment.slice(segment.findIndex((w) => !ENV_ASSIGNMENT_PATTERN.test(w)));
    const [head, ...rest] = words;
    if (head === 'cd' && rest[0]) {
      dir = resolve(dir, expandHome(rest[0]));
    } else if (head === 'git') {
      const { repo, sub, args } = parseGit(rest, dir);
      if (sub === 'commit' || sub === 'push') actions.push({ kind: sub, dir: repo, args });
    } else if (head === 'gh' && rest[0] === 'pr' && rest[1] === 'create') {
      actions.push({ kind: 'pr', dir, args: rest.slice(2) });
    }
  }
  return actions;
}

function pushedSources(args: string[]): string[] {
  const positional: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (PUSH_FLAGS_WITHOUT_BRANCH.has(args[i])) return [];
    if (PUSH_OPTIONS_WITH_VALUE.has(args[i])) i++;
    else if (!args[i].startsWith('-')) positional.push(args[i]);
  }
  const refspecs = positional.slice(1);
  if (refspecs.length === 0) return ['HEAD'];
  return refspecs.map((spec) => spec.replace(/^\+/, '').split(':')[0]).filter((source) => source !== '');
}

function prSources(args: string[]): string[] {
  for (let i = 0; i < args.length; i++) {
    if (PR_HEAD_OPTIONS.has(args[i]) && args[i + 1]) return [args[i + 1].split(':').pop() ?? 'HEAD'];
    if (args[i].startsWith('--head=')) return [args[i].slice('--head='.length).split(':').pop() ?? 'HEAD'];
  }
  return ['HEAD'];
}

function publishedRef(repo: string, source: string): PublishedRef | null {
  const branch =
    source === 'HEAD' ? git(repo, 'rev-parse', '--abbrev-ref', 'HEAD') : source.replace(/^refs\/heads\//, '');
  if (!branch || DEFAULT_BRANCHES.has(branch)) return null;
  const head = git(repo, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}^{commit}`);
  if (!head) return null;
  const ahead = git(repo, 'rev-list', '--count', `${BASE_REF}..${head}`);
  return ahead && ahead !== '0' ? { branch, head } : null;
}

function stateDir(repoDir: string): string | null {
  const common = git(repoDir, 'rev-parse', '--git-common-dir');
  if (!common) return null;
  const dir = join(isAbsolute(common) ? common : resolve(repoDir, common), STATE_DIR);
  for (const sub of ['heads', 'sessions', 'asked']) mkdirSync(join(dir, sub), { recursive: true });
  return dir;
}

function readVerdict(state: string, head: string): string | null {
  const file = join(state, 'heads', head);
  return existsSync(file) ? readFileSync(file, 'utf8').trim() : null;
}

function sessionFile(state: string, sessionId: string): string {
  return join(state, 'sessions', sessionId.replace(/[^\w-]/g, '_'));
}

function trackCommit(input: HookInput): void {
  if (!input.session_id || !input.cwd) return;
  for (const action of gitActions(input.tool_input?.command ?? '', input.cwd)) {
    if (action.kind !== 'commit') continue;
    const repo = git(action.dir, 'rev-parse', '--show-toplevel');
    const state = repo && stateDir(repo);
    if (!repo || !state) continue;
    const file = sessionFile(state, input.session_id);
    const repos = new Set(existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean) : []);
    repos.add(repo);
    writeFileSync(file, `${[...repos].join('\n')}\n`);
  }
}

function unreviewedHead(repo: string, state: string): PublishedRef | null {
  if (git(repo, 'status', '--porcelain', '--untracked-files=no') !== '') return null;
  const ref = publishedRef(repo, 'HEAD');
  if (!ref || readVerdict(state, ref.head) || existsSync(join(state, 'asked', ref.head))) return null;
  return ref;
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
    .flatMap((repo) => {
      const ref = unreviewedHead(repo, state);
      return ref ? [{ repo, ...ref }] : [];
    });
  if (pending.length === 0) return;
  for (const { head } of pending) writeFileSync(join(state, 'asked', head), '');
  const reason = [
    `Committed work on ${pending.map((p) => `${p.branch} (${p.head.slice(0, 7)}) in ${p.repo}`).join(', ')} has no code review for its current HEAD.`,
    `If the feature is finished, launch the ${REVIEWER_AGENT} subagent on it (repository path, branch, base ${BASE_REF}, what the feature does, the gates' real output) and report its findings before ending the turn.`,
    'If the feature is not finished yet, say so in one line and end the turn: this reminder is not repeated for this HEAD, and publishing stays gated until the review.',
  ].join(' ');
  console.log(JSON.stringify({ decision: 'block', reason }));
}

function sendBackReport(input: HookInput, reason: string): void {
  if (!input.stop_hook_active) console.log(JSON.stringify({ decision: 'block', reason }));
}

function stringsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(stringsIn);
  if (value && typeof value === 'object') return Object.values(value).flatMap(stringsIn);
  return [];
}

function assistantTexts(entry: TranscriptEntry): string[] {
  const { role, content } = entry.message ?? {};
  if (role !== 'assistant') return [];
  if (typeof content === 'string') return [content];
  return (content ?? []).flatMap((block) => {
    if (block.type === 'text') return block.text ? [block.text] : [];
    if (block.type === 'tool_use') return stringsIn(block.input);
    return [];
  });
}

function reportFromTranscript(path: string | undefined): string | null {
  const file = path ? expandHome(path) : null;
  if (!file || !existsSync(file)) return null;
  const texts = readFileSync(file, 'utf8')
    .split('\n')
    .flatMap((line) => {
      try {
        return assistantTexts(JSON.parse(line) as TranscriptEntry);
      } catch {
        return [];
      }
    });
  return texts.findLast((text) => REPORT_MARKER_PATTERN.test(text)) ?? null;
}

function reviewReport(input: HookInput): string {
  const message = input.last_assistant_message ?? '';
  if (REPORT_MARKER_PATTERN.test(message)) return message;
  return reportFromTranscript(input.agent_transcript_path) ?? message;
}

function recordReview(input: HookInput): void {
  const message = reviewReport(input);
  const head = message.match(HEAD_LINE_PATTERN)?.[1];
  const verdict = message.match(VERDICT_PATTERN)?.[1];
  if (!head || !verdict) {
    sendBackReport(
      input,
      'Your report is not recorded: it needs the "## Verdict" section (GO, GO-with-changes or NO-GO) and, as its last line, "Reviewed-Head: <full SHA of the reviewed HEAD>". Send the complete report again in that format.',
    );
    return;
  }
  const state = input.cwd ? stateDir(input.cwd) : null;
  if (!state || !input.cwd) return;
  if (git(input.cwd, 'cat-file', '-e', `${head}^{commit}`) === null) {
    sendBackReport(
      input,
      `Reviewed-Head ${head} is not a commit of this repository. Run git rev-parse HEAD in the reviewed checkout and send the complete report again with that SHA.`,
    );
    return;
  }
  writeFileSync(join(state, 'heads', head), `${verdict}\n`);
}

function denyPublish(reason: string): void {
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

function publishProblem(action: GitAction): string | null {
  const state = stateDir(action.dir);
  if (!state) return null;
  const sources = action.kind === 'push' ? pushedSources(action.args) : prSources(action.args);
  for (const source of sources) {
    const ref = publishedRef(action.dir, source);
    if (!ref) continue;
    const verdict = readVerdict(state, ref.head);
    const where = `${ref.branch} at ${ref.head.slice(0, 7)}`;
    if (!verdict) {
      return `No code review recorded for ${where}. Launch the ${REVIEWER_AGENT} subagent on this branch, report its findings to the user, then retry.`;
    }
    if (verdict === NO_GO) {
      return `The last review of ${where} is NO-GO. Fix its Critical findings, commit, and run the ${REVIEWER_AGENT} subagent again before publishing.`;
    }
  }
  return null;
}

function gatePublish(input: HookInput): void {
  if (!input.cwd) return;
  const actions = gitActions(input.tool_input?.command ?? '', input.cwd);
  const firstPublish = actions.findIndex((a) => a.kind !== 'commit');
  if (firstPublish === -1) return;
  if (actions.slice(0, firstPublish).some((a) => a.kind === 'commit')) {
    denyPublish(
      'Commit and publish in separate commands: the new commit needs its own review before it is pushed or proposed.',
    );
    return;
  }
  for (const action of actions.slice(firstPublish)) {
    const problem = action.kind === 'commit' ? null : publishProblem(action);
    if (problem) {
      denyPublish(problem);
      return;
    }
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
