import assert from 'node:assert/strict';
import { chmod, copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { validateConfiguration, validateDestination, validateModuleName, validateTarget } from '../src/validation';
import { runScaffold } from '../src/scaffold';
import { scaffoldCommand } from '../src/command';

async function fixture(t: TestContext) {
    const dir = await mkdtemp(join(tmpdir(), 'Odoo ação 模块 '));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const script = join(dir, 'odoo bin');
    await writeFile(script, 'original');
    return { dir, script, config: { pythonPath: process.execPath, odooBinPath: script } };
}

test('accepts executable paths, PATH commands, readable scripts and template modes', async t => {
    const { dir, config } = await fixture(t);
    for (const templatePath of [undefined, '', 'default', 'theme', 'l10n_payroll', dir, '.']) {
        assert.equal(await validateConfiguration({ ...config, templatePath }), undefined);
    }
    assert.equal(await validateConfiguration({ ...config, pythonPath: basename(process.execPath) }), undefined);
    assert.equal(await validateDestination(dir), undefined);
});

test('rejects missing, blank, wrong type and inaccessible settings', async t => {
    const { config, dir, script } = await fixture(t);
    const missing = join(dir, 'missing');
    for (const value of [undefined, '', '   ', missing, dir]) {
        assert.match(await validateConfiguration({ ...config, pythonPath: value }) ?? '', /odooScaffold.pythonVirtualEnv/);
        assert.match(await validateConfiguration({ ...config, odooBinPath: value }) ?? '', /odooScaffold.odooBinPath/);
    }
    assert.match(await validateConfiguration({ ...config, pythonPath: dir }) ?? '', /bin\/python.*Scripts/);
    for (const value of ['', '  ', missing, script]) {
        assert.ok(await validateDestination(value));
    }
    for (const templatePath of [missing, script, '  ', 'unknown-template-35']) {
        assert.match(await validateConfiguration({ ...config, templatePath }) ?? '', /odooScaffold.odooTemplatePath/);
    }
});

test('checks POSIX permissions', {
    skip: process.platform === 'win32' || process.getuid?.() === 0 ? 'chmod cannot model POSIX denial on Windows or as root' : false,
}, async t => {
    const { config, script, dir } = await fixture(t);
    await chmod(script, 0o600);
    assert.ok(await validateConfiguration({ ...config, pythonPath: script }));
    await chmod(script, 0);
    assert.ok(await validateConfiguration(config));
    const locked = join(dir, 'locked');
    await mkdir(locked);
    await chmod(locked, 0);
    try {
        assert.ok(await validateDestination(locked));
        assert.match(await validateTarget(locked, 'new_module') ?? '', /check|access/i);
    } finally {
        await chmod(locked, 0o700);
    }
});

test('accepts Python identifiers and rejects unsafe components and keywords', () => {
    for (const name of ['_foo', 'sale2', 'MyModule', 'ação', '模块', 'match']) {
        assert.equal(validateModuleName(name), undefined);
    }
    for (const name of ['', '  ', '.', '..', '../x', 'x/y', 'x\\y', '/tmp', 'C:\\tmp', 'a-b', 'a b',
        '1foo', 'foo ', 'class', 'True', 'a\0b', 'foo\n']) {
        assert.ok(validateModuleName(name), JSON.stringify(name));
    }
    assert.equal(Boolean(validateModuleName('CON')), process.platform === 'win32');
});

test('protects literal and Odoo-generated targets including payroll', async t => {
    const { dir } = await fixture(t);
    await mkdir(join(dir, 'my_module'));
    await writeFile(join(dir, 'Existing'), 'original');
    await mkdir(join(dir, 'l10n_br_hr_payroll'));
    for (const name of ['my_module', 'MyModule', 'Existing']) {
        assert.match(await validateTarget(dir, name) ?? '', /exists/);
    }
    assert.ok(await validateTarget(dir, 'Brazil-br', 'l10n_payroll'));
    assert.ok(await validateTarget(dir, 'Brazil', 'l10n_payroll'));
    assert.equal(await validateTarget(dir, 'France-fr', 'l10n_payroll'), undefined);
    assert.equal(await validateTarget(dir, 'fresh'), undefined);
});

test('follows valid settings links and blocks live and dangling target links', async t => {
    const { dir, script } = await fixture(t);
    const pythonPath = join(dir, 'python ação.exe');
    const odooBinPath = join(dir, 'linked');
    try {
        await symlink(process.execPath, pythonPath, 'file');
    } catch (error) {
        if (process.platform === 'win32' && (error as NodeJS.ErrnoException).code === 'EPERM') {
            return t.skip('Windows file symlinks require Developer Mode or elevated privileges');
        }
        throw error;
    }
    await symlink(script, odooBinPath, 'file');
    await symlink(join(dir, 'missing'), join(dir, 'dangling'), 'file');
    assert.equal(await validateConfiguration({ pythonPath, odooBinPath }), undefined);
    for (const name of ['linked', 'dangling']) {
        assert.match(await validateTarget(dir, name) ?? '', /exists/);
    }
});

test('command gates process execution and cancels silently at either prompt', async t => {
    const { config, dir } = await fixture(t);
    const existing = join(dir, 'taken');
    await writeFile(existing, 'original');
    const errors: string[] = [];
    const starts: unknown[] = [];
    const run = (answers: string[], settings = config) => scaffoldCommand(settings, dir, {
        ask: async () => answers.shift(),
        reportError: message => errors.push(message),
        start: async options => { starts.push(options); },
    });
    await run([]);
    await run([dir]);
    assert.deepEqual(errors, []);
    await run([dir, 'fresh'], { ...config, pythonPath: dir });
    await run([' ', 'fresh']);
    await run([dir, '../bad']);
    await run([dir, 'taken']);
    assert.equal(errors.length, 4);
    assert.deepEqual(starts, []);
    assert.equal(await readFile(existing, 'utf8'), 'original');
    await run([dir, 'fresh']);
    assert.deepEqual(starts, [{ ...config, destination: dir, moduleName: 'fresh' }]);
});

test('inline validation catches conflicts and rechecks after the last prompt', async t => {
    const { config, dir } = await fixture(t);
    const errors: string[] = [];
    await scaffoldCommand(config, dir, {
        async ask(options) {
            assert.ok(options.validateInput);
            if (options.value !== undefined) {
                assert.equal(options.value, dir);
                assert.ok(await options.validateInput('  '));
                assert.equal(await options.validateInput(dir), undefined);
                return dir;
            }
            assert.ok(await options.validateInput('../escape'));
            assert.equal(await options.validateInput('raced'), undefined);
            await mkdir(join(dir, 'raced'));
            return 'raced';
        },
        reportError: message => errors.push(message),
        start: async () => assert.fail('unexpected process start'),
    });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /already exists/);
});

