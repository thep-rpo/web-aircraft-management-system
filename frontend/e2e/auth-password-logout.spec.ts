/// <reference types="node" />
import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const APP_URL = 'http://localhost:5173';
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8080';

// System Admin credentials for provisioning a new user (compatible with AuthDataInitializer)
const ADMIN_USERNAME = process.env.E2E_ADMIN_USER ?? 'sysadmin';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'password';

// Standalone test user settings (the initial password must satisfy CreateUserRequest's @Pattern)
const TEST_ROLE_CODE = 'SQUADRON_COMMANDER';
const INITIAL_PASSWORD = process.env.E2E_AUTH_PASSWORD ?? 'TempInit1!';
const MANDATORY_NEW_PASSWORD = process.env.E2E_AUTH_NEW_PASSWORD ?? 'NewStrong1!';
const OPTIONAL_NEW_PASSWORD = process.env.E2E_AUTH_OPTIONAL_PASSWORD ?? 'UpdatedStrong2!';

// Aligned with useIdleTimer.ts defaults (25-minute timeout + 2-minute warning)
const IDLE_TIMEOUT_MS = Number(process.env.E2E_IDLE_TIMEOUT_MS ?? 25 * 60 * 1000);
const IDLE_WARNING_MS = Number(process.env.E2E_IDLE_WARNING_MS ?? 2 * 60 * 1000);

function generateTestUsername(): string {
  const suffix = Math.random().toString(36).slice(2, 6);
  // 25 characters: within CreateUserRequest's @Size(min = 3, max = 50)
  return `e2e_pw_${Date.now()}_${suffix}`;
}

async function provisionTestUser(apiContext: APIRequestContext, username: string) {
  const loginRes = await apiContext.post(`${API_URL}/api/auth/login`, {
    data: {
      username: ADMIN_USERNAME,
      password: ADMIN_PASSWORD,
    },
  });

  if (!loginRes.ok()) {
    throw new Error(
      `Admin login failed (${loginRes.status()}): ${await loginRes.text()}`
    );
  }

  const loginBody = (await loginRes.json()) as { token?: string };
  if (!loginBody.token) {
    throw new Error('Admin login response did not include a JWT token.');
  }

  const adminToken = loginBody.token;

  try {
    const createRes = await apiContext.post(`${API_URL}/api/users`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
      data: {
        username,
        password: INITIAL_PASSWORD,
        roleCode: TEST_ROLE_CODE,
        roleAdmin: false,
        systemAdmin: false,
      },
    });

    if (createRes.status() !== 201) {
      throw new Error(
        `Test user creation failed (${createRes.status()}): ${await createRes.text()}`
      );
    }

    const createdUser = (await createRes.json()) as {
      username: string;
      mustChangePassword: boolean;
    };

    expect(createdUser.username).toBe(username);
    expect(createdUser.mustChangePassword).toBe(true);
  } finally {
    // Revoke the admin JWT so no active session remains in the user_sessions table (V7)
    await apiContext
      .post(`${API_URL}/api/auth/logout`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      })
      .catch(() => {});
  }
}

async function loginViaUi(page: Page, username: string, password: string) {
  await page.getByTestId('username-input').fill(username);
  await page.getByTestId('password-input').fill(password);
  await page.getByTestId('login-submit-btn').click();
}

