# AGENTS.md

## Project overview

Odoo Scaffold is a Visual Studio Code extension that creates
Odoo modules using the native Odoo scaffold command.

The extension supports standard Odoo scaffolding and custom
module templates.

This project is entering maintenance mode. The primary goals
are reliability, compatibility and maintainability.

## Project goals

- Preserve existing functionality.
- Improve Windows and Linux compatibility.
- Improve error reporting.
- Keep the extension lightweight.
- Maintain backward compatibility.
- Reduce long-term maintenance costs.

## Technology stack

- TypeScript
- Node.js
- Visual Studio Code Extension API
- npm
- Python and Odoo as external executables

## Architecture

Keep the architecture simple and modular.

Separate responsibilities for:

- Extension activation and command registration.
- Configuration loading.
- Input validation.
- User interface interaction.
- Process execution.
- Logging and error reporting.

Prefer small functions and plain TypeScript interfaces.

Avoid unnecessary abstractions, design patterns and frameworks.

Keep process execution logic independent from the VS Code API
whenever practical.

## Compatibility

Preserve the existing extension identifier:

- mstuttgart.odoo-scaffold

Preserve the existing command identifier:

- extension.odooScaffold

Preserve the existing configuration keys:

- odooScaffold.odooBinPath
- odooScaffold.pythonVirtualEnv
- odooScaffold.odooTemplatePath

Maintain compatibility with custom Odoo templates.

Do not introduce breaking configuration changes unless
explicitly requested.

## Coding conventions

- Use strict TypeScript.
- Prefer const over let.
- Avoid var.
- Avoid implicit and explicit any.
- Prefer async/await over nested promises.
- Use descriptive names.
- Use camelCase for functions and variables.
- Use PascalCase for types and interfaces.
- Use English for code, comments and user-facing messages.
- Prefer native Node.js and VS Code APIs.
- Use consistent formatting.

## Filesystem and platform support

- Use vscode.Uri.fsPath when obtaining filesystem paths.
- Use Node.js path utilities for path manipulation.
- Avoid manual path separator replacements.
- Support paths containing spaces.
- Consider Windows, Linux and macOS.
- Consider remote extension hosts when resolving paths.
- Preserve user-provided paths unless normalization is required.

## Process execution

- Use child_process.spawn with separate arguments.
- Keep shell execution disabled.
- Handle process startup errors.
- Handle non-zero exit codes.
- Handle process termination.
- Do not interpret stdout or stderr alone as failure.
- Report the final result only once.
- Provide useful diagnostic information.
- Treat user cancellation as a normal operation.

## Dependencies

- Prefer existing dependencies and native APIs.
- Avoid unnecessary runtime dependencies.
- Explain any new dependency introduced by a change.
- Use npm as the package manager.
- Keep package-lock.json consistent with package.json.

## Testing

Add regression tests for bug fixes whenever practical.

Prioritize tests covering:

- Standard scaffold execution.
- Custom templates.
- Windows filesystem paths.
- Linux filesystem paths.
- Paths containing spaces.
- Missing executables.
- Invalid configuration.
- Non-zero exit codes.
- Process output containing warnings.
- User cancellation.

Prefer isolated tests that do not require a complete Odoo
installation.

Run the relevant build, lint and test commands defined in
package.json.

If an existing command is broken, document the failure and
distinguish it from regressions introduced by the change.

Never claim that a test passed without executing it.

## Scope control

- Implement only the requested task.
- Keep changes focused and reviewable.
- Avoid unrelated refactoring.
- Avoid unrelated formatting changes.
- Do not introduce telemetry.
- Do not introduce new features unless requested.
- Do not change the extension version unless requested.
- Do not modify publishing workflows unless the task requires it.

## Git workflow

- Use develop as the default integration branch.
- Create a dedicated branch for each task.
- Use Conventional Commits.
- Keep commits focused on a single responsibility.
- Do not push directly to develop.
- Do not merge pull requests automatically.
- Do not create release tags or publish the extension without
  explicit maintainer authorization.

## Pull request requirements

Each pull request should include:

- The problem being solved.
- A summary of the implementation.
- Relevant architectural decisions.
- Tests executed and their results.
- Known limitations.
- Backward compatibility considerations.
- Manual testing instructions when applicable.

## Communication

Explain important TypeScript and VS Code API decisions in
the pull request description.

Clearly identify assumptions and uncertainties.

The maintainer has experience with Python and software
development but limited experience with TypeScript.

Use straightforward explanations when discussing language
features or implementation details.
