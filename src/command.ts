import { getDestination } from './destination';
import type { InputBoxOptions, Uri, workspace, WorkspaceFolder } from 'vscode';
import type { ScaffoldOptions } from './scaffold';
import { type Configuration, resolveConfiguration, validateConfiguration, validateDestination, validateTarget } from './validation';

export async function workspaceCommand(
    resource: Uri | undefined,
    project: Pick<typeof workspace, 'workspaceFolders' | 'getWorkspaceFolder' | 'getConfiguration'>,
    pickFolder: () => PromiseLike<WorkspaceFolder | undefined>,
    ask: (options: InputBoxOptions) => PromiseLike<string | undefined>,
    reportError: (message: string) => void,
    start: (options: ScaffoldOptions) => Promise<void>,
): Promise<void> {
    const folders = project.workspaceFolders;
    if (!folders || folders.length === 0) {
        return reportError('Open a folder before creating an Odoo module.');
    }

    let folder: WorkspaceFolder | undefined;
    if (resource) {
        folder = project.getWorkspaceFolder(resource);
        if (!folder) {
            return reportError('Select a folder inside the current workspace.');
        }
    } else {
        folder = folders.length === 1 ? folders[0] : await pickFolder();
        if (!folder) {
            return;
        }
    }

    const settings = project.getConfiguration('odooScaffold', folder.uri);
    return scaffoldCommand({
        pythonPath: settings.get<string>('pythonVirtualEnv'),
        odooBinPath: settings.get<string>('odooBinPath'),
        templatePath: settings.get<string>('odooTemplatePath'),
    }, getDestination(resource, folder.uri), ask, reportError, start);
}

export async function scaffoldCommand(
    config: Configuration,
    initialDestination: string,
    ask: (options: InputBoxOptions) => PromiseLike<string | undefined>,
    reportError: (message: string) => void,
    start: (options: ScaffoldOptions) => Promise<void>,
): Promise<void> {
    const problem = await validateConfiguration(config);
    if (problem) {
        return reportError(problem);
    }
    const { templatePath } = config;
    const destination = await ask({
        value: initialDestination,
        prompt: 'Enter the existing directory for the new Odoo module',
        validateInput: validateDestination,
    });
    if (destination === undefined) {
        return;
    }
    const checkName = (value: string) => validateTarget(destination, value, templatePath);
    const moduleName = await ask({
        prompt: templatePath === 'l10n_payroll' ? 'Enter payroll name-code (Brazil-br)' : 'Enter the technical module name',
        validateInput: checkName,
    });
    if (moduleName === undefined) {
        return;
    }

    // The filesystem may have changed while the input boxes were open.
    const resolved = await resolveConfiguration(config);
    if (typeof resolved === 'string') {
        return reportError(resolved);
    }
    const error = await validateDestination(destination) || await checkName(moduleName);
    if (error) {
        return reportError(error);
    }
    await start({ ...resolved, destination, moduleName });
}
