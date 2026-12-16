import { scaffoldCommand } from './command';
import { getDestination } from './destination';
import { runScaffold } from './scaffold';
import * as vscode from 'vscode';


// this method is called when your extension is activated
// your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

    const output = vscode.window.createOutputChannel('Odoo Scaffold');
    context.subscriptions.push(output);

    const disposable = vscode.commands.registerCommand('extension.odooScaffold', (fileObj?: vscode.Uri) => {

        // Get project path
        const activeWorkspace = vscode.workspace.workspaceFolders;

        if (!activeWorkspace) {
            return;
        }

        const settings = vscode.workspace.getConfiguration('odooScaffold');
        return scaffoldCommand({
            pythonPath: settings.get<string>('pythonVirtualEnv'),
            odooBinPath: settings.get<string>('odooBinPath'),
            templatePath: settings.get<string>('odooTemplatePath'),
        }, getDestination(fileObj, activeWorkspace[0].uri),
            options => vscode.window.showInputBox(options),
            message => vscode.window.showErrorMessage(message),
            options => runScaffold(options, text => output.append(text), result => {
                if (result.success) {
                    vscode.window.showInformationMessage('New Odoo module created successfully!');
                    return;
                }

                output.appendLine(`\n${result.message}`);
                vscode.window.showErrorMessage(result.message, 'Show Logs').then(action => {
                    if (action === 'Show Logs') {
                        output.show();
                    }
                });
            }));
    });

    context.subscriptions.push(disposable);
}

// this method is called when your extension is deactivated
export function deactivate() {
}
