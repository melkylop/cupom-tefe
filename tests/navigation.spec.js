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

  test('o skip link leva o foco do teclado para o conteúdo (o próximo Tab não volta ao menu)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    await page.keyboard.press('Tab');
    await expect(page.locator('a.skip-link')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#hero')).toBeFocused();
    await page.keyboard.press('Tab');
    const inHero = await page.evaluate(() => document.getElementById('hero').contains(document.activeElement));
    expect(inHero).toBe(true);
  });

  test('o link "Planos" do menu leva o foco para a seção de planos', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    await page.locator('.topnav a[href="#planos"]').first().click();
    await expect(page.locator('#planos')).toBeFocused();
    await expect(page.locator('#planos')).toBeInViewport();
  });

  test('a home tem um único <main> com as seções (e o rodapé fora dele)', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('main #hero')).toHaveCount(1);
    await expect(page.locator('main #planos')).toHaveCount(1);
    await expect(page.locator('main footer')).toHaveCount(0);
  });
});
