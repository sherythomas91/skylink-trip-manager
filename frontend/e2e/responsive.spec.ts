import { expect, test, type Page } from '@playwright/test';
import { credentials, signIn } from './helpers';

const viewports = [
  { name: 'mobile', width: 360, height: 740 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1366, height: 800 },
];

async function expectNoHorizontalOverflow(page: Page) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll).toBeLessThanOrEqual(client);
}

for (const vp of viewports) {
  test(`login page and shell render without horizontal overflow on ${vp.name} (AC-10)`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await signIn(page, credentials.passenger);
    await expect(page.getByRole('heading', { name: 'Passenger Dashboard' })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    const menu = page.getByRole('button', { name: 'Menu' });
    if (vp.width <= 720) {
      await expect(menu).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
      await menu.click();
      await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My Trips' })).toBeVisible();
      await expectNoHorizontalOverflow(page);
    } else {
      await expect(menu).toBeHidden();
      await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My Trips' })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
}
