import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findConceptByResource } from '../../src/tools/find-concept-by-resource.js';

function writeConcept(path: string, frontmatter: string): void {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, `---\n${frontmatter}\n---\nBody.`);
}

describe('findConceptByResource', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-find-'));
    writeConcept(
      join(baseDir, 'okf', 'api', 'playback.md'),
      'type: API Endpoint\ntitle: playback\nresource: src/api/playback.ts',
    );
    writeConcept(
      join(baseDir, 'okf', 'api', 'index-dir.md'),
      'type: API Endpoint\ntitle: api-overview\nresource: src/api/',
    );
    writeConcept(join(baseDir, 'okf', 'playbooks', 'no-resource.md'), 'type: Playbook\ntitle: onboarding');
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('finds a concept with an exact resource match', () => {
    const concepts = findConceptByResource(baseDir, 'src/api/playback.ts');
    expect(concepts.map((c) => c.frontmatter.title).sort()).toEqual(['api-overview', 'playback']);
  });

  test('finds only the directory-prefix concept for a sibling file', () => {
    const concepts = findConceptByResource(baseDir, 'src/api/other.ts');
    expect(concepts.map((c) => c.frontmatter.title)).toEqual(['api-overview']);
  });

  test('returns [] when nothing matches', () => {
    expect(findConceptByResource(baseDir, 'src/unrelated.ts')).toEqual([]);
  });

  test('ignores concepts with no resource field', () => {
    const concepts = findConceptByResource(baseDir, 'src/api/playback.ts');
    expect(concepts.some((c) => c.frontmatter.title === 'onboarding')).toBe(false);
  });
});
