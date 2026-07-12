import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const EXCLUDED_PREFIXES = ['okf/', 'node_modules/', 'dist/'];

export function scanRepoFiles(baseDir: string): string[] {
  if (!existsSync(join(baseDir, '.git'))) {
    throw new Error('not a git repository — run `git init` first');
  }

  const output = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard'],
    { cwd: baseDir, encoding: 'utf8' },
  );

  return output
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => !EXCLUDED_PREFIXES.some((prefix) => line.startsWith(prefix)))
    .sort();
}
