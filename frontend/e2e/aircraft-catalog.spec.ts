import { test, expect } from '@playwright/test';

// E2E test for Aircraft Models Catalog (T-203 / US-AP-07..10)
test.describe('Aircraft Models Catalog', () => {
  test('procurement officer can view, create, search, and delete a model', async ({ page }) => {
    // Use a unique model name so re-running the test never hits a 409 duplicate error
    const uniqueName = `E2E-Test-Jet-${Date.now()}`;

    // 1. Log in as Procurement Officer and wait for the auth API response
    await page.goto('http://localhost:5173');
    await page.fill('input[name="username"], input[type="text"]', 'admin_procurement');
    await page.fill('input[name="password"], input[type="password"]', 'password');

    await Promise.all([
      page.waitForResponse(
        (resp) => resp.url().includes('/api/auth/login') && resp.status() === 200
      ),
      page.click('button[type="submit"]'),
    ]);

    // Wait for the user state to render before navigating
    await expect(page.getByText('admin_procurement')).toBeVisible();

    // 2. Navigate to the catalog
    await page.goto('http://localhost:5173/catalog');
    await expect(page.getByTestId('add-model-btn')).toBeVisible();

    // 3. Create a new aircraft model (US-AP-07)
    await page.getByTestId('add-model-btn').click();
    await page.getByPlaceholder('π.χ. Rafale F4').fill(uniqueName);
    await page.getByPlaceholder('π.χ. Dassault Aviation').fill('E2E Aerospace');
    await page.getByPlaceholder('π.χ. 115000000').fill('95000000');
    await page.getByPlaceholder('π.χ. Multirole', { exact: true }).fill('Multirole');
    await page.getByRole('button', { name: 'Αποθήκευση' }).click();

    // Verify success banner and that the new model appears in the table
    await expect(page.getByText(`Το μοντέλο "${uniqueName}" προστέθηκε στον κατάλογο.`)).toBeVisible();
    await expect(page.getByRole('cell', { name: uniqueName })).toBeVisible();

    // 4. Search for the newly created model (US-AP-08)
    await page.getByPlaceholder('Αναζήτηση ανά όνομα ή κατασκευαστή...').fill(uniqueName);
    await page.getByRole('button', { name: 'Αναζήτηση' }).click();
    await expect(page.getByRole('cell', { name: uniqueName })).toBeVisible();

    // 5. Delete the test model so we leave the database clean (US-AP-10)
    const row = page.locator('tr', { hasText: uniqueName });
    await row.getByTitle('Διαγραφή').click();
    await page.getByText('Διαγραφή', { exact: true }).click();

    // Verify deletion success message
    await expect(page.getByText(`Το μοντέλο "${uniqueName}" διαγράφηκε επιτυχώς.`)).toBeVisible();
  });
});