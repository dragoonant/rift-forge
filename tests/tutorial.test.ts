import { describe, expect, it } from 'vitest';
import { apply, legalActions } from '../src/engine/index.ts';
import { TUTORIAL_LESSONS } from '../src/tutorial/lessons.ts';

describe('Tutorial Dojo Curated Scenarios (Rule 38)', () => {
  it('contains 8 lessons starting with visual primer + 7 deterministic real-engine scenarios', () => {
    expect(TUTORIAL_LESSONS.length).toBe(8);
    expect(TUTORIAL_LESSONS[0].kind).toBe('primer');

    for (const lesson of TUTORIAL_LESSONS.slice(1)) {
      expect(lesson.kind).toBe('scenario');
      expect(lesson.buildState).toBeDefined();
      expect(lesson.steps && lesson.steps.length).toBeGreaterThan(0);

      let state = lesson.buildState!();
      const step = lesson.steps![0];
      const allowed = legalActions(state).filter((a) => step.allow(a, state));
      expect(allowed.length, `${lesson.id} should have >=1 allowed opening action`).toBeGreaterThan(0);

      // Verify applying an allowed move keeps valid state without throwing
      state = apply(state, allowed[0]);
      expect(state.players[0].runes.length + state.players[0].runeDeck.length).toBe(12);
    }
  });
});
