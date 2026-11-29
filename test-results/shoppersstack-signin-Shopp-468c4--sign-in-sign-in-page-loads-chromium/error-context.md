# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: shoppersstack-signin.spec.ts >> ShoppersStack sign-in >> sign-in page loads
- Location: tests\shoppersstack-signin.spec.ts:17:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('button', { name: 'Login', exact: true })
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('button', { name: 'Login', exact: true }) with timeout 15000ms
  - waiting for getByRole('button', { name: 'Login', exact: true })

```

# Test source

```ts
  1  | import { expect, test, type Page } from '@playwright/test';
  2  | 
  3  | const signInUrl = 'https://www.shoppersstack.com/user-signin';
  4  | 
  5  | const emailField = (page: Page) => page.getByRole('textbox', { name: 'Email' });
  6  | const passwordField = (page: Page) => page.getByRole('textbox', { name: 'Password' });
  7  | const loginButton = (page: Page) => page.getByRole('button', { name: 'Login', exact: true });
  8  | 
  9  | test.describe('ShoppersStack sign-in', () => {
  10 |   test.describe.configure({ mode: 'serial' });
  11 | 
  12 |   test.beforeEach(async ({ page }) => {
  13 |     await page.goto(signInUrl);
> 14 |     await expect(loginButton(page)).toBeVisible({ timeout: 15_000 });
     |                                     ^ Error: expect(locator).toBeVisible() failed
  15 |   });
  16 | 
  17 |   test('sign-in page loads', async ({ page }) => {
  18 |     await expect(page).toHaveTitle(/ShoppersStack/);
  19 |     await expect(emailField(page)).toBeVisible();
  20 |     await expect(passwordField(page)).toBeVisible();
  21 |     await expect(loginButton(page)).toBeVisible();
  22 |   });
  23 | 
  24 |   test('empty form requires both email and password', async ({ page }) => {
  25 |     const email = emailField(page);
  26 |     const password = passwordField(page);
  27 | 
  28 |     await loginButton(page).click();
  29 | 
  30 |     await expect(email).toHaveJSProperty('validity.valueMissing', true);
  31 |     await expect(password).toHaveJSProperty('validity.valueMissing', true);
  32 |   });
  33 | 
  34 |   test('invalid email is rejected by email validation', async ({ page }) => {
  35 |     await emailField(page).fill('not-an-email');
  36 |     await passwordField(page).fill('synthetic-password');
  37 |     await loginButton(page).click();
  38 | 
  39 |     await expect(emailField(page)).toHaveJSProperty('validity.typeMismatch', true);
  40 |     await expect(page).toHaveURL(signInUrl);
  41 |   });
  42 | 
  43 |   test('wrong password is rejected without real credentials', async ({ page }) => {
  44 |     await emailField(page).fill('e2e-no-account@example.invalid');
  45 |     await passwordField(page).fill('not-a-real-password');
  46 |     await loginButton(page).click();
  47 | 
  48 |     await expect(page.getByRole('alert')).toContainText(
  49 |       'Given user ID or password is wrong',
  50 |     );
  51 |     await expect(page).toHaveURL(signInUrl);
  52 |   });
  53 | 
  54 |   test('password visibility toggle reveals and remasks the password', async ({ page }) => {
  55 |     const password = passwordField(page);
  56 |     const toggle = page.getByRole('button', { name: 'toggle password visibility' });
  57 | 
  58 |     await password.fill('synthetic-password');
  59 |     await expect(password).toHaveAttribute('type', 'password');
  60 | 
  61 |     await toggle.click();
  62 |     await expect(password).toHaveAttribute('type', 'text');
  63 |     await expect(password).toHaveValue('synthetic-password');
  64 | 
  65 |     await toggle.click();
  66 |     await expect(password).toHaveAttribute('type', 'password');
  67 |   });
  68 | });
  69 | 
```