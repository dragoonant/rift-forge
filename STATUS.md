# Rift Forge — Status

**Updated:** 2026-12-29
**Current Milestone:** M0 In Progress (Repo, authority docs, scaffold, live Origins card research)

## Milestone Checklist
- [ ] M0: Repo, `.gitignore`, privacy hook, authority docs (`PLAN.md`, `NOTICE.md`, `docs/rights.md`, `docs/takedown.md`, `DEVIATIONS.md`), Vite/TS/Vitest/Playwright scaffold, `tools/gate.mjs`, `tools/check-look.mjs`
- [ ] M1: Live 2026 Riot Riftbound Core Rules & Origins card research, 12 validated competitive Champion Legend decks across all 6 Domains, `tools/validate-data.ts`, `tools/audit-cards.ts`, `src/data/defects.ts`
- [ ] M2: Pure deterministic 1:1 Riftbound rules engine (`src/engine/`), one-door-per-rule (`query.ts`, `resources.ts`, `combat.ts`, `effects.ts`), per-card behaviour tests, 20-game headless invariant & hidden-info leak sim, deterministic replay traces
- [ ] M3: Arcane Hextech Runesmith Arena UI (Rules 8, 21–24, 28–36, 38–42), drag-to-play & drag-to-move, mouse-hover & 380ms touch tap-and-hold in-place zoom with Keyword Glossary, Combat Forecast modal, Option A on-board targeting, Beat Planner + SVG targeting arrows + click-to-skip FX, Tutorial Dojo (8 lessons), Deck Builder, 3-Round Rift Cup Bracket, `rf-save` autosave + Continue
- [ ] M4: Web Worker AI Ladder (Easy / Normal / Hard) with tactical Rune/Showdown/Conquer/8th-point awareness and mirrored `ai-bench` verification
- [ ] M5: Bespoke painterly arcane card illustrations (Rule 41 unique per-card scenes, Rule 23 linted) + 16:9 Arcane Runestone playmat (`public/art/rift-mat.webp`) verified by `tools/check-art.mjs`
- [ ] M6: ElevenLabs multi-take SFX (`eleven_text_to_sound_v3`) + 5 escalating orchestral-arcane music tracks (`music_v2_5`) with seamless equal-power crossfade looping, wired to `sounds.html` *(not verified by ear)*
- [ ] M7: Independent read-only rules/card audit, full `tools/gate.mjs` green, real-browser Playwright E2E across 6 viewports + touch + Dojo + full 12-deck `?auto&fast` sweep
