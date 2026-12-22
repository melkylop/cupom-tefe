const { test, expect } = require('@playwright/test');

test.describe('Carrossel hero', () => {
  test.beforeEach(async ({ page }) => {
    // Sem a troca automática (7 s): numa máquina lenta ela avançava o slide
    // antes do clique e deixava estes testes instáveis.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
  });

  test('o primeiro slide começa ativo', async ({ page }) => {
    await expect(page.locator('.slide').nth(0)).toHaveClass(/active/);
  });

  test('o botão "Próximo" avança para o slide 2', async ({ page }) => {
    await page.locator('#nextBtn').click();
    await expect(page.locator('.slide').nth(1)).toHaveClass(/active/);
    await expect(page.locator('.slide').nth(0)).not.toHaveClass(/active/);
  });

  test('o botão "Anterior" volta para o último slide (loop)', async ({ page }) => {
    await page.locator('#prevBtn').click();
    await expect(page.locator('.slide').nth(2)).toHaveClass(/active/);
  });

  test('a seta direita do teclado avança o slide', async ({ page }) => {
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.slide').nth(1)).toHaveClass(/active/);
  });

  test('os dots refletem o slide ativo', async ({ page }) => {
    await page.locator('#nextBtn').click();
    // Sempre há exatamente um dot "active"
    await expect(page.locator('.dot.active')).toHaveCount(1);
  });
});
