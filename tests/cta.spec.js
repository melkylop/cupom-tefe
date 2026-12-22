const { test, expect } = require('@playwright/test');

test.describe('CTAs da home', () => {
  test('os botões "QUERO ESSE" levam ao pagamento com o plano certo', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('a[href="pagamento.html?plano=fastio"]')).toHaveCount(1);
    await expect(page.locator('a[href="pagamento.html?plano=brocado"]')).toHaveCount(1);
    await expect(page.locator('a[href="pagamento.html?plano=larica"]')).toHaveCount(1);
  });

  test('"QUERO SER PARCEIRO" abre o WhatsApp com rel seguro', async ({ page }) => {
    await page.goto('/index.html');
    const partner = page.getByRole('link', { name: 'QUERO SER PARCEIRO' });
    await expect(partner).toHaveAttribute('href', /^https:\/\/wa\.me\//);
    await expect(partner).toHaveAttribute('rel', /noopener/);
    await expect(partner).toHaveAttribute('target', '_blank');
  });

  test('links externos do rodapé usam rel="noopener"', async ({ page }) => {
    await page.goto('/index.html');
    const externals = page.locator('.footer-bottom a[target="_blank"]');
    const count = await externals.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      await expect(externals.nth(i)).toHaveAttribute('rel', /noopener/);
    }
  });
});

test.describe('Página de pagamento', () => {
  test('mostra o plano vindo da URL', async ({ page }) => {
    await page.goto('/pagamento.html?plano=brocado');
    await expect(page.locator('#payPlanName')).toHaveText('Plano Brocado');
    await expect(page.locator('#payPrice')).toHaveText('R$ 39,90');
  });

  test('monta o link de WhatsApp com mensagem pré-preenchida', async ({ page }) => {
    await page.goto('/pagamento.html?plano=fastio');
    await expect(page.locator('#waHelp')).toHaveAttribute('href', /^https:\/\/wa\.me\/5597999038833\?text=/);
    await expect(page.locator('#waPix')).toHaveAttribute('href', /^https:\/\/wa\.me\/5597999038833\?text=/);
  });

  test('plano inválido na URL não quebra a página (fallback seguro)', async ({ page }) => {
    await page.goto('/pagamento.html?plano=<script>alert(1)</script>');
    await expect(page.locator('#payPlanName')).toHaveText('sua assinatura');
    // Garante que nenhum script foi injetado a partir do parâmetro
    await expect(page.locator('#payPlanName')).not.toContainText('<script>');
  });

  test('a página de pagamento está marcada como noindex', async ({ page }) => {
    await page.goto('/pagamento.html?plano=fastio');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('copiar o código Pix: dois cliques rápidos não prendem o botão em "copiado"', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.clock.install();
    await page.goto('/pagamento.html?plano=brocado');
    const btn = page.locator('#copyPix');
    await btn.click();
    await expect(btn).toHaveText('Código copiado ✓');
    await btn.click();
    await expect(btn).toHaveText('Código copiado ✓');
    const code = (await page.locator('#pixCode').textContent()).trim();
    expect(code).toContain('sandesmelky@gmail.com');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
    await page.clock.fastForward(2100);
    await expect(btn).toHaveText('Copiar código Pix');
  });

  test('sem link de checkout configurado, a opção de cartão fica escondida', async ({ page }) => {
    await page.goto('/pagamento.html?plano=brocado');
    await expect(page.locator('#checkoutLink')).toBeHidden();
  });
});

test.describe('Dados de contato reais', () => {
  for (const pagina of ['index.html', 'pagamento.html', 'politica-de-privacidade.html', 'termos-de-uso.html']) {
    test(`${pagina}: sem número, CNPJ ou e-mail provisório; WhatsApp, e-mail e CPF certos; rodapé sem e-mail`, async ({ page, request }) => {
      const html = await (await request.get('/' + pagina)).text();
      expect(html).not.toContain('559700000000');
      expect(html).not.toContain('00.000.000/0001-00');
      expect(html).not.toMatch(/(contato|privacidade|security)@cupomtefe/);

      await page.goto('/' + pagina);
      // identificação exigida pelo Decreto 7.962/2013 (nome, CPF e endereço físico)
      const copy = page.locator('.footer-copy');
      await expect(copy).toContainText('Melkyzedek Lopes Sandes');
      await expect(copy).toContainText('CPF 010.701.842-09');
      await expect(copy).toContainText('ET Emmade, 300 – Tefé/AM');
      const wa = page.locator('a[href*="wa.me"]');
      for (let i = 0; i < await wa.count(); i++) {
        await expect(wa.nth(i)).toHaveAttribute('href', /^https:\/\/wa\.me\/5597999038833(\?text=|$)/);
      }
      const mail = page.locator('a[href^="mailto:"]');
      for (let i = 0; i < await mail.count(); i++) {
        await expect(mail.nth(i)).toHaveAttribute('href', 'mailto:iwakatech@gmail.com');
      }
      // no rodapé o contato é só pelo WhatsApp: sem botão de e-mail
      await expect(page.locator('footer a[href^="mailto:"]')).toHaveCount(0);
      await expect(page.locator('footer')).not.toContainText('@');
    });
  }

  test('o e-mail continua nos Termos, na Política de Privacidade e nos dados estruturados', async ({ page }) => {
    for (const pagina of ['termos-de-uso.html', 'politica-de-privacidade.html']) {
      await page.goto('/' + pagina);
      await expect(page.locator('main a[href="mailto:iwakatech@gmail.com"]').first()).toBeVisible();
    }
    await page.goto('/index.html');
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.map((t) => JSON.parse(t)).some((d) => d.email === 'iwakatech@gmail.com')).toBe(true);
  });
});
