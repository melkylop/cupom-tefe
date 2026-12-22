/* ============================================
   Cupom Tefé — Página de pagamento
   Sem coleta de dados de cartão. Apenas roteia
   o usuário para Pix / checkout certificado / WhatsApp.
   ============================================ */

(() => {
    'use strict';

    // WhatsApp (DDI 55 + DDD + número, só dígitos): (97) 99903-8833
    const WHATSAPP = '5597999038833';

    // Pix no padrão BR Code do Banco Central. Se mudar a chave, o nome, a cidade ou um preço,
    // mude também em scripts/gerar-pix.mjs e rode `npm run pix` para refazer os QR Codes
    // (o teste tests/pix.spec.js confere que o QR Code e o "Copia e Cola" continuam iguais).
    const PIX = { key: 'sandesmelky@gmail.com', name: 'CUPOM TEFE', city: 'TEFE' };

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
        fastio:          { name: 'Plano Fastio',        price: 'R$\u00a029,90',  amount: '29.90',  unit: '/mês', period: MONTHLY, badge: 'Nível 01' },
        brocado:         { name: 'Plano Brocado',       price: 'R$\u00a039,90',  amount: '39.90',  unit: '/mês', period: MONTHLY, badge: 'Nível 02' },
        'brocado-anual': { name: 'Plano Brocado anual', price: 'R$\u00a0438,90', amount: '438.90', unit: '/ano',
                           period: '/ano · pagamento único · 1 mês grátis', badge: 'Nível 02 · anual' },
        larica:          { name: 'Plano Larica total',  price: 'R$\u00a099,00',  amount: '99.00',  unit: '/mês', period: MONTHLY, badge: 'Nível 03 · VIP' }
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

    // Pix "Copia e Cola" (BR Code): campos ID + tamanho + valor, fechados por um CRC16
    const tlv = (id, value) => id + String(value.length).padStart(2, '0') + value;
    const crc16 = (text) => {
        let crc = 0xffff;
        for (let i = 0; i < text.length; i++) {
            crc ^= text.charCodeAt(i) << 8;
            for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
        }
        return crc.toString(16).toUpperCase().padStart(4, '0');
    };
    const pixPayload = (amount) => {
        const body = tlv('00', '01') +
            tlv('26', tlv('00', 'br.gov.bcb.pix') + tlv('01', PIX.key)) +
            tlv('52', '0000') + tlv('53', '986') +
            (amount ? tlv('54', amount) : '') +
            tlv('58', 'BR') + tlv('59', PIX.name) + tlv('60', PIX.city) +
            tlv('62', tlv('05', '***')) + '6304';
        return body + crc16(body);
    };

    // Com plano escolhido, o QR Code e o código já levam o valor (o cliente não precisa digitar)
    const payload = pixPayload(plan ? plan.amount : '');
    const pixCode = $('pixCode');
    const pixQr = $('pixQr');
    if (pixCode) pixCode.textContent = payload;
    if ($('pixKey')) $('pixKey').textContent = PIX.key;
    if (pixQr) {
        // ?v=CRC: se o código mudar, o endereço da imagem muda junto (nenhum QR antigo fica no cache)
        pixQr.src = `img/pix/${plan ? 'pix-' + key : 'pix'}.svg?v=${payload.slice(-4)}`;
        pixQr.alt = plan ? `QR Code Pix para pagar ${plan.price} ao Cupom Tefé` : 'QR Code Pix do Cupom Tefé';
    }
    if (plan && $('pixAmount')) $('pixAmount').textContent = `Valor já incluído: ${plan.price}`;

    // Copiar o código Pix (Copia e Cola)
    const copyBtn = $('copyPix');
    if (copyBtn && pixCode) {
        // guardado uma vez só: com dois cliques rápidos o botão ficava preso em "copiado"
        const original = copyBtn.textContent;
        let restore = 0;
        copyBtn.addEventListener('click', async () => {
            const value = pixCode.textContent.trim();
            try {
                await navigator.clipboard.writeText(value);
                copyBtn.textContent = 'Código copiado ✓';
                clearTimeout(restore);
                restore = setTimeout(() => { copyBtn.textContent = original; }, 2000);
            } catch (_) {
                // Fallback: seleciona o código para cópia manual
                const range = document.createRange();
                range.selectNodeContents(pixCode);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
            }
        });
    }
})();
