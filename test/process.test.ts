import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';

async function runFixture(t: TestContext, args: string[], env: NodeJS.ProcessEnv) {
    const cwd = await mkdtemp(join(tmpdir(), 'odoo scaffold-'));
    t.after(() => rm(cwd, { recursive: true, force: true }));

    const fixture = join(__dirname, 'fixtures', 'process.js');
    const child = spawn(process.execPath, [fixture, ...args], { cwd, env, shell: false });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => { stderr += chunk; });
    await once(child, 'close');
    const argv = await readFile(join(cwd, 'argv.json'), 'utf8');
    return { argv: JSON.parse(argv) as string[], stdout, stderr, code: child.exitCode };
}

test('records each argument and can emit a warning on success', async (t) => {
    const args = ['scaffold', 'módulo', 'C:\\My Projects\\ação', '/tmp/新 模块'];
    const result = await runFixture(t, args, {
        FIXTURE_STDOUT: 'created\n',
        FIXTURE_STDERR: 'warning\n',
    });
    assert.deepEqual(result, { argv: args, stdout: 'created\n', stderr: 'warning\n', code: 0 });
});

test('concurrent processes keep arguments, output and exit codes separate', async (t) => {
    const results = await Promise.all([
        runFixture(t, ['first'], { FIXTURE_EXIT_CODE: '7', FIXTURE_STDERR: 'failed' }),
        runFixture(t, [], {}),
    ]);
    assert.deepEqual(results, [
        { argv: ['first'], stdout: '', stderr: 'failed', code: 7 },
        { argv: [], stdout: '', stderr: '', code: 0 },
    ]);
});
