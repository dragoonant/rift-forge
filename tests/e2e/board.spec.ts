import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const OUT = path.resolve('e2e-out');
fs.mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { name: 'ultrawide', width: 3440, height: 1440, touch: false },
  { name: 'fhd', width: 1920, height: 1080, touch: false },
  { name: 'hd', width: 1280, height: 720, touch: false },
  { name: 'tablet', width: 1024, height: 768, touch: false },
  { name: 'fold-landscape', width: 884, height: 680, touch: true },
  { name: 'fold-inner', width: 768, height: 884, touch: true },
  { name: 'duo-single', width: 540, height: 720, touch: true },
  { name: 'phone-portrait', width: 390, height: 844, touch: true },
  { name: 'phone-landscape', width: 844, height: 390, touch: true },
];

async function passCoinFlip(page: import('@playwright/test').Page, touch = false) {
  const coinModal = page.getByTestId('coin-flip-modal');
  if (await coinModal.isVisible({ timeout: 2500 }).catch(() => false)) {
    if (touch) await coinModal.tap();
    else await coinModal.click();
    const goFirst = page.getByTestId('coin-go-first');
    if (await goFirst.isVisible({ timeout: 1200 }).catch(() => false)) {
      if (touch) await goFirst.tap();
      else await goFirst.click();
    } else {
      await coinModal.click().catch(() => {});
    }
  }
}

