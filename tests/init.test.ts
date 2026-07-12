import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInit } from '../src/init.js';

describe('runInit', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-init-'));
    execFileSync('git', ['init', '-q'], { cwd: baseDir });
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('creates .mcp.json, the pre-commit hook, both skills, and the CLAUDE.md section', () => {
    const messages = runInit(baseDir);

    expect(JSON.parse(readFileSync(join(baseDir, '.mcp.json'), 'utf8'))).toEqual({
      mcpServers: { waymark: { command: 'npx', args: ['-y', '@aleburrascano/waymark'] } },
    });
    expect(existsSync(join(baseDir, '.git', 'hooks', 'pre-commit'))).toBe(true);
    expect(existsSync(join(baseDir, '.claude', 'skills', 'okf-staleness-fix', 'SKILL.md'))).toBe(true);
    expect(existsSync(join(baseDir, '.claude', 'skills', 'okf-bootstrap', 'SKILL.md'))).toBe(true);
    expect(readFileSync(join(baseDir, 'CLAUDE.md'), 'utf8')).toContain('## OKF context');
    expect(messages).toEqual([
      '.mcp.json: created',
      'pre-commit hook: installed',
      'skill: installed okf-staleness-fix to .claude/skills/',
      'skill: installed okf-bootstrap to .claude/skills/',
      'CLAUDE.md: OKF context section up to date',
    ]);
  });

  test('is idempotent on a second run', () => {
    runInit(baseDir);
    const messages = runInit(baseDir);

    expect(messages).toEqual([
      '.mcp.json: already-configured',
      'pre-commit hook: already-installed',
      'skill: installed okf-staleness-fix to .claude/skills/',
      'skill: installed okf-bootstrap to .claude/skills/',
      'CLAUDE.md: OKF context section up to date',
    ]);
  });

  test('reports a clear message when run outside a git repository', () => {
    const bareDir = mkdtempSync(join(tmpdir(), 'waymark-init-nogit-'));
    try {
      const messages = runInit(bareDir);
      expect(messages).toContain('pre-commit hook: skipped — not a git repository (run `git init` first)');
    } finally {
      rmSync(bareDir, { recursive: true, force: true });
    }
  });
});
