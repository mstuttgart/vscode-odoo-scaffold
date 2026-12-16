import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { runScaffold, type Result } from '../src/scaffold';

const moduleName = 'módulo';
const destination = '/tmp/新 模块';
const template = 'C:\\My Templates\\ação';

async function execute(t: TestContext, env: NodeJS.ProcessEnv = {}, templatePath?: string,
    pythonPath = process.execPath) {
    const cwd = await mkdtemp(join(tmpdir(), 'odoo scaffold-'));
    t.after(() => rm(cwd, { recursive: true, force: true }));
    const chunks: string[] = [];
    const results: Result[] = [];
    await runScaffold({
        pythonPath, odooBinPath: join(__dirname, 'fixtures', 'process.js'),
        moduleName, destination, templatePath,
    }, text => chunks.push(text), result => results.push(result), { cwd, env });
    assert.equal(results.length, 1);
    return { result: results[0], chunks, argv: () => readFile(join(cwd, 'argv.json'), 'utf8') };
}

test('silent success with standard arguments', async t => {
    const { result, chunks, argv } = await execute(t);
    assert.ok(result.success);
    assert.deepEqual(chunks, []);
    assert.deepEqual(JSON.parse(await argv()), ['scaffold', moduleName, destination]);
});

test('custom template preserves spaces and Unicode', async t => {
    const { result, argv } = await execute(t, {}, template);
    assert.ok(result.success);
    assert.deepEqual(JSON.parse(await argv()), ['scaffold', '-t', template, moduleName, destination]);
});

for (const stream of ['STDOUT', 'STDERR']) {
    test(`${stream} warning with exit 0 only reports success`, async t => {
        const { result, chunks } = await execute(t, { [`FIXTURE_${stream}`]: 'warning\n' });
        assert.ok(result.success);
        assert.equal(chunks.join(''), 'warning\n');
    });
}

test('forwards all UTF-8 chunks before completion', async t => {
    const { result, chunks } = await execute(t, { FIXTURE_LARGE_OUTPUT: '1' });
    assert.ok(result.success);
    assert.ok(chunks.length > 1);
    assert.equal(chunks.join('') === 'ação'.repeat(100000), true);
});

test('exit 1 only reports failure', async t => {
    const { result } = await execute(t, { FIXTURE_EXIT_CODE: '1' });
    assert.ok(!result.success);
    assert.match(result.message, /code 1/);
});

test('missing executable emits error then close and reports one failure', async t => {
    const { result } = await execute(t, {}, undefined, join(tmpdir(), 'missing-odoo-python-33'));
    assert.ok(!result.success);
    assert.match(result.message, /ENOENT/);
});

test('synchronous spawn failure reports one error', async t => {
    const { result } = await execute(t, {}, undefined, 'invalid\0path');
    assert.ok(!result.success);
    assert.match(result.message, /null/i);
});

test('signal termination reports failure', { skip: process.platform === 'win32' }, async t => {
    const { result } = await execute(t, { FIXTURE_TERMINATE: '1' });
    assert.ok(!result.success);
    assert.match(result.message, /SIGTERM/);
});

test('runs an executable and script with spaces and preserves destination arguments', async t => {
    const cwd = await mkdtemp(join(tmpdir(), 'odoo paths-'));
    t.after(() => rm(cwd, { recursive: true, force: true }));

    const pythonPath = join(cwd, 'Python env.exe');
    if (process.platform === 'win32') {
        await copyFile(process.execPath, pythonPath);
    } else {
        await symlink(process.execPath, pythonPath);
    }
    const odooBinPath = join(cwd, 'Odoo bin.js');
    await copyFile(join(__dirname, 'fixtures', 'process.js'), odooBinPath);

    for (const destination of [
        '/opt/odoo/addons',
        '/home/dev/My Projects/ação',
        '/Users/dev/Odoo Projects',
        'D:\\My Projects\\模块',
        '\\\\server\\shared folder\\ação',
    ]) {
        for (const templatePath of [undefined, template]) {
            const results: Result[] = [];
            await runScaffold({
                pythonPath, odooBinPath, destination, moduleName, templatePath,
            }, () => {}, result => results.push(result), { cwd, env: { FIXTURE_INCLUDE_SCRIPT: '1' } });
            assert.deepEqual(results, [{ success: true }]);
            const argv = JSON.parse(await readFile(join(cwd, 'argv.json'), 'utf8')) as string[];
            assert.deepEqual(argv, templatePath
                ? [odooBinPath, 'scaffold', '-t', templatePath, moduleName, destination]
                : [odooBinPath, 'scaffold', moduleName, destination]);
        }
    }
});
