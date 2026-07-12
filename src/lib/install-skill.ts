import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { templatesDir } from './templates-dir.js';

export function installSkill(baseDir: string): void {
  const src = join(templatesDir(), 'skills', 'okf-staleness-fix');
  const dest = join(baseDir, '.claude', 'skills', 'okf-staleness-fix');
  cpSync(src, dest, { recursive: true, force: true });
}
