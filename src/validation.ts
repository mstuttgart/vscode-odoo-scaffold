import * as fs from 'fs';
import * as path from 'path';

// VS Code 1.20 predates fs.promises and util.promisify.
function fileInfo(value: string, followLinks = true): Promise<fs.Stats> {
    const inspect = followLinks ? fs.stat : fs.lstat;
    return new Promise((resolve, reject) => {
        inspect(value, (error, info) => error ? reject(error) : resolve(info));
    });
}

function access(value: string, mode: number): Promise<void> {
    return new Promise((resolve, reject) => {
        fs.access(value, mode, error => error ? reject(error) : resolve());
    });
}

const missing = 'Path does not exist.';
const { R_OK, W_OK, X_OK } = fs.constants;

export interface Configuration {
    pythonPath?: string;
    odooBinPath?: string;
    templatePath?: string;
}

async function checkPath(value: string, directory: boolean, mode: number): Promise<string | undefined> {
    try {
        const info = await fileInfo(value);
        if (directory ? !info.isDirectory() : !info.isFile()) {
            return directory ? 'Expected a directory.' : 'Expected a regular file.';
        }
        await access(value, mode);
    } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        return code === 'ENOENT' ? missing : `Check the path and permissions (${code}).`;
    }
}

async function checkPython(value: string): Promise<{ pythonPath: string } | { error: string }> {
    const windows = process.platform === 'win32';
    const command = path.basename(value) === value;
    const searchPath = process.env.PATH ?? (windows ? '' : '/usr/bin:/bin');
    const folders = command ? searchPath.split(path.delimiter) : [''];
    if (windows && command) {
        folders.unshift('');
    }
    // Windows X_OK only checks existence. Limit direct execution to native file types.
    const extension = path.extname(value).toLowerCase();
    if (windows && extension && extension !== '.exe' && extension !== '.com') {
        return { error: 'Choose a .exe or .com executable.' };
    }
    const suffixes = windows && !extension ? ['.com', '.exe'] : [''];
    let failure = command ? 'Command not found on PATH.' : missing;
    for (const folder of folders) {
        const directory = windows ? folder.replace(/^"(.*)"$/, '$1') : folder;
        for (const suffix of suffixes) {
            const candidate = directory ? path.join(directory, value + suffix) : value + suffix;
            const executable = windows ? path.resolve(candidate) : candidate;
            const problem = await checkPath(executable, false, X_OK);
            if (!problem) {
                return { pythonPath: windows ? executable : value };
            }
            if (problem !== missing) {
                failure = problem;
            }
        }
    }
    return { error: failure };
}

export async function validateConfiguration(config: Configuration): Promise<string | undefined> {
    const result = await resolveConfiguration(config);
    return typeof result === 'string' ? result : undefined;
}

interface ResolvedConfiguration extends Configuration {
    pythonPath: string;
    odooBinPath: string;
}

export async function resolveConfiguration(config: Configuration): Promise<ResolvedConfiguration | string> {
    const { pythonPath, odooBinPath, templatePath } = config;
    const pythonHint = 'Set odooScaffold.pythonVirtualEnv to the executable (venv/bin/python or venv\\Scripts\\python.exe).';
    if (typeof pythonPath !== 'string' || !pythonPath.trim()) {
        return pythonHint;
    }
    const interpreter = await checkPython(pythonPath);
    if ('error' in interpreter) {
        return `${pythonHint} ${pythonPath}: ${interpreter.error}`;
    }
    const scriptHint = 'Set odooScaffold.odooBinPath to the readable odoo-bin file.';
    if (typeof odooBinPath !== 'string' || !odooBinPath.trim()) {
        return scriptHint;
    }
    const scriptError = await checkPath(odooBinPath, false, R_OK);
    if (scriptError) {
        return `${scriptHint} ${odooBinPath}: ${scriptError}`;
    }
    const resolved = { ...config, pythonPath: interpreter.pythonPath, odooBinPath };
    if (templatePath === undefined || templatePath === '' ||
        ['default', 'theme', 'l10n_payroll'].includes(templatePath)) {
        return resolved;
    }
    const templateError = typeof templatePath === 'string' && templatePath.trim()
        ? await checkPath(templatePath, true, R_OK | X_OK) : 'Clear the setting for the default template.';
    if (templateError) {
        return `Set odooScaffold.odooTemplatePath to a readable template directory. ${templatePath}: ${templateError}`;
    }
    return resolved;
}

export async function validateDestination(value: string): Promise<string | undefined> {
    if (!value.trim()) {
        return 'Enter an existing destination directory.';
    }
    // Odoo expands these before creating directories. Check only literal destinations.
    if (value.startsWith('~') || /\$(?:\w+|\{[^}]+\})/.test(value) ||
        (process.platform === 'win32' && /%[^%]+%/.test(value))) {
        return 'Enter the expanded destination path without home or environment variables.';
    }
    const problem = await checkPath(path.resolve(value), true, W_OK | X_OK);
    if (problem) {
        return `Choose a writable destination directory. ${problem}`;
    }
}

const keywords = new Set(('False None True and as assert async await break class continue def del elif else ' +
    'except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield').split(' '));

function namePatterns() {
    try {
        return {
            identifier: new RegExp('^[_\\p{XID_Start}]\\p{XID_Continue}*$', 'u'),
            // Python's regex word characters include Unicode letters and numbers, but not combining marks.
            beforeCapital: new RegExp('(?![A-Z])[_\\p{L}\\p{N}](?=[A-Z])', 'gu'),
        };
    } catch {
        // Older extension hosts lack Unicode property escapes.
        return { identifier: /^[a-zA-Z_][a-zA-Z_0-9]*$/, beforeCapital: /[a-z_0-9](?=[A-Z])/g };
    }
}

const { identifier, beforeCapital } = namePatterns();

export function validateModuleName(name: string): string | undefined {
    if (!identifier.test(name) || /[\u200c\u200d]/.test(name) || keywords.has(name)) {
        return 'Enter a Python identifier without spaces or path separators. Avoid keywords and leading digits.';
    }
    if (process.platform === 'win32' && /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])$/i.test(name)) {
        return 'Choose a name that is not reserved by Windows.';
    }
}

export async function validateTarget(destination: string, name: string, template?: string): Promise<string | undefined> {
    // Mirror odoo/cli/scaffold.py snake() and the special payroll output directory.
    let generated = name.replace(beforeCapital, '$&_').toLowerCase();
    if (template === 'l10n_payroll') {
        const parts = name.split('-');
        if (parts.length !== 2 || parts.some(part => validateModuleName(part))) {
            return 'Enter a payroll name and code as two identifiers, for example Brazil-br.';
        }
        generated = `l10n_${parts[1]}_hr_payroll`;
    } else {
        const problem = validateModuleName(name) || validateModuleName(generated);
        if (problem) {
            return problem;
        }
    }
    for (const component of new Set([name, generated])) {
        const target = path.resolve(destination, component);
        try {
            await fileInfo(target, false);
            return `${target} already exists. Choose another module name.`;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
                return `Cannot check ${target}. Check destination permissions and path length.`;
            }
        }
    }
}
