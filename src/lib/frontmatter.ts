import matter from 'gray-matter';
import { readFileSync } from 'node:fs';

export interface ConceptFrontmatter {
  type: string;
  title?: string;
  description?: string;
  resource?: string;
  tags?: string[];
  verified_commit?: string;
  status?: string;
}

export interface ParsedConcept {
  frontmatter: ConceptFrontmatter;
  body: string;
}

export function parseConceptFile(absolutePath: string): ParsedConcept | null {
  let raw: string;
  try {
    raw = readFileSync(absolutePath, 'utf8');
  } catch (err) {
    console.error(`[waymark] skipping ${absolutePath}: ${(err as Error).message}`);
    return null;
  }

  let parsed: matter.GrayMatterFile<string>;
  try {
    parsed = matter(raw);
  } catch (err) {
    console.error(`[waymark] skipping ${absolutePath}: invalid frontmatter (${(err as Error).message})`);
    return null;
  }

  const data = parsed.data as Record<string, unknown>;
  if (typeof data.type !== 'string' || data.type.trim() === '') {
    console.error(`[waymark] skipping ${absolutePath}: missing required "type" field`);
    return null;
  }

  const frontmatter: ConceptFrontmatter = { type: data.type };
  if (typeof data.title === 'string') frontmatter.title = data.title;
  if (typeof data.description === 'string') frontmatter.description = data.description;
  if (typeof data.resource === 'string') frontmatter.resource = data.resource;
  if (Array.isArray(data.tags)) {
    const tags = data.tags.filter((t): t is string => typeof t === 'string');
    if (tags.length > 0) frontmatter.tags = tags;
  }
  if (typeof data.verified_commit === 'string') frontmatter.verified_commit = data.verified_commit;
  if (typeof data.status === 'string') frontmatter.status = data.status;

  return { frontmatter, body: parsed.content.trim() };
}
