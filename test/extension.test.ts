import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import type { ExtensionContext, InputBoxOptions } from 'vscode';

let execute: () => Promise<void>;
const notifications: string[][] = [];
const lines: string[] = [];
let shown = 0;
const output = {
    appendLine: (line: string) => lines.push(line),
    show: () => shown++,
    dispose() {},
};
const registration = { dispose() {} };
export const commands = {
    registerCommand(id: string, handler: typeof execute) {
        assert.equal(id, 'extension.odooScaffold');
        execute = handler;
        return registration;
    },
};
export const window = {
    createOutputChannel: () => output,
    showInputBox: async (options: InputBoxOptions) => options.value ?? 'fresh',
    showInformationMessage: (message: string) => notifications.push([message]),
    async showErrorMessage(message: string, action: string) {
        notifications.push([message, action]);
        return action;
    },
};
const settings: Record<string, string> = { pythonVirtualEnv: process.execPath };
export const workspace = {
    workspaceFolders: [{ uri: { fsPath: '' } }],
    getConfiguration: () => ({ get: (key: string) => settings[key] }),
};

test('activation registers both disposables and notifies once per run', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'odoo activation-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    workspace.workspaceFolders[0].uri.fsPath = dir;
    settings.odooBinPath = join(dir, 'odoo.cjs');

    // Supply this file's VS Code doubles only while loading the extension.
    const hooks = registerHooks({
        resolve(specifier, context, next) {
            return specifier === 'vscode' ? { url: pathToFileURL(__filename).href, shortCircuit: true }
                : next(specifier, context);
        },
    });
    const { activate } = await import('../src/extension.js').finally(() => hooks.deregister());
    const subscriptions: ExtensionContext['subscriptions'] = [];
    activate({ subscriptions } as ExtensionContext);
    assert.deepEqual(subscriptions, [output, registration]);

    await writeFile(settings.odooBinPath, '');
    await execute();
    assert.deepEqual(notifications, [['New Odoo module created successfully!']]);
    await writeFile(settings.odooBinPath, 'process.exitCode = 7;');
    await execute();
    const error = 'Odoo scaffold exited with code 7.';
    assert.deepEqual(notifications.slice(1), [[error, 'Show Logs']]);
    assert.deepEqual(lines, ['\n' + error]);
    assert.equal(shown, 1);
});
