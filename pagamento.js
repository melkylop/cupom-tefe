/* ============================================
   Cupom Tefé — Página de pagamento
   Sem coleta de dados de cartão. Apenas roteia
   o usuário para Pix / checkout certificado / WhatsApp.
   ============================================ */

(() => {
    'use strict';

    // TODO: troque pelo número real (DDI 55 + DDD + número, só dígitos)
    const WHATSAPP = '559700000000';

    // TODO: para cada plano, cole o link do checkout do seu provedor (Mercado Pago, Stripe, etc.)
    // Deixe '' para esconder o botão de cartão e usar só Pix/WhatsApp.
    const CHECKOUT_URLS = {
        fastio: '',
        brocado: '',
        'brocado-anual': '',
        larica: ''
    };

    // Catálogo fixo (whitelist) — o parâmetro da URL nunca é inserido como HTML.
    // "\u00a0" = espaço que não quebra: no celular o "R$" nunca fica sozinho no fim da linha.
    const MONTHLY = '/mês · sem fidelidade';
    const PLANS = {
        fastio:          { name: 'Plano Fastio',        price: 'R$\u00a029,90',  unit: '/mês', period: MONTHLY, badge: 'Nível 01' },
        brocado:         { name: 'Plano Brocado',       price: 'R$\u00a039,90',  unit: '/mês', period: MONTHLY, badge: 'Nível 02' },
        'brocado-anual': { name: 'Plano Brocado anual', price: 'R$\u00a0438,90', unit: '/ano',
                           period: '/ano · pagamento único · 1 mês grátis', badge: 'Nível 02 · anual' },
        larica:          { name: 'Plano Larica total',  price: 'R$\u00a099,00',  unit: '/mês', period: MONTHLY, badge: 'Nível 03 · VIP' }
    };
    // links antigos (antes dos nomes Fastio / Brocado / Larica total) continuam funcionando
    const ALIASES = { iniciante: 'fastio', experiente: 'brocado', profissional: 'larica' };

    const has = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('plano');
    const key = has(ALIASES, raw) ? ALIASES[raw] : raw;
    const plan = has(PLANS, key) ? PLANS[key] : null;

    const $ = (id) => document.getElementById(id);

    // Preenche dados do plano (textContent = imune a injeção)
    if (plan) {
        if ($('payPlanName')) $('payPlanName').textContent = plan.name;
        if ($('payPrice')) $('payPrice').textContent = plan.price;
        if ($('payPeriod')) $('payPeriod').textContent = plan.period;
        if ($('payBadge')) $('payBadge').textContent = plan.badge;
        document.title = `Assinar ${plan.name} — Cupom Tefé`;
    } else {
        if ($('payPlanName')) $('payPlanName').textContent = 'sua assinatura';
        if ($('payPrice')) $('payPrice').textContent = 'a partir de R$\u00a029,90';
    }

    // Monta as mensagens de WhatsApp
    const planLabel = plan ? `${plan.name} (${plan.price}${plan.unit})` : 'a assinatura Cupom Tefé';
    const waUrl = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

    if ($('waPix')) {
        $('waPix').href = waUrl(`Olá! Acabei de pagar o ${planLabel} via Pix. Segue o comprovante:`);
    }
    if ($('waHelp')) {
        $('waHelp').href = waUrl(`Olá! Quero assinar o ${planLabel}. Pode me ajudar a finalizar?`);
    }

    // Link do checkout (se configurado); senão, esconde a opção de cartão
    const checkoutLink = $('checkoutLink');
    if (checkoutLink) {
        const url = (plan && CHECKOUT_URLS[key]) ? CHECKOUT_URLS[key] : '';
        // só aceita endereço https completo (um link colado errado não vira javascript:/http:)
        let safe = false;
        try { safe = new URL(url).protocol === 'https:'; } catch (_) { /* vazio ou inválido */ }
        if (safe) {
            checkoutLink.href = url;
        } else {
            const section = checkoutLink.closest('.pay-option');
            if (section) section.hidden = true;
        }
    }

    // Copiar chave Pix
    const copyBtn = $('copyPix');
    const pixKey = $('pixKey');
    if (copyBtn && pixKey) {
        // guardado uma vez só: com dois cliques rápidos o botão ficava preso em "copiada"
        const original = copyBtn.textContent;
        let restore = 0;
        copyBtn.addEventListener('click', async () => {
            const value = pixKey.textContent.trim();
            try {
                await navigator.clipboard.writeText(value);
                copyBtn.textContent = 'Chave copiada ✓';
                clearTimeout(restore);
                restore = setTimeout(() => { copyBtn.textContent = original; }, 2000);
            } catch (_) {
                // Fallback: seleciona o texto para cópia manual
                const range = document.createRange();
                range.selectNodeContents(pixKey);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
            }
        });
    }
})();
