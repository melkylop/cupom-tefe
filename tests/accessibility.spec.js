const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

/**
 * Verificação automática de acessibilidade (WCAG 2.1 A/AA) com axe-core.
 * A regra "color-contrast" é desativada porque o design cartoon usa cores
 * intencionalmente vibrantes — o ajuste fino de contraste é uma etapa de
 * design à parte. As demais violações sérias/críticas NÃO são toleradas.
 */
const scan = async (page) =>
  new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .disableRules(['color-contrast'])
    .analyze();

const onlySerious = (violations) =>
  violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');

for (const path of ['/index.html', '/pagamento.html?plano=experiente', '/politica-de-privacidade.html', '/termos-de-uso.html']) {
  test(`sem violações sérias/críticas de acessibilidade em ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await scan(page);
    const serious = onlySerious(results.violations);
    // Mensagem amigável em caso de falha
    expect(serious, JSON.stringify(serious.map((v) => v.id), null, 2)).toEqual([]);
  });
}