async function expectTokenRevoked(request: APIRequestContext, token: string) {
  const response = await request.post(`${API_URL}/api/auth/session/keep-alive`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  expect(response.status()).toBe(401);
}

test.describe('Change Password, Logout & Idle Session Flow (T-103, T-104, T-107)', () => {
  test.describe.configure({ mode: 'serial' });

  let testUsername = '';

  test.beforeAll(async ({ playwright }) => {
    testUsername = generateTestUsername();
    const apiContext = await playwright.request.newContext();
    try {
      await provisionTestUser(apiContext, testUsername);
    } finally {
      await apiContext.dispose();
    }
  });

  test.describe('Authentication Guards, Mandatory Change & Logout', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${APP_URL}/login`);
      await page.evaluate(() => localStorage.clear());
    });

    test('redirects unauthenticated user from /change-password to /login', async ({ page }) => {
      await page.goto(`${APP_URL}/change-password`);
      await expect(page).toHaveURL(`${APP_URL}/login`);
    });

    test('enforces mandatory redirect on first login and handles cancel/confirm logout with backend revocation', async ({
      page,
      request,
    }) => {
      await loginViaUi(page, testUsername, INITIAL_PASSWORD);

      await expect(page).toHaveURL(`${APP_URL}/change-password`);
      await expect(page.getByTestId('mandatory-password-banner')).toBeVisible();
      await expect(page.getByTestId('change-password-back-btn')).toBeHidden();

      const storedToken = await page.evaluate(() => localStorage.getItem('jwt_token'));
      const storedUserRaw = await page.evaluate(() => localStorage.getItem('auth_user'));
      expect(storedToken).toBeTruthy();
      expect(storedUserRaw).toBeTruthy();
      expect(JSON.parse(storedUserRaw!).mustChangePassword).toBe(true);

      // The global mandatory guard prevents bypassing via direct navigation to /
      await page.goto(`${APP_URL}/`);
      await expect(page).toHaveURL(`${APP_URL}/change-password`);

      // Canceling logout ("No, Stay") keeps the session and JWT active
      await page.getByTestId('logout-btn').click();
      const logoutModal = page.getByTestId('logout-confirm-modal');
      await expect(logoutModal).toBeVisible();
      await page.getByTestId('logout-cancel-btn').click();
      await expect(logoutModal).toBeHidden();
      await expect(page).toHaveURL(`${APP_URL}/change-password`);
      expect(await page.evaluate(() => localStorage.getItem('jwt_token'))).toBe(storedToken);

      // Confirming logout ("Yes, Sign Out") clears localStorage and revokes the JWT on the backend
      await page.getByTestId('logout-btn').click();
      await expect(logoutModal).toBeVisible();
      await page.getByTestId('logout-confirm-btn').click();

      await expect(page).toHaveURL(`${APP_URL}/login`);
      await expect(page.getByTestId('session-notice')).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem('jwt_token'))).toBeNull();
      expect(await page.evaluate(() => localStorage.getItem('auth_user'))).toBeNull();

      await expectTokenRevoked(request, storedToken!);
    });

    test('validates password checklist, rejects wrong current password, and completes mandatory change', async ({
      page,
    }) => {
      await loginViaUi(page, testUsername, INITIAL_PASSWORD);
      await expect(page).toHaveURL(`${APP_URL}/change-password`);

      const currentInput = page.getByTestId('current-password-input');
      const newInput = page.getByTestId('new-password-input');
      const confirmInput = page.getByTestId('confirm-password-input');
      const submitBtn = page.getByTestId('change-password-submit-btn');

      await expect(submitBtn).toBeDisabled();

      // Non-Latin characters -> stays disabled
      await currentInput.fill(INITIAL_PASSWORD);
      await newInput.fill('Κωδικός1!');
      await confirmInput.fill('Κωδικός1!');
      await expect(submitBtn).toBeDisabled();

      // Same as current password -> stays disabled
      await newInput.fill(INITIAL_PASSWORD);
      await confirmInput.fill(INITIAL_PASSWORD);
      await expect(submitBtn).toBeDisabled();

      // Confirmation mismatch -> stays disabled
      await newInput.fill(MANDATORY_NEW_PASSWORD);
      await confirmInput.fill('Mismatch1!');
      await expect(submitBtn).toBeDisabled();

      // Wrong current password -> real 400 error from the backend
      await currentInput.fill('WrongOld1!');
      await newInput.fill(MANDATORY_NEW_PASSWORD);
      await confirmInput.fill(MANDATORY_NEW_PASSWORD);
      await expect(submitBtn).toBeEnabled();
      await submitBtn.click();

      const errorBox = page.getByTestId('change-password-error');
      await expect(errorBox).toBeVisible();
      await expect(errorBox).toContainText('Current password is incorrect.');

      // Valid mandatory change -> saved to DB and redirected to /
      await currentInput.fill(INITIAL_PASSWORD);
      await submitBtn.click();

      await expect(page).toHaveURL(`${APP_URL}/`);

      const updatedUserRaw = await page.evaluate(() => localStorage.getItem('auth_user'));
      expect(updatedUserRaw).toBeTruthy();
      expect(JSON.parse(updatedUserRaw!).mustChangePassword).toBe(false);
    });

    test('supports optional password change and header logout confirmation after mandatory reset', async ({
      page,
      request,
    }) => {
      await loginViaUi(page, testUsername, MANDATORY_NEW_PASSWORD);
      await expect(page).toHaveURL(`${APP_URL}/`);

      const activeToken = await page.evaluate(() => localStorage.getItem('jwt_token'));
      expect(activeToken).toBeTruthy();

      await page.getByTestId('change-password-nav-btn').click();
      await expect(page).toHaveURL(`${APP_URL}/change-password`);
      await expect(page.getByTestId('mandatory-password-banner')).toBeHidden();
      await expect(page.getByTestId('change-password-back-btn')).toBeVisible();

      await page.getByTestId('current-password-input').fill(MANDATORY_NEW_PASSWORD);
      await page.getByTestId('new-password-input').fill(OPTIONAL_NEW_PASSWORD);
      await page.getByTestId('confirm-password-input').fill(OPTIONAL_NEW_PASSWORD);
      await page.getByTestId('change-password-submit-btn').click();

      await expect(page.getByTestId('change-password-success')).toBeVisible();
      await expect(page.getByTestId('current-password-input')).toHaveValue('');
      await expect(page.getByTestId('new-password-input')).toHaveValue('');
      await expect(page.getByTestId('confirm-password-input')).toHaveValue('');

      await page.getByTestId('change-password-back-btn').click();
      await expect(page).toHaveURL(`${APP_URL}/`);

      // Canceling logout from the header -> stays on /
      await page.getByTestId('logout-btn').click();
      const logoutModal = page.getByTestId('logout-confirm-modal');
      await expect(logoutModal).toBeVisible();
      await page.getByTestId('logout-cancel-btn').click();
      await expect(logoutModal).toBeHidden();
      await expect(page).toHaveURL(`${APP_URL}/`);
      expect(await page.evaluate(() => localStorage.getItem('jwt_token'))).toBe(activeToken);

      // Confirming logout -> returns to /login and revokes the token
      await page.getByTestId('logout-btn').click();
      await expect(logoutModal).toBeVisible();
      await page.getByTestId('logout-confirm-btn').click();

      await expect(page).toHaveURL(`${APP_URL}/login`);
      await expect(page.getByTestId('session-notice')).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem('jwt_token'))).toBeNull();

      await expectTokenRevoked(request, activeToken!);
    });
  });

  test('shows idle timeout warning, extends via keep-alive, and auto-logs out on expiry', async ({
    page,
    request,
  }) => {
    await page.clock.install();
    await page.goto(`${APP_URL}/login`);
    await page.evaluate(() => localStorage.clear());

    await loginViaUi(page, testUsername, OPTIONAL_NEW_PASSWORD);
    await expect(page).toHaveURL(`${APP_URL}/`);

    const activeToken = await page.evaluate(() => localStorage.getItem('jwt_token'));
    expect(activeToken).toBeTruthy();

    // 1. After 25 minutes of inactivity, the warning modal appears
    await page.clock.fastForward(IDLE_TIMEOUT_MS);
    const warningModal = page.getByTestId('idle-warning-modal');
    await expect(warningModal).toBeVisible();
    await expect(page.getByTestId('idle-countdown')).toHaveText(/\d{2}:\d{2}/);

    // 2. "Stay Signed In" calls real POST /api/auth/session/keep-alive and closes the modal
    await page.getByTestId('idle-stay-btn').click();
    await expect(warningModal).toBeHidden();
    await expect(page).toHaveURL(`${APP_URL}/`);

    // 3. Another 25 minutes of inactivity (50 minutes total < 60-minute JWT exp) reopens the modal
    await page.clock.fastForward(IDLE_TIMEOUT_MS);
    await expect(warningModal).toBeVisible();

    // 4. Expiry of the 2-minute countdown triggers automatic logout & token revocation
    await page.clock.fastForward(IDLE_WARNING_MS + 1000);
    await expect(page).toHaveURL(`${APP_URL}/login`);
    await expect(page.getByTestId('session-notice')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('jwt_token'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('auth_user'))).toBeNull();

    await expectTokenRevoked(request, activeToken!);
  });
});