import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { upsertClaudeMdSection } from '../../src/lib/claude-md.js';

describe('upsertClaudeMdSection', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-claude-md-'));
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('creates CLAUDE.md when it does not exist', () => {
    upsertClaudeMdSection(baseDir);

    const content = readFileSync(join(baseDir, 'CLAUDE.md'), 'utf8');
    expect(content).toContain('<!-- waymark:okf-context:start -->');
    expect(content).toContain('## OKF context');
    expect(content).toContain('okf-staleness-fix');
  });

  test('appends the section when CLAUDE.md exists without markers', () => {
    writeFileSync(join(baseDir, 'CLAUDE.md'), '# My Project\n\nExisting notes.\n');

    upsertClaudeMdSection(baseDir);

    const content = readFileSync(join(baseDir, 'CLAUDE.md'), 'utf8');
    expect(content).toContain('# My Project');
    expect(content).toContain('Existing notes.');
    expect(content).toContain('<!-- waymark:okf-context:start -->');
  });

  test('replaces stale content between existing markers, leaving surrounding content intact', () => {
    writeFileSync(
      join(baseDir, 'CLAUDE.md'),
      [
        '# My Project',
        '',
        '<!-- waymark:okf-context:start -->',
        '## OKF context',
        '',
        'stale instructions',
        '<!-- waymark:okf-context:end -->',
        '',
        '## Other section',
      ].join('\n'),
    );

    upsertClaudeMdSection(baseDir);

    const content = readFileSync(join(baseDir, 'CLAUDE.md'), 'utf8');
    expect(content).toContain('# My Project');
    expect(content).toContain('## Other section');
    expect(content).not.toContain('stale instructions');
    expect(content).toContain('okf-staleness-fix');
  });

  test('is idempotent across repeated runs', () => {
    upsertClaudeMdSection(baseDir);
    const first = readFileSync(join(baseDir, 'CLAUDE.md'), 'utf8');

    upsertClaudeMdSection(baseDir);
    const second = readFileSync(join(baseDir, 'CLAUDE.md'), 'utf8');

    expect(second).toBe(first);
  });
});
