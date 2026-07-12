import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { templatesDir } from './templates-dir.js';

const WAYMARK_MARKER = '# waymark:pre-commit:';

export type InstallHookResult =
  | { status: 'no-git-repo' }
  | { status: 'installed' }
  | { status: 'already-installed' }
  | { status: 'upgraded' }
  | { status: 'skipped-existing-differs'; path: string };

export function installPreCommitHook(baseDir: string): InstallHookResult {
  const gitDir = join(baseDir, '.git');
  if (!existsSync(gitDir)) {
    return { status: 'no-git-repo' };
  }

  const template = readFileSync(join(templatesDir(), 'hooks', 'pre-commit.sh'), 'utf8');
  const hooksDir = join(gitDir, 'hooks');
  mkdirSync(hooksDir, { recursive: true });
  const hookPath = join(hooksDir, 'pre-commit');

  if (existsSync(hookPath)) {
    const existing = readFileSync(hookPath, 'utf8');
    if (existing === template) {
      return { status: 'already-installed' };
    }
    if (!existing.includes(WAYMARK_MARKER)) {
      return { status: 'skipped-existing-differs', path: hookPath };
    }
    writeFileSync(hookPath, template);
    chmodSync(hookPath, 0o755);
    return { status: 'upgraded' };
  }

  writeFileSync(hookPath, template);
  chmodSync(hookPath, 0o755);
  return { status: 'installed' };
}
