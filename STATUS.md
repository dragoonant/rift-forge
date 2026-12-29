# Rift Forge — Status

**Updated:** 2026-12-29
**Release:** `v0.1.0 · Origins 1:1 Launch`
**Current Milestone:** M0–M7 Complete — Ready for Owner Play-Test & Audio Review

## Milestone Checklist
- [x] **M0:** Repo, `.gitignore`, pre-commit privacy hook, authority docs (`PLAN.md`, `CLAUDE.md`, `NOTICE.md`, `docs/rights.md`, `docs/takedown.md`, `DEVIATIONS.md`), Vite/TS/Vitest/Playwright scaffold, `tools/gate.mjs`, `tools/check-look.mjs`
- [x] **M1:** Live 2026 Riot Riftbound Core Rules (`2026-10-09`) & Origins card research, **217 Origins cards + 2 tokens = 219 cards**, **12 validated competitive Champion Legend decks** across all 6 Domains, `tools/validate-data.ts` (PASS), `tools/audit-cards.ts` (217/217 verified 1:1, 0 defects), `src/data/defects.ts` (empty)
- [x] **M2:** Pure deterministic 1:1 Riftbound rules engine (`src/engine/`), one-door-per-rule (`query.ts`, `resources.ts`, `combat.ts`, `effects.ts`), per-card behaviour tests, 20-game headless invariant & hidden-info leak sim (20/20 decisive, 0 capped, 0 leaks), deterministic replay traces
- [x] **M3:** Arcane Hextech Runesmith Arena UI (Rules 8, 21–24, 28–36, 38–42), drag-to-play & drag-to-move, mouse-hover & 380ms touch tap-and-hold in-place zoom with Keyword Glossary, Combat Forecast modal, Option A on-board targeting, Beat Planner + SVG targeting arrows + click-to-skip FX, Tutorial Dojo (8 lessons), Deck Builder, 3-Round Rift Cup Bracket, `rf-save` autosave + Continue
- [x] **M4:** Web Worker AI Ladder (Easy / Normal / Hard) with tactical Rune/Showdown/Conquer/8th-point awareness — mirrored `ai-bench`: Normal vs Random **11W–1L (91.7%)**, Hard vs Easy **12W–0L (100.0%)**, Hard vs Normal **9W–3L (75.0%)**, 0 capped
- [x] **M5:** **220/220 bespoke painterly WebP artworks** (all **219 cards** — 99 via Nano Banana 3×3 sheets + 120 via local FLUX.2 klein including character-accurate hero renders for all 12 Champion Legends — plus 16:9 Arcane Runestone playmat `public/art/rift-mat.webp`), Rule 23 & Rule 41 linted (`lint-prompts.mjs` PASS), verified by `tools/check-art.mjs`
- [x] **M6:** ElevenLabs multi-take SFX (`30` clips at `-18 LUFS` mono) + `5` orchestral-arcane music tracks (`title`, `battle`, `tense`, `victory`, `defeat` at `-16 LUFS` stereo) with seamless equal-power crossfade looping, wired to `sounds.html` *(generated & loudness-levelled; **not verified by ear**)*
- [x] **M7:** Independent read-only rules/card audit completed (all verified P0/P1/P2/P3 discrepancies fixed & locked with regression tests), **30/30 Vitest PASS**, **9/9 `tools/gate.mjs` PASS**, **10/10 Playwright real-browser E2E PASS** across 6 viewports + Dojo + 12-Champion-Legend `?auto&fast` sweep + visual screenshot review

## Unverified / Owner-Check Items
- **Audio (`public/audio/`):** Generated via ElevenLabs and FFmpeg loudness-levelled, wired cleanly to `sounds.html` — **not verified by ear**.
- **Human play feel:** Automated tests, AI ladder, and Playwright E2E screenshots are green — **not play-verified by the owner**.
