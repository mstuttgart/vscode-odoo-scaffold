import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getDestination } from '../src/destination';

const workspace = { path: '/d:/Projects', fsPath: 'd:\\Projects' };

test('uses the workspace filesystem path without an Explorer resource', () => {
    assert.equal(getDestination(undefined, workspace), workspace.fsPath);
});

for (const resource of [
    { path: '/c:/My Projects/ação', fsPath: 'c:\\My Projects\\ação' },
    { path: '/share/My Projects/模块', fsPath: '\\\\server\\share\\My Projects\\模块' },
    { path: '/home/dev/odoo', fsPath: '/home/dev/odoo' },
]) {
    test(`uses the Explorer filesystem path for ${resource.fsPath}`, () => {
        assert.equal(getDestination(resource, workspace), resource.fsPath);
    });
}
