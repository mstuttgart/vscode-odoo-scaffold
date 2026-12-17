import { workspaceCommand } from './command';
import { runScaffold, type ScaffoldResult } from './scaffold';
import * as vscode from 'vscode';

async function presentResult(result: ScaffoldResult, output: vscode.OutputChannel): Promise<void> {
    if (result.success) {
        vscode.window.showInformationMessage('New Odoo module created successfully!');
        return;
    }

    output.appendLine(`\n${result.message}`);
    const action = await vscode.window.showErrorMessage(result.message, 'Show Logs');
    if (action === 'Show Logs') {
        output.show();
    }
}

export function activate(context: vscode.ExtensionContext) {
    const output = vscode.window.createOutputChannel('Odoo Scaffold');
    context.subscriptions.push(output);

    const disposable = vscode.commands.registerCommand('extension.odooScaffold', (resource?: vscode.Uri) =>
        workspaceCommand(resource, vscode.workspace, () => vscode.window.showWorkspaceFolderPick(), {
            ask: options => vscode.window.showInputBox(options),
            reportError: message => vscode.window.showErrorMessage(message),
            async start(options) {
                const result = await runScaffold(options, text => output.append(text));
                void presentResult(result, output);
            },
        }));

    context.subscriptions.push(disposable);
}

export function deactivate() {
}
