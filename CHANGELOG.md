# Change Log

## 0.2.0

### Added

- In multi-root workspaces, choose a folder from the Command Palette or use the folder selected in Explorer. Each folder can have its own Python, Odoo and template settings.
- Review process output and diagnostics in the Odoo Scaffold output channel.

### Changed

- Run scaffolding on the workspace host so remote projects use that host’s tools and paths.
- Check the Python executable, `odoo-bin`, optional template directory and destination before starting Odoo.
- Expanded setup examples and troubleshooting guidance for standard and custom templates.
- Added automated tests on Linux, Windows and macOS and automated VSIX checks before release approval.

### Fixed

- Handle Windows filesystem paths and paths containing spaces or Unicode characters correctly.
- Reject invalid module names and protect existing modules from being overwritten.
- Report startup failures, non-zero exits and unexpected termination once. Warnings alone no longer trigger a failure or conflicting notifications.
- Cancel input prompts silently.

### Compatibility

- Existing configuration keys and both standard and custom templates remain supported. The minimum VS Code version remains 1.20.0.

## 0.1.5

-- Fix links in README
-- Improve README text
-- Add publish github action
-- Add FUNDING.yml
-- Fix devDependencies

## 0.1.4

-- Fix bug in module creation
-- Add pythonVirtualEnv setting parameter
-- Add support to custom templates. thanks [pablomartinezgil](https://github.com/pablomartinezgil)

## 0.1.3

-- Fix Windos path support. thanks [captivea-kco](https://github.com/captivea-kco)

## 0.1.2

- Fix use of python interpreter. Revert changes of 0.1.1.

## 0.1.1

- Fix use of python interpreter. 

## 0.1.0

- Initial release.