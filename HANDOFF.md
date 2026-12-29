# Rift Forge — Morning Handoff Summary

**Release:** `v0.1.0 · Origins 1:1 Launch`
**Credit:** `evilgouki` (unofficial, non-commercial fan project; zero official Riot Games or UVS Games art, logos, or audio)

## What Was Built (1:1 Digital Riftbound: Origins)
- **Complete 1:1 Official Core Rules (`2026-10-09`):** Champion Legend + Chosen Champion in Champion Zone, 40-card Main Deck (39 + Chosen Champion, max 3/name, max 3 matching Signatures), 12-card Basic Rune Deck, 3 distinct Battlefields (2 active in 1v1 Duel), 4-card opening hand + Mulligan, Player 2 Turn 1 3-Rune channel bonus, Awaken → Beginning (Temporary kills + Cleanup before Hold) → Channel → Draw (Burn Out recycles Trash + opponent gains 1 pt) → Main → Ending (heal all units, expire turn effects & Stunned, empty Rune Pools), Basic Runes exhaust for `[1]` Energy and Recycle (even while exhausted) for `[C]` Domain Power, multi-domain Signature Power flexibility, Standard Move (single & simultaneous group), Combat & Non-Combat Showdowns, LIFO Chain with Reaction windows, lethal-before-next Tank/Backline Combat Damage assignment, Combat Cleanup (Deathknells drain before Conquer, heal all units, recall Attackers if Defenders remain), Conquer & Hold with the official 8th/Final Point Rule (`473.1.b`), face-down Hidden ambush cards, and all 14 core keywords.
- **12 Competitive Origins Champion Legend Decks & 219 Cards:** All 12 core Origins Legends (`Kai'Sa`, `Volibear`, `Jinx`, `Darius`, `Ahri`, `Lee Sin`, `Yasuo`, `Leona`, `Teemo`, `Viktor`, `Miss Fortune`, `Sett`), **217 official Origins cards + 2 tokens (`Recruit`, `Sprite`) = 219 cards**, audited 1:1 against official card stats (`0` defects).
- **Arcane Hextech Runesmith Arena UI:** Carved cobalt-obsidian Runeterra stone playmat with twin glowing cyan/gold octagonal Battlefield sanctums, `Philosopher` + `Plus Jakarta Sans` typography, drag-to-play & drag-to-move (never click-to-play), hover & 380ms touch-hold in-place card zoom with Keyword Glossary, live Combat Forecast modal, Option A on-board target highlights, Beat Planner + SVG targeting arrows + click-to-skip FX, 8-lesson Tutorial Dojo (Card Anatomy + Board Tour + 7 deterministic real-engine scenarios), Deck Builder, 3-Round Rift Cup Bracket, and `rf-save` autosave + Continue across reload.
- **Web Worker AI Ladder (`Easy` / `Normal` / `Hard`):** Non-blocking Worker AI with mirrored benchmark results:
  - `Normal vs Random`: **11W–1L (91.7%)**, 0 capped
  - `Hard vs Easy`: **12W–0L (100.0%)**, 0 capped
  - `Hard vs Normal`: **9W–3L (75.0%)**, 0 capped
- **100% Original Art (`220/220` WebPs):** All 219 bespoke painterly card illustrations (including character-accurate hero renders for all 12 Champion Legends) plus the custom 16:9 Arcane Runestone playmat (`public/art/rift-mat.webp`).
- **100% Original Audio (`35` MP3s):** 30 multi-take SFX (`-18 LUFS` mono) + 5 escalating orchestral-arcane music tracks (`-16 LUFS` stereo) auditionable in `sounds.html`.

## Verification Snapshot
- `node tools/gate.mjs`: **9/9 PASS** (`typecheck`, `unit+card-tests` 30/30, `validate-data`, `audit-cards` 217/217, `sim-invariants` 20/20 decisive / 0 capped / 0 hidden-info leaks, `check-look`, `check-art` 220/220 WebPs, `lint-prompts` 219/219, `build`)
- `npx playwright test`: **10/10 PASS** across 6 viewports (`3440×1440`, `1920×1080`, `1280×720`, `1024×768`, `390×844`, `844×390`), Tutorial Dojo, autosave reload, and all 12 Champion Legend decks in `?auto&fast`
- **Independent Read-Only Rules & Card Audit:** All verified P0, P1, P2, and P3 discrepancies fixed in `src/engine/` and locked by 11 dedicated regression tests in `tests/rules.test.ts` (Legion self-count, Chain resume after Reaction `pendingChoice`, Temporary Battlefield cleanup before Hold, Cleanup Step 2 `combatRole` sync, Combat Deathknell drain before Conquer, dual-domain Signature Power, Non-Combat Showdown heal gate, Hidden targeting leak, Deflect checks, Fox-Fire, Volibear split damage, MF Captain ready-anything, Tideturner Vilemaw/move triggers, Jinx Rebel batched discard, Forge of the Future dual-trash, Kai'Sa Evolutionary, Dreaming Tree, Back to Back, Solari Shrine, Volibear Imposing, Darius Trifarian, Spirit's Refuge + Fiora).

## How to Run Locally
```powershell
npm.cmd run dev          # Play at http://localhost:5173 (Sound Room at /sounds.html)
node tools/gate.mjs      # Full 9-check verification gate
npx.cmd playwright test  # Full 10-test real-browser E2E suite
```

## Owner Review Needed
1. **Listen to `sounds.html`** — All 30 SFX + 5 music tracks were generated via ElevenLabs and loudness-levelled, and are **not yet verified by ear**.
2. **Play a live match** — The rules engine, AI ladder, and Playwright E2E screenshots are verified, and live human game feel is **not yet play-verified by the owner**.
