import { expect, test } from '@playwright/test';

test.describe('Tool - Text to Unicode', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/text-to-unicode');
  });

  test('Has correct title', async ({ page }) => {
    await expect(page).toHaveTitle('Text to Unicode - DGTools');
  });

  test('Text to unicode conversion', async ({ page }) => {
    await page.getByTestId('text-to-unicode-input').fill('dgtools');
    const unicode = await page.getByTestId('text-to-unicode-output').inputValue();

    expect(unicode).toEqual('&#101;&#120;&#112;&#108;&#111;&#114;&#101;&#45;&#116;&#111;&#111;&#108;&#115;');
  });

  test('Unicode to text conversion', async ({ page }) => {
    await page.getByTestId('unicode-to-text-input').fill('&#101;&#120;&#112;&#108;&#111;&#114;&#101;&#45;&#116;&#111;&#111;&#108;&#115;');
    const text = await page.getByTestId('unicode-to-text-output').inputValue();

    expect(text).toEqual('dgtools');
  });
});
