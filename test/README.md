# Running tests

Run `npm ci` from the repository root, then `npm test`. No Python, Odoo or VS Code
installation is needed. The npm `pretest` hook uses the existing TypeScript
compiler and strict settings to build this directory into `out/test`.
This directory is cleared before compilation. Node discovers all compiled
`*.test.js` suites automatically. Run `npm run lint` to check both source and test files.

Each invocation gets a fresh working directory under the OS temporary directory
via `mkdtemp`. Register cleanup immediately with `t.after` so Node removes the
directory and its contents even if an assertion fails.

Run the compiled fixture with `process.execPath` and pass arguments separately.
It records the arguments after the script path in `argv.json` in its working
directory. Set `FIXTURE_STDOUT`, `FIXTURE_STDERR` and `FIXTURE_EXIT_CODE` in
the child's environment to control its output and status. By default it prints
nothing and exits successfully.
