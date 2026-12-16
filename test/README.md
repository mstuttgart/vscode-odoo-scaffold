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

## Filesystem paths

The path test launches Node in place of Python through a temporary symlink
(copy on Windows) and copies the fixture in place of odoo-bin. Both paths
contain spaces. Set FIXTURE_INCLUDE_SCRIPT to 1 to include the script path
in argv.json. Only the executable, script and temporary files use the host
filesystem. Destinations and templates are argument strings. URI doubles
check which property the command selects, without emulating VS Code conversion.

For native checks, run npm test on each OS, then install the VSIX and open
a folder with spaces and Unicode. On Windows try both a drive and a writable
UNC share. On Linux and macOS check the leading slash.

From Windows, repeat with Remote SSH to Linux, WSL and a Dev Container.
Install the extension in the connected workspace and check its location in
Developer: Show Running Extensions after activation. Configure Python,
odoo-bin and the optional template with paths accessible inside that host.

1. Run New Odoo Module from an Explorer folder and verify the suggested path.
2. Run it from the Command Palette without a resource and verify the first
   workspace folder is suggested.
3. Create distinct modules with and without a template. Check the files in
   the selected directory on the workspace host and verify template content.
