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
        iniciante: '',
        experiente: '',
        profissional: ''
    };

    // Catálogo fixo (whitelist) — o parâmetro da URL nunca é inserido como HTML.
    const PLANS = {
        iniciante:    { name: 'Explorador Iniciante',    price: 'R$ 29,90', badge: 'Nível 01' },
        experiente:   { name: 'Explorador Experiente',   price: 'R$ 39,90', badge: 'Nível 02' },
        profissional: { name: 'Explorador Profissional', price: 'R$ 59,90', badge: 'Nível 03' }
    };

    const params = new URLSearchParams(window.location.search);
    const key = params.get('plano');
    const plan = Object.prototype.hasOwnProperty.call(PLANS, key) ? PLANS[key] : null;

    const $ = (id) => document.getElementById(id);

    // Preenche dados do plano (textContent = imune a injeção)
    if (plan) {
        if ($('payPlanName')) $('payPlanName').textContent = plan.name;
        if ($('payPrice')) $('payPrice').textContent = plan.price;
        if ($('payBadge')) $('payBadge').textContent = plan.badge;
        document.title = `Assinar ${plan.name} — Cupom Tefé`;
    } else {
        if ($('payPlanName')) $('payPlanName').textContent = 'sua assinatura';
        if ($('payPrice')) $('payPrice').textContent = 'a partir de R$ 29,90';
    }

    // Monta as mensagens de WhatsApp
    const planLabel = plan ? `${plan.name} (${plan.price}/mês)` : 'a assinatura Cupom Tefé';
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
        if (url) {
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
        copyBtn.addEventListener('click', async () => {
            const value = pixKey.textContent.trim();
            try {
                await navigator.clipboard.writeText(value);
                const original = copyBtn.textContent;
                copyBtn.textContent = 'Chave copiada ✓';
                setTimeout(() => { copyBtn.textContent = original; }, 2000);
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
