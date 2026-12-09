import { expect, test } from '@playwright/test';

test.describe('Tool - OTP code generator', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Date.now = () => 1609477200000; // Jan 1, 2021
    });
    await page.goto('/otp-generator');
  });

  test('Has title', async ({ page }) => {
    await expect(page).toHaveTitle('OTP code generator - DGTools');
  });

  test('Secret hexa value is computed from provided secret', async ({ page }) => {
    await page.getByPlaceholder('Paste your TOTP secret...').fill('EXPLORETOOLS');

    const secretInHex = await page.getByPlaceholder('Secret in hex will be displayed here').inputValue();

    expect(secretInHex).toEqual('25deb744937397');
  });

  test('OTP is generated from the provided secret', async ({ page }) => {
    await page.getByPlaceholder('Paste your TOTP secret...').fill('EXPLORETOOLS');

    const previousOtp = await page.getByTestId('previous-otp').innerText();
    const currentOtp = await page.getByTestId('current-otp').innerText();
    const nextOtp = await page.getByTestId('next-otp').innerText();

    expect(previousOtp.trim()).toEqual('106343');
    expect(currentOtp.trim()).toEqual('238930');
    expect(nextOtp.trim()).toEqual('616696');
  });

  test('You can generate a new random secret', async ({ page }) => {
    const secretInput = page.getByPlaceholder('Paste your TOTP secret...');
    const initialSecret = await secretInput.inputValue();

    await page.getByTestId('refresh-secret').click();

    await expect(secretInput).not.toHaveValue(initialSecret);
  });
});
