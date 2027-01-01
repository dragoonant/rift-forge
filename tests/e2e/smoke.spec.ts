import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const OUT = path.resolve('e2e-out');
fs.mkdirSync(OUT, { recursive: true });

test.describe('Rift Forge — Real-Browser Smoke, Autosave & Multi-Deck Sweep', () => {
  test('Title screen shows Rule 42 release badge, Rule 24 no-select, Picker & Match flow + Rule 22 Autosave reload', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    // Rule 42: Release badge visible above fold
    const badge = page.getByTestId('release-version-badge');
    await expect(badge).toBeVisible();
    await expect(badge).toContainText('v0.9.5');

    // Rule 24: userSelect === none on body
    const userSelect = await page.evaluate(() => getComputedStyle(document.body).userSelect);
    expect(userSelect).toBe('none');

    await page.screenshot({ path: path.join(OUT, 'title-desktop.png') });

    // Open Deck Picker — verify overhauled scalable Championship Legend Roster & Tournament Pedigrees
    await page.getByTestId('btn-quick-duel').click();
    await expect(page.getByTestId('btn-start-match')).toBeVisible();
    await expect(page.getByTestId('legend-roster-browser')).toBeVisible();
    await expect(page.getByTestId('tourney-badge-0')).toBeVisible();
    await expect(page.getByTestId('tourney-badge-1')).toBeVisible();
    await expect(page.getByTestId('set-tab-ogs')).toBeVisible();
    await page.getByTestId('set-tab-ogs').click();
    await expect(page.getByTestId('roster-tile-annie-dark-child')).toBeVisible();
    await expect(page.getByTestId('set-tab-sfd')).toBeVisible();
    await page.getByTestId('set-tab-sfd').click();
    await expect(page.getByTestId('roster-tile-draven-glorious-miracle')).toBeVisible();
    await expect(page.getByTestId('roster-tile-ezreal-prodigal-control')).toBeVisible();
    await expect(page.getByTestId('set-tab-unl')).toBeVisible();
    await page.getByTestId('set-tab-unl').click();
    await expect(page.getByTestId('roster-tile-jhin-virtuoso-encore')).toBeVisible();
    await expect(page.getByTestId('set-tab-ven')).toBeVisible();
    await page.getByTestId('set-tab-ven').click();
    await expect(page.getByTestId('roster-tile-zed-shadow-clones')).toBeVisible();
    await expect(page.getByTestId('set-tab-rad')).toBeVisible();
    await page.getByTestId('set-tab-rad').click();
    await expect(page.getByTestId('roster-tile-ekko-chronobreak-tempo')).toBeVisible();
    await page.getByTestId('set-tab-all').click();
    await page.screenshot({ path: path.join(OUT, 'picker-desktop.png') });

    // Enter match -> Hextech Coin Flip -> Mulligan modal appears -> Keep Opening 4
    await page.getByTestId('btn-start-match').click();
    const coinModal = page.getByTestId('coin-flip-modal');
    if (await coinModal.isVisible({ timeout: 2500 }).catch(() => false)) {
      await coinModal.click();
      const goFirst = page.getByTestId('coin-go-first');
      if (await goFirst.isVisible({ timeout: 1200 }).catch(() => false)) {
        await goFirst.click();
      } else {
        await coinModal.click().catch(() => {});
      }
    }
    await expect(page.getByTestId('battle-arena')).toBeVisible({ timeout: 10_000 });
    const mullOrder = page.getByTestId('mulligan-turn-order');
    await expect(mullOrder).toBeVisible({ timeout: 10_000 });
    await expect(mullOrder).toContainText(/GOING (FIRST|SECOND)/);
    const mullBtn = page.getByTestId('choice-confirm-btn');
    await mullBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await mullBtn.click();

    // Wait briefly for AI mulligan/turn if AI went first, and dismiss any spotlight
    for (let i = 0; i < 12; i++) {
      const sp = page.getByTestId('fx-spotlight');
      if (await sp.isVisible().catch(() => false)) await sp.click();
      const endBtn = page.getByTestId('btn-end-turn');
      if (await endBtn.isEnabled().catch(() => false)) break;
      await page.waitForTimeout(350);
    }
    const spAfter = page.getByTestId('fx-spotlight');
    if (await spAfter.isVisible().catch(() => false)) await spAfter.click();

    // Verify live top-bar Phase Track & active MAIN pill
    const phaseTrack = page.getByTestId('phase-track');
    await expect(phaseTrack).toBeVisible();
    await expect(phaseTrack.locator('.rf-phase-step')).toHaveCount(7);
    await expect(phaseTrack.locator('.rf-phase-step.is-active')).toHaveAttribute('data-phase', 'MAIN');

    // Verify regional music switcher cycles tracks cleanly
    const musicBtn = page.getByTestId('btn-next-track');
    await expect(musicBtn).toBeVisible();
    const trackBefore = await musicBtn.textContent();
    await musicBtn.click();
    await expect(musicBtn).not.toHaveText(trackBefore || '');

    // Verify hand cards clearly distinguish playable vs unplayable during player's turn
    const handCards = page.locator('[data-testid="player-hand"] .rf-hand-card-wrap');
    const handWrapCount = await handCards.count();
    if (handWrapCount > 0) {
      const classifiedCount = await page
        .locator('[data-testid="player-hand"] .rf-hand-card-wrap.rf-hand-playable, [data-testid="player-hand"] .rf-hand-card-wrap.rf-hand-unplayable')
        .count();
      expect(classifiedCount).toBe(handWrapCount);
    }

    // Verify rendered card artwork images actually loaded (naturalWidth > 0)
    const artStats = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return {
        total: imgs.length,
        loaded: imgs.filter((img) => img.complete && img.naturalWidth > 0).length,
        broken: imgs.filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src),
      };
    });
    expect(artStats.broken).toEqual([]);
    expect(artStats.loaded).toBeGreaterThan(0);

    // Rule 31: Clicking a hand card must NEVER play it!
    const handCountBefore = await page.locator('[data-testid="player-hand"] .rf-card').count();
    if (handCountBefore > 0) {
      await page.locator('[data-testid="player-hand"] .rf-card').first().click();
      await page.waitForTimeout(150);
      const handCountAfter = await page.locator('[data-testid="player-hand"] .rf-card').count();
      expect(handCountAfter).toBe(handCountBefore);
    }

    // Open Main Deck pile viewer (Rule 30) & close
    await page.getByTestId('pile-my-deck').click();
    await expect(page.getByTestId('pile-viewer')).toBeVisible();
    await page.getByTestId('pile-viewer').getByRole('button', { name: 'Close' }).click();

    // Open Log Drawer & close (wait for 200ms slide-out transition before desktop screenshot)
    await page.getByTestId('btn-toggle-log').click();
    await expect(page.getByTestId('log-drawer')).toHaveClass(/rf-log-open/);
    await page.getByTestId('btn-toggle-log').click();
    await page.waitForTimeout(300);

    await page.screenshot({ path: path.join(OUT, 'battle-desktop.png') });

    // Rule 22 Autosave persistence across full page reload
    const hasSave = await page.evaluate(() => Boolean(localStorage.getItem('rf-save')));
    expect(hasSave).toBe(true);
    await page.reload();
    await expect(page.getByTestId('continue-card')).toBeVisible();
    await page.getByTestId('btn-continue').click();
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Automated ?auto&fast AI-vs-AI match completes cleanly with zero page errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/?auto&fast&p0=darius-noxian-legion&p1=ahri-spirit-control&seed=1337');
    await expect(page.getByTestId('battle-arena')).toBeVisible();

    // Let automated match run several turns (or finish!)
    await expect(page.getByTestId('turn-phase-pill')).not.toContainText('MULLIGAN', { timeout: 10_000 });
    await page.waitForTimeout(2500);

    const logBtnText = await page.getByTestId('btn-toggle-log').textContent();
    expect(logBtnText).toMatch(/Log \(\d+\)/);
    expect(errors).toEqual([]);
  });

  test('All 12 Champion Legend decks launch cleanly in ?auto&fast multi-deck sweep', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    const pairings: Array<[string, string]> = [
      ['kaisa-void-arcana', 'volibear-storm-titans'],
      ['jinx-zaun-rush', 'darius-noxian-legion'],
      ['ahri-spirit-control', 'leesin-martial-focus'],
      ['yasuo-wind-tempest', 'leona-solari-dawn'],
      ['teemo-bandle-ambush', 'viktor-arcane-swarm'],
      ['missfortune-bilgewater-raid', 'sett-arena-boss'],
      ['annie-dark-child', 'masteryi-wuju-ramp'],
      ['draven-glorious-miracle', 'ezreal-prodigal-control'],
      ['ornn-mountain-forge', 'rumble-mech-swarm'],
      ['jhin-virtuoso-encore', 'rengar-pridestalker-hunt'],
      ['zed-shadow-clones', 'nasus-ascended-sands'],
      ['ekko-chronobreak-tempo', 'jarvaniv-demacian-banner'],
    ];

    await page.setViewportSize({ width: 1280, height: 720 });
    for (let i = 0; i < pairings.length; i++) {
      const [p0, p1] = pairings[i];
      await page.goto(`/?auto&fast&p0=${p0}&p1=${p1}&seed=${2000 + i}`);
      await expect(page.getByTestId('battle-arena')).toBeVisible();
      await expect(page.getByTestId('turn-phase-pill')).not.toContainText('MULLIGAN', { timeout: 10_000 });
      await page.waitForTimeout(450);
    }
    expect(errors).toEqual([]);
  });
});
