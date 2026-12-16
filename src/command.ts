import type { InputBoxOptions } from 'vscode';
import type { ScaffoldOptions } from './scaffold';
import { type Configuration, validateConfiguration, validateDestination, validateTarget } from './validation';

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
    const { pythonPath, odooBinPath, templatePath } = config;
    if (!pythonPath || !odooBinPath) {
        return;
    }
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
    const error = await validateConfiguration(config) || await validateDestination(destination) || await checkName(moduleName);
    if (error) {
        return reportError(error);
    }
    await start({ ...config, pythonPath, odooBinPath, destination, moduleName });
}
