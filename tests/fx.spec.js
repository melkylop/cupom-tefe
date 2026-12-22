const { test, expect } = require('@playwright/test');

/**
 * Camada de interação (fx.js / fx.css / scene3d.js).
 * Garante que os efeitos não quebram segurança, acessibilidade nem o conteúdo.
 */

// Erros de JS e violações de CSP / Trusted Types aparecem no console.
const watchErrors = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // Avisos que já existiam e não têm relação com a camada FX
    if (/frame-ancestors/.test(t)) return;
    if (/Failed to load resource|ERR_|net::/.test(t)) return; // fontes externas offline no CI
    errors.push(`console: ${t}`);
  });
  return errors;
};

const scrollThrough = async (page) => {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= h; y += 600) {
    await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y);
    await page.waitForTimeout(80);
  }
};

test.describe('Camada FX — segurança e robustez', () => {
  for (const path of ['/index.html', '/pagamento.html?plano=brocado', '/politica-de-privacidade.html', '/termos-de-uso.html']) {
    test(`sem erros de JS nem violações de CSP/Trusted Types em ${path}`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(path);
      await page.mouse.move(300, 300);
      await page.mouse.move(900, 400, { steps: 8 });
      await scrollThrough(page);
      await page.mouse.move(700, 500, { steps: 5 });
      await page.waitForTimeout(300);
      expect(errors).toEqual([]);
    });
  }

  test('marca <html> com as classes da camada FX', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('html')).toHaveClass(/\bfx\b/);
  });
});

test.describe('Camada FX — acessibilidade', () => {
  test('títulos divididos em letras mantêm o nome acessível', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.getByRole('heading', { name: 'COMO FUNCIONA', level: 2 })).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'ESCOLHA SUA ÓRBITA', level: 2 })).toHaveCount(1);
    // o slide troca a cada 3,5 s: o título pode estar num slide oculto naquele instante
    await expect(page.getByRole('heading', { name: 'FOME EM DOBRO.', level: 2, includeHidden: true })).toHaveCount(1);
    // As letras animadas ficam fora da árvore de acessibilidade
    await expect(page.locator('.how-title .split').first()).toHaveAttribute('aria-hidden', 'true');
  });

  test('a marca continua com o mesmo nome acessível', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('a.brand')).toHaveAccessibleName(/CUPOM●TEFÉ/);
  });

  test('o conteúdo revelado ao rolar fica todo visível', async ({ page }) => {
    await page.goto('/index.html');
    await scrollThrough(page);
    await page.waitForTimeout(1200);
    const hidden = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-reveal], [data-reveal-title]'))
        .filter((el) => !el.classList.contains('is-in')).length);
    expect(hidden).toBe(0);
  });

  test('o botão de som continua alternando o estado', async ({ page }) => {
    await page.goto('/index.html');
    const btn = page.locator('#soundBtn');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    await expect(btn).toContainText('Som on');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'false');
  });
});

test.describe('Camada FX — prefers-reduced-motion', () => {
  test('sem efeitos de hover e nada escondido', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    await expect(page.locator('html')).not.toHaveClass(/fx-hover/);
    await expect(page.locator('.cursor')).toHaveCount(0);
    await expect(page.locator('.hero-dots')).toHaveCount(0);
    await expect(page.locator('[data-reveal]')).toHaveCount(0);
  });
});

test.describe('Camada FX — mouse', () => {
  test('mantém o cursor do sistema (sem cursor customizado)', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('html')).toHaveClass(/fx-hover/);
    await expect(page.locator('html')).not.toHaveClass(/fx-cursor/);
    await expect(page.locator('.cursor')).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe('auto');
  });

  test('a foto do topo só reage com o cursor em cima dela', async ({ page }) => {
    await page.goto('/index.html');
    // o cursor "pula" para um canto vazio do carrossel: pausa a troca automática
    // sem passar por cima da foto no caminho
    const car = await page.locator('#carousel').boundingBox();
    await page.mouse.move(car.x + 6, car.y + car.height - 6);
    await page.mouse.move(car.x + 30, car.y + car.height - 20);
    const card = page.locator('.slide.active .dobro');
    await expect(card).not.toHaveClass(/is-hover/);
    expect(Number(await card.evaluate((el) => el.style.getPropertyValue('--hx')) || 0)).toBe(0);
    // cursor sobre a foto: inclina
    const box = await card.boundingBox();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3, { steps: 4 });
    await expect(card).toHaveClass(/is-hover/);
    await expect.poll(() => card.evaluate((el) => Number(el.style.getPropertyValue('--hx')))).toBeLessThan(-0.1);
  });
});

