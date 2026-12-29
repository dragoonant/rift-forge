import { describe, expect, it } from 'vitest';
import pkg from '../package.json' with { type: 'json' };
import { RELEASE } from '../src/release.ts';

describe('Release metadata (Rule 42)', () => {
  it('matches package.json version and has a concise title', () => {
    expect(RELEASE.version).toBe(pkg.version);
    expect(RELEASE.title.trim().length).toBeGreaterThanOrEqual(4);
    expect(RELEASE.title.trim().split(/\s+/).length).toBeLessThanOrEqual(6);
  });
});
