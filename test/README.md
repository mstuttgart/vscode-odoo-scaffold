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
2. Run it from the Command Palette without a resource and verify the only
   workspace folder is suggested.
3. Create distinct modules with and without a template. Check the files in
   the selected directory on the workspace host and verify template content.

## Workspace selection

The workspace tests simulate VS Code's folder lookup, picker and settings.
They exercise the command up to the process callback. Verify actual settings
inheritance, nested folder lookup and menu visibility in VS Code with the VSIX.

1. In an empty window, run New Odoo Module from the Command Palette. Check
   that the message asks you to open a folder. Open project A alone and
   confirm the Palette suggests A without a picker.
2. Add project B to the workspace. Give each folder its own
   `odooScaffold.pythonVirtualEnv` executable, `odooScaffold.odooBinPath`
   script and `odooScaffold.odooTemplatePath` directory with distinct
   template content. Use a debugger breakpoint at spawn in runScaffold
   to inspect the interpreter and arguments for each project.
3. Check that the Explorer command appears on folders only. Run it on a
   subdirectory of B. Expect that exact destination and B's settings.
   Repeat with B nested under A and listed separately as a root.
4. From the Palette, select each project and confirm its suggested root.
   Select B again and edit the destination to A. Create a fresh module
   and confirm B's interpreter, script and template were used in A.
5. Remove B's template override. Verify a workspace template is inherited,
   then remove that override and verify a user template is inherited.
   Clear B's Python setting explicitly and check for a configuration error.
6. Restore valid settings. Press Escape separately at the picker, destination
   and name prompts. Expect no notification, process or generated module.
7. Where available, repeat with both projects on a Remote SSH or WSL host
   using paths and Python environments on that host.
