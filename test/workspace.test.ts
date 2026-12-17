import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import type { Uri, WorkspaceConfiguration, WorkspaceFolder } from 'vscode';
import { workspaceCommand } from '../src/command';
import type { ScaffoldOptions } from '../src/scaffold';

test('manifest scopes settings to resources and limits Explorer to folders', () => {
    const { configuration, menus } = JSON.parse(readFileSync('package.json', 'utf8')).contributes;
    for (const key of ['pythonVirtualEnv', 'odooBinPath', 'odooTemplatePath']) {
        assert.equal(configuration[0].properties['odooScaffold.' + key].scope, 'resource');
    }
    assert.deepEqual(menus['explorer/context'].find((item: { command: string }) =>
        item.command === 'extension.odooScaffold'), {
        command: 'extension.odooScaffold', group: 'navigation', when: 'explorerResourceIsFolder',
    });
});

function uri(fsPath: string) {
    return { fsPath, scheme: 'vscode-remote', authority: 'ssh-remote+dev' } as Uri;
}

async function fixture(t: TestContext) {
    const base = await mkdtemp(join(tmpdir(), 'Odoo ação '));
    t.after(() => rm(base, { recursive: true, force: true }));
    const settings = new Map<Uri, Record<string, string>>();
    async function root(name: string, index: number): Promise<WorkspaceFolder> {
        const dir = join(base, name);
        await mkdir(dir);
        const pythonVirtualEnv = join(dir, 'python.exe');
        await writeFile(pythonVirtualEnv, '', { mode: 0o755 });
        const odooBinPath = join(dir, 'odoo-bin');
        await writeFile(odooBinPath, '');
        const folder = { uri: uri(dir), name, index };
        settings.set(folder.uri, { pythonVirtualEnv, odooBinPath, odooTemplatePath: dir });
        return folder;
    }
    const first = await root('first', 0);
    const second = await root(join('first', 'nested'), 1);
    const selected = uri(join(second.uri.fsPath, '模块'));
    await mkdir(selected.fsPath);
    const folders = [first, second];
    const reads: Uri[] = [];
    const errors: string[] = [];
    const starts: ScaffoldOptions[] = [];
    const suggestions: (string | undefined)[] = [];
    let picks = 0;
    async function run(workspaceFolders?: WorkspaceFolder[], resource?: Uri, choice?: WorkspaceFolder, edit?: string) {
        await workspaceCommand(resource, {
            workspaceFolders,
            getWorkspaceFolder(value) {
                assert.equal(value, resource);
                return value === selected ? second : undefined;
            },
            getConfiguration(section, value) {
                assert.equal(section, 'odooScaffold');
                assert.ok(value);
                reads.push(value);
                return { get: (key: string) => settings.get(value)?.[key] } as WorkspaceConfiguration;
            },
        }, async () => {
            picks++;
            return choice;
        }, {
            async ask(options) {
                if (options.value === undefined) {
                    return 'my_module';
                }
                suggestions.push(options.value);
                return edit ?? options.value;
            },
            reportError: message => errors.push(message),
            start: async options => { starts.push(options); },
        });
        return { picks, reads, errors, starts, suggestions };
    }
    function expected(folder: WorkspaceFolder, destination: string) {
        const config = settings.get(folder.uri)!;
        return { pythonPath: config.pythonVirtualEnv, odooBinPath: config.odooBinPath,
            templatePath: config.odooTemplatePath, destination, moduleName: 'my_module' };
    }
    return { run, first, second, folders, selected, settings, expected };
}

for (const folders of [undefined, []]) {
    test(`Palette explains missing folders for ${JSON.stringify(folders)}`, async t => {
        const { run } = await fixture(t);
        const { errors, ...rest } = await run(folders);
        assert.match(errors[0], /open.*folder/i);
        assert.deepEqual(rest, { picks: 0, reads: [], starts: [], suggestions: [] });
    });
}

test('Palette automatically uses the only root', async t => {
    const { run, first, expected } = await fixture(t);
    assert.deepEqual(await run([first]), { picks: 0, reads: [first.uri], errors: [],
        suggestions: [first.uri.fsPath], starts: [expected(first, first.uri.fsPath)] });
});

test('Palette picks the second root and keeps its settings after editing the destination', async t => {
    const { run, folders, first, second, expected } = await fixture(t);
    assert.deepEqual(await run(folders, undefined, second, first.uri.fsPath), {
        picks: 1, reads: [second.uri], errors: [], suggestions: [second.uri.fsPath],
        starts: [expected(second, first.uri.fsPath)],
    });
});

test('cancelling the picker stops before configuration, prompts and execution', async t => {
    const { run, folders } = await fixture(t);
    assert.deepEqual(await run(folders), { picks: 1, reads: [], errors: [], suggestions: [], starts: [] });
});

test('Explorer uses the nested owner and suggests the selected subdirectory', async t => {
    const { run, folders, selected, second, expected } = await fixture(t);
    assert.deepEqual(await run(folders, selected), { picks: 0, reads: [second.uri], errors: [],
        suggestions: [selected.fsPath], starts: [expected(second, selected.fsPath)] });
});

test('missing Python in the chosen root never borrows the first interpreter', async t => {
    const { run, folders, second, settings } = await fixture(t);
    settings.delete(second.uri);
    const { errors, reads, starts } = await run(folders, undefined, second);
    assert.match(errors[0], /pythonVirtualEnv/);
    assert.deepEqual(reads, [second.uri]);
    assert.deepEqual(starts, []);
});

test('an unowned resource never falls back to the first folder', async t => {
    const { run, folders } = await fixture(t);
    const { errors, ...rest } = await run(folders, uri('outside'));
    assert.equal(errors.length, 1);
    assert.deepEqual(rest, { picks: 0, reads: [], suggestions: [], starts: [] });
});
