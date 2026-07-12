import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { templatesDir } from './templates-dir.js';

const WAYMARK_MARKER = '# waymark:pre-commit:';

export type InstallHookResult =
  | { status: 'no-git-repo' }
  | { status: 'installed' }
  | { status: 'already-installed' }
  | { status: 'upgraded' }
  | { status: 'skipped-existing-differs'; path: string };

/**
 * Resolves the git hooks directory for `baseDir`, handling both a regular
 * `.git` directory and the `.git` file used by worktrees/submodules (which
 * contains a `gitdir: <path>` pointer to the real git directory).
 * Returns null when there's no valid git repo to install into.
 */
function resolveHooksDir(baseDir: string): string | null {
  const gitPath = join(baseDir, '.git');
  if (!existsSync(gitPath)) {
    return null;
  }

  const stat = statSync(gitPath);
  if (stat.isDirectory()) {
    return join(gitPath, 'hooks');
  }

  if (stat.isFile()) {
    const contents = readFileSync(gitPath, 'utf8');
    const match = contents.match(/^gitdir:\s*(.+)$/m);
    if (!match) {
      return null;
    }
    const gitDirPath = match[1].trim();
    const resolvedGitDir = isAbsolute(gitDirPath) ? gitDirPath : join(baseDir, gitDirPath);

    // Worktrees have a `commondir` file in their private gitdir, pointing
    // (relative to that gitdir) at the repo's common git directory. Git
    // executes hooks from `<commondir>/hooks`, not `<worktree-gitdir>/hooks`.
    // Submodules have no `commondir` file, so their own gitdir is correct.
    const commonDirPath = join(resolvedGitDir, 'commondir');
    if (existsSync(commonDirPath)) {
      const commonDirContents = readFileSync(commonDirPath, 'utf8').trim();
      const resolvedCommonDir = isAbsolute(commonDirContents)
        ? commonDirContents
        : join(resolvedGitDir, commonDirContents);
      return join(resolvedCommonDir, 'hooks');
    }

    return join(resolvedGitDir, 'hooks');
  }

  return null;
}

export function installPreCommitHook(baseDir: string): InstallHookResult {
  const hooksDir = resolveHooksDir(baseDir);
  if (!hooksDir) {
    return { status: 'no-git-repo' };
  }

  const template = readFileSync(join(templatesDir(), 'hooks', 'pre-commit.sh'), 'utf8');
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
