import { pathToFileURL } from "node:url";

export function vscodeFileUrl(path: string): string {
  return `vscode://file${pathToFileURL(path).pathname}`;
}
