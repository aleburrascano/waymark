import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { templatesDir } from './templates-dir.js';

export function installSkill(baseDir: string, skillName: string): void {
  const src = join(templatesDir(), 'skills', skillName);
  const dest = join(baseDir, '.claude', 'skills', skillName);
  cpSync(src, dest, { recursive: true, force: true });
}
