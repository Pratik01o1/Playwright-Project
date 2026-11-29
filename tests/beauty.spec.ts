import { expect as playwrightExpect, test, type Page } from '@playwright/test';

const expect = playwrightExpect.configure({ timeout: 15_000 });

const homeUrl = 'https://www.shoppersstack.com/';
const beautyUrl = `${homeUrl}beauty_products`;

const beautyLink = (page: Page) =>
  page.getByRole('link', { name: 'Beauty', exact: true }).first();

const lipstickImage = (page: Page) =>
  page.getByRole('img', { name: 'maybelline lipstick', exact: true });

test.describe('Beauty products page', () => {
  test('Beauty is reachable from site navigation', async ({ page }) => {
    await page.goto(homeUrl);
    await beautyLink(page).click();

    await expect(page).toHaveURL(beautyUrl);
  });

  test('Beauty page loads with its breadcrumb', async ({ page }) => {
    await page.goto(beautyUrl);

    await expect(page).toHaveTitle('ShoppersStack | Beauty');
    await expect(
      page.getByRole('navigation', { name: 'breadcrumb' })
        .getByRole('link', { name: 'Beauty', exact: true }),
    ).toBeVisible();
  });

  test('Beauty products are displayed', async ({ page }) => {
    await page.goto(beautyUrl);

    await expect(lipstickImage(page)).toBeVisible();
  });

  test('a product card shows its name and price details', async ({ page }) => {
    await page.goto(beautyUrl);

    for (const detail of ['maybelline lipstick', '₹249', '₹270', '8% off']) {
      await expect(page.getByText(detail, { exact: true })).toBeVisible();
    }
  });

  test('the sample product image has accessible text and loads', async ({ page }) => {
    await page.goto(beautyUrl);

    const image = lipstickImage(page);
    await expect(image).toBeVisible();
    await expect.poll(() =>
      image.evaluate(element => (element as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
  });

  test('opening a product displays its detail page', async ({ page }) => {
    await page.goto(beautyUrl);
    await lipstickImage(page).click();

    await expect(page).toHaveURL(/\/products_page\/\d+$/);
    await expect(
      page.getByRole('heading', { name: 'maybelline lipstick', exact: true }),
    ).toBeVisible();
  });

  test('product details include brand, price, and reviews', async ({ page }) => {
    await page.goto(beautyUrl);
    await lipstickImage(page).click();

    await expect(page.getByRole('heading', { name: 'maybelline', exact: true })).toBeVisible();
    await expect(page.getByText('₹249', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Reviews' })).toBeVisible();
  });

  test('browser Back returns from product details to Beauty', async ({ page }) => {
    await page.goto(beautyUrl);
    await lipstickImage(page).click();
    await expect(page).toHaveURL(/\/products_page\/\d+$/);

    await page.goBack();

    await expect(page).toHaveURL(beautyUrl);
    await expect(lipstickImage(page)).toBeVisible();
  });

  test('the Beauty navigation link can be activated by keyboard', async ({ page }) => {
    await page.goto(homeUrl);

    const link = beautyLink(page);
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(beautyUrl);
  });

  test('key navigation and a product remain visible on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 829 });
    await page.goto(beautyUrl);

    await expect(beautyLink(page)).toBeVisible();
    await expect(lipstickImage(page)).toBeVisible();
  });
});
