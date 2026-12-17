import type { Uri } from 'vscode';

type Resource = Pick<Uri, 'fsPath'>;

export function getDestination(resource: Resource | undefined, workspace: Resource): string {
    return (resource ?? workspace).fsPath;
}
