import { loadConcepts, type Concept } from '../lib/concepts.js';

export function readConcept(baseDir: string, path: string): Concept | null {
  return loadConcepts(baseDir).find((c) => c.path === path) ?? null;
}
