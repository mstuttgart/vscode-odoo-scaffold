import { spawn, type SpawnOptionsWithoutStdio } from 'child_process';

export interface ScaffoldOptions {
    pythonPath: string;
    odooBinPath: string;
    moduleName: string;
    destination: string;
    templatePath?: string;
}

export type ScaffoldResult = { success: true } | { success: false; message: string };

export function runScaffold(
    options: ScaffoldOptions,
    log: (text: string) => void,
    processOptions: Pick<SpawnOptionsWithoutStdio, 'cwd' | 'env'> = {},
): Promise<ScaffoldResult> {
    const { pythonPath, odooBinPath, moduleName, destination, templatePath } = options;
    const args = [odooBinPath, 'scaffold'];
    if (templatePath) {
        args.push('-t', templatePath);
    }
    args.push(moduleName, destination);

    return new Promise<ScaffoldResult>((resolve, reject) => {
        const child = spawn(pythonPath, args, { ...processOptions, shell: false });
        for (const stream of [child.stdout, child.stderr]) {
            stream.setEncoding('utf8').on('data', log);
        }
        child.once('error', reject);
        // Unlike exit, close waits for both output streams to finish.
        child.once('close', (code, signal) => {
            if (signal) {
                resolve({ success: false, message: `Odoo scaffold terminated by ${signal}.` });
            } else if (code !== 0) {
                resolve({ success: false, message: `Odoo scaffold exited with code ${code}.` });
            } else {
                resolve({ success: true });
            }
        });
    }).catch((error: unknown): ScaffoldResult => ({
        success: false,
        message: `Could not start Odoo scaffold. ${error instanceof Error ? error.message : String(error)}`,
    }));
}
