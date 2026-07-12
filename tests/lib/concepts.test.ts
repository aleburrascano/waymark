import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConcepts } from '../../src/lib/concepts.js';

function writeConcept(path: string, frontmatter: string, body = 'Body.'): void {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, `---\n${frontmatter}\n---\n${body}`);
}

describe('loadConcepts', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-concepts-'));
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('returns [] when okf/ does not exist', () => {
    expect(loadConcepts(baseDir)).toEqual([]);
  });

  test('finds concept files across nested directories', () => {
    writeConcept(join(baseDir, 'okf', 'api', 'playback.md'), 'type: API Endpoint\ntitle: playback');
    writeConcept(join(baseDir, 'okf', 'data', 'users.md'), 'type: Data Model\ntitle: users');

    const concepts = loadConcepts(baseDir);

    expect(concepts).toHaveLength(2);
    expect(concepts.map((c) => c.path).sort()).toEqual(['okf/api/playback.md', 'okf/data/users.md']);
  });

  test('excludes index.md and log.md at any depth', () => {
    writeConcept(join(baseDir, 'okf', 'index.md'), 'type: Index');
    writeConcept(join(baseDir, 'okf', 'log.md'), 'type: Log');
    writeConcept(join(baseDir, 'okf', 'api', 'index.md'), 'type: Index');
    writeConcept(join(baseDir, 'okf', 'api', 'playback.md'), 'type: API Endpoint');

    const concepts = loadConcepts(baseDir);

    expect(concepts.map((c) => c.path)).toEqual(['okf/api/playback.md']);
  });

  test('ignores non-markdown files', () => {
    mkdirSync(join(baseDir, 'okf'), { recursive: true });
    writeFileSync(join(baseDir, 'okf', 'notes.txt'), 'not a concept');
    writeConcept(join(baseDir, 'okf', 'real.md'), 'type: Playbook');

    expect(loadConcepts(baseDir).map((c) => c.path)).toEqual(['okf/real.md']);
  });

  test('skips unparseable concept files without throwing', () => {
    writeConcept(join(baseDir, 'okf', 'good.md'), 'type: Playbook');
    writeConcept(join(baseDir, 'okf', 'bad.md'), 'title: Untyped');

    expect(loadConcepts(baseDir).map((c) => c.path)).toEqual(['okf/good.md']);
  });
});
