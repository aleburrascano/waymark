import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { upsertMcpServerEntry } from '../../src/lib/mcp-config.js';

describe('upsertMcpServerEntry', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'waymark-mcp-config-'));
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  test('creates .mcp.json when it does not exist', () => {
    const result = upsertMcpServerEntry(baseDir);

    expect(result).toBe('created');
    expect(JSON.parse(readFileSync(join(baseDir, '.mcp.json'), 'utf8'))).toEqual({
      mcpServers: { waymark: { command: 'npx', args: ['-y', '@aleburrascano/waymark'] } },
    });
  });

  test('merges into an existing .mcp.json, preserving other servers', () => {
    writeFileSync(
      join(baseDir, '.mcp.json'),
      JSON.stringify({ mcpServers: { other: { command: 'foo', args: [] } } }, null, 2),
    );

    const result = upsertMcpServerEntry(baseDir);

    expect(result).toBe('updated');
    const config = JSON.parse(readFileSync(join(baseDir, '.mcp.json'), 'utf8'));
    expect(config.mcpServers.other).toEqual({ command: 'foo', args: [] });
    expect(config.mcpServers.waymark).toEqual({ command: 'npx', args: ['-y', '@aleburrascano/waymark'] });
  });

  test('reports already-configured when the entry already matches', () => {
    upsertMcpServerEntry(baseDir);

    expect(upsertMcpServerEntry(baseDir)).toBe('already-configured');
  });

  test('overwrites a stale waymark entry', () => {
    writeFileSync(
      join(baseDir, '.mcp.json'),
      JSON.stringify({ mcpServers: { waymark: { command: 'old', args: [] } } }, null, 2),
    );

    const result = upsertMcpServerEntry(baseDir);

    expect(result).toBe('updated');
    const config = JSON.parse(readFileSync(join(baseDir, '.mcp.json'), 'utf8'));
    expect(config.mcpServers.waymark).toEqual({ command: 'npx', args: ['-y', '@aleburrascano/waymark'] });
  });
});
