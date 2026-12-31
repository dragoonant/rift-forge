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
      await expect(page.getByTestId('victory-spire-0')).toBeVisible();
      await expect(page.getByTestId('victory-spire-1')).toBeVisible();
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
});
