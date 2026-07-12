import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installSkill } from '../../src/lib/install-skill.js';

describe('installSkill', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-install-skill-'));
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('copies the okf-staleness-fix template into .claude/skills/', () => {
    installSkill(baseDir, 'okf-staleness-fix');

    const content = readFileSync(
      join(baseDir, '.claude', 'skills', 'okf-staleness-fix', 'SKILL.md'),
      'utf8',
    );
    expect(content).toContain('name: okf-staleness-fix');
    expect(content).toContain('Use when a git commit is blocked');
  });

  test('copies the okf-bootstrap template into .claude/skills/', () => {
    installSkill(baseDir, 'okf-bootstrap');

    const content = readFileSync(
      join(baseDir, '.claude', 'skills', 'okf-bootstrap', 'SKILL.md'),
      'utf8',
    );
    expect(content).toContain('name: okf-bootstrap');
    expect(content).toContain('Use when the user asks to bootstrap');
  });

  test('overwrites a stale existing copy on re-run', () => {
    const destDir = join(baseDir, '.claude', 'skills', 'okf-staleness-fix');
    mkdirSync(destDir, { recursive: true });
    writeFileSync(join(destDir, 'SKILL.md'), 'stale content');

    installSkill(baseDir, 'okf-staleness-fix');

    expect(readFileSync(join(destDir, 'SKILL.md'), 'utf8')).toContain('name: okf-staleness-fix');
  });
});
