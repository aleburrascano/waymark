import { loadConcepts } from '../lib/concepts.js';

export interface ConceptSummary {
  path: string;
  type: string;
  title?: string;
  description?: string;
  resource?: string;
  tags?: string[];
}

export interface ListConceptsInput {
  type?: string;
  tags?: string[];
}

export function listConcepts(baseDir: string, input: ListConceptsInput = {}): ConceptSummary[] {
  return loadConcepts(baseDir)
    .filter((c) => !input.type || c.frontmatter.type === input.type)
    .filter(
      (c) =>
        !input.tags ||
        input.tags.length === 0 ||
        (c.frontmatter.tags ?? []).some((t) => input.tags!.includes(t)),
    )
    .map((c) => {
      const summary: ConceptSummary = { path: c.path, type: c.frontmatter.type };
      if (c.frontmatter.title !== undefined) summary.title = c.frontmatter.title;
      if (c.frontmatter.description !== undefined) summary.description = c.frontmatter.description;
      if (c.frontmatter.resource !== undefined) summary.resource = c.frontmatter.resource;
      if (c.frontmatter.tags !== undefined) summary.tags = c.frontmatter.tags;
      return summary;
    });
}
