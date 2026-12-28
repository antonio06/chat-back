// Claude Code "Stop" hook: when Claude is about to finish its turn, run the type
// check if there are uncommitted changes that can affect it. If it fails, block the
// stop (exit 2) and send the output to Claude.
import { execSync, spawnSync } from 'node:child_process';

// The same command as in CLAUDE.md, with plain output.
const TYPE_CHECK =
  'npx -y -p typescript@4.9.5 tsc --noEmit -p . --listFiles false --diagnostics false --pretty false';

const AFFECTS_TYPES = /(^|\s|")(src\/.*\.ts|package\.json|tsconfig\.json)"?$/;

let data = '';
for await (const chunk of process.stdin) data += chunk;

// Avoid infinite loops: if Claude is already continuing because of a stop hook and
// still can't fix the errors, let it stop and report to the user.
if (JSON.parse(data || '{}').stop_hook_active) process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();

let changes = '';
try {
  changes = execSync('git status --porcelain --untracked-files=all', { cwd, encoding: 'utf8' });
} catch {
  process.exit(0); // Not a git repo or git not available: do nothing
}

if (!changes.split('\n').some((line) => AFFECTS_TYPES.test(line.trim()))) process.exit(0);

const result = spawnSync(TYPE_CHECK, { cwd, shell: true, encoding: 'utf8' });

if (result.status === 0) process.exit(0);

const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.split('\n').slice(0, 40).join('\n');

process.stderr.write(
  'The type check failed or could not run, so the task is not done yet.\n' +
  'If there are type errors, fix the cause in the code: no `any`, `@ts-ignore` or tsconfig changes to hide them.\n' +
  `If it could not run (no network, no node_modules), don't install anything: tell the user.\n\n${output}\n`,
);
process.exit(2);
