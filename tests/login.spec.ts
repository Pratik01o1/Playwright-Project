import { expect, test, type Page } from '@playwright/test';

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Set ${name} to run this login test.`);
  }
  return value;
}

function loginUrl(): string {
  return new URL('/login', requiredEnv('PLAYWRIGHT_BASE_URL')).toString();
}

function expectedPostLoginUrl(): string {
  return requiredEnv('CCI_E2E_POST_LOGIN_URL');
}

function authenticatedContent(): string {
  return requiredEnv('CCI_E2E_AUTHENTICATED_TEXT');
}

function loginErrorText(): string {
  return requiredEnv('CCI_E2E_LOGIN_ERROR_TEXT');
}

const userIdField = (page: Page) =>
  page.getByRole('textbox', { name: 'User ID or email*' });
const passwordField = (page: Page) =>
  page.getByRole('textbox', { name: 'Password*' });
const signInButton = (page: Page) =>
  page.getByRole('button', { name: 'Sign in', exact: true });

async function fillValidCredentials(page: Page): Promise<void> {
  await userIdField(page).fill(requiredEnv('CCI_E2E_USER_ID'));
  await passwordField(page).fill(requiredEnv('CCI_E2E_PASSWORD'));
}

async function expectLoginError(page: Page): Promise<void> {
  await expect(page.getByText(loginErrorText(), { exact: true })).toBeVisible();
}

test.describe('CCI Academy login', () => {
  test.beforeEach(async ({ page }) => {
    // PLAYWRIGHT_BASE_URL must point to an authorized staging/test environment.
    await page.goto(loginUrl());
  });

  test('login page loads successfully', async ({ page }) => {
    await expect(page).toHaveTitle('Sign in · CCI Academy');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('login fields and submit button are visible', async ({ page }) => {
    await expect(userIdField(page)).toBeVisible();
    await expect(passwordField(page)).toBeVisible();
    await expect(signInButton(page)).toBeVisible();
  });

  test('both required fields reject an empty submission', async ({ page }) => {
    await signInButton(page).click();

    expect(await userIdField(page).evaluate((field) => (field as HTMLInputElement).validity.valid)).toBe(false);
    expect(await passwordField(page).evaluate((field) => (field as HTMLInputElement).validity.valid)).toBe(false);
    await expect(page).toHaveURL(loginUrl());
  });

  test('user ID or email is required', async ({ page }) => {
    await passwordField(page).fill(requiredEnv('CCI_E2E_INVALID_PASSWORD'));
    await signInButton(page).click();

    expect(await userIdField(page).evaluate((field) => (field as HTMLInputElement).validity.valid)).toBe(false);
    await expect(page).toHaveURL(loginUrl());
  });

  test('password is required', async ({ page }) => {
    await userIdField(page).fill(requiredEnv('CCI_E2E_USER_ID'));
    await signInButton(page).click();

    expect(await passwordField(page).evaluate((field) => (field as HTMLInputElement).validity.valid)).toBe(false);
    await expect(page).toHaveURL(loginUrl());
  });

  test('valid credentials sign in successfully', async ({ page }) => {
    await fillValidCredentials(page);
    await signInButton(page).click();

    await expect(page).toHaveURL(expectedPostLoginUrl());
  });

  test('an incorrect password is rejected', async ({ page }) => {
    await userIdField(page).fill(requiredEnv('CCI_E2E_USER_ID'));
    await passwordField(page).fill(requiredEnv('CCI_E2E_INVALID_PASSWORD'));
    await signInButton(page).click();

    await expect(page).toHaveURL(loginUrl());
    await expectLoginError(page);
  });

  test('an unknown user ID or email is rejected', async ({ page }) => {
    await userIdField(page).fill(requiredEnv('CCI_E2E_UNKNOWN_USER_ID'));
    await passwordField(page).fill(requiredEnv('CCI_E2E_PASSWORD'));
    await signInButton(page).click();

    await expect(page).toHaveURL(loginUrl());
    await expectLoginError(page);
  });

  test('password is masked by default', async ({ page }) => {
    await expect(passwordField(page)).toHaveAttribute('type', 'password');
  });

  test('show-password toggle reveals and remasks the password', async ({ page }) => {
    const password = passwordField(page);
    const toggle = page.getByRole('button', { name: /password/i });

    await toggle.click();
    await expect(password).toHaveAttribute('type', 'text');
    await toggle.click();
    await expect(password).toHaveAttribute('type', 'password');
  });

  test('pressing Enter submits valid credentials', async ({ page }) => {
    await fillValidCredentials(page);
    await passwordField(page).press('Enter');

    await expect(page).toHaveURL(expectedPostLoginUrl());
  });

  test.skip('sign-in button indicates a pending submission state', async ({ page }) => {
    await fillValidCredentials(page);
    await signInButton(page).click();

    await expect(signInButton(page)).toBeDisabled();
  }, 'Pending/loading behavior has not been confirmed in the inspected page.');

  test('successful login redirects to the configured destination', async ({ page }) => {
    await fillValidCredentials(page);
    await signInButton(page).click();

    await expect(page).toHaveURL(expectedPostLoginUrl());
  });

  test('authenticated content appears after login', async ({ page }) => {
    await fillValidCredentials(page);
    await signInButton(page).click();

    await expect(page.getByText(authenticatedContent(), { exact: false })).toBeVisible();
  });

  test('invalid credentials display the configured login error', async ({ page }) => {
    await userIdField(page).fill(requiredEnv('CCI_E2E_USER_ID'));
    await passwordField(page).fill(requiredEnv('CCI_E2E_INVALID_PASSWORD'));
    await signInButton(page).click();

    await expectLoginError(page);
  });

  test('login error clears after a successful retry', async ({ page }) => {
    await userIdField(page).fill(requiredEnv('CCI_E2E_USER_ID'));
    await passwordField(page).fill(requiredEnv('CCI_E2E_INVALID_PASSWORD'));
    await signInButton(page).click();
    await expectLoginError(page);

    await passwordField(page).fill(requiredEnv('CCI_E2E_PASSWORD'));
    await signInButton(page).click();

    await expect(page).toHaveURL(expectedPostLoginUrl());
    await expect(page.getByText(loginErrorText(), { exact: true })).toBeHidden();
  });

  test('Keep me signed in preserves the authenticated session after reload', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Keep me signed in' }).check();
    await fillValidCredentials(page);
    await signInButton(page).click();
    await expect(page).toHaveURL(expectedPostLoginUrl());

    await page.reload();
    await expect(page.getByText(authenticatedContent(), { exact: false })).toBeVisible();
  });

  test('Forgot navigation opens the password-reset page', async ({ page }) => {
    await page.getByRole('link', { name: 'Forgot?' }).click();

    await expect(page).toHaveURL(new URL('/forgot-password', requiredEnv('PLAYWRIGHT_BASE_URL')).toString());
    await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
  });

  test('email-code tab displays its sign-in form', async ({ page }) => {
    await page.getByRole('tab', { name: 'Email code' }).click();

    await expect(page.getByRole('textbox', { name: 'Email or User ID*' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send code' })).toBeVisible();
  });

  test('password tab restores the password sign-in form', async ({ page }) => {
    await page.getByRole('tab', { name: 'Email code' }).click();
    await page.getByRole('tab', { name: 'Password' }).click();

    await expect(userIdField(page)).toBeVisible();
    await expect(passwordField(page)).toBeVisible();
    await expect(signInButton(page)).toBeVisible();
  });

  test('password-reset page links back to sign in', async ({ page }) => {
    await page.getByRole('link', { name: 'Forgot?' }).click();
    await page.getByRole('link', { name: 'Back to sign in' }).click();

    await expect(page).toHaveURL(loginUrl());
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });
});
