import { expect, test } from '@playwright/test';

test.describe('Rule 38 — Multi-Scenario Tutorial Dojo E2E', () => {
  test('walks through Lesson 1 Card Anatomy + Board Tour and launches Lesson 2 & Lesson 8', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    await page.getByTestId('btn-tutorial-dojo').click();
    await expect(page.getByTestId('dojo-lesson-1-anatomy')).toBeVisible();
    await expect(page.getByTestId('dojo-lesson-8-legend')).toBeVisible();

    // Open Lesson 1: Card Anatomy -> Board Tour -> Complete
    await page.getByTestId('dojo-lesson-1-anatomy').click();
    await page.getByRole('button', { name: /2\. Board Tour/i }).click();
    await page.getByTestId('primer-complete').click();

    // Launches Lesson 2 (Runes) on real engine with Dojo Coach Strip visible
    await expect(page.getByTestId('battle-arena')).toBeVisible();
    await expect(page.getByTestId('dojo-coach-bar')).toBeVisible();
    await expect(page.getByTestId('dojo-coach-bar')).toContainText('Lesson 2');

    // Return to Dojo and play Lesson 8 (Viktor Legend Activation -> Instant completion!)
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByTestId('dojo-lesson-8-legend').click();
    await expect(page.getByTestId('dojo-coach-bar')).toContainText('Lesson 8');
    await page.getByTestId('legend-zone-0').click();
    await expect(page.getByTestId('dojo-coach-bar')).toContainText('Complete!');

    // Tutorial MUST NOT pollute main match rf-save (Rule 38)
    const rfSave = await page.evaluate(() => localStorage.getItem('rf-save'));
    expect(rfSave).toBeNull();
    expect(errors).toEqual([]);
  });
});
