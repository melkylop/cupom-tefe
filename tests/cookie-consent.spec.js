const { test, expect } = require('@playwright/test');

test.describe('Consentimento de cookies (LGPD)', () => {
  test('o banner aparece na primeira visita', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('#cookieBanner')).toBeVisible();
  });

  test('"Aceitar todos" esconde o banner e persiste a escolha', async ({ page }) => {
    await page.goto('/index.html');
    await page.locator('#cookieAccept').click();
    await expect(page.locator('#cookieBanner')).toBeHidden();

    const consent = await page.evaluate(() => localStorage.getItem('cupomtefe_consent'));
    expect(consent).toBe('all');

    await page.reload();
    await expect(page.locator('#cookieBanner')).toBeHidden();
  });

  test('"Só essenciais" esconde o banner e persiste a escolha', async ({ page }) => {
    await page.goto('/index.html');
    await page.locator('#cookieReject').click();
    await expect(page.locator('#cookieBanner')).toBeHidden();

    const consent = await page.evaluate(() => localStorage.getItem('cupomtefe_consent'));
    expect(consent).toBe('essential');

    await page.reload();
    await expect(page.locator('#cookieBanner')).toBeHidden();
  });

  test('analytics NÃO carrega sem consentimento "all"', async ({ page }) => {
    await page.goto('/index.html');
    await page.locator('#cookieReject').click();
    const loaded = await page.evaluate(() => window.__analyticsLoaded === true);
    expect(loaded).toBe(false);
  });
});
