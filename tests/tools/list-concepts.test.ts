import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listConcepts } from '../../src/tools/list-concepts.js';

function writeConcept(path: string, frontmatter: string): void {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, `---\n${frontmatter}\n---\nBody.`);
}

describe('listConcepts', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-list-'));
    writeConcept(
      join(baseDir, 'okf', 'api', 'playback.md'),
      'type: API Endpoint\ntitle: playback\ntags: [music, api]\nresource: src/api/playback.ts',
    );
    writeConcept(
      join(baseDir, 'okf', 'data', 'users.md'),
      'type: Data Model\ntitle: users\ntags: [users, data]',
    );
    writeConcept(
      join(baseDir, 'okf', 'playbooks', 'incident.md'),
      'type: Playbook\ntitle: incident-response\ntags: [ops]',
    );
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('returns summaries for every concept with no filters', () => {
    const summaries = listConcepts(baseDir);
    expect(summaries).toHaveLength(3);
    expect(summaries.map((s) => s.title).sort()).toEqual(['incident-response', 'playback', 'users']);
  });

  test('filters by exact type', () => {
    const summaries = listConcepts(baseDir, { type: 'Data Model' });
    expect(summaries.map((s) => s.title)).toEqual(['users']);
  });

  test('filters by any-of tags', () => {
    const summaries = listConcepts(baseDir, { tags: ['music', 'ops'] });
    expect(summaries.map((s) => s.title).sort()).toEqual(['incident-response', 'playback']);
  });

  test('combines type and tags filters', () => {
    const summaries = listConcepts(baseDir, { type: 'API Endpoint', tags: ['api'] });
    expect(summaries.map((s) => s.title)).toEqual(['playback']);
  });

  test('summary omits body and includes resource when present', () => {
    const [summary] = listConcepts(baseDir, { type: 'API Endpoint' });
    expect(summary).toEqual({
      path: 'okf/api/playback.md',
      type: 'API Endpoint',
      title: 'playback',
      tags: ['music', 'api'],
      resource: 'src/api/playback.ts',
    });
    expect(summary).not.toHaveProperty('body');
  });
});
