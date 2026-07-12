import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanRepoFiles } from '../../src/lib/scan-repo.js';

function initRepo(dir: string): void {
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir });
}

describe('scanRepoFiles', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'waymark-scan-'));
    initRepo(dir);
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  test('throws a clear error outside a git repository', () => {
    const bareDir = mkdtempSync(join(tmpdir(), 'waymark-scan-nogit-'));
    try {
      expect(() => scanRepoFiles(bareDir)).toThrow('not a git repository');
    } finally {
      rmSync(bareDir, { recursive: true, force: true });
    }
  });

  test('lists tracked files', () => {
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src', 'index.ts'), 'export {};');
    execFileSync('git', ['add', 'src/index.ts'], { cwd: dir });
    execFileSync('git', ['commit', '-q', '-m', 'seed'], { cwd: dir });

    expect(scanRepoFiles(dir)).toEqual(['src/index.ts']);
  });

  test('lists untracked-but-not-ignored files alongside tracked ones', () => {
    writeFileSync(join(dir, '.gitignore'), 'ignored.txt\n');
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src', 'index.ts'), 'export {};');
    execFileSync('git', ['add', 'src/index.ts', '.gitignore'], { cwd: dir });
    execFileSync('git', ['commit', '-q', '-m', 'seed'], { cwd: dir });

    writeFileSync(join(dir, 'src', 'new.ts'), 'export {};');
    writeFileSync(join(dir, 'ignored.txt'), 'should not appear');

    expect(scanRepoFiles(dir)).toEqual(['.gitignore', 'src/index.ts', 'src/new.ts']);
  });

  test('excludes okf/, node_modules/, and dist/ even if not gitignored', () => {
    mkdirSync(join(dir, 'okf'), { recursive: true });
    mkdirSync(join(dir, 'node_modules', 'pkg'), { recursive: true });
    mkdirSync(join(dir, 'dist'), { recursive: true });
    writeFileSync(join(dir, 'okf', 'concept.md'), '---\ntype: X\n---\nBody.');
    writeFileSync(join(dir, 'node_modules', 'pkg', 'index.js'), '');
    writeFileSync(join(dir, 'dist', 'bundle.js'), '');
    writeFileSync(join(dir, 'src.ts'), 'export {};');
    execFileSync('git', ['add', '-A'], { cwd: dir });

    expect(scanRepoFiles(dir)).toEqual(['src.ts']);
  });

  test('returns a sorted array', () => {
    writeFileSync(join(dir, 'b.ts'), '');
    writeFileSync(join(dir, 'a.ts'), '');
    execFileSync('git', ['add', '-A'], { cwd: dir });

    expect(scanRepoFiles(dir)).toEqual(['a.ts', 'b.ts']);
  });
});
