import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readConcept } from '../../src/tools/read-concept.js';

describe('readConcept', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-read-'));
    mkdirSync(join(baseDir, 'okf', 'api'), { recursive: true });
    writeFileSync(
      join(baseDir, 'okf', 'api', 'playback.md'),
      '---\ntype: API Endpoint\ntitle: playback\n---\nFull body content.',
    );
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('returns the full concept for a matching path', () => {
    const concept = readConcept(baseDir, 'okf/api/playback.md');
    expect(concept).toEqual({
      path: 'okf/api/playback.md',
      frontmatter: { type: 'API Endpoint', title: 'playback' },
      body: 'Full body content.',
    });
  });

  test('returns null for a path with no matching concept', () => {
    expect(readConcept(baseDir, 'okf/api/missing.md')).toBeNull();
  });
});
