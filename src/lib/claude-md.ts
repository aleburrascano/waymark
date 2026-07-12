import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const START_MARKER = '<!-- waymark:okf-context:start -->';
const END_MARKER = '<!-- waymark:okf-context:end -->';

const BLOCK_BODY = `## OKF context

This repo has an \`okf/\` knowledge bundle describing domain concepts (APIs, data models, playbooks).

- Before editing a file, call \`find_concept_by_resource\` via the okf MCP server to check if a concept describes it — read it for context first.
- Use \`list_concepts(type?, tags?)\` to browse, \`read_concept(path)\` for full detail.
- If the okf MCP server is unavailable, fall back to reading \`okf/\` directly with Read/Grep — and say so explicitly in your response.
- Do not hand-edit \`verified_commit\` or \`okf/log.md\` — the \`okf-staleness-fix\` skill manages these automatically when it finalizes a fix.
- If a commit is blocked by the OKF staleness pre-commit hook, use the \`okf-staleness-fix\` skill to draft and verify the concept update before recommitting.`;

export function upsertClaudeMdSection(baseDir: string): void {
  const path = join(baseDir, 'CLAUDE.md');
  const block = `${START_MARKER}\n${BLOCK_BODY}\n${END_MARKER}`;

  if (!existsSync(path)) {
    writeFileSync(path, `${block}\n`);
    return;
  }

  const existing = readFileSync(path, 'utf8');
  const startIdx = existing.indexOf(START_MARKER);
  const endIdx = existing.indexOf(END_MARKER);

  if (startIdx !== -1 && endIdx !== -1) {
    const before = existing.slice(0, startIdx);
    const after = existing.slice(endIdx + END_MARKER.length);
    writeFileSync(path, `${before}${block}${after}`);
    return;
  }

  const separator = existing.endsWith('\n') ? '\n' : '\n\n';
  writeFileSync(path, `${existing}${separator}${block}\n`);
}
