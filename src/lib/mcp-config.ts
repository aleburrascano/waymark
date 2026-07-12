import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

interface McpServerEntry {
  command: string;
  args: string[];
}

interface McpConfig {
  mcpServers?: Record<string, McpServerEntry>;
  [key: string]: unknown;
}

const WAYMARK_ENTRY: McpServerEntry = { command: 'npx', args: ['-y', '@aleburrascano/waymark'] };

export type UpsertMcpResult = 'created' | 'updated' | 'already-configured';

export function upsertMcpServerEntry(baseDir: string): UpsertMcpResult {
  const path = join(baseDir, '.mcp.json');
  const existedBefore = existsSync(path);

  const config: McpConfig = existedBefore ? JSON.parse(readFileSync(path, 'utf8')) : {};
  if (!config.mcpServers) {
    config.mcpServers = {};
  }

  const current = config.mcpServers.waymark;
  if (current && JSON.stringify(current) === JSON.stringify(WAYMARK_ENTRY)) {
    return 'already-configured';
  }

  config.mcpServers.waymark = WAYMARK_ENTRY;
  writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`);
  return existedBefore ? 'updated' : 'created';
}
