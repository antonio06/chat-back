// "PreToolUse" hook of the code-reviewer subagent (.claude/agents/code-reviewer.md):
// its Bash tool may only run `git diff`, `git status`, `git log` and `git show`.
// Exit 0 lets the call follow the normal permission flow and exit 2 blocks it.
// It checks the text of the command: it is a guardrail, not a sandbox.

const SUBCOMMANDS = ['diff', 'status', 'log', 'show'];

// No quotes, backslashes, globs, `$`, newlines or shell operators, so the words
// checked here are exactly the words git receives.
const PLAIN_COMMAND = /^[\w ./=:,@^~%+-]+$/;

// Full option names only: abbreviations and options that write a file (--output),
// read any file (--no-index) or run a program (--ext-diff) are rejected.
const OPTION =
  /^(--(stat|numstat|shortstat|summary|name-only|name-status|check|cached|staged|merge-base|oneline|porcelain|short|branch|patch|no-patch|no-color|no-ext-diff|no-textconv|first-parent|reverse|untracked-files=all|unified=\d+|max-count=\d+|(format|pretty)=.*)|-(p|s|n|\d+|U\d+))$/;

// With a path outside the repository, `git diff` compares any two files as with
// --no-index, e.g. `git diff /dev/null .env`.
const OUTSIDE_PATH = /^(\/|~|[A-Za-z]:|\.\.(\/|$))|\/\.\.(\/|$)/;

const isAllowed = (command) => {
  if (!PLAIN_COMMAND.test(command)) return false;

  const [program, subcommand, ...args] = command.split(/ +/);
  if (program !== 'git' || !SUBCOMMANDS.includes(subcommand)) return false;

  // After `--` every argument is a path, even if it starts with `-`.
  const separator = args.indexOf('--');

  return args.every((arg, index) => {
    const isPath = separator !== -1 && index > separator;
    if (!isPath && arg.startsWith('-')) return arg === '--' || OPTION.test(arg);
    return !OUTSIDE_PATH.test(arg);
  });
};

const block = (reason) => {
  process.stderr.write(
    `Blocked: ${reason}\n` +
    `Bash may only run "git diff", "git status", "git log" and "git show", from the current directory, ` +
    `without quotes, pipes, redirections or chained commands. Use Read, Grep or Glob for anything else.\n`,
  );
  process.exit(2);
};

try {
  let data = '';
  for await (const chunk of process.stdin) data += chunk;

  const command = JSON.parse(data).tool_input.command.trim();
  if (!isAllowed(command)) block(`command not allowed: ${command}`);
} catch (error) {
  // Fail closed: if the command can't be checked, it does not run.
  block(`the command could not be checked (${error.message}).`);
}
