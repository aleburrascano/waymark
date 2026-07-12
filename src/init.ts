import { upsertMcpServerEntry } from './lib/mcp-config.js';
import { installPreCommitHook } from './lib/install-hook.js';
import { installSkill } from './lib/install-skill.js';
import { upsertClaudeMdSection } from './lib/claude-md.js';

export function runInit(baseDir: string): string[] {
  const messages: string[] = [];

  const mcpResult = upsertMcpServerEntry(baseDir);
  messages.push(`.mcp.json: ${mcpResult}`);

  const hookResult = installPreCommitHook(baseDir);
  if (hookResult.status === 'no-git-repo') {
    messages.push('pre-commit hook: skipped — not a git repository (run `git init` first)');
  } else if (hookResult.status === 'skipped-existing-differs') {
    messages.push(
      `pre-commit hook: skipped — an existing hook at ${hookResult.path} differs from waymark's template; merge manually`,
    );
  } else {
    messages.push(`pre-commit hook: ${hookResult.status}`);
  }

  installSkill(baseDir, 'okf-staleness-fix');
  messages.push('skill: installed okf-staleness-fix to .claude/skills/');

  installSkill(baseDir, 'okf-bootstrap');
  messages.push('skill: installed okf-bootstrap to .claude/skills/');

  upsertClaudeMdSection(baseDir);
  messages.push('CLAUDE.md: OKF context section up to date');

  return messages;
}
