/**
 * Build de produção do Cupom Tefé.
 * Minifica HTML/CSS/JS e copia os estáticos para a pasta `dist/`.
 * Os arquivos-fonte na raiz continuam sendo a fonte da verdade (editáveis).
 *
 * Uso: `npm run build`
 */
import { rm, mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { transform } from 'esbuild';
import { minify as minifyHtml } from 'html-minifier-terser';

const OUT = 'dist';

const HTML = ['index.html', 'pagamento.html', 'politica-de-privacidade.html', 'termos-de-uso.html'];
const CSS = ['styles.css', 'fx.css'];
const JS = ['script.js', 'pagamento.js', 'fx.js', 'scene3d.js'];
const COPY = [
  'favicon.svg', 'favicon-32.png', 'icon-maskable.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  'site.webmanifest', 'robots.txt', 'sitemap.xml',
  '_headers', 'vercel.json', '.htaccess', 'nginx-security.conf',
  '.well-known/security.txt',
  // fontes hospedadas no próprio site + licenças
  ...['bagel-fat-one-latin', 'bagel-fat-one-2190', 'bagel-fat-one-2192', 'bagel-fat-one-25cf', 'caveat-latin', 'inter-latin']
    .map((n) => `fonts/${n}.woff2`),
  ...['bagelfatone', 'inter', 'caveat'].map((n) => `fonts/OFL-${n}.txt`),
  // fotos do topo (WebP, 480 e 960 px)
  ...['hamburguer', 'pizza', 'acai'].flatMap((n) => [`img/hero-${n}-480.webp`, `img/hero-${n}-960.webp`]),
  // QR Codes Pix (gerados por `npm run pix`)
  ...['pix', 'pix-fastio', 'pix-brocado', 'pix-brocado-anual', 'pix-larica'].map((n) => `img/pix/${n}.svg`),
];

// Opções conservadoras: preservam SVG (caseSensitive, keepClosingSlash) e
// não removem atributos "redundantes" para não alterar comportamento/acessibilidade.
const HTML_OPTS = {
  collapseWhitespace: true,
  removeComments: true,
  minifyCSS: true,
  minifyJS: true,
  caseSensitive: true,
  keepClosingSlash: true,
  decodeEntities: false,
  removeRedundantAttributes: false,
  removeEmptyAttributes: false,
  sortAttributes: false,
  sortClassName: false,
};

const ensureDir = (file) => mkdir(dirname(join(OUT, file)), { recursive: true });
const kb = (n) => (n / 1024).toFixed(1) + ' KB';

const report = [];
const track = (file, inLen, outLen) => report.push({ file, in: inLen, out: outLen });

async function run() {
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  for (const f of CSS) {
    const src = await readFile(f, 'utf8');
    const { code } = await transform(src, { loader: 'css', minify: true });
    await ensureDir(f);
    await writeFile(join(OUT, f), code);
    track(f, src.length, code.length);
  }

  for (const f of JS) {
    const src = await readFile(f, 'utf8');
    const { code } = await transform(src, { loader: 'js', minify: true, legalComments: 'none' });
    await ensureDir(f);
    await writeFile(join(OUT, f), code);
    track(f, src.length, code.length);
  }

  for (const f of HTML) {
    const src = await readFile(f, 'utf8');
    const out = await minifyHtml(src, HTML_OPTS);
    await ensureDir(f);
    await writeFile(join(OUT, f), out);
    track(f, src.length, out.length);
  }

  for (const f of COPY) {
    await ensureDir(f);
    await copyFile(f, join(OUT, f));
  }

  // Relatório
  let totalIn = 0, totalOut = 0;
  console.log('\n  Arquivo                              Origem      Minificado   Reducao');
  console.log('  ' + '-'.repeat(72));
  for (const r of report) {
    totalIn += r.in; totalOut += r.out;
    const pct = r.in ? Math.round((1 - r.out / r.in) * 100) : 0;
    console.log(
      '  ' + r.file.padEnd(36) +
      kb(r.in).padStart(10) + kb(r.out).padStart(13) + ('  -' + pct + '%').padStart(10)
    );
  }
  const totalPct = totalIn ? Math.round((1 - totalOut / totalIn) * 100) : 0;
  console.log('  ' + '-'.repeat(72));
  console.log('  ' + 'TOTAL (HTML+CSS+JS)'.padEnd(36) + kb(totalIn).padStart(10) + kb(totalOut).padStart(13) + ('  -' + totalPct + '%').padStart(10));
  console.log(`\n  + ${COPY.length} estaticos copiados. Saida: ./${OUT}\n`);
}

run().catch((err) => {
  console.error('Falha no build:', err);
  process.exit(1);
});
