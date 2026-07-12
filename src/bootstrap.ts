import { scanRepoFiles } from './lib/scan-repo.js';

export function runBootstrap(baseDir: string): string {
  return JSON.stringify(scanRepoFiles(baseDir), null, 2);
}
