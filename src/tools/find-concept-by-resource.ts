import { loadConcepts, type Concept } from '../lib/concepts.js';
import { matchesResource } from '../lib/resource-match.js';

export function findConceptByResource(baseDir: string, filePath: string): Concept[] {
  return loadConcepts(baseDir).filter(
    (c) => c.frontmatter.resource !== undefined && matchesResource(c.frontmatter.resource, filePath),
  );
}
