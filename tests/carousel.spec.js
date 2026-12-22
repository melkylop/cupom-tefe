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

test.describe('Carrossel hero — autoplay', () => {
  test('pausa enquanto o foco do teclado está no topo e volta a girar quando sai', async ({ page }) => {
    await page.clock.install();
    await page.goto('/index.html');
    const slide = (i) => page.locator('.slide').nth(i);
    await page.clock.fastForward(3600);
    await expect(slide(1)).toHaveClass(/active/);

    await page.keyboard.press('Tab'); // modo teclado
    await page.locator('#nextBtn').focus();
    await expect(page.locator('#hero')).toHaveClass(/is-paused/);
    await page.clock.fastForward(8000);
    await expect(slide(1)).toHaveClass(/active/);

    await page.locator('#nextBtn').blur();
    await page.clock.fastForward(3600);
    await expect(slide(2)).toHaveClass(/active/);
  });
});

test.describe('Carrossel hero — swipe', () => {
  test.use({ hasTouch: true });

  const swipe = (page, dx, dy) => page.evaluate(([dx, dy]) => {
    const el = document.getElementById('carousel');
    const t = (x, y) => new Touch({ identifier: 1, target: el, screenX: x, screenY: y, clientX: x, clientY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { changedTouches: [t(300, 300)], touches: [t(300, 300)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchend', { changedTouches: [t(300 + dx, 300 + dy)], bubbles: true }));
  }, [dx, dy]);

  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
  });

  test('arrastar para o lado troca o slide', async ({ page }) => {
    await swipe(page, -90, 10);
    await expect(page.locator('.slide').nth(1)).toHaveClass(/active/);
  });

  test('rolar a página com o dedo torto não troca o slide', async ({ page }) => {
    await swipe(page, -70, 160);
    await expect(page.locator('.slide').nth(0)).toHaveClass(/active/);
  });
});