const windowsOnly = { skip: process.platform !== 'win32' && 'Requires native Windows executable resolution' };

for (const filename of ['README.txt', 'odoo.conf', 'script.py', 'start.cmd', 'start.bat']) {
    test(`Windows rejects existing ${filename} before process startup`, windowsOnly, async t => {
        const { config, dir } = await fixture(t);
        const pythonPath = join(dir, filename);
        await writeFile(pythonPath, 'regular file');
        const errors: string[] = [];
        await scaffoldCommand({ ...config, pythonPath }, dir, {
            ask: async () => assert.fail('unexpected prompt'),
            reportError: message => errors.push(message),
            start: async () => assert.fail('unexpected process start'),
        });
        assert.equal(errors.length, 1);
        assert.match(errors[0], /odooScaffold\.pythonVirtualEnv.*\.exe.*\.com/i);
    });
}

test('Windows accepts absolute .exe, .ExE and .COM paths with spaces and Unicode', windowsOnly, async t => {
    const { config, dir } = await fixture(t);
    const pythonPath = join(dir, 'Python ação.exe');
    await copyFile(process.execPath, pythonPath);
    for (const candidate of [pythonPath, join(dir, 'Python ação.ExE')]) {
        assert.equal(await validateConfiguration({ ...config, pythonPath: candidate }), undefined);
    }
    const com = join(dir, 'Python 模块.COM');
    await copyFile(process.execPath, com);
    assert.equal(await validateConfiguration({ ...config, pythonPath: com }), undefined);
});

test('Windows passes the validated PATH executable to spawn for python and python3', windowsOnly, async t => {
    const { config, dir } = await fixture(t);
    const odooBinPath = join(__dirname, 'fixtures', 'process.js');
    const original = process.env.PATH;
    t.after(() => { process.env.PATH = original; });
    process.env.PATH = dir;
    for (const command of ['python', 'python3']) {
        const executable = join(dir, command + '.exe');
        await copyFile(process.execPath, executable);
        const answers = [dir, 'fresh'];
        const starts: string[] = [];
        await scaffoldCommand({ ...config, odooBinPath, pythonPath: command }, dir, {
            ask: async () => answers.shift(),
            reportError: message => assert.fail(message),
            async start(options) {
                starts.push(options.pythonPath);
                const result = await runScaffold(options, () => {}, { cwd: dir });
                assert.deepEqual(result, { success: true });
            },
        });
        assert.deepEqual(JSON.parse(await readFile(join(dir, 'argv.json'), 'utf8')), ['scaffold', 'fresh', dir]);
        assert.deepEqual(starts, [executable]);
    }
});
