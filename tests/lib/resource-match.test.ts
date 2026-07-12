import { describe, expect, test } from 'vitest';
import { matchesResource } from '../../src/lib/resource-match.js';

describe('matchesResource', () => {
  test('exact path match', () => {
    expect(matchesResource('src/api/playback.ts', 'src/api/playback.ts')).toBe(true);
  });

  test('exact path mismatch', () => {
    expect(matchesResource('src/api/playback.ts', 'src/api/other.ts')).toBe(false);
  });

  test('directory prefix match when resource ends in /', () => {
    expect(matchesResource('src/api/', 'src/api/playback.ts')).toBe(true);
    expect(matchesResource('src/api/', 'src/api/nested/deep.ts')).toBe(true);
  });

  test('directory prefix does not falsely match a sibling directory with a shared prefix', () => {
    expect(matchesResource('src/api/', 'src/apiary/foo.ts')).toBe(false);
  });

  test('directory prefix does not match the directory path itself without a trailing file', () => {
    expect(matchesResource('src/api/', 'src/api')).toBe(false);
  });

  test('non-directory resource never prefix-matches', () => {
    expect(matchesResource('src/api/playback.ts', 'src/api/playback.ts.bak')).toBe(false);
  });
});
