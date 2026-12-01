import { expect, test } from '@playwright/test';
import { API, credentials, expectNoTokensInBrowserStorage, signIn } from './helpers';

test.beforeAll(() => {
  expect(credentials.passenger.password, 'copy .env.example to .env').not.toBe('');
});

test('unauthenticated user opening a protected route lands on login (AC-03)', async ({ page }) => {
  await page.goto('/ops/flights');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);
});

test('Sign In redirects to Keycloak using Authorization Code + PKCE S256', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.waitForURL(/localhost:8180\/realms\/skylink\/protocol\/openid-connect\/auth/);
  const params = new URL(page.url()).searchParams;
  expect(params.get('response_type')).toBe('code');
  expect(params.get('code_challenge_method')).toBe('S256');
  expect(params.get('code_challenge')).toBeTruthy();
  expect(params.get('client_id')).toBe('skylink-web');
});

test('passenger: login, dashboard, role enforcement, backend token propagation, logout (AC-01/04/06/08/09)', async ({ page }) => {
  const bearer: string[] = [];
  page.on('request', (req) => {
    const auth = req.headers()['authorization'];
    if (req.url().startsWith(API) && auth) bearer.push(auth.replace('Bearer ', ''));
  });

  await signIn(page, credentials.passenger);
  await expect(page).toHaveURL(/\/passenger$/);
  await expect(page.getByRole('heading', { name: 'Passenger Dashboard' })).toBeVisible();
  await expect(page.getByText('Paula Passenger', { exact: true }).first()).toBeVisible();
  await expect(page.locator('.badge')).toHaveText('Passenger');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link')).toHaveText(['Dashboard', 'My Trips']);
  await expect(page.getByTestId('backend-status')).toContainText('ROLE_PASSENGER');
  await expectNoTokensInBrowserStorage(page);

  // Frontend authorization (AC-04)
  await page.goto('/ops');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();

  // Backend authorization with the real Keycloak-issued token (AC-06/AC-08)
  expect(bearer.length).toBeGreaterThan(0);
  const headers = { Authorization: `Bearer ${bearer[0]}` };
  const me = await page.request.get(`${API}/api/v1/auth/me`, { headers });
  expect(me.status()).toBe(200);
  expect(await me.json()).toMatchObject({ username: 'passenger1', authorities: ['ROLE_PASSENGER'] });
  expect((await page.request.get(`${API}/api/v1/passenger/access`, { headers })).status()).toBe(200);
  expect((await page.request.get(`${API}/api/v1/ops/access`, { headers })).status()).toBe(403);
  expect((await page.request.get(`${API}/api/v1/auth/me`)).status()).toBe(401);
  expect((await page.request.get(`${API}/api/v1/auth/me`, { headers: { Authorization: `Bearer ${bearer[0]}x` } })).status()).toBe(401);

  // Session survives reload via Keycloak SSO (no tokens persisted by the app)
  await page.goto('/passenger/trips');
  await expect(page.getByRole('heading', { name: 'My Trips' })).toBeVisible();
  await expect(page.getByText(/later milestone/)).toBeVisible();

  // Logout (AC-09)
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
  await page.goto('/passenger');
  await expect(page).toHaveURL(/\/login$/); // Keycloak session ended: no silent re-login
  await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
});

test('ops agent: login, dashboard, role enforcement, backend authorization, logout (AC-02/05/08/09)', async ({ page }) => {
  const bearer: string[] = [];
  page.on('request', (req) => {
    const auth = req.headers()['authorization'];
    if (req.url().startsWith(API) && auth) bearer.push(auth.replace('Bearer ', ''));
  });

  await signIn(page, credentials.ops, '/ops/flights'); // deep link survives the login round trip
  await expect(page).toHaveURL(/\/ops\/flights$/);
  await expect(page.getByRole('heading', { name: 'Flight Operations' })).toBeVisible();
  await expect(page.locator('.badge')).toHaveText('Operations Agent');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText([
    'Operations Dashboard',
    'Flight Operations',
  ]);

  await page.getByRole('link', { name: 'Operations Dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Operations Dashboard' })).toBeVisible();
  await expect(page.getByText('Oscar Operations', { exact: true }).first()).toBeVisible();
  await expect(page.getByTestId('backend-status')).toContainText('ROLE_OPS_AGENT');

  await page.goto('/passenger/trips');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();

  const headers = { Authorization: `Bearer ${bearer[0]}` };
  expect((await page.request.get(`${API}/api/v1/ops/access`, { headers })).status()).toBe(200);
  expect((await page.request.get(`${API}/api/v1/passenger/access`, { headers })).status()).toBe(403);

  await page.getByRole('button', { name: 'Sign Out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/ops');
  await expect(page).toHaveURL(/\/login$/);
});

test('wrong password shows the error on the Keycloak page and never authenticates', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.locator('#username').fill('passenger1');
  await page.locator('#password').fill('definitely-wrong');
  await page.locator('#kc-login').click();
  await expect(page.locator('#input-error, .kc-feedback-text, [class*="alert"]').first()).toBeVisible();
  expect(page.url()).toContain('localhost:8180');
});
