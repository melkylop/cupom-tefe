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
    await expect(page.locator('#waHelp')).toHaveAttribute('href', /wa\.me\/\d+\?text=/);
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

  test('copiar a chave Pix: dois cliques rápidos não prendem o botão em "copiada"', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.clock.install();
    await page.goto('/pagamento.html?plano=brocado');
    const btn = page.locator('#copyPix');
    await btn.click();
    await expect(btn).toHaveText('Chave copiada ✓');
    await btn.click();
    await expect(btn).toHaveText('Chave copiada ✓');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('contato@cupomtefe.com.br');
    await page.clock.fastForward(2100);
    await expect(btn).toHaveText('Copiar chave Pix');
  });

  test('sem link de checkout configurado, a opção de cartão fica escondida', async ({ page }) => {
    await page.goto('/pagamento.html?plano=brocado');
    await expect(page.locator('#checkoutLink')).toBeHidden();
  });
});
