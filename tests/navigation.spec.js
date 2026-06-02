const { test, expect } = require('@playwright/test');

test.describe('Menu mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('abre e fecha com o botão hambúrguer e atualiza aria-expanded', async ({ page }) => {
    await page.goto('/index.html');
    const toggle = page.locator('#navToggle');

    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await toggle.click();
    await expect(page.locator('.topnav')).toHaveClass(/open/);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#navMenu')).toBeVisible();

    await toggle.click();
    await expect(page.locator('.topnav')).not.toHaveClass(/open/);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  test('clicar num link do menu fecha o painel', async ({ page }) => {
    await page.goto('/index.html');
    await page.locator('#navToggle').click();
    await page.locator('#navMenu a[href="#planos"]').click();
    await expect(page.locator('.topnav')).not.toHaveClass(/open/);
  });

  test('tecla Esc fecha o menu aberto', async ({ page }) => {
    await page.goto('/index.html');
    await page.locator('#navToggle').click();
    await expect(page.locator('.topnav')).toHaveClass(/open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('.topnav')).not.toHaveClass(/open/);
  });
});

test.describe('Acessibilidade estrutural', () => {
  test('a página tem exatamente um H1', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test('o skip link existe e aponta para o conteúdo', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#hero');
  });
});
