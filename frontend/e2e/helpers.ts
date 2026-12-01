import { expect, type Page } from '@playwright/test';
import { resolve } from 'node:path';

// Dev-only passwords come from the git-ignored root .env (same file docker compose uses).
try {
  process.loadEnvFile(resolve(import.meta.dirname, '../../.env'));
} catch {
  /* fall through: variables may be provided by the environment */
}

export const credentials = {
  passenger: { username: 'passenger1', password: process.env.PASSENGER1_PASSWORD ?? '' },
  ops: { username: 'opsagent1', password: process.env.OPSAGENT1_PASSWORD ?? '' },
};

export const API = 'http://localhost:8081';

/** Opens a protected route, signs in on the Keycloak-hosted page and waits for the app to settle. */
export async function signIn(page: Page, user: { username: string; password: string }, path = '/') {
  await page.goto(path);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.locator('#username').fill(user.username);
  await page.locator('#password').fill(user.password);
  await page.locator('#kc-login').click();
  await page.waitForURL(/localhost:5173/);
}

export async function expectNoTokensInBrowserStorage(page: Page) {
  const dump = await page.evaluate(() =>
    JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage }, cookie: document.cookie }),
  );
  expect(dump).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}/); // no JWT anywhere
}
