import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HOOK_PATH = join(process.cwd(), 'templates/hooks/pre-commit.sh');

function initRepo(dir: string): void {
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir });
}

function writeConcept(dir: string, relPath: string, resource: string): void {
  const full = join(dir, relPath);
  mkdirSync(join(full, '..'), { recursive: true });
  writeFileSync(full, `---\ntype: API Endpoint\nresource: ${resource}\n---\nBody.\n`);
}

function stage(dir: string, relPath: string, content = 'x'): void {
  const full = join(dir, relPath);
  mkdirSync(join(full, '..'), { recursive: true });
  if (!existsSync(full)) {
    writeFileSync(full, content);
  }
  execFileSync('git', ['add', relPath], { cwd: dir });
}

function commitStaged(dir: string): void {
  execFileSync('git', ['commit', '-q', '-m', 'seed'], { cwd: dir });
}

function runHook(dir: string): { status: number; stderr: string } {
  try {
    execFileSync('bash', [HOOK_PATH], { cwd: dir, encoding: 'utf8' });
    return { status: 0, stderr: '' };
  } catch (err) {
    const e = err as { status: number; stderr: string };
    return { status: e.status, stderr: e.stderr };
  }
}

describe('pre-commit hook', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'waymark-hook-'));
    initRepo(dir);
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  test('passes when no okf/ directory exists', () => {
    stage(dir, 'src/api/playback.ts');
    expect(runHook(dir).status).toBe(0);
  });

  test('passes when nothing is staged', () => {
    mkdirSync(join(dir, 'okf'));
    expect(runHook(dir).status).toBe(0);
  });

  test('passes when a matching resource file and its concept are both staged', () => {
    writeConcept(dir, 'okf/api/playback.md', 'src/api/playback.ts');
    stage(dir, 'okf/api/playback.md');
    stage(dir, 'src/api/playback.ts');
    expect(runHook(dir).status).toBe(0);
  });

  test('blocks when a matching resource file changed without its concept', () => {
    writeConcept(dir, 'okf/api/playback.md', 'src/api/playback.ts');
    stage(dir, 'okf/api/playback.md');
    commitStaged(dir);

    stage(dir, 'src/api/playback.ts');

    const result = runHook(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'src/api/playback.ts changed but okf/api/playback.md was not updated',
    );
  });

  test('blocks using directory-prefix matching', () => {
    writeConcept(dir, 'okf/api/index-dir.md', 'src/api/');
    stage(dir, 'okf/api/index-dir.md');
    commitStaged(dir);

    stage(dir, 'src/api/other.ts');

    const result = runHook(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'src/api/ changed but okf/api/index-dir.md was not updated',
    );
  });

  test('passes when an unrelated file is staged', () => {
    writeConcept(dir, 'okf/api/playback.md', 'src/api/playback.ts');
    stage(dir, 'okf/api/playback.md');
    commitStaged(dir);

    stage(dir, 'src/unrelated.ts');
    expect(runHook(dir).status).toBe(0);
  });

  test('ignores index.md and log.md, never treating them as concepts', () => {
    writeConcept(dir, 'okf/index.md', 'src/api/playback.ts');
    stage(dir, 'okf/index.md');
    commitStaged(dir);

    stage(dir, 'src/api/playback.ts');
    expect(runHook(dir).status).toBe(0);
  });
});
