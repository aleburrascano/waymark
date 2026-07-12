# waymark

MCP server exposing a codebase's [OKF](https://github.com/GoogleCloudPlatform/knowledge-catalog)
knowledge bundle (`okf/`) to Claude Code — three schema-enforced query
tools instead of raw `Read`/`Grep` over hand-written docs.

## Tools

- `list_concepts(type?, tags?)` — frontmatter-only summaries. `tags` matches
  any-of the given tags.
- `read_concept(path)` — full frontmatter + body for one concept, by the
  `path` a `list_concepts` call returned.
- `find_concept_by_resource(file_path)` — reverse lookup: which concept(s)
  describe a given source file.

The server is stateless — it re-reads `okf/` from `process.cwd()` on every
call, so there's nothing to invalidate when concept files change.

## Install (per project)

Add to your repo's `.mcp.json`:

```json
{
  "mcpServers": {
    "waymark": {
      "command": "npx",
      "args": ["-y", "@aleburrascano/waymark"]
    }
  }
}
```

## Local development

```bash
npm install
npm test
npm run build && npm link   # then `waymark` runs the built CLI
```

`npm test` runs vitest against TypeScript source directly — no build step
required for the test suite.
