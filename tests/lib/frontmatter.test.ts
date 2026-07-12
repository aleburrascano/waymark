import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseConceptFile } from '../../src/lib/frontmatter.js';

describe('parseConceptFile', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'waymark-frontmatter-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  test('parses valid frontmatter and body', () => {
    const file = join(dir, 'concept.md');
    writeFileSync(
      file,
      [
        '---',
        'type: API Endpoint',
        'title: playback_endpoints',
        'description: Start/stop playback control for a track.',
        'resource: src/api/playback.ts',
        'tags: [music, api, playback]',
        'verified_commit: a3f2c1e',
        '---',
        '',
        '# Playback endpoints',
        '',
        'Body content here.',
      ].join('\n'),
    );

    const result = parseConceptFile(file);

    expect(result).toEqual({
      frontmatter: {
        type: 'API Endpoint',
        title: 'playback_endpoints',
        description: 'Start/stop playback control for a track.',
        resource: 'src/api/playback.ts',
        tags: ['music', 'api', 'playback'],
        verified_commit: 'a3f2c1e',
      },
      body: '# Playback endpoints\n\nBody content here.',
    });
  });

  test('returns null and warns on missing type field', () => {
    const file = join(dir, 'no-type.md');
    writeFileSync(file, '---\ntitle: Untyped\n---\nBody.');
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(parseConceptFile(file)).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  test('returns null and warns on invalid YAML frontmatter', () => {
    const file = join(dir, 'broken.md');
    writeFileSync(file, '---\ntype: [unterminated\n---\nBody.');
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(parseConceptFile(file)).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  test('returns null for a nonexistent file, without throwing', () => {
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(parseConceptFile(join(dir, 'missing.md'))).toBeNull();
    warn.mockRestore();
  });

  test('drops non-string tags entries and non-string optional fields', () => {
    const file = join(dir, 'messy.md');
    writeFileSync(
      file,
      '---\ntype: Playbook\ntags: [valid, 42, null]\ndescription: 7\n---\nBody.',
    );

    const result = parseConceptFile(file);

    expect(result?.frontmatter).toEqual({
      type: 'Playbook',
      tags: ['valid'],
    });
  });
});
