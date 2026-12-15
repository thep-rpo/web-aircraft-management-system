import { test, expect } from '@playwright/test';

test.describe('Authentication & Login Flow (T-102, T-106)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173/login');
    await page.evaluate(() => localStorage.clear());
  });

  test('displays validation error when submitting empty credentials', async ({ page }) => {
    await page.getByTestId('login-submit-btn').click();

    const errorBox = page.getByTestId('login-error');
    await expect(errorBox).toBeVisible();
    await expect(errorBox).toContainText('Συμπληρώστε username και password.');
  });

  test('displays 401 error message on invalid credentials', async ({ page }) => {
    await page.getByTestId('username-input').fill('admin_procurement');
    await page.getByTestId('password-input').fill('wrong_password_123');
    await page.getByTestId('login-submit-btn').click();

    const errorBox = page.getByTestId('login-error');
    await expect(errorBox).toBeVisible();
    await expect(errorBox).toContainText('Wrong username or password');

    const token = await page.evaluate(() => localStorage.getItem('jwt_token'));
    expect(token).toBeNull();
  });

  test('logs in with valid domain role account and persists JWT across reload', async ({ page }) => {
    await page.getByTestId('username-input').fill('admin_procurement');
    await page.getByTestId('password-input').fill('password');
    await page.getByTestId('login-submit-btn').click();

    await expect(page).toHaveURL('http://localhost:5173/');

    const storedToken = await page.evaluate(() => localStorage.getItem('jwt_token'));
    const storedUserRaw = await page.evaluate(() => localStorage.getItem('auth_user'));

    expect(storedToken).toBeTruthy();
    expect(storedUserRaw).toBeTruthy();

    const storedUser = JSON.parse(storedUserRaw!);
    expect(storedUser.username).toBe('admin_procurement');
    expect(storedUser.role).toBe('PROCUREMENT_OFFICER');

    await page.reload();
    const persistedToken = await page.evaluate(() => localStorage.getItem('jwt_token'));
    expect(persistedToken).toBe(storedToken);
  });

  test('quick-fill button populates credentials and allows immediate login', async ({ page }) => {
    await page.getByRole('button', { name: /Μηχανικός/i }).click();

    await expect(page.getByTestId('username-input')).toHaveValue('admin_engineer');
    await expect(page.getByTestId('password-input')).toHaveValue('password');

    await page.getByTestId('login-submit-btn').click();
    await expect(page).toHaveURL('http://localhost:5173/');

    const storedUserRaw = await page.evaluate(() => localStorage.getItem('auth_user'));
    expect(JSON.parse(storedUserRaw!).role).toBe('FLEET_ENGINEER');
  });
});