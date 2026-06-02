const { test, expect } = require('@playwright/test');

test.describe('FAQ accordion', () => {
  test('abrir uma pergunta fecha a anterior', async ({ page }) => {
    await page.goto('/index.html');
    const items = page.locator('.faq-item');

    await items.nth(0).locator('summary').click();
    await expect(items.nth(0)).toHaveJSProperty('open', true);

    await items.nth(1).locator('summary').click();
    await expect(items.nth(1)).toHaveJSProperty('open', true);
    await expect(items.nth(0)).toHaveJSProperty('open', false);
  });
});

test.describe('Seção "Como funciona"', () => {
  test('clicar num passo mostra o detalhe correspondente', async ({ page }) => {
    await page.goto('/index.html');

    await page.locator('.how-step[data-step="3"]').click();
    await expect(page.locator('.how-detail p[data-step="3"]')).toBeVisible();
    await expect(page.locator('.how-detail p[data-step="1"]')).toBeHidden();
    await expect(page.locator('.how-step[data-step="3"]')).toHaveClass(/active/);
  });
});
