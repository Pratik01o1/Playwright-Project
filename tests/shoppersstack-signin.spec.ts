import { expect, test, type Page } from '@playwright/test';

const signInUrl = 'https://www.shoppersstack.com/user-signin';

const emailField = (page: Page) => page.getByRole('textbox', { name: 'Email' });
const passwordField = (page: Page) => page.getByRole('textbox', { name: 'Password' });
const loginButton = (page: Page) => page.getByRole('button', { name: 'Login', exact: true });

test.describe('ShoppersStack sign-in', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto(signInUrl);
    await expect(loginButton(page)).toBeVisible({ timeout: 15_000 });
  });

  test('sign-in page loads', async ({ page }) => {
    await expect(page).toHaveTitle(/ShoppersStack/);
    await expect(emailField(page)).toBeVisible();
    await expect(passwordField(page)).toBeVisible();
    await expect(loginButton(page)).toBeVisible();
  });

  test('empty form requires both email and password', async ({ page }) => {
    const email = emailField(page);
    const password = passwordField(page);

    await loginButton(page).click();

    await expect(email).toHaveJSProperty('validity.valueMissing', true);
    await expect(password).toHaveJSProperty('validity.valueMissing', true);
  });

  test('invalid email is rejected by email validation', async ({ page }) => {
    await emailField(page).fill('not-an-email');
    await passwordField(page).fill('synthetic-password');
    await loginButton(page).click();

    await expect(emailField(page)).toHaveJSProperty('validity.typeMismatch', true);
    await expect(page).toHaveURL(signInUrl);
  });

  test('wrong password is rejected without real credentials', async ({ page }) => {
    await emailField(page).fill('e2e-no-account@example.invalid');
    await passwordField(page).fill('not-a-real-password');
    await loginButton(page).click();

    await expect(page.getByRole('alert')).toContainText(
      'Given user ID or password is wrong',
    );
    await expect(page).toHaveURL(signInUrl);
  });

  test('password visibility toggle reveals and remasks the password', async ({ page }) => {
    const password = passwordField(page);
    const toggle = page.getByRole('button', { name: 'toggle password visibility' });

    await password.fill('synthetic-password');
    await expect(password).toHaveAttribute('type', 'password');

    await toggle.click();
    await expect(password).toHaveAttribute('type', 'text');
    await expect(password).toHaveValue('synthetic-password');

    await toggle.click();
    await expect(password).toHaveAttribute('type', 'password');
  });
});
