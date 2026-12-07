export const meta = {
  name: 'feature-review',
  description:
    'Deep review of a finished feature branch: one reviewer per touched area, every finding challenged by two skeptics, then a code-reviewer report that records the verdict',
  whenToUse:
    'A large or cross-app feature branch (API plus clients, or tooling), when the single code-reviewer subagent is not enough. Args: { repo?: path of the checkout or worktree, base?: ref, default origin/main, context?: what the feature does and the gates output }',
  phases: [
    { title: 'Scope', detail: 'diff of the branch split by area' },
    { title: 'Review', detail: 'one reviewer per area, code-review skill' },
    { title: 'Verify', detail: 'two skeptics try to refute each finding' },
    { title: 'Report', detail: 'code-reviewer writes and records the verdict' },
  ],
};

const repo = args?.repo ?? '.';
const base = args?.base ?? 'origin/main';
const context = args?.context ?? 'Not given: infer the intent from the commit messages.';

const AREAS = {
  api: 'apps/api (NestJS server): API gates of the code-review skill, .claude/rules/api/, apps/api/AGENTS.md',
  web: 'apps/web (Next.js static client): client gates, no business logic, apps/web/AGENTS.md',
  mobile: 'apps/mobile (Expo client): client gates, feature-first layout, apps/mobile/AGENTS.md',
  tooling:
    'repository tooling: CI workflows, Docker, compose.yml, root config, .claude/ (rules, skills, agents, hooks)',
};

const SCOPE_SCHEMA = {
  type: 'object',
  required: ['head', 'branch', 'areas'],
  properties: {
    head: { type: 'string' },
    branch: { type: 'string' },
    areas: {
      type: 'array',
      items: {
        type: 'object',
        required: ['key', 'files'],
        properties: {
          key: { type: 'string', enum: Object.keys(AREAS) },
          files: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
};

const FINDINGS_SCHEMA = {
  type: 'object',
  required: ['findings', 'notVerified'],
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        required: ['severity', 'title', 'where', 'defect', 'breakage', 'fix'],
        properties: {
          severity: { type: 'string', enum: ['Critical', 'Warning', 'Info'] },
          title: { type: 'string' },
          where: { type: 'string' },
          defect: { type: 'string' },
          breakage: { type: 'string' },
          fix: { type: 'string' },
        },
      },
    },
    notVerified: { type: 'array', items: { type: 'string' } },
  },
};

const VERDICT_SCHEMA = {
  type: 'object',
  required: ['refuted', 'reason'],
  properties: {
    refuted: { type: 'boolean' },
    reason: { type: 'string' },
  },
};

phase('Scope');
const scope = await agent(
  `In the git checkout at ${repo}, run \`git -C ${repo} rev-parse HEAD\`, \`git -C ${repo} rev-parse --abbrev-ref HEAD\` and \`git -C ${repo} diff --name-only ${base}...HEAD\`. Return the full HEAD SHA, the branch, and the changed files grouped by area: "api" for apps/api/**, "web" for apps/web/**, "mobile" for apps/mobile/**, "tooling" for everything else. Omit areas with no file. Do not review anything.`,
  { schema: SCOPE_SCHEMA, effort: 'low', phase: 'Scope' },
);

if (!scope || scope.areas.length === 0) {
  log(`Nothing to review between ${base} and HEAD in ${repo}.`);
  return { verdict: 'GO', findings: [], notVerified: ['empty diff'] };
}
log(`${scope.branch} at ${scope.head.slice(0, 7)}: ${scope.areas.map((a) => `${a.key} (${a.files.length})`).join(', ')}`);

const shellQuote = (path) => `'${path.replaceAll("'", `'\\''`)}'`;

const reviewPrompt = (area) =>
  `Load the code-review skill with the Skill tool and apply it in full. Review ONLY the ${area.key} part of the branch ${scope.branch} in ${repo}: ${AREAS[area.key]}.
Diff: \`git -C ${repo} diff ${base}...${scope.head} -- ${area.files.map(shellQuote).join(' ')}\`. Read every changed line, the code around it and the callers of changed symbols.
What the feature does: ${context}
Return only findings you verified in the code, each with file:line and a concrete breakage scenario. List what you could not verify. Never edit, commit or push anything.`;

const verifyPrompt = (finding, lens) =>
  `A reviewer reported this defect on branch ${scope.branch} in ${repo} (diff \`git -C ${repo} diff ${base}...${scope.head}\`):
${JSON.stringify(finding, null, 2)}
Your lens: ${lens}. Try to REFUTE it: open the cited code, follow every caller and writer of the state involved, and check whether the breakage scenario is reachable through the real code paths (cf. the code-review skill, reporting rules). If it is only reachable through a direct database edit or is a matter of taste, it is refuted. Default to refuted=true when you cannot confirm it. Never edit anything.`;

const reviewed = await pipeline(
  scope.areas,
  (area) =>
    agent(reviewPrompt(area), {
      schema: FINDINGS_SCHEMA,
      label: `review:${area.key}`,
      phase: 'Review',
    }),
  async (report, area) => {
    if (!report) return null;
    const checked = await parallel(
      report.findings.map((finding, i) => () =>
        parallel(
          ['reachability: can the real code paths produce this state?', 'impact: is the severity right, is the scenario real?'].map(
            (lens, j) => () =>
              agent(verifyPrompt(finding, lens), {
                schema: VERDICT_SCHEMA,
                label: `verify:${area.key}#${i + 1}.${j + 1}`,
                phase: 'Verify',
              }),
          ),
        ).then((votes) => ({
          ...finding,
          area: area.key,
          survives: votes.filter(Boolean).filter((v) => !v.refuted).length >= 1,
          objections: votes.filter(Boolean).filter((v) => v.refuted).map((v) => v.reason),
        })),
      ),
    );
    return { area: area.key, findings: checked.filter(Boolean), notVerified: report.notVerified };
  },
);

const areas = reviewed.filter(Boolean);
const confirmed = areas.flatMap((a) => a.findings.filter((f) => f.survives));
const dropped = areas.flatMap((a) => a.findings.filter((f) => !f.survives));
const notVerified = areas.flatMap((a) => a.notVerified.map((n) => `${a.area}: ${n}`));
const missing = scope.areas.filter((a) => !areas.some((r) => r.area === a.key)).map((a) => a.key);
if (missing.length) log(`No review came back for: ${missing.join(', ')}. They are listed as not verified.`);
if (dropped.length) log(`${dropped.length} finding(s) dropped by both skeptics.`);

phase('Report');
const report = await agent(
  `Write the final review of branch ${scope.branch} in ${repo} (HEAD ${scope.head}, base ${base}) in the exact output format of the code-review skill, ending with the line "Reviewed-Head: ${scope.head}".
Use these findings, each already checked by skeptics; re-open each cited line before keeping it, and drop any you cannot confirm:
${JSON.stringify(confirmed, null, 2)}
Not verified: ${JSON.stringify([...notVerified, ...missing.map((m) => `${m}: no review returned`)])}
Verdict rule: NO-GO if at least one Critical, GO-with-changes if at least one Warning, otherwise GO. Do not look for new findings.`,
  { agentType: 'code-reviewer', label: 'report', phase: 'Report' },
);

return { head: scope.head, branch: scope.branch, report, dropped };
