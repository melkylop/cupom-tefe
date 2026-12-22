const { test, expect } = require('@playwright/test');

// Preços e âncoras de preço dos planos (Fastio · Brocado · Larica total)
const PLANS = [
  { name: 'FASTIO', price: '29,90', moment: null, save: /^Economize até R\$\s210 por mês$/ },
  { name: 'BROCADO', price: '39,90', moment: 'Todo fim de semana em dobro', save: /^Economize até R\$\s350 por mês$/ },
  { name: 'LARICA TOTAL', price: '99,90', moment: 'Todos os parceiros em dobro', save: /sem limite/ },
];

test.describe('Planos — preços e âncoras', () => {
  test('cada card mostra nome, preço, momento de uso e economia', async ({ page }) => {
    await page.goto('/index.html');
    const cards = page.locator('.plan-card');
    await expect(cards).toHaveCount(3);
    for (const [i, p] of PLANS.entries()) {
      const card = cards.nth(i);
      await expect(card.locator('h3')).toHaveText(p.name);
      await expect(card.locator('.plan-card-price strong')).toHaveText(p.price);
      if (p.moment) await expect(card.locator('.plan-moment')).toHaveText(p.moment);
      else await expect(card.locator('.plan-moment')).toHaveCount(0);
      await expect(card.locator('.plan-save')).toHaveText(p.save);
    }
    // os nomes antigos não aparecem mais
    await expect(page.locator('#planos')).not.toContainText(/Explorador|Iniciante|Experiente|Profissional/i);
  });

  test('só o Larica total tem cupons ilimitados, com uso justo explicado', async ({ page }) => {
    await page.goto('/index.html');
    const cards = page.locator('.plan-card');
    await expect(cards.nth(0)).not.toContainText(/ilimitad/i);
    await expect(cards.nth(1)).not.toContainText(/ilimitad/i);
    await expect(cards.nth(2).locator('li', { hasText: 'ilimitados' })).toHaveText('✦ Cupons ilimitados*');
    const note = page.locator('.plan-footnote');
    await expect(note).toContainText('*Uso justo: até 1 cupom por parceiro por mês.');
    await expect(note).not.toContainText('**');
    await expect(page.locator('main')).not.toContainText('por parceiro por dia');
    await page.goto('/termos-de-uso.html');
    await expect(page.locator('main')).toContainText('até 1 cupom por parceiro por mês');
    await expect(page.locator('main')).not.toContainText('por parceiro por dia');
  });

  test('cupons liberados por plano, sem "1 + 1" nos cards', async ({ page }) => {
    await page.goto('/index.html');
    const cards = page.locator('.plan-card');
    await expect(cards.nth(0).locator('li')).toHaveText(['✦ 3 cupons liberados', '✦ Ofertas mensais']);
    await expect(cards.nth(1).locator('li').first()).toHaveText('✦ 5 cupons liberados');
    await expect(cards.nth(2).locator('li').first()).toHaveText('✦ Acesso total');
    await expect(page.locator('#planos')).not.toContainText(/1\s*\+\s*1/);
    await expect(cards.nth(0)).not.toContainText(/lanchonete|date/i);
  });

  test('a economia "até R$ X" é cupons × R$ 70, sem nota de "economia estimada"', async ({ page }) => {
    await page.goto('/index.html');
    const note = page.locator('.plan-footnote');
    await expect(note).not.toContainText(/economia estimada|R\$\s*70|R\$\s*55/i);
    // a nota é letra pequena (11 px)
    expect(await note.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeLessThanOrEqual(11);
    // cupons × R$ 70 (item grátis mais caro): Fastio 3 × 70 = 210 · Brocado 5 × 70 = 350
    const cards = page.locator('.plan-card');
    for (const [i, coupons] of [[0, 3], [1, 5]]) {
      await expect(cards.nth(i)).toContainText(`${coupons} cupons liberados`);
      await expect(cards.nth(i).locator('.plan-save b')).toHaveText(`R$ ${coupons * 70}`);
    }
  });

  test('os cupons não acumulam: zeram ao completar 30 dias (cards, FAQ e Termos)', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('.plan-footnote'))
      .toContainText('são liberados todo mês e zeram ao completar 30 dias: os que sobrarem não acumulam.');
    const faq = page.locator('.faq details', { hasText: 'Os cupons acumulam?' });
    await expect(faq).toContainText('o saldo zera assim que se completam 30 dias');
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const qa = ld.map((t) => JSON.parse(t)).flatMap((d) => d.mainEntity || [])
      .find((q) => q.name === 'Os cupons acumulam?');
    expect(qa.acceptedAnswer.text).toContain('o saldo zera assim que se completam 30 dias');
    await expect(page.locator('main')).not.toContainText(/in[íi]cio de m[êe]s/i);
    await page.goto('/termos-de-uso.html');
    await expect(page.locator('main')).toContainText('o saldo é zerado assim que se completam 30 dias');
    await expect(page.locator('main')).not.toContainText(/in[íi]cio de m[êe]s/i);
  });

  test('Brocado e Larica total mostram o preço de fundador e o preço normal riscado', async ({ page }) => {
    await page.goto('/index.html');
    const cards = page.locator('.plan-card');
    await expect(cards.nth(0).locator('.plan-founder')).toHaveCount(0); // Fastio não tem
    for (const [i, normal] of [[1, 'R$ 69,90'], [2, 'R$ 149,90']]) {
      const founder = cards.nth(i).locator('.plan-card-price .plan-founder');
      await expect(founder).toHaveText(`Preço de fundador preço normal ${normal}`);
      await expect(founder.locator('s')).toHaveText(normal);
      await expect(founder.locator('s')).toHaveCSS('text-decoration-line', 'line-through');
    }
    await page.goto('/termos-de-uso.html');
    await expect(page.locator('main')).toContainText('são preços de fundador');
    await expect(page.locator('main')).toContainText('R$ 69,90 e R$ 149,90 por mês');
  });

  test('o Brocado destaca o preço por dia (R$ 39,90 ÷ 30): mais barato que um cafezinho', async ({ page }) => {
    await page.goto('/index.html');
    const perDay = (39.9 / 30).toFixed(2).replace('.', ',');
    const coffee = page.locator('.plan-featured .plan-coffee');
    await expect(coffee.locator('.plan-day')).toHaveText(`R$ ${perDay} por dia`);
    await expect(coffee).toContainText('mais barato que um cafezinho!');
    await expect(page.locator('.plan-featured .featured-tag')).toHaveText('Mais escolhido');
  });

  test('o selo do cafezinho não cobre o nome, o preço nem o selo "Mais escolhido"', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // sem animação de entrada
    for (const [w, h] of [[1366, 605], [1024, 768], [915, 412], [901, 600], [768, 1024], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/index.html');
      await page.evaluate(() => document.fonts.ready);
      const hits = await page.locator('.plan-featured').evaluate((card) => {
        const hit = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
        // mede sem as inclinações (do card, do selo e da etiqueta) e sem a xícara decorativa
        // (sem transição/animação: a troca de transform vale na hora da medição)
        const coffee = card.querySelector('.plan-coffee');
        const tag = card.querySelector('.featured-tag');
        for (const [el, t] of [[card, 'none'], [coffee, 'none'], [tag, 'translateX(-50%)']]) {
          el.style.transition = 'none';
          el.style.animation = 'none';
          el.style.transform = t;
        }
        card.querySelector('.plan-coffee-cup').style.display = 'none';
        const r = document.createRange();
        r.selectNodeContents(card.querySelector('h3'));
        const cb = coffee.getBoundingClientRect();
        return [
          hit(cb, r.getBoundingClientRect()),
          hit(cb, card.querySelector('.plan-card-price em').getBoundingClientRect()),
          hit(cb, tag.getBoundingClientRect()),
        ];
      });
      expect(hits, `${w}×${h}`).toEqual([false, false, false]);
    }
  });

  test('preço por cupom confere com preço ÷ cupons', async ({ page }) => {
    await page.goto('/index.html');
    const brl = (cents) => (Math.round(cents) / 100).toFixed(2).replace('.', ',');
    const cards = page.locator('.plan-card');
    await expect(cards.nth(0).locator('.plan-unit')).toHaveText(`= R$ ${brl(2990 / 3)} por cupom`); // 9,97
    await expect(cards.nth(1).locator('.plan-unit mark')).toHaveText(`= R$ ${brl(3990 / 5)} por cupom`); // 7,98
  });

  test('os números em destaque do Brocado batem com os cards', async ({ page }) => {
    await page.goto('/index.html');
    const fastio = { price: 29.9, coupons: 3 };
    const brocado = { price: 39.9, coupons: 5 };
    const diff = Math.round(brocado.price - fastio.price); // R$ 10
    const pricePct = Math.round(((brocado.price / fastio.price) - 1) * 100); // 33
    const couponPct = Math.round(((brocado.coupons / fastio.coupons) - 1) * 100); // 67
    const perCoupon = Math.round((1 - (brocado.price / brocado.coupons) / (fastio.price / fastio.coupons)) * 100); // 20
    const deal = page.locator('.plan-featured .plan-deal');
    await expect(deal.locator('.plan-deal-vs')).toHaveText('Comparado ao Fastio:');
    await expect(deal.locator('.plan-deal-stat')).toHaveText([
      `+R$ ${diff} ${pricePct}% a mais`,
      `+${couponPct}% de cupons`,
      `−${perCoupon}% em cada cupom`,
    ]);
  });

  test('no computador o Brocado aparece maior que os vizinhos', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // sem animação de entrada mexendo no transform
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/index.html');
    // escala de cada card, lida da matriz do transform (a inclinação não conta)
    const scales = await page.locator('.plan-card').evaluateAll((els) => els.map((e) => {
      const t = getComputedStyle(e).transform;
      if (t === 'none') return 1;
      const m = new DOMMatrix(t);
      return Math.hypot(m.a, m.b);
    }));
    expect(scales[1]).toBeGreaterThan(1.02);
    expect(scales[0]).toBeCloseTo(1, 2);
    expect(scales[2]).toBeCloseTo(1, 2);
  });

  test('no celular o Brocado ("Mais escolhido") vem primeiro', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/index.html');
    const tops = await page.locator('.plan-card').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    expect(tops[1]).toBeLessThan(tops[0]); // Brocado acima do Fastio
    expect(tops[0]).toBeLessThan(tops[2]); // e o Larica total por último
  });

  test('o Larica total é o card de luxo, com mais benefícios', async ({ page }) => {
    await page.goto('/index.html');
    const luxe = page.locator('.plan-card').nth(2);
    await expect(luxe).toHaveClass(/plan-luxe/);
    await expect(luxe.locator('.luxe-tag')).toHaveText('Pra quem quer esbanjar');
    await expect(luxe.locator('.plan-card-price')).toContainText(/R\$\s*99,90\s*\/mês/);
    await expect(luxe.locator('li')).toHaveCount(7);
    for (const perk of ['Selo VIP dourado no app',
      'Combos e brindes exclusivos', 'Convites para degustações e lançamentos']) {
      await expect(luxe).toContainText(perk);
    }
    await expect(page.locator('main')).not.toContainText(/anivers[áa]rio/i); // benefício retirado
    await expect(luxe.getByRole('link', { name: 'QUERO SER VIP' })).toHaveAttribute('href', 'pagamento.html?plano=larica');
  });

  test('o Brocado anual sai por R$ 438,90 (11 mensalidades, sem anunciar "mês grátis") e abre o pagamento certo', async ({ page }) => {
    await page.goto('/index.html');
    expect(Math.round(39.9 * 11 * 100)).toBe(43890); // valor de 11 mensalidades
    await expect(page.locator('main')).not.toContainText(/m[êe]s gr[áa]tis/i);
    const annual = page.locator('.plan-featured .plan-annual');
    await expect(annual).toHaveText('ou R$ 438,90 por ano →');
    await annual.click();
    await expect(page).toHaveURL(/pagamento\.html\?plano=brocado-anual$/);
    await expect(page.locator('#payPlanName')).toHaveText('Plano Brocado anual');
    await expect(page.locator('#payPrice')).toHaveText('R$ 438,90');
    await expect(page.locator('#payPeriod')).toHaveText('/ano · pagamento único');
    await page.goto('/termos-de-uso.html');
    await expect(page.locator('main')).toContainText('custa R$ 438,90 em pagamento único (o valor de 11 mensalidades');
    await expect(page.locator('main')).not.toContainText(/m[êe]s gr[áa]tis|mensalidade gr[áa]tis/i);
  });

  test('links antigos (?plano=experiente etc.) continuam funcionando', async ({ page }) => {
    for (const [old, name] of [['iniciante', 'Plano Fastio'], ['experiente', 'Plano Brocado'], ['profissional', 'Plano Larica total']]) {
      await page.goto(`/pagamento.html?plano=${old}`);
      await expect(page.locator('#payPlanName')).toHaveText(name);
    }
  });

  test('dados estruturados e página de pagamento usam os mesmos preços', async ({ page }) => {
    await page.goto('/index.html');
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const offers = ld.map((t) => JSON.parse(t)).flatMap((d) => (d.makesOffer || d.offers || []));
    const byName = Object.fromEntries(offers.map((o) => [o.name, o.price]));
    expect(byName).toEqual({
      'Plano Fastio': '29.90',
      'Plano Brocado': '39.90',
      'Plano Brocado anual': '438.90',
      'Plano Larica total': '99.90',
    });

    for (const [key, price] of [['fastio', 'R$ 29,90'], ['brocado', 'R$ 39,90'], ['larica', 'R$ 99,90']]) {
      await page.goto(`/pagamento.html?plano=${key}`);
      await expect(page.locator('#payPrice')).toHaveText(price);
      await expect(page.locator('#payPeriod')).toHaveText('/mês · sem fidelidade');
    }
  });
});
