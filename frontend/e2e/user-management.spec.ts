import { test, expect } from '@playwright/test';

test.describe('Authentication & User Management (US-AUTH-01, US-AUTH-04)', () => {
  test('sysadmin logs in and creates a new Fleet Engineer user', async ({ page }) => {
    const uniqueUsername = `e2e_eng_${Date.now()}`;

    // 1. Μετάβαση στη σελίδα login
    await page.goto('http://localhost:5173/login');

    // 2. Συμπλήρωση στοιχείων sysadmin
    await page.locator('input[type="text"]').first().fill('sysadmin');
    await page.locator('input[type="password"]').first().fill('password');
    await page.locator('button[type="submit"]').click();

    // 3. Επαλήθευση ότι μεταφέρθηκε στην οθόνη Διαχείρισης Χρηστών
    await expect(page.getByText('Διαχείριση Χρηστών & Δικαιωμάτων')).toBeVisible();

    // 4. Δημιουργία νέου χρήστη
    await page.getByPlaceholder('π.χ. officer_papadopoulos').fill(uniqueUsername);
    await page.getByPlaceholder('Τουλάχιστον 8 χαρακτήρες (Aa1!)').fill('E2ePass1!');
    await page.locator('select').selectOption('FLEET_ENGINEER');
    await page.getByRole('button', { name: 'Καταχώρηση Χρήστη' }).click();

    // 5. Επαλήθευση μηνύματος επιτυχίας και εμφάνισης στον πίνακα
    await expect(page.getByText(`Ο χρήστης "${uniqueUsername}" δημιουργήθηκε επιτυχώς.`)).toBeVisible();
    await expect(page.getByRole('cell', { name: uniqueUsername })).toBeVisible();
  });
});