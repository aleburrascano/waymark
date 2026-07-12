import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runBootstrap } from '../src/bootstrap.js';

function initRepo(dir: string): void {
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir });
}

describe('runBootstrap', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'waymark-bootstrap-'));
    initRepo(dir);
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  test('returns pretty-printed JSON of scanned files', () => {
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src', 'index.ts'), 'export {};');
    execFileSync('git', ['add', 'src/index.ts'], { cwd: dir });
    execFileSync('git', ['commit', '-q', '-m', 'seed'], { cwd: dir });

    expect(runBootstrap(dir)).toBe(JSON.stringify(['src/index.ts'], null, 2));
  });

  test('throws a clear error outside a git repository', () => {
    const bareDir = mkdtempSync(join(tmpdir(), 'waymark-bootstrap-nogit-'));
    try {
      expect(() => runBootstrap(bareDir)).toThrow('not a git repository');
    } finally {
      rmSync(bareDir, { recursive: true, force: true });
    }
  });
});
