import { describe, expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import { templatesDir } from '../../src/lib/templates-dir.js';

describe('templatesDir', () => {
  test('resolves to the repo-root templates/ directory', () => {
    expect(existsSync(templatesDir())).toBe(true);
  });
});
