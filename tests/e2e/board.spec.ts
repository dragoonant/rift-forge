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

      await expect(page.getByTestId('battle-arena')).toBeVisible();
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
    await expect(page.getByTestId('battle-arena')).toBeVisible();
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
});
