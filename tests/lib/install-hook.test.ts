import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installPreCommitHook } from '../../src/lib/install-hook.js';

describe('installPreCommitHook', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-install-hook-'));
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('reports no-git-repo when .git does not exist', () => {
    expect(installPreCommitHook(baseDir)).toEqual({ status: 'no-git-repo' });
  });

  test('installs the hook fresh, executable, into .git/hooks/pre-commit', () => {
    mkdirSync(join(baseDir, '.git'));

    const result = installPreCommitHook(baseDir);

    expect(result).toEqual({ status: 'installed' });
    const hookPath = join(baseDir, '.git', 'hooks', 'pre-commit');
    const mode = statSync(hookPath).mode & 0o777;
    expect(mode).toBe(0o755);
    expect(readFileSync(hookPath, 'utf8')).toContain('waymark:pre-commit:');
  });

  test('reports already-installed on a second identical run', () => {
    mkdirSync(join(baseDir, '.git'));
    installPreCommitHook(baseDir);

    expect(installPreCommitHook(baseDir)).toEqual({ status: 'already-installed' });
  });

  test('upgrades a previously-installed hook when the template changes', () => {
    mkdirSync(join(baseDir, '.git', 'hooks'), { recursive: true });
    writeFileSync(
      join(baseDir, '.git', 'hooks', 'pre-commit'),
      '#!/usr/bin/env bash\n# waymark:pre-commit:v0\necho old\n',
    );

    expect(installPreCommitHook(baseDir)).toEqual({ status: 'upgraded' });
    expect(readFileSync(join(baseDir, '.git', 'hooks', 'pre-commit'), 'utf8')).toContain(
      'waymark:pre-commit:v1',
    );
  });

  test('refuses to overwrite a foreign pre-commit hook', () => {
    mkdirSync(join(baseDir, '.git', 'hooks'), { recursive: true });
    const hookPath = join(baseDir, '.git', 'hooks', 'pre-commit');
    writeFileSync(hookPath, '#!/bin/sh\necho custom hook\n');

    const result = installPreCommitHook(baseDir);

    expect(result).toEqual({ status: 'skipped-existing-differs', path: hookPath });
    expect(readFileSync(hookPath, 'utf8')).toBe('#!/bin/sh\necho custom hook\n');
  });

  test('installs into the real git dir when .git is a worktree file', () => {
    const realGitDir = join(baseDir, 'real-git-dir');
    mkdirSync(realGitDir, { recursive: true });
    writeFileSync(join(baseDir, '.git'), `gitdir: ${realGitDir}\n`);

    const result = installPreCommitHook(baseDir);

    expect(result).toEqual({ status: 'installed' });
    const hookPath = join(realGitDir, 'hooks', 'pre-commit');
    const mode = statSync(hookPath).mode & 0o777;
    expect(mode).toBe(0o755);
    expect(readFileSync(hookPath, 'utf8')).toContain('waymark:pre-commit:');
  });
});
