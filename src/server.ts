import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { listConcepts } from './tools/list-concepts.js';
import { readConcept } from './tools/read-concept.js';
import { findConceptByResource } from './tools/find-concept-by-resource.js';

export function createServer(baseDir: string): McpServer {
  const server = new McpServer({ name: 'waymark', version: '0.1.0' });

  server.registerTool(
    'list_concepts',
    {
      description:
        "List OKF concept summaries (frontmatter only) from this repo's okf/ bundle, optionally filtered by type and/or tags.",
      inputSchema: {
        type: z.string().optional().describe('Exact frontmatter type to filter by, e.g. "API Endpoint"'),
        tags: z.array(z.string()).optional().describe('Return concepts matching any of these tags'),
      },
    },
    async ({ type, tags }) => {
      const summaries = listConcepts(baseDir, { type, tags });
      return { content: [{ type: 'text' as const, text: JSON.stringify(summaries, null, 2) }] };
    },
  );

  server.registerTool(
    'read_concept',
    {
      description:
        "Read the full frontmatter and body of one OKF concept by its path (relative to the repo root, as returned by list_concepts).",
      inputSchema: {
        path: z.string().describe('Concept path, e.g. "okf/api/playback.md"'),
      },
    },
    async ({ path }) => {
      const concept = readConcept(baseDir, path);
      if (!concept) {
        return {
          content: [{ type: 'text' as const, text: `No concept found at path "${path}".` }],
          isError: true,
        };
      }
      return { content: [{ type: 'text' as const, text: JSON.stringify(concept, null, 2) }] };
    },
  );

  server.registerTool(
    'find_concept_by_resource',
    {
      description:
        'Find the OKF concept(s) whose "resource" field matches a given source file path — reverse lookup from code to the concept describing it.',
      inputSchema: {
        file_path: z.string().describe('Source file path relative to the repo root, e.g. "src/api/playback.ts"'),
      },
    },
    async ({ file_path }) => {
      const concepts = findConceptByResource(baseDir, file_path);
      return { content: [{ type: 'text' as const, text: JSON.stringify(concepts, null, 2) }] };
    },
  );

  return server;
}
