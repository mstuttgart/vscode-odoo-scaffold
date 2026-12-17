<p align="center">
  <img src="https://raw.githubusercontent.com/mstuttgart/vscode-odoo-scaffold/main/images/icon.png" alt="Odoo Scaffold icon">
</p>

<h1 align="center">Odoo Scaffold</h1>

Create Odoo modules from Visual Studio Code using your installation’s `odoo-bin scaffold` command.

[![Visual Studio Marketplace version](https://vsmarketplacebadges.dev/version-short/mstuttgart.odoo-scaffold.svg?style=for-the-badge&color=875A7B)](https://marketplace.visualstudio.com/items?itemName=mstuttgart.odoo-scaffold)
[![CI status on main](https://img.shields.io/github/actions/workflow/status/mstuttgart/vscode-odoo-scaffold/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/mstuttgart/vscode-odoo-scaffold/actions/workflows/ci.yml)

## Features

- Start from an Explorer folder or the Command Palette.
- Use Odoo’s default scaffold, a built-in template or your own template directory.
- Configure a separate Python interpreter and Odoo installation for each workspace folder.
- Check paths and module names before running Odoo and inspect process output afterward.

## Requirements

- Visual Studio Code with a folder open.
- A Python interpreter with the dependencies required by your Odoo installation.
- An Odoo installation with a readable `odoo-bin` script that supports `scaffold`.

Odoo Scaffold declares Microsoft’s Python extension (`ms-python.python`) as a dependency.
It does **not** read that extension’s selected interpreter. Configure Python explicitly below.

For older installations, including Odoo 12, use the interpreter and templates appropriate
for that Odoo version. Automated tests use a stand-in for Odoo and do not verify individual Odoo releases.

## Installation

In the Extensions view, search for [Odoo Scaffold](https://marketplace.visualstudio.com/items?itemName=mstuttgart.odoo-scaffold)
by **mstuttgart** and select **Install**, or run the following command.

```sh
code --install-extension mstuttgart.odoo-scaffold
```

## Configuration

Open VS Code Settings, select **Workspace** and search for `odooScaffold`.
For a single folder, you can also edit `.vscode/settings.json`.
In a multi-root workspace, use the **Folder** tab or that folder’s `.vscode/settings.json` for overrides.

| Setting | Required | Value |
| --- | --- | --- |
| `odooScaffold.odooBinPath` | Yes | Full path to the readable `odoo-bin` file. |
| `odooScaffold.pythonVirtualEnv` | Yes | Path to the Python **executable**, never the virtual environment directory. A command such as `python3` or `python.exe` also works if available on the workspace host’s `PATH`. |
| `odooScaffold.odooTemplatePath` | No | Readable template directory or built-in name. Omit it or set it to `""` for standard Odoo scaffolding. |

Adapt the paths to your installation. Use full paths even when they contain spaces.

**Linux with the default template**

```json
{
  "odooScaffold.odooBinPath": "/opt/odoo/odoo-bin",
  "odooScaffold.pythonVirtualEnv": "/opt/odoo/venv/bin/python"
}
```

**macOS with a custom template directory**

```json
{
  "odooScaffold.odooBinPath": "/Users/alex/odoo/odoo-bin",
  "odooScaffold.pythonVirtualEnv": "/Users/alex/odoo/.venv/bin/python",
  "odooScaffold.odooTemplatePath": "/Users/alex/templates/addon"
}
```

**Windows with a virtual environment**

```json
{
  "odooScaffold.odooBinPath": "C:\\Odoo Projects\\odoo\\odoo-bin",
  "odooScaffold.pythonVirtualEnv": "C:\\Odoo Projects\\venv\\Scripts\\python.exe"
}
```

### Templates

For a custom scaffold, point the template setting at the directory containing your template files.
The extension also accepts the built-in names `default`, `theme` and `l10n_payroll`.
Availability depends on your Odoo version. Check your installation before using a named template.

Where supported, `l10n_payroll` requires two identifiers separated by a hyphen.
For example, enter `Brazil-br` to generate `l10n_br_hr_payroll`.

## Usage

1. In **Explorer**, right-click a folder and choose **New Odoo Module**.
   Alternatively, open the **Command Palette** and run **Python: New Odoo Module**.
2. Confirm or edit the suggested destination and press **Enter**.
   Choose an existing writable parent directory, such as your custom add-ons folder.
   Enter the full path without `~` or environment variables.
3. Enter a technical module name such as `sale_custom` and press **Enter** to run Odoo.
   Press **Escape** at any prompt to cancel before scaffolding starts.

![New Odoo Module in the Explorer folder context menu](https://raw.githubusercontent.com/mstuttgart/vscode-odoo-scaffold/main/images/screenshot.png)

Odoo may convert names such as `MyModule` to `my_module`.
Before starting, the extension checks both the entered and expected generated names.
If either path already exists, it asks you to choose another name.

## Multi-root workspaces

The Command Palette selects the only workspace folder automatically or asks you to choose
when several are open. Explorer uses the workspace folder that contains the selected directory.
Editing the destination keeps the original folder’s Python, Odoo and template settings.

## Remote development

For Remote SSH, WSL or Dev Containers, install Odoo Scaffold in the connected workspace.
The extension runs on the workspace host. Python, Odoo, templates and the destination must
be accessible there. VS Code handles the connection.

For example, when connecting from Windows to a Linux server over Remote SSH,
use Linux paths such as `/opt/odoo/odoo-bin` and `/opt/odoo/venv/bin/python` on the server.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| Python command missing | Check the workspace host’s `PATH` or specify the full executable path. |
| Virtual environment directory rejected | Point to `venv/bin/python` or `venv\Scripts\python.exe` inside the project. |
| Invalid Odoo path | Include the actual `odoo-bin` filename and check read permissions. |
| Missing Python package | Install Odoo’s dependencies in the interpreter configured for this folder. |
| Invalid template | Check directory access or clear the template setting to try the default. |
| Invalid module name | Use a Python identifier such as `sale_custom`. Avoid keywords, leading digits, spaces, path separators and Windows device names. |
| Target already exists | Check for both spellings in the destination and choose an unused name. |
| Wrong workspace settings | Check the selected root and its folder overrides. Start again to switch environments. |
| Remote path unavailable | Verify the extension runs in the connected workspace and use paths inside that host. |
| Scaffold fails | Select **Show Logs** on the process error. Check startup errors, exit codes or termination signals. Warnings alone do not indicate failure. |
| Find diagnostic output | Open **View → Output** and select **Odoo Scaffold** to see standard output and errors. |

## Maintenance

Odoo Scaffold is in maintenance mode. Development focuses on stability, compatibility and bug fixes.
Contributions and [bug reports](https://github.com/mstuttgart/vscode-odoo-scaffold/issues) are welcome.
Support and releases are provided on a best-effort basis.

## Changelog

See the [changelog](https://github.com/mstuttgart/vscode-odoo-scaffold/blob/main/CHANGELOG.md).

## License

[MIT License](https://github.com/mstuttgart/vscode-odoo-scaffold/blob/main/LICENSE) © Michell Stuttgart
