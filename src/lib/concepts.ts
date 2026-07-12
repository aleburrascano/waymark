import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parseConceptFile, type ConceptFrontmatter } from './frontmatter.js';

export interface Concept {
  path: string;
  frontmatter: ConceptFrontmatter;
  body: string;
}

const RESERVED_FILENAMES = new Set(['index.md', 'log.md']);

function toPosixPath(p: string): string {
  return sep === '/' ? p : p.split(sep).join('/');
}

export function loadConcepts(baseDir: string): Concept[] {
  const okfDir = join(baseDir, 'okf');
  const concepts: Concept[] = [];

  walk(okfDir);
  return concepts;

  function walk(dir: string): void {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const absolutePath = join(dir, entry.name);

      if (entry.isDirectory()) {
        walk(absolutePath);
        continue;
      }

      if (!entry.isFile() || !entry.name.endsWith('.md') || RESERVED_FILENAMES.has(entry.name)) {
        continue;
      }

      const parsed = parseConceptFile(absolutePath);
      if (!parsed) continue;

      concepts.push({
        path: toPosixPath(relative(baseDir, absolutePath)),
        frontmatter: parsed.frontmatter,
        body: parsed.body,
      });
    }
  }
}
