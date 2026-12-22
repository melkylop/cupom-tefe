/**
 * Gera os QR Codes Pix (padrão BR Code do Banco Central) da página de pagamento.
 * Tudo é feito aqui no computador: a chave Pix nunca é enviada a um site gerador.
 *
 * Uso: `npm run pix`  → grava img/pix/pix.svg (sem valor) e img/pix/pix-<plano>.svg (com valor)
 *
 * IMPORTANTE: a chave, o nome, a cidade e os valores abaixo precisam ser os mesmos de
 * `PIX` e `PLANS` em pagamento.js (é de lá que sai o "Pix Copia e Cola").
 * O teste tests/pix.spec.js lê cada QR Code e confere se ele bate com o código copiado
 * e com o preço mostrado na página — se você mudar um sem o outro, o teste avisa.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import qrcode from 'qrcode-generator';

const PIX = { key: 'sandesmelky@gmail.com', name: 'CUPOM TEFE', city: 'TEFE' };
const AMOUNTS = { fastio: '29.90', brocado: '39.90', 'brocado-anual': '438.90', larica: '99.00' };

// --- BR Code: campos no formato ID + tamanho (2 dígitos) + valor, fechados por um CRC16 ---
const tlv = (id, value) => id + String(value.length).padStart(2, '0') + value;

function crc16(text) {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function pixCode(amount) {
  const body =
    tlv('00', '01') +
    tlv('26', tlv('00', 'br.gov.bcb.pix') + tlv('01', PIX.key)) +
    tlv('52', '0000') +
    tlv('53', '986') +
    (amount ? tlv('54', amount) : '') +
    tlv('58', 'BR') +
    tlv('59', PIX.name) +
    tlv('60', PIX.city) +
    tlv('62', tlv('05', '***')) +
    '6304';
  return body + crc16(body);
}

// --- QR Code em SVG: um único <path>, com 4 módulos de margem branca (exigida pelos leitores) ---
function toSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  const q = 4;
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      let len = 1;
      while (c + len < n && qr.isDark(r, c + len)) len++;
      d += `M${c + q} ${r + q}h${len}v1h-${len}z`;
      c += len - 1;
    }
  }
  const size = n + q * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
    `<rect width="${size}" height="${size}" fill="#fff"/><path fill="#000" d="${d}"/></svg>\n`;
}

await mkdir('img/pix', { recursive: true });
const files = [['pix', ''], ...Object.entries(AMOUNTS).map(([plan, amount]) => [`pix-${plan}`, amount])];
for (const [name, amount] of files) {
  const code = pixCode(amount);
  await writeFile(`img/pix/${name}.svg`, toSvg(code));
  console.log(`img/pix/${name}.svg  ${amount || 'sem valor'}  ${code}`);
}