test.describe('Topo — fotos "em dobro"', () => {
  test('cada slide tem uma foto local com texto alternativo', async ({ page }) => {
    await page.goto('/index.html');
    const imgs = page.locator('.slide .dobro img');
    await expect(imgs).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const img = imgs.nth(i);
      await expect(img).toHaveAttribute('alt', /\S{3,}/);
      await expect(img).toHaveAttribute('src', /^img\/hero-.+\.webp$/);
    }
    // a foto do slide visível carrega de verdade
    await expect.poll(() => imgs.first().evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
  });

  test('a troca automática dos slides acontece a cada 3,5 s', async ({ page }) => {
    await page.goto('/index.html');
    const ms = await page.locator('#hero').evaluate((el) => getComputedStyle(el).getPropertyValue('--autoplay').trim());
    expect(ms).toBe('3500ms');
  });

  for (const [w, h] of [[1366, 605], [1280, 590], [1440, 770], [1920, 950]]) {
    test(`título e subtítulo de cada slide cabem na tela sem rolar (${w}×${h})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' }); // sem troca automática durante a medição
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/index.html');
      await page.evaluate(() => document.fonts.ready);
      for (let i = 0; i < 3; i++) {
        const r = await page.evaluate((i) => {
          document.querySelectorAll('.slide').forEach((s, k) => s.classList.toggle('active', k === i));
          const s = document.querySelectorAll('.slide')[i];
          const t = s.querySelector('.big-title').getBoundingClientRect();
          const d = s.querySelector('.slide-desc').getBoundingClientRect();
          const c = document.querySelector('.carousel-controls').getBoundingClientRect();
          return { top: t.top, bottom: d.bottom, controls: c.top, vh: innerHeight };
        }, i);
        expect(r.top, `slide ${i + 1}`).toBeGreaterThanOrEqual(0);
        expect(r.bottom, `slide ${i + 1}: subtítulo acima das setas`).toBeLessThanOrEqual(r.controls);
        expect(r.bottom, `slide ${i + 1}: subtítulo dentro da tela`).toBeLessThanOrEqual(r.vh);
      }
    });
  }

  test('os títulos falam em "dobro", não em "par"', async ({ page }) => {
    await page.goto('/index.html');
    // os slides 2 e 3 ficam ocultos até a vez deles
    await expect(page.getByRole('heading', { name: 'PIZZA TÃO BOA QUE VEM EM DOBRO.', includeHidden: true })).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'AÇAÍ QUE VEM EM DOBRO.', includeHidden: true })).toHaveCount(1);
    await expect(page.locator('.hero')).not.toContainText(/EM PAR/);
  });
});

test.describe('Marca e rodapé', () => {
  test('o planetinha fica à direita de "TEFÉ", do tamanho da palavra', async ({ page }) => {
    await page.goto('/index.html');
    await page.evaluate(() => document.fonts.ready);
    const planet = page.locator('.brand .brand-planet');
    await expect(planet).toHaveAttribute('aria-hidden', 'true');
    await expect(planet).toHaveClass(/is-ready|is-fallback/, { timeout: 5000 });
    const name = await page.locator('.brand-name').boundingBox();
    const box = await planet.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(name.x + name.width - 1);       // à direita
    expect(box.x - (name.x + name.width)).toBeLessThan(8);                // colado na palavra
    expect(Math.abs(box.height - name.height)).toBeLessThan(name.height * 0.1); // mesma altura
    // a marca continua com o mesmo nome acessível
    await expect(page.getByRole('link', { name: /CUPOM●TEFÉ/ })).toHaveCount(1);
  });

  test('o WhatsApp do rodapé é um botão verde e legível', async ({ page }) => {
    await page.goto('/index.html');
    const wa = page.locator('.footer-bottom a.footer-wa');
    await expect(wa).toHaveAccessibleName('WhatsApp');
    await expect(wa).toHaveCSS('background-color', 'rgb(37, 211, 102)');
    await expect(wa).toHaveCSS('color', 'rgb(10, 10, 10)');
    await expect(wa).toHaveAttribute('rel', /noopener/);
  });
});

test.describe('Modelos 3D (WebGL)', () => {
  test('a logo do rodapé vira 3D ou mantém o SVG original como reserva', async ({ page }) => {
    await page.goto('/index.html');
    await page.locator('#contato').scrollIntoViewIfNeeded();
    const logo = page.locator('.footer-logo');
    await expect(logo).toHaveClass(/is-ready|is-fallback/, { timeout: 5000 });
    if (await logo.evaluate((el) => el.classList.contains('is-ready'))) {
      await expect(logo.locator('canvas')).toHaveCount(1);
    } else {
      await expect(logo.locator('svg')).toBeVisible();
    }
  });

  test('os palcos 3D são decorativos (aria-hidden)', async ({ page }) => {
    await page.goto('/index.html');
    const hosts = page.locator('[data-scene]');
    const n = await hosts.count();
    expect(n).toBe(5); // lua, planeta, cupom, logo do rodapé e planetinha da marca
    for (let i = 0; i < n; i++) await expect(hosts.nth(i)).toHaveAttribute('aria-hidden', 'true');
  });
});

test.describe('Ícone da aba', () => {
  test('o favicon é o planeta da marca, com reservas em PNG', async ({ page, request }) => {
    await page.goto('/index.html');
    await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', 'favicon.svg');
    await expect(page.locator('link[rel="icon"][type="image/png"]')).toHaveAttribute('href', 'favicon-32.png');
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', 'apple-touch-icon.png');
    const svg = await (await request.get('/favicon.svg')).text();
    expect(svg).toContain('#FFCC00'); // corpo amarelo
    expect(svg).toContain('#FFF6E0'); // anel creme
    for (const f of ['favicon-32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.svg']) {
      expect((await request.get(`/${f}`)).ok(), f).toBe(true);
    }
    const man = await (await request.get('/site.webmanifest')).json();
    expect(man.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512')).toBe(true);
  });
});

test.describe('"Como funciona" — os passos em destaque', () => {
  test('o título é menor que antes e os passos são o destaque', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/index.html');
    const fs = await page.locator('#como-funciona .how-title').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fs).toBeLessThanOrEqual(64);
    const other = await page.locator('.faq-titlebox .how-title').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(other).toBeGreaterThan(fs * 1.5); // os outros títulos continuam grandes
  });

  for (const [w, h] of [[1366, 768], [1024, 768], [768, 1024], [390, 844]]) {
    test(`"ESCOLHA SUA ÓRBITA" tem o tamanho de "COMO FUNCIONA" (${w}×${h})`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/index.html');
      const size = (sel) => page.locator(sel).evaluate((el) => getComputedStyle(el).fontSize);
      expect(await size('.plans-titlebox .how-title')).toBe(await size('#como-funciona .how-title'));
    });
  }

  test('clicar num passo destaca o botão e atualiza "Passo X de 4"', async ({ page }) => {
    await page.goto('/index.html');
    const s2 = page.locator('.how-step[data-step="2"]');
    await s2.click();
    await expect(s2).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.how-step[data-step="1"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#howStepNum')).toHaveText('2');
    await expect(page.locator('#howDetail')).toHaveAttribute('data-step', '2');
    await expect(s2.locator('.step-num')).toHaveCSS('background-color', 'rgb(232, 60, 38)');
    await expect(s2).toHaveCSS('background-color', 'rgb(255, 204, 0)');
    await expect(page.locator('.how-cta')).toHaveAttribute('href', '#planos');
  });

  test('a lua 3D não cobre os botões dos passos', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/index.html');
    await page.evaluate(() => document.fonts.ready);
    const moon = page.locator('[data-scene="moon"]');
    await page.locator('#como-funciona').scrollIntoViewIfNeeded();
    await expect(moon).not.toHaveClass(/is-off/);
    // os dois medidos em relação ao mesmo .how-inner (offsetParent)
    const [moonTop, stepsBottom] = await page.evaluate(() => {
      const host = document.querySelector('[data-scene="moon"]');
      const st = document.querySelector('.how-steps');
      return [host.offsetTop, st.offsetTop + st.offsetHeight];
    });
    expect(moonTop).toBeGreaterThanOrEqual(stepsBottom);
  });
});

test.describe('Planos cabem na tela', () => {
  for (const [w, h] of [[1366, 768], [1280, 720], [1024, 768], [390, 844]]) {
    test(`cada card de plano cabe inteiro em ${w}×${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/index.html');
      await page.evaluate(() => document.fonts.ready);
      // ~110 px de barra do navegador num notebook / celular
      const heights = await page.locator('.plan-card').evaluateAll((els) => els.map((e) => e.offsetHeight));
      for (const ch of heights) expect(ch).toBeLessThanOrEqual(h - 110);
    });
  }

  // notebook com a barra do navegador: ~605 px úteis. Os 3 cards (com selo pendurado,
  // card do meio ampliado e sombra) cabem inteiros na tela de uma vez.
  for (const [w, h] of [[1366, 605], [1280, 590]]) {
    test(`os 3 cards cabem inteiros de uma vez em ${w}×${h}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/index.html');
      await page.evaluate(() => document.fonts.ready);
      const visual = await page.locator('.plan-card').evaluateAll((els) => {
        const top = Math.min(...els.map((c) => c.getBoundingClientRect().top)) - 18; // selo
        const bottom = Math.max(...els.map((c) => c.getBoundingClientRect().bottom)) + 8; // sombra
        return bottom - top;
      });
      expect(visual).toBeLessThanOrEqual(h);
    });
  }

  test('o planeta 3D fica acima dos cards, sem cobrir os selos', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/index.html');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.plans-titlebox').scrollIntoViewIfNeeded(); // a cena 3D só liga quando aparece
    const planet = page.locator('.plans .scene3d');
    await expect(planet).toHaveClass(/is-ready|is-fallback/, { timeout: 5000 });
    await expect(planet).not.toHaveClass(/is-off/);
    const pb = await planet.boundingBox();
    const cardsTop = await page.locator('.plan-cards').evaluate((el) => el.getBoundingClientRect().top);
    expect(pb.y + pb.height).toBeLessThanOrEqual(cardsTop - 16);
  });
});
