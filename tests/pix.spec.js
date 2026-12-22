const { test, expect } = require('@playwright/test');
const jsQR = require('jsqr');

// Confere o Pix de ponta a ponta: o QR Code mostrado é lido de verdade (jsQR) e precisa ser
// idêntico ao "Copia e Cola", ter CRC válido, a chave certa e o mesmo valor exibido na página.
// Se alguém mudar um preço ou a chave sem rodar `npm run pix`, estes testes falham.

const KEY = 'sandesmelky@gmail.com';

// lê os campos do BR Code (ID + tamanho com 2 dígitos + valor)
function parseTlv(text) {
  const out = {};
  for (let i = 0; i < text.length;) {
    const id = text.slice(i, i + 2);
    const len = Number(text.slice(i + 2, i + 4));
    out[id] = text.slice(i + 4, i + 4 + len);
    i += 4 + len;
  }
  return out;
}

function crc16(text) {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// desenha o QR Code da página num canvas e devolve o texto lido
async function readQr(page) {
  const { data, size } = await page.locator('#pixQr').evaluate(async (img) => {
    await img.decode();
    const size = 300;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    canvas.getContext('2d').drawImage(img, 0, 0, size, size);
    return { data: Array.from(canvas.getContext('2d').getImageData(0, 0, size, size).data), size };
  });
  const result = jsQR(Uint8ClampedArray.from(data), size, size);
  return result ? result.data : null;
}

function checkPayload(payload, amount) {
  expect(payload.slice(-8, -4)).toBe('6304');
  expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
  const f = parseTlv(payload);
  expect(f['00']).toBe('01');
  expect(parseTlv(f['26'])).toEqual({ '00': 'br.gov.bcb.pix', '01': KEY });
  expect(f['53']).toBe('986'); // real
  expect(f['58']).toBe('BR');
  expect(f['59'].length).toBeLessThanOrEqual(25);
  expect(f['60'].length).toBeLessThanOrEqual(15);
  expect(f['54']).toBe(amount);
}

test.describe('Pix: QR Code e Copia e Cola', () => {
  for (const plano of ['fastio', 'brocado', 'brocado-anual', 'larica']) {
    test(`plano ${plano}: o QR Code lido é o mesmo código copiado, com o valor do plano`, async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto(`/pagamento.html?plano=${plano}`);

      const price = (await page.locator('#payPrice').textContent()).replace(/[^\d,]/g, '').replace(',', '.');
      const code = (await page.locator('#pixCode').textContent()).trim();
      checkPayload(code, price);

      await expect(page.locator('#pixQr')).toHaveAttribute('src', new RegExp(`img/pix/pix-${plano}\\.svg\\?v=${code.slice(-4)}$`));
      expect(await readQr(page)).toBe(code);
      await expect(page.locator('#pixAmount')).toContainText(price.replace('.', ','));

      await page.locator('#copyPix').click();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
    });
  }

  test('sem plano na URL: QR Code sem valor, o próprio cliente digita', async ({ page }) => {
    await page.goto('/pagamento.html');
    const code = (await page.locator('#pixCode').textContent()).trim();
    checkPayload(code, undefined);
    expect(await readQr(page)).toBe(code);
    await expect(page.locator('#pixKey')).toHaveText(KEY);
  });

  test('o código que já vem no HTML (antes do script) é o mesmo que o script monta', async ({ page, request }) => {
    const html = await (await request.get('/pagamento.html')).text();
    const fromHtml = html.match(/id="?pixCode"?[^>]*>\s*([^<\s][^<]*?)\s*</)[1];
    const qrSrc = html.match(/id="?pixQr"?[^>]*?src="?([^"\s>]+)/) || html.match(/src="?([^"\s>]+)"?[^>]*id="?pixQr/);
    await page.goto('/pagamento.html');
    expect(fromHtml).toBe((await page.locator('#pixCode').textContent()).trim());
    expect(qrSrc[1]).toBe(await page.locator('#pixQr').getAttribute('src'));
  });

  test('o QR Code cabe inteiro na tela do celular', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/pagamento.html?plano=brocado');
    const box = await page.locator('#pixQr').boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(180);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(await readQr(page)).toBe((await page.locator('#pixCode').textContent()).trim());
  });
});
