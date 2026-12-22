const { test, expect } = require('@playwright/test');

// Celulares e tablets mais comuns (largura × altura útil da tela)
const DEVICES = {
  'iPhone SE': [375, 667],
  'iPhone 14': [390, 844],
  'iPhone Pro Max': [430, 932],
  'Galaxy (360)': [360, 780],
  'Pixel 7': [412, 915],
  'iPad mini em pé': [768, 1024],
  'iPad Air em pé': [820, 1180],
  'iPad mini deitado': [1024, 768],
};

test.describe('Celular e tablet — nada vaza para o lado', () => {
  for (const [name, [w, h]] of Object.entries(DEVICES)) {
    for (const path of ['/index.html', '/pagamento.html?plano=brocado']) {
      test(`${name} ${w}×${h}: ${path} sem rolagem horizontal`, async ({ browser }) => {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
        const page = await ctx.newPage();
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(sw).toBeLessThanOrEqual(w);
        await ctx.close();
      });
    }
  }
});

test.describe('Celular e tablet — topo', () => {
  test('no iPhone o título do slide já aparece na primeira tela', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/index.html');
    await page.evaluate(() => document.fonts.ready);
    for (let i = 0; i < 3; i++) {
      const r = await page.evaluate((i) => {
        document.querySelectorAll('.slide').forEach((s, k) => s.classList.toggle('active', k === i));
        const s = document.querySelectorAll('.slide')[i];
        return {
          title: s.querySelector('.big-title').getBoundingClientRect().bottom,
          photo: s.querySelector('.dobro').getBoundingClientRect().top,
        };
      }, i);
      expect(r.photo, `slide ${i + 1}: foto no alto`).toBeGreaterThan(0);
      expect(r.title, `slide ${i + 1}: título acima da dobra`).toBeLessThanOrEqual(700); // ~ altura útil no Safari
    }
    await ctx.close();
  });

  test('no tablet em pé o título fica ao lado da foto (como no computador)', async ({ browser }) => {
    // sem troca automática de slide durante a medição
    const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/index.html');
    await page.evaluate(() => document.fonts.ready);
    const photo = await page.locator('.slide.active .dobro').boundingBox();
    const title = await page.locator('.slide.active .big-title').boundingBox();
    expect(title.x).toBeGreaterThan(photo.x + photo.width - 10);
    await ctx.close();
  });

  test('no tablet em pé o menu vira o botão hambúrguer', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto('/index.html');
    await expect(page.locator('#navToggle')).toBeVisible();
    await expect(page.locator('#navMenu')).toBeHidden();
    await page.locator('#navToggle').tap();
    await expect(page.locator('#navMenu')).toBeVisible();
    await ctx.close();
  });

  test('no tablet deitado o menu do computador cabe numa linha só', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto('/index.html');
    await expect(page.locator('#navToggle')).toBeHidden();
    const link = page.locator('.nav-left a').first();
    const box = await link.boundingBox();
    const lh = await link.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.45);
    expect(box.height).toBeLessThan(lh * 1.6); // "Como funciona" numa linha
    await ctx.close();
  });
});

test.describe('Textos', () => {
  test('"todos os dias" não aparece em nenhuma página', async ({ page }) => {
    for (const path of ['/index.html', '/pagamento.html', '/politica-de-privacidade.html', '/termos-de-uso.html']) {
      await page.goto(path);
      const text = await page.evaluate(() => document.body.innerText + ' ' + document.body.textContent);
      expect(text.toLowerCase(), path).not.toContain('todos os dias');
    }
  });
});
