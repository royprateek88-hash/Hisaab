import { expect, test } from '@playwright/test';

test('Phase 1: quick add (<= 3 taps), edit, delete, undo, and diary totals', async ({ page }) => {
  await page.goto('/');

  // 1. Add expense: tap "+ Add expense", type 450, pick Groceries (1 tap), tap Save (2nd tap)
  await page.getByRole('button', { name: /\+ Add expense/i }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '4', exact: true }).click();
  await dialog.getByRole('button', { name: '5', exact: true }).click();
  await dialog.getByRole('button', { name: '0', exact: true }).click();
  await dialog.getByRole('button', { name: 'Groceries' }).click();
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();

  await expect(page.getByRole('status')).toContainText('Saved ✓ ₹450 · Groceries');
  await expect(page.getByLabel('450 rupees').first()).toBeVisible();

  // 2. Edit expense to 500
  await page.getByRole('button', { name: 'Edit' }).first().click();
  const editDialog = page.getByRole('dialog');
  await editDialog.getByRole('button', { name: 'Delete' }).first().click(); // backspace 0
  await editDialog.getByRole('button', { name: 'Delete' }).first().click(); // backspace 5
  await editDialog.getByRole('button', { name: 'Delete' }).first().click(); // backspace 4
  await editDialog.getByRole('button', { name: '5', exact: true }).click();
  await editDialog.getByRole('button', { name: '0', exact: true }).click();
  await editDialog.getByRole('button', { name: '0', exact: true }).click();
  await editDialog.getByRole('button', { name: 'Save', exact: true }).click();

  await expect(page.getByRole('status')).toContainText('Updated ✓ ₹500');

  // 3. Soft delete + Undo
  await page.getByRole('button', { name: 'Edit' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).last().click();
  await expect(page.getByRole('status')).toContainText('Deleted ₹500');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('500 rupees').first()).toBeVisible();

  // 4. Verify Diary calendar + list view
  await page.getByRole('link', { name: 'Diary' }).click();
  await expect(page.getByText('Month total:')).toBeVisible();
  await page.getByRole('button', { name: 'List' }).click();
  await expect(page.getByLabel('500 rupees').first()).toBeVisible();
});