test.describe('Rule 28 & 36 — Full-Window Board Geometry Across 6 Viewports', () => {
  for (const vp of VIEWPORTS) {
    test(`zero overflow & key arena elements visible at ${vp.name} (${vp.width}x${vp.height})`, async ({ browser }) => {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: vp.touch,
        isMobile: vp.touch,
      });
      const page = await ctx.newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(String(e)));

      await page.goto('/');
      // Rule 42 release badge fits above fold without clipping
      const badge = page.getByTestId('release-version-badge');
      await expect(badge).toBeVisible();
      const bBox = await badge.boundingBox();
      expect(bBox).not.toBeNull();
      expect(bBox!.x + bBox!.width).toBeLessThanOrEqual(vp.width + 2);

      // Launch match using touch tap on mobile contexts (Rule 36!)
      if (vp.touch) {
        await page.getByTestId('btn-quick-duel').tap();
        await page.getByTestId('btn-start-match').tap();
      } else {
        await page.getByTestId('btn-quick-duel').click();
        await page.getByTestId('btn-start-match').click();
      }

      await passCoinFlip(page, vp.touch);
      await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
      const mullBtn = page.getByTestId('choice-confirm-btn');
      if (await mullBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        if (vp.touch) await mullBtn.tap();
        else await mullBtn.click();
      }

      // Check zero horizontal or vertical page scroll overflow
      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        scrollH: document.documentElement.scrollHeight,
        clientH: document.documentElement.clientHeight,
      }));
      expect(overflow.scrollW).toBeLessThanOrEqual(overflow.clientW + 2);
      expect(overflow.scrollH).toBeLessThanOrEqual(overflow.clientH + 2);

      // Both Battlefields, Victory Spires, and Player Hand must be visible on screen
      const bf0 = page.getByTestId('battlefield-0');
      const bf1 = page.getByTestId('battlefield-1');
      await expect(bf0).toBeVisible();
      await expect(bf1).toBeVisible();
      const box0 = await bf0.boundingBox();
      const box1 = await bf1.boundingBox();
      expect(box0 && box1).toBeTruthy();
      expect(Math.abs(box0!.width - box1!.width)).toBeLessThanOrEqual(4);
      const spire0 = page.getByTestId('victory-spire-0');
      const spire1 = page.getByTestId('victory-spire-1');
      await expect(spire0).toBeVisible();
      await expect(spire1).toBeVisible();
      // Both Victory Spires MUST fit completely inside the left rail (never clipped off the bottom!)
      const railBox = await page.locator('.rf-rail-left').boundingBox();
      const s0Box = await spire0.boundingBox();
      const s1Box = await spire1.boundingBox();
      expect(railBox && s0Box && s1Box).toBeTruthy();
      expect(s1Box!.y).toBeGreaterThanOrEqual(railBox!.y - 2);
      expect(s0Box!.y + s0Box!.height).toBeLessThanOrEqual(railBox!.y + railBox!.height + 2);
      await expect(page.getByTestId('player-hand')).toBeVisible();

      // Verify Legend/Champ left rail cards NEVER overlap Battlefield I (Fold/Duo overlap check!)
      const champBox = await page.getByTestId('champion-zone-0').boundingBox();
      if (champBox && box0) {
        expect(champBox.x + champBox.width).toBeLessThanOrEqual(box0.x + 2);
      }

      if (vp.name === 'phone-portrait' || vp.name === 'phone-landscape' || vp.name === 'fold-inner' || vp.name === 'duo-single') {
        await page.screenshot({ path: path.join(OUT, `battle-${vp.name}.png`) });
      }

      expect(errors).toEqual([]);
      await ctx.close();
    });
  }

  test('Rule 43 pointer-avoiding CardZoom & ready Champion Legend pulsation', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();
    await page.getByTestId('btn-start-match').click();
    await passCoinFlip(page, false);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();

    // Wait for our turn (dismissing any spotlight)
    for (let i = 0; i < 12; i++) {
      const sp = page.getByTestId('fx-spotlight');
      if (await sp.isVisible().catch(() => false)) await sp.click();
      if (await page.getByTestId('btn-end-turn').isEnabled().catch(() => false)) break;
      await page.waitForTimeout(350);
    }

    // Kai'Sa Legend ability is immediately ready on Turn 1 -> must pulsate & show READY badge!
    await expect(page.getByTestId('legend-ready-badge')).toBeVisible();
    await expect(page.locator('[data-testid="legend-zone-0"] .rf-legend-ability-ready')).toBeVisible();

    // Hover over Your Legend -> CardZoom must appear AWAY from cursor!
    const legBox = await page.locator('[data-testid="legend-zone-0"] .rf-card').boundingBox();
    expect(legBox).not.toBeNull();
    const lx = legBox!.x + legBox!.width / 2;
    const ly = legBox!.y + legBox!.height / 2;
    await page.mouse.move(lx, ly);
    const zoom = page.getByTestId('card-zoom');
    await expect(zoom).toBeVisible();
    const zBox1 = await zoom.boundingBox();
    expect(zBox1).not.toBeNull();
    const cursorCoversZoom1 = lx >= zBox1!.x && lx <= zBox1!.x + zBox1!.width && ly >= zBox1!.y && ly <= zBox1!.y + zBox1!.height;
    expect(cursorCoversZoom1).toBe(false);

    // Hover over a Hand card -> CardZoom must appear ABOVE/AWAY from cursor!
    const handCard = page.locator('[data-testid="player-hand"] .rf-card').first();
    const hBox = await handCard.boundingBox();
    expect(hBox).not.toBeNull();
    const hx = hBox!.x + hBox!.width / 2;
    const hy = hBox!.y + hBox!.height / 2;
    await page.mouse.move(hx, hy);
    await expect(zoom).toBeVisible();
    const zBox2 = await zoom.boundingBox();
    expect(zBox2).not.toBeNull();
    const cursorCoversZoom2 = hx >= zBox2!.x && hx <= zBox2!.x + zBox2!.width && hy >= zBox2!.y && hy <= zBox2!.y + zBox2!.height;
    expect(cursorCoversZoom2).toBe(false);
    await page.screenshot({ path: path.join(OUT, 'battle-card-zoom.png') });

    expect(errors).toEqual([]);
  });

  test('Crowded Battlefield: token stacking (x4), auto-fan + scroll chevrons, and interactive All Units modal', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    // Test at Fold inner screen (768x884) where Battlefields are compact & horizontal scrolling kicks in!
    await page.setViewportSize({ width: 768, height: 884 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();
    await page.getByTestId('btn-start-match').click();
    await passCoinFlip(page, false);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();

    // Wait for rf-save to persist, then populate Battlefield I with 4 identical Recruit tokens + 8 distinct allies + 3 foes!
    await page.waitForTimeout(400);
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      const mkUnit = (uid: string, cardId: string, seat: 0 | 1, isToken = false) => ({
        uid,
        cardId,
        owner: seat,
        controller: seat,
        location: 'bf-0',
        exhausted: false,
        damage: 0,
        buffs: 0,
        stunned: false,
        movedThisTurn: 0,
        isToken,
        tempMightTurn: 0,
        tempMightCombat: 0,
        tempKeywordsTurn: [],
        tempAssaultTurn: 0,
        tempShieldTurn: 0,
        tempShieldCombat: 0,
        combatRole: 'none',
      });
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.units = [
        // 4 identical Recruit tokens (must stack into 1 card with ×4 badge!)
        mkUnit('tok-1', 'tok-recruit', 0, true),
        mkUnit('tok-2', 'tok-recruit', 0, true),
        mkUnit('tok-3', 'tok-recruit', 0, true),
        mkUnit('tok-4', 'tok-recruit', 0, true),
        // 8 distinct friendly units (forces both auto-fan AND horizontal scroll chevrons!)
        mkUnit('my-1', 'ogn-039-298', 0),
        mkUnit('my-2', 'ogn-084-298', 0),
        mkUnit('my-3', 'ogn-096-298', 0),
        mkUnit('my-4', 'ogn-103-298', 0),
        mkUnit('my-5', 'ogn-087-298', 0),
        mkUnit('my-6', 'ogn-112a-298', 0),
        mkUnit('my-7', 'ogn-001-298', 0),
        mkUnit('my-8', 'ogn-016-298', 0),
        // 3 enemy units on the same Battlefield (activates adaptive 2-sided vertical combat layout!)
        mkUnit('foe-1', 'ogn-030-298', 1),
        mkUnit('foe-2', 'ogn-003-298', 1),
        mkUnit('foe-3', 'ogn-019-298', 1),
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    // 1. Identical Recruit tokens collapsed into a ×4 badge
    await expect(page.locator('[data-testid="bf-0-mine-row"] .rf-count-pill')).toContainText('×4');

    // 2. Scroll right chevron appears & clicking it reveals scroll left chevron
    const rightBtn = page.getByTestId('bf-0-mine-scroll-right');
    await expect(rightBtn).toBeVisible();
    await page.screenshot({ path: path.join(OUT, 'battle-crowded-bf.png') });
    await rightBtn.click();
    await page.waitForTimeout(350);
    await expect(page.getByTestId('bf-0-mine-scroll-left')).toBeVisible();

    // 3. "All (15)" expand button opens interactive full-grid Battlefield Inspector modal showing all 15 unstacked units!
    const expandBtn = page.getByTestId('bf-expand-0');
    await expect(expandBtn).toContainText('All (15)');
    await expandBtn.click();
    const modal = page.getByTestId('bf-inspector-modal');
    await expect(modal).toBeVisible();
    await expect(modal.locator('.rf-board-unit-slot')).toHaveCount(15);
    await page.screenshot({ path: path.join(OUT, 'battle-crowded-modal.png') });

    expect(errors).toEqual([]);
  });

  test('Mobile & iPhone Duo Deck Select: scrollable stage, opponent picking & pinned Lock-In', async ({ browser }) => {
    const mobileVps = [
      { name: 'duo-single', width: 540, height: 720 },
      { name: 'phone-portrait', width: 390, height: 844 },
      { name: 'phone-landscape', width: 844, height: 390 },
    ];

    for (const vp of mobileVps) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: true,
        isMobile: true,
      });
      const page = await ctx.newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(String(e)));

      await page.goto('/');
      await page.getByTestId('btn-quick-duel').tap();
      await expect(page.getByTestId('legend-roster-grid')).toBeVisible();

      // Seat switcher, Lock-In button, and Legend grid must be strictly inside the visible viewport!
      const startBtn = page.getByTestId('btn-start-match');
      const seatP0 = page.getByTestId('mobile-seat-p0');
      const seatP1 = page.getByTestId('mobile-seat-p1');
      await expect(startBtn).toBeVisible();
      await expect(seatP0).toBeVisible();
      await expect(seatP1).toBeVisible();

      const startBox = await startBtn.boundingBox();
      const seat1Box = await seatP1.boundingBox();
      expect(startBox && seat1Box).toBeTruthy();
      expect(startBox!.y).toBeGreaterThanOrEqual(0);
      expect(startBox!.y + startBox!.height).toBeLessThanOrEqual(vp.height + 2);
      expect(startBox!.x + startBox!.width).toBeLessThanOrEqual(vp.width + 2);
      expect(seat1Box!.y).toBeGreaterThanOrEqual(0);
      expect(seat1Box!.y + seat1Box!.height).toBeLessThanOrEqual(vp.height + 2);

      // Select OPPONENT seat and pick a new Legend directly from the face grid
      await seatP1.tap();
      await expect(seatP1).toHaveClass(/is-active/);
      const dariusTile = page.getByTestId('roster-tile-darius-noxian-legion');
      await dariusTile.scrollIntoViewIfNeeded();
      await dariusTile.tap();
      await expect(seatP1).toContainText('Darius');

      // Stage must genuinely scroll vertically to inspect deck dossiers while Lock-In stays pinned inside viewport!
      const scrollCheck = await page.evaluate(() => {
        const stage = document.querySelector('[data-testid="draft-stage"]') as HTMLElement | null;
        if (!stage) return { scrollable: false, moved: false };
        const scrollable = stage.scrollHeight > stage.clientHeight + 20;
        stage.scrollTop = 260;
        const moved = stage.scrollTop > 20;
        stage.scrollTop = 0;
        return { scrollable, moved };
      });
      expect(scrollCheck.scrollable).toBe(true);
      expect(scrollCheck.moved).toBe(true);

      await page.screenshot({ path: path.join(OUT, `picker-${vp.name}.png`) });

      // Lock-In must start the match cleanly
      await startBtn.tap();
      await passCoinFlip(page, true);
      await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
      expect(errors).toEqual([]);
      await ctx.close();
    }
  });

  test('Portrait <-> Landscape rotation settles immediately with zero resize oscillation', async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    const assertLayoutStable = async (selectors: string[]) => {
      await page.waitForTimeout(250);
      const drift = await page.evaluate(async (sels) => {
        const sample = () =>
          sels.map((s) => {
            const el = document.querySelector(s);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) };
          });
        const first = sample();
        let maxDelta = 0;
        for (let f = 0; f < 14; f++) {
          await new Promise((r) => requestAnimationFrame(r));
          const cur = sample();
          for (let i = 0; i < first.length; i++) {
            const a = first[i];
            const b = cur[i];
            if (!a || !b) continue;
            maxDelta = Math.max(
              maxDelta,
              Math.abs(a.w - b.w),
              Math.abs(a.h - b.h),
              Math.abs(a.x - b.x),
              Math.abs(a.y - b.y)
            );
          }
        }
        return maxDelta;
      }, selectors);
      expect(drift).toBeLessThanOrEqual(1);
    };

    // 1. Rotate live on Deck Select: 390x844 -> 844x390 -> 540x720 -> 720x540
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').tap();
    await expect(page.getByTestId('btn-start-match')).toBeVisible();

    for (const sz of [
      { width: 844, height: 390 },
      { width: 390, height: 844 },
      { width: 540, height: 720 },
      { width: 720, height: 540 },
    ]) {
      await page.setViewportSize(sz);
      await assertLayoutStable(['[data-testid="draft-stage"]', '[data-testid="btn-start-match"]', '[data-testid="legend-roster-browser"]']);
    }

    // 2. Rotate live during Battle Arena with crowded units on a Battlefield (exercises BattlefieldUnitRow ResizeObserver!)
    await page.getByTestId('btn-start-match').tap();
    await passCoinFlip(page, true);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    if (await mullBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await mullBtn.tap();
    }
    await page.waitForTimeout(350);

    // Inject crowded two-sided units on BF 0 to stress-test ResizeObserver + overflow state on rotation
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) return;
      const save = JSON.parse(raw);
      const mkUnit = (uid: string, cardId: string, seat: 0 | 1) => ({
        uid,
        cardId,
        owner: seat,
        controller: seat,
        location: 'bf-0',
        exhausted: false,
        damage: 0,
        buffs: 0,
        stunned: false,
        movedThisTurn: 0,
        isToken: false,
        tempMightTurn: 0,
        tempMightCombat: 0,
        tempKeywordsTurn: [],
        tempAssaultTurn: 0,
        tempShieldTurn: 0,
        tempShieldCombat: 0,
        combatRole: 'none',
      });
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.units = [
        mkUnit('r-my-1', 'ogn-039-298', 0),
        mkUnit('r-my-2', 'ogn-084-298', 0),
        mkUnit('r-my-3', 'ogn-096-298', 0),
        mkUnit('r-my-4', 'ogn-103-298', 0),
        mkUnit('r-my-5', 'ogn-087-298', 0),
        mkUnit('r-my-6', 'ogn-001-298', 0),
        mkUnit('r-foe-1', 'ogn-030-298', 1),
        mkUnit('r-foe-2', 'ogn-003-298', 1),
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });
    await page.reload();
    await page.getByTestId('btn-continue').tap();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    for (const sz of [
      { width: 390, height: 844 },
      { width: 844, height: 390 },
      { width: 540, height: 720 },
      { width: 720, height: 540 },
    ]) {
      await page.setViewportSize(sz);
      await assertLayoutStable([
        '[data-testid="battle-arena"]',
        '[data-testid="battlefield-0"]',
        '[data-testid="battlefield-1"]',
        '[data-testid="bf-0-mine-row"]',
        '[data-testid="player-hand"]',
      ]);
    }
    await page.screenshot({ path: path.join(OUT, 'battle-rotated-landscape.png') });
    expect(errors).toEqual([]);
    await ctx.close();
  });

  test('Defender of Tomorrow Empower button & Jayce, Hammer in Hand Awaken modal work in browser', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();

    // Pick Jayce (Defender of Tomorrow) for YOU
    await page.getByTestId('set-tab-ven').click();
    await page.getByTestId('roster-tile-jayce-tomorrow-forge').click();
    await page.getByTestId('btn-start-match').click();
    await passCoinFlip(page, false);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();

    // Wait for save, then seed 4 runes (enough to Empower Defender of Tomorrow) + exhausted Jayce, Hammer in Hand
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.players[0].hand = [];
      save.state.players[1].hand = [];
      save.state.players[1].championZone = null;
      save.state.players[0].legendEmpowered = false;
      save.state.players[0].legendExhausted = false;
      save.state.players[0].runes = [
        { uid: 'r1', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
        { uid: 'r2', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
        { uid: 'r3', cardId: 'ogn-126-298', domain: 'Body', exhausted: false },
        { uid: 'r4', cardId: 'ogn-126-298', domain: 'Body', exhausted: false },
      ];
      save.state.units = [
        {
          uid: 'jayce-u1',
          cardId: 'ven-088-166',
          owner: 0,
          controller: 0,
          location: 'base-0',
          exhausted: true,
          damage: 0,
          buffs: 0,
          stunned: false,
          movedThisTurn: 0,
          isToken: false,
          tempMightTurn: 0,
          tempMightCombat: 0,
          tempKeywordsTurn: [],
          tempAssaultTurn: 0,
          tempDeflectTurn: 0,
          tempShieldTurn: 0,
          tempShieldCombat: 0,
          combatRole: 'none',
        },
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    // 1. EMPOWER button appears on Defender of Tomorrow -> clicking it shows ★ EMP badge!
    const empBtn = page.getByTestId('legend-empower-badge');
    await expect(empBtn).toBeVisible();
    await empBtn.click();
    await expect(page.getByTestId('legend-empowered-pill-0')).toBeVisible();

    // 2. End turn -> after AI's turn, P0 Awaken Phase readies exhausted Jayce -> 3-option modal appears!
    await page.getByTestId('btn-end-turn').click();
    const choiceModal = page.getByTestId('choice-modal');
    await expect(choiceModal).toBeVisible({ timeout: 15_000 });
    await expect(choiceModal).toContainText('Jayce, Hammer in Hand');
    await expect(choiceModal).toContainText('Assault 2');
    await expect(choiceModal).toContainText('Deflect 2');
    await expect(choiceModal).toContainText('Ganking');
    await choiceModal.getByText('Deflect 2').click();
    await page.getByTestId('choice-confirm-btn').click();
    await expect(choiceModal).toBeHidden();

    expect(errors).toEqual([]);
  });

  test('Split-half purple Hidden drop zone & mobile scrolling Battlefield description ticker', async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto('/');
    await page.getByTestId('btn-quick-duel').tap();
    await page.getByTestId('btn-start-match').tap();
    await passCoinFlip(page, true);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    if (await mullBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await mullBtn.tap();
    }
    await page.waitForTimeout(400);

    // Seed controlled BF 0 with a long description + a Hidden card in hand + ready Runes
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.battlefields[0].cardId = 'rad-165-167'; // Long description: "For each player, the first time they play a unit or gear here each turn, they Predict."
      save.state.battlefields[0].controller = 0;
      save.state.battlefields[0].hiddenCards = [];
      save.state.players[0].runes = [
        { uid: 'r1', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
        { uid: 'r2', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
        { uid: 'r3', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
      ];
      save.state.players[0].hand = [
        { uid: 'hid-u1', cardId: 'ogn-097-298', owner: 0, controller: 0 }, // Blastcone Fae (Hidden unit!)
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').tap();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    // 1. Mobile Battlefield rule description is visible and auto-scrolls when overflowing!
    const rule0 = page.getByTestId('bf-rule-0');
    await expect(rule0).toBeVisible();
    await expect(rule0).toHaveAttribute('data-scrolling', 'true');

    // 2. Dragging the Hidden card reveals the 50/50 split overlay (left = deploy, right = purple hide)
    const handCard = page.locator('[data-testid="player-hand"] .rf-card').first();
    const cardBox = await handCard.boundingBox();
    const bf0Box = await page.getByTestId('battlefield-0').boundingBox();
    expect(cardBox && bf0Box).toBeTruthy();

    await page.mouse.move(cardBox!.x + cardBox!.width / 2, cardBox!.y + cardBox!.height / 2);
    await page.mouse.down();
    // Move past drag threshold onto the purple right half of Battlefield I
    const dropX = bf0Box!.x + bf0Box!.width * 0.78;
    const dropY = bf0Box!.y + bf0Box!.height * 0.55;
    await page.mouse.move(dropX, dropY, { steps: 6 });

    await expect(page.getByTestId('bf-hidden-split-0')).toBeVisible();
    await expect(page.getByTestId('bf-split-deploy-0')).toBeVisible();
    await expect(page.getByTestId('bf-split-hide-0')).toBeVisible();
    await page.screenshot({ path: path.join(OUT, 'battle-hidden-split.png') });

    // Release on purple half -> card is hidden facedown at BF 0!
    await page.mouse.up();
    await expect(page.locator('[data-testid="player-hand"] .rf-card')).toHaveCount(0);
    await expect(page.getByTestId('hidden-slot-0')).toContainText('Hidden:');

    expect(errors).toEqual([]);
    await ctx.close();
  });

  test('Legend Select portraits dynamically expand to fill center panel on Ultrawide & FHD', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    // 1. Ultrawide (3440x1440): 58 portraits should scale up >= 150px and fill the center box cleanly with zero scrollbar!
    await page.setViewportSize({ width: 3440, height: 1440 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();
    await expect(page.getByTestId('legend-roster-grid')).toBeVisible();
    await page.waitForTimeout(200);

    const uwTile = await page.getByTestId('roster-tile-kaisa-void-arcana').boundingBox();
    expect(uwTile).not.toBeNull();
    expect(uwTile!.width).toBeGreaterThanOrEqual(150);
    await page.screenshot({ path: path.join(OUT, 'picker-ultrawide.png') });

    // 2. FHD (1920x1080): 58 portraits should scale up >= 96px and fit inside the center panel!
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(200);
    const fhdTile = await page.getByTestId('roster-tile-kaisa-void-arcana').boundingBox();
    expect(fhdTile).not.toBeNull();
    expect(fhdTile!.width).toBeGreaterThanOrEqual(96);
    await page.screenshot({ path: path.join(OUT, 'picker-fhd.png') });

    expect(errors).toEqual([]);
  });

  test('Keeper of the Hammer & XP/Hunt units display live XP progress badges on board', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();
    await page.getByTestId('set-tab-unl').click();
    await page.getByTestId('roster-tile-poppy-keeper-fortress').click();
    await page.getByTestId('btn-start-match').click();
    await passCoinFlip(page, false);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();
    await page.waitForTimeout(400);

    // Verify Keeper of the Hammer starts with 0/3 XP badge visible right under YOUR LEGEND
    await expect(page.getByTestId('legend-xp-pill-0')).toBeVisible();
    await expect(page.getByTestId('legend-xp-pill-0')).toContainText('0/3 XP');

    // Seed 2 XP + Mosstomper (Hunt 2 / Level 3) on board -> verify both Legend and Unit show live XP!
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.players[0].xp = 2;
      save.state.units = [
        {
          uid: 'moss-1',
          cardId: 'unl-047-219', // Mosstomper (Hunt 2 / Level 3)
          owner: 0,
          controller: 0,
          location: 'base-0',
          exhausted: false,
          damage: 0,
          buffs: 0,
          stunned: false,
          movedThisTurn: 0,
          isToken: false,
          tempMightTurn: 0,
          tempMightCombat: 0,
          tempKeywordsTurn: [],
          tempAssaultTurn: 0,
          tempDeflectTurn: 0,
          tempShieldTurn: 0,
          tempShieldCombat: 0,
          combatRole: 'none',
        },
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    await expect(page.getByTestId('legend-xp-pill-0')).toContainText('2/3 XP');
    const unitXp = page.getByTestId('unit-xp-pill').first();
    await expect(unitXp).toBeVisible();
    await expect(unitXp).toContainText('2/3 XP');
    await page.screenshot({ path: path.join(OUT, 'battle-xp-badges.png') });

    expect(errors).toEqual([]);
  });

  test('LoR Spell Chain Overlay: leftmost #1 order, animated SVG tendrils, counter-arc & 3s click-to-skip beat', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();
    await page.getByTestId('btn-start-match').click();
    await passCoinFlip(page, false);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();
    await page.waitForTimeout(400);

    // 1. Seed a live 3-spell Chain (Hextech Ray -> Stupefy -> Defy countering Stupefy)
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      const mkUnit = (uid: string, cardId: string, seat: 0 | 1, location: string) => ({
        uid,
        cardId,
        owner: seat,
        controller: seat,
        location,
        exhausted: false,
        damage: 0,
        buffs: 0,
        stunned: false,
        movedThisTurn: 0,
        isToken: false,
        tempMightTurn: 0,
        tempMightCombat: 0,
        tempKeywordsTurn: [],
        tempAssaultTurn: 0,
        tempDeflectTurn: 0,
        tempShieldTurn: 0,
        tempShieldCombat: 0,
        combatRole: 'none',
      });
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.chainPriority = 0;
      save.state.chainPassed = [false, false];
      save.state.units = [
        mkUnit('sc-foe-1', 'ogn-030-298', 1, 'bf-0'),
        mkUnit('sc-my-1', 'ogn-039-298', 0, 'bf-1'),
      ];
      save.state.chain = [
        {
          uid: 'chain-1',
          kind: 'spell',
          controller: 0,
          sourceUid: 'src-1',
          sourceCardId: 'ogn-009-298', // Hextech Ray
          effectId: 'ogn-009-298',
          label: 'Hextech Ray',
          targetUids: ['sc-foe-1'],
          targetLocations: ['bf-0'],
          targetsDeclared: true,
        },
        {
          uid: 'chain-2',
          kind: 'spell',
          controller: 1,
          sourceUid: 'src-2',
          sourceCardId: 'ogn-095-298', // Stupefy
          effectId: 'ogn-095-298',
          label: 'Stupefy',
          targetUids: ['sc-my-1'],
          targetLocations: ['bf-1'],
          targetsDeclared: true,
        },
        {
          uid: 'chain-3',
          kind: 'spell',
          controller: 0,
          sourceUid: 'src-3',
          sourceCardId: 'ogn-045-298', // Defy
          effectId: 'ogn-045-298',
          label: 'Defy',
          targetUids: [],
          targetChainUid: 'chain-2',
          targetsDeclared: true,
        },
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    const overlay = page.getByTestId('spell-chain-overlay');
    await expect(overlay).toBeVisible();
    await expect(overlay).toHaveAttribute('data-chain-mode', 'live');

    // Leftmost orb (#1) must be Defy (top of LIFO stack), #2 Stupefy, #3 Hextech Ray
    await expect(page.getByTestId('chain-orb-0')).toHaveAttribute('aria-label', /1\..*Defy/);
    await expect(page.getByTestId('chain-orb-1')).toHaveAttribute('aria-label', /2\..*Stupefy/);
    await expect(page.getByTestId('chain-orb-2')).toHaveAttribute('aria-label', /3\..*Hextech Ray/);

    // Animated SVG tendrils rendered for all 3 spells (2 unit tendrils + 1 foreground counter-arc)
    const tendrils = page.getByTestId('spell-chain-tendrils');
    await expect(tendrils).toBeVisible();
    await expect(tendrils.locator('.rf-chain-tendril-group')).toHaveCount(2);
    const counterArcs = page.getByTestId('spell-chain-counter-arcs');
    await expect(counterArcs).toBeVisible();
    await expect(counterArcs.locator('.rf-chain-tendril-group')).toHaveCount(1);
    await page.screenshot({ path: path.join(OUT, 'battle-spell-chain.png') });

    // 2. Uncontested spell triggers 3-second click-to-skip Spell Chain Beat with tendril!
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.chain = [];
      save.state.chainPriority = null;
      save.state.players[0].hand = [{ uid: 'hr-hand-1', cardId: 'ogn-009-298', owner: 0, controller: 0 }];
      save.state.players[0].runes = [
        { uid: 'r-f1', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
        { uid: 'r-f2', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
      ];
      save.state.players[1].hand = [];
      save.state.players[1].runes = [];
      save.state.units = [
        {
          uid: 'beat-foe-1',
          cardId: 'ogn-030-298',
          owner: 1,
          controller: 1,
          location: 'bf-0',
          exhausted: false,
          damage: 0,
          buffs: 0,
          stunned: false,
          movedThisTurn: 0,
          isToken: false,
          tempMightTurn: 0,
          tempMightCombat: 0,
          tempKeywordsTurn: [],
          tempAssaultTurn: 0,
          tempDeflectTurn: 0,
          tempShieldTurn: 0,
          tempShieldCombat: 0,
          combatRole: 'none',
        },
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    // Drag Hextech Ray from hand onto the arena -> explicitly prompts to pick target even with 1 unit!
    const hrCard = page.locator('[data-testid="player-hand"] .rf-card').first();
    const hrBox = await hrCard.boundingBox();
    const bf0Box = await page.getByTestId('battlefield-0').boundingBox();
    expect(hrBox && bf0Box).toBeTruthy();

    await page.mouse.move(hrBox!.x + hrBox!.width / 2, hrBox!.y + hrBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(bf0Box!.x + bf0Box!.width / 2, bf0Box!.y + bf0Box!.height / 2, { steps: 6 });
    await page.mouse.up();

    // Explicit cast-time target pick bar appears even for a single target!
    await expect(page.getByTestId('onboard-pick-bar')).toBeVisible({ timeout: 3000 });
    await page.locator('[data-fx-anchor="unit:beat-foe-1"] .rf-card').first().click();
    await page.getByTestId('onboard-pick-confirm').click();

    // 3-second click-to-skip beat appears with Hextech Ray orb & tendril
    await expect(overlay).toBeVisible({ timeout: 3000 });
    await expect(overlay).toHaveAttribute('data-chain-mode', 'beat');
    await expect(page.getByTestId('chain-orb-0')).toHaveAttribute('aria-label', /1\..*Hextech Ray/);
    await expect(page.getByTestId('spell-chain-tendrils').locator('.rf-chain-tendril-group')).toHaveCount(1);

    // Click anywhere on skip backdrop dismisses the 3-second beat immediately!
    await page.getByTestId('chain-beat-skip-backdrop').click({ position: { x: 160, y: 160 } });
    await expect(overlay).toBeHidden();

    expect(errors).toEqual([]);
  });

  test('Flow spells in Trash light up FLOW badge, cast from Trash viewer, and move to Banishment', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();
    await page.getByTestId('set-tab-ven').click();
    await page.getByTestId('roster-tile-zed-shadow-clones').click();
    await page.getByTestId('btn-start-match').click();
    await passCoinFlip(page, false);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();
    await page.waitForTimeout(400);

    // Seed Death Mark (`ven-144-166`, Flow 1E / 2P Fury+Chaos) into P0's Trash + matching ready Runes
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.chain = [];
      save.state.players[0].hand = [];
      save.state.players[1].hand = [];
      save.state.players[0].trash = [{ uid: 'flow-dm-1', cardId: 'ven-144-166', owner: 0, controller: 0 }];
      save.state.players[0].banishment = [];
      save.state.players[0].runes = [
        { uid: 'rf1', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
        { uid: 'rc1', cardId: 'ogn-166-298', domain: 'Chaos', exhausted: false },
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    // 1. Pulsing FLOW (1) badge appears right on Your Trash pile!
    const flowBadge = page.getByTestId('trash-flow-badge');
    await expect(flowBadge).toBeVisible();
    await expect(flowBadge).toContainText('FLOW (1)');
    await flowBadge.click();

    // 2. Trash viewer opens with Cast Flow button -> clicking casts Death Mark from Trash!
    const castFlowBtn = page.getByTestId('btn-play-flow-flow-dm-1');
    await expect(castFlowBtn).toBeVisible();
    await expect(castFlowBtn).toContainText('Cast Flow (1E / 2P)');
    await castFlowBtn.click();

    // 3. Death Mark resolves (creating Shadow Clone token) and is Banished!
    await expect(page.getByTestId('pile-viewer')).toBeHidden();
    const skipBackdrop = page.getByTestId('chain-beat-skip-backdrop');
    if (await skipBackdrop.isVisible({ timeout: 1500 }).catch(() => false)) {
      await skipBackdrop.click({ position: { x: 160, y: 160 } });
    }
    await expect(flowBadge).toBeHidden();
    const banishCount = await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) return 0;
      return JSON.parse(raw).state.players[0].banishment.filter((c: { uid: string }) => c.uid === 'flow-dm-1').length;
    });
    expect(banishCount).toBe(1);

    expect(errors).toEqual([]);
  });

  test('Mobile Spell Chain: 380ms touch long-tap inspects spell card away from finger without accidental click', async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto('/');
    await page.getByTestId('btn-quick-duel').tap();
    await page.getByTestId('btn-start-match').tap();
    await passCoinFlip(page, true);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    if (await mullBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await mullBtn.tap();
    }
    await page.waitForTimeout(400);

    // 1. Seed a live 3-spell Chain where Stupefy (chain-2) is pickable as a counter target!
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      const mkUnit = (uid: string, cardId: string, seat: 0 | 1, location: string) => ({
        uid,
        cardId,
        owner: seat,
        controller: seat,
        location,
        exhausted: false,
        damage: 0,
        buffs: 0,
        stunned: false,
        movedThisTurn: 0,
        isToken: false,
        tempMightTurn: 0,
        tempMightCombat: 0,
        tempKeywordsTurn: [],
        tempAssaultTurn: 0,
        tempDeflectTurn: 0,
        tempShieldTurn: 0,
        tempShieldCombat: 0,
        combatRole: 'none',
      });
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.chainPriority = 0;
      save.state.chainPassed = [false, false];
      save.state.units = [
        mkUnit('m-foe-1', 'ogn-030-298', 1, 'bf-0'),
        mkUnit('m-my-1', 'ogn-039-298', 0, 'bf-1'),
      ];
      save.state.chain = [
        {
          uid: 'chain-1',
          kind: 'spell',
          controller: 0,
          sourceUid: 'src-1',
          sourceCardId: 'ogn-009-298', // Hextech Ray
          effectId: 'ogn-009-298',
          label: 'Hextech Ray',
          targetUids: ['m-foe-1'],
          targetLocations: ['bf-0'],
          targetsDeclared: true,
        },
        {
          uid: 'chain-2',
          kind: 'spell',
          controller: 1,
          sourceUid: 'src-2',
          sourceCardId: 'ogn-095-298', // Stupefy
          effectId: 'ogn-095-298',
          label: 'Stupefy',
          targetUids: ['m-my-1'],
          targetLocations: ['bf-1'],
          targetsDeclared: true,
        },
        {
          uid: 'chain-3',
          kind: 'spell',
          controller: 0,
          sourceUid: 'src-3',
          sourceCardId: 'ogn-045-298', // Defy
          effectId: 'ogn-045-298',
          label: 'Defy',
          targetUids: [],
          targetChainUid: 'chain-2',
          targetsDeclared: true,
        },
      ];
      save.state.pendingChoice = {
        id: 'mobile-counter-pick',
        seat: 0,
        sourceCardId: 'ogn-045-298',
        prompt: 'Choose a spell on the Chain to counter',
        min: 1,
        max: 1,
        kind: 'select_target',
        options: [
          { id: 'chain-2', label: 'Stupefy', uid: 'chain-2', cardId: 'ogn-095-298', zone: 'chain' },
        ],
      };
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').tap();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    const overlay = page.getByTestId('spell-chain-overlay');
    await expect(overlay).toBeVisible();
    await expect(overlay).toHaveAttribute('data-chain-mode', 'live');

    // Helper: dispatch touch pointerdown, wait past 380ms threshold, verify CardZoom, then release + synthetic click
    const orb1 = page.getByTestId('chain-orb-1'); // #2 Stupefy (selectable!)
    await expect(orb1).toHaveClass(/is-pickable/);
    const box1 = await orb1.boundingBox();
    expect(box1).not.toBeNull();
    const tx = box1!.x + box1!.width / 2;
    const ty = box1!.y + box1!.height / 2;

    await orb1.dispatchEvent('pointerdown', {
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      clientX: tx,
      clientY: ty,
      bubbles: true,
    });

    // Wait past 380ms long-tap threshold -> CardZoom must appear with Stupefy card & rules text!
    const zoom = page.getByTestId('card-zoom');
    await expect(zoom).toBeVisible({ timeout: 1500 });
    await expect(zoom).toContainText('Stupefy');
    await expect(zoom).toContainText('Give a unit -1 Might this turn');
    await expect(orb1).toHaveClass(/is-inspecting/);

    // Rule 43: zoomed spell card must NOT sit underneath the touch point!
    const zBox = await zoom.boundingBox();
    expect(zBox).not.toBeNull();
    const fingerInsideZoom = tx >= zBox!.x && tx <= zBox!.x + zBox!.width && ty >= zBox!.y && ty <= zBox!.y + zBox!.height;
    expect(fingerInsideZoom).toBe(false);
    await page.screenshot({ path: path.join(OUT, 'battle-mobile-chain-longtap.png') });

    // Release finger + fire synthetic click -> CardZoom closes AND pickable orb is NOT accidentally selected!
    await orb1.dispatchEvent('pointerup', {
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      clientX: tx,
      clientY: ty,
      bubbles: true,
    });
    await orb1.dispatchEvent('click', { bubbles: true, cancelable: true });
    await expect(zoom).toBeHidden();
    await expect(orb1).not.toHaveClass(/is-picked/);
    // Pending choice banner must still be active (was not submitted by long-tap)
    await expect(page.getByTestId('spell-chain-overlay')).toBeVisible();

    // 2. Beat mode: uncontested spell cast on mobile -> long-tap opens CardZoom, pauses beat bar, release keeps beat alive!
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.chain = [];
      save.state.chainPriority = null;
      save.state.players[0].hand = [{ uid: 'hr-mob-1', cardId: 'ogn-009-298', owner: 0, controller: 0 }];
      save.state.players[0].runes = [
        { uid: 'rf-m1', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
        { uid: 'rf-m2', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
      ];
      save.state.players[1].hand = [];
      save.state.players[1].runes = [];
      save.state.units = [
        {
          uid: 'beat-mob-foe',
          cardId: 'ogn-030-298',
          owner: 1,
          controller: 1,
          location: 'bf-0',
          exhausted: false,
          damage: 0,
          buffs: 0,
          stunned: false,
          movedThisTurn: 0,
          isToken: false,
          tempMightTurn: 0,
          tempMightCombat: 0,
          tempKeywordsTurn: [],
          tempAssaultTurn: 0,
          tempDeflectTurn: 0,
          tempShieldTurn: 0,
          tempShieldCombat: 0,
          combatRole: 'none',
        },
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').tap();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    // Cast Hextech Ray by dragging it onto Battlefield 0
    const hrCard = page.locator('[data-testid="player-hand"] .rf-card').first();
    const hrBox = await hrCard.boundingBox();
    const bf0Box = await page.getByTestId('battlefield-0').boundingBox();
    expect(hrBox && bf0Box).toBeTruthy();

    await page.mouse.move(hrBox!.x + hrBox!.width / 2, hrBox!.y + hrBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(bf0Box!.x + bf0Box!.width / 2, bf0Box!.y + bf0Box!.height / 2, { steps: 6 });
    await page.mouse.up();

    // Explicitly pick sole target unit & confirm cast-time targeting
    await expect(page.getByTestId('onboard-pick-bar')).toBeVisible({ timeout: 3000 });
    await page.locator('[data-fx-anchor="unit:beat-mob-foe"] .rf-card').first().tap();
    await page.getByTestId('onboard-pick-confirm').tap();

    await expect(overlay).toBeVisible({ timeout: 3000 });
    await expect(overlay).toHaveAttribute('data-chain-mode', 'beat');

    const beatOrb = page.getByTestId('chain-orb-0');
    const bBox = await beatOrb.boundingBox();
    expect(bBox).not.toBeNull();
    const bx = bBox!.x + bBox!.width / 2;
    const by = bBox!.y + bBox!.height / 2;

    await beatOrb.dispatchEvent('pointerdown', {
      pointerId: 2,
      pointerType: 'touch',
      isPrimary: true,
      clientX: bx,
      clientY: by,
      bubbles: true,
    });

    await expect(zoom).toBeVisible({ timeout: 1500 });
    await expect(zoom).toContainText('Hextech Ray');
    await expect(zoom).toContainText('Deal 3 to a unit at a battlefield.');
    await expect(overlay.locator('.rf-chain-beat-fill')).toHaveClass(/is-paused/);

    // Release + synthetic click must close zoom WITHOUT dismissing the beat immediately!
    await beatOrb.dispatchEvent('pointerup', {
      pointerId: 2,
      pointerType: 'touch',
      isPrimary: true,
      clientX: bx,
      clientY: by,
      bubbles: true,
    });
    await beatOrb.dispatchEvent('click', { bubbles: true, cancelable: true });
    await expect(zoom).toBeHidden();
    await expect(overlay).toBeVisible();

    // Short tap on backdrop still skips the beat immediately
    await page.getByTestId('chain-beat-skip-backdrop').tap({ position: { x: 40, y: 120 } });
    await expect(overlay).toBeHidden();

    expect(errors).toEqual([]);
    await ctx.close();
  });

  test('Equipment Gear cards display +Might bonus badge on CardFace and CardZoom', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();
    await page.getByTestId('btn-start-match').click();
    await passCoinFlip(page, false);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();
    await page.waitForTimeout(400);

    // Seed Sterak's Gage (+3 Might) & Long Sword (+2 Might) into hand + Base gear
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.players[0].hand = [
        { uid: 'eq-h1', cardId: 'sfd-056-221', owner: 0, controller: 0 }, // Sterak's Gage (+3)
        { uid: 'eq-h2', cardId: 'sfd-022-221', owner: 0, controller: 0 }, // Long Sword (+2)
      ];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    const badges = page.locator('[data-testid="player-hand"] [data-testid="equip-might-badge"]');
    await expect(badges).toHaveCount(2);
    await expect(badges.nth(0)).toHaveText('+3');
    await expect(badges.nth(1)).toHaveText('+2');

    // Hover Sterak's Gage -> CardZoom shows +3 badge AND "Equipped unit gets +3 Might" line
    const firstCard = page.locator('[data-testid="player-hand"] .rf-card').first();
    const box = await firstCard.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    const zoom = page.getByTestId('card-zoom');
    await expect(zoom).toBeVisible();
    await expect(zoom.getByTestId('zoom-equip-might')).toHaveText('+3');
    await expect(zoom).toContainText('Equipped unit gets +3 Might');
    await page.screenshot({ path: path.join(OUT, 'battle-equip-zoom.png') });

    expect(errors).toEqual([]);
  });

  test('Explicit Player Targeting: Weaponmaster & manual Equip never auto-attach with 1 target', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();
    await page.getByTestId('btn-start-match').click();
    await passCoinFlip(page, false);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();
    await page.waitForTimeout(400);

    // Seed 1 open Equipment (Long Sword, +2M) in Base + 1 Weaponmaster unit (`sfd-008-221`, 3E 3M) in Hand
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      save.state.turnPlayer = 0;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.chain = [];
      save.state.units = [];
      save.state.players[0].hand = [{ uid: 'wm-hand-1', cardId: 'sfd-008-221', owner: 0, controller: 0 }];
      save.state.players[0].gear = [{ uid: 'ls-gear-1', cardId: 'sfd-022-221', owner: 0, controller: 0, exhausted: false }];
      save.state.players[0].runes = [
        { uid: 'r-1', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
        { uid: 'r-2', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
        { uid: 'r-3', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
        { uid: 'r-4', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
      ];
      save.state.players[1].hand = [];
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    // 1. Drag Weaponmaster unit to Base -> Choice Modal MUST open (NOT auto-attach Long Sword!)
    const wmCard = page.locator('[data-testid="player-hand"] .rf-card').first();
    const wmBox = await wmCard.boundingBox();
    const baseBox = await page.locator('[data-drop-loc="base-0"]').boundingBox();
    expect(wmBox && baseBox).toBeTruthy();

    await page.mouse.move(wmBox!.x + wmBox!.width / 2, wmBox!.y + wmBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(baseBox!.x + baseBox!.width / 2, baseBox!.y + baseBox!.height / 2, { steps: 6 });
    await page.mouse.up();

    const modal = page.getByTestId('choice-modal');
    await expect(modal).toBeVisible({ timeout: 3000 });
    await expect(modal).toContainText('Weaponmaster');
    await expect(modal).toContainText('Long Sword (+2M • Free!)');
    await expect(page.getByTestId('choice-confirm-btn')).toHaveText('Decline / Skip');
    await page.screenshot({ path: path.join(OUT, 'battle-weaponmaster-choice.png') });

    // 2. Decline Weaponmaster -> Long Sword stays open in Base & unit stays at 3 Might!
    await page.getByTestId('choice-confirm-btn').click();
    await expect(modal).toBeHidden();
    const baseUnit = page.locator('[data-drop-loc="base-0"] .rf-board-unit-slot').first();
    await expect(baseUnit).toBeVisible();
    await expect(baseUnit.locator('.rf-might-badge')).toHaveText('3');

    // 3. Click Equip on Long Sword with ONLY 1 friendly unit -> MUST open equip-pick-bar (NOT auto-attach!)
    await page.locator('[data-drop-loc="base-0"] .rf-gear-slot button:has-text("Equip")').first().click();
    const equipBar = page.getByTestId('equip-pick-bar');
    await expect(equipBar).toBeVisible();
    await expect(equipBar).toContainText('Equip Long Sword');

    // 4. Explicitly click the sole friendly unit -> Long Sword attaches & unit Might jumps 3 -> 5!
    await baseUnit.locator('.rf-card').first().click();
    await expect(equipBar).toBeHidden();
    await expect(baseUnit.locator('.rf-might-badge')).toHaveText('5');

    expect(errors).toEqual([]);
  });

  test('AI Quick-Draw Equipment in Showdown at Full speed never deadlocks between Spotlight and Spell Chain', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.getByTestId('btn-quick-duel').click();
    await page.getByTestId('btn-start-match').click();
    await passCoinFlip(page, false);
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();
    await page.waitForTimeout(400);

    // Seed exact Showdown state from bug report at FULL speed:
    // Combat Showdown on BF I where AI's Watchful Sentry (2M) faces Player's 3M defender,
    // so AI plays Sterak's Gage (Quick-Draw, +3M, 3E 2P) to win combat while holding En Garde (1E Reaction)
    // and 5 Calm runes -> leaving 1E + En Garde in hand so kw-quick-draw enters live Chain with
    // chainPriority === 1 while "OPPONENT PLAYED — Sterak's Gage" Spotlight is queued simultaneously.
    await page.evaluate(() => {
      const raw = localStorage.getItem('rf-save');
      if (!raw) throw new Error('Missing rf-save');
      const save = JSON.parse(raw);
      localStorage.setItem('rf-prefs', JSON.stringify({ muted: true, speed: 'full' }));
      save.state.turn = 3;
      save.state.turnPlayer = 1;
      save.state.phase = 'MAIN';
      save.state.pendingChoice = null;
      save.state.chain = [];
      save.state.chainPriority = null;
      save.state.chainPasses = 0;
      save.state.pendingQueue = [];
      save.state.battlefields[0].contestedBy = 1;
      save.state.battlefields[0].controller = 0;
      save.state.showdown = {
        battlefieldIndex: 0,
        isCombat: true,
        attacker: 1,
        defender: 0,
        focus: 1,
        priority: 1,
        consecutivePasses: 0,
        damagePhase: 'none',
      };
      save.state.units = [
        {
          uid: 'ai-sentry-1',
          cardId: 'ogn-096-298', // Watchful Sentry (1M + 1 buff = 2M; +3M Sterak's = 5M beats 4M defender, while +2M En Garde = 4M trades)
          owner: 1,
          controller: 1,
          location: 'bf-0',
          exhausted: true,
          damage: 0,
          buffs: 1,
          stunned: false,
          movedThisTurn: 1,
          tempMightTurn: 0,
          tempMightCombat: 0,
          tempKeywordsTurn: [],
          tempAssaultTurn: 0,
          tempShieldTurn: 0,
          tempShieldCombat: 0,
          combatRole: 'attacker',
        },
        {
          uid: 'p0-def-1',
          cardId: 'ogn-096-298', // 1M + 3 buffs = 4M defender
          owner: 0,
          controller: 0,
          location: 'bf-0',
          exhausted: false,
          damage: 0,
          buffs: 3,
          stunned: false,
          movedThisTurn: 0,
          tempMightTurn: 0,
          tempMightCombat: 0,
          tempKeywordsTurn: [],
          tempAssaultTurn: 0,
          tempShieldTurn: 0,
          tempShieldCombat: 0,
          combatRole: 'defender',
        },
      ];
      // Player 0 has 0 Energy and no Reactions (only Action cards)
      save.state.players[0].hand = [
        { uid: 'p0-h1', cardId: 'sfd-003-221', owner: 0, controller: 0 }, // Blood Rush (Action)
      ];
      save.state.players[0].runes = [
        { uid: 'p0-r1', cardId: 'ogn-007-298', domain: 'Fury', exhausted: true },
        { uid: 'p0-r2', cardId: 'ogn-007-298', domain: 'Fury', exhausted: true },
      ];
      save.state.players[0].runePool.energy = 0;
      // AI (seat 1) has Sterak's Gage (Quick-Draw) + En Garde (1E Reaction) + 5 Calm runes
      save.state.players[1].hand = [
        { uid: 'ai-sg-1', cardId: 'sfd-056-221', owner: 1, controller: 1 }, // Sterak's Gage (3E 2P Quick-Draw)
        { uid: 'ai-eg-1', cardId: 'ogn-046-298', owner: 1, controller: 1 }, // En Garde (1E Reaction)
      ];
      save.state.players[1].gear = [];
      save.state.players[1].runes = [
        { uid: 'ai-r1', cardId: 'ogn-042-298', domain: 'Calm', exhausted: false },
        { uid: 'ai-r2', cardId: 'ogn-042-298', domain: 'Calm', exhausted: false },
        { uid: 'ai-r3', cardId: 'ogn-042-298', domain: 'Calm', exhausted: false },
        { uid: 'ai-r4', cardId: 'ogn-042-298', domain: 'Calm', exhausted: false },
        { uid: 'ai-r5', cardId: 'ogn-042-298', domain: 'Calm', exhausted: false },
      ];
      save.state.players[1].runePool.energy = 0;
      localStorage.setItem('rf-save', JSON.stringify(save));
    });

    await page.reload();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    // Ensure Full speed is active (so Spotlights are generated)
    await page.getByRole('button', { name: 'Full', exact: true }).click();

    // AI must play Sterak's Gage, cleanly resolve the Quick-Draw Chain (without deadlocking on the suppressed Spotlight!),
    // attach Sterak's Gage to Watchful Sentry, and pass Showdown focus to player 0.
    await expect(page.locator('.rf-recap-rail')).toContainText("Sterak's Gage", { timeout: 10_000 });
    await expect(page.getByTestId('btn-pass-priority')).toBeVisible({ timeout: 12_000 });
    await expect(page.getByTestId('spell-chain-overlay')).toBeHidden({ timeout: 5_000 });

    const attached = await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('rf-save') || '{}');
      return save?.state?.players?.[1]?.gear?.some(
        (g: { cardId: string; attachedToUnitUid?: string | null }) =>
          g.cardId === 'sfd-056-221' && g.attachedToUnitUid === 'ai-sentry-1'
      );
    });
    expect(attached).toBe(true);

    expect(errors).toEqual([]);
  });
});
