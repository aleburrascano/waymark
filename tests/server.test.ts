import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from '../src/server.js';

describe('createServer', () => {
  let baseDir: string;
  let client: Client;

  beforeEach(async () => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-server-'));
    mkdirSync(join(baseDir, 'okf', 'api'), { recursive: true });
    writeFileSync(
      join(baseDir, 'okf', 'api', 'playback.md'),
      '---\ntype: API Endpoint\ntitle: playback\nresource: src/api/playback.ts\n---\nPlayback details.',
    );

    const server = createServer(baseDir);
    client = new Client({ name: 'test client', version: '1.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([client.connect(clientTransport), server.connect(serverTransport)]);
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('registers exactly the three read-path tools', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      'find_concept_by_resource',
      'list_concepts',
      'read_concept',
    ]);
  });

  test('list_concepts returns a JSON summary array', async () => {
    const result = await client.callTool({ name: 'list_concepts', arguments: {} });
    const text = (result.content as Array<{ type: string; text: string }>)[0].text;
    expect(JSON.parse(text)).toEqual([
      {
        path: 'okf/api/playback.md',
        type: 'API Endpoint',
        title: 'playback',
        resource: 'src/api/playback.ts',
      },
    ]);
  });

  test('read_concept returns the full concept for a valid path', async () => {
    const result = await client.callTool({ name: 'read_concept', arguments: { path: 'okf/api/playback.md' } });
    const text = (result.content as Array<{ type: string; text: string }>)[0].text;
    expect(JSON.parse(text).body).toBe('Playback details.');
  });

  test('read_concept reports isError for an unknown path', async () => {
    const result = await client.callTool({ name: 'read_concept', arguments: { path: 'okf/missing.md' } });
    expect(result.isError).toBe(true);
  });

  test('find_concept_by_resource reverse-looks-up a source file', async () => {
    const result = await client.callTool({
      name: 'find_concept_by_resource',
      arguments: { file_path: 'src/api/playback.ts' },
    });
    const text = (result.content as Array<{ type: string; text: string }>)[0].text;
    expect(JSON.parse(text)).toHaveLength(1);
  });
});
