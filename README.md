# Cupom Tefé — Landing page

Site institucional/landing da assinatura **Cupom Tefé** ("compre 1, leve 2" em Tefé/AM).
HTML/CSS/JS puro, sem framework, pronto para hospedagem estática — agora com camada de
**segurança, conformidade LGPD, SEO, acessibilidade, responsividade e testes automatizados**.

---

## 📁 Estrutura

| Arquivo | Função |
|---|---|
| `index.html` | Página principal (hero, planos, parceiros, FAQ) |
| `pagamento.html` + `pagamento.js` | Página de checkout (Pix / cartão / WhatsApp) — **não coleta dados de cartão** |
| `politica-de-privacidade.html` | Política de Privacidade (LGPD) |
| `termos-de-uso.html` | Termos de Uso |
| `styles.css` | Estilos (inclui banner de cookies, menu mobile, páginas internas) |
| `script.js` | Carrossel, FAQ, menu, smooth scroll e **consentimento de cookies** |
| `favicon.svg`, `site.webmanifest` | Ícone e manifest PWA |
| `robots.txt`, `sitemap.xml` | SEO técnico |
| `.well-known/security.txt` | Política de divulgação de vulnerabilidades (RFC 9116) |
| `_headers`, `vercel.json`, `.htaccess`, `nginx-security.conf` | Cabeçalhos de segurança por plataforma |
| `tests/` + `playwright.config.js` | Testes E2E (Playwright) |
| `.htmlvalidate.json` | Validação de HTML |

---

## ✅ O que foi implementado

### Segurança / OWASP Top 10
- **Content-Security-Policy** restritiva (sem `unsafe-inline`) com **Trusted Types**
  (`require-trusted-types-for 'script'`) contra DOM-XSS, além de HSTS, `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP — entregues
  por arquivo de configuração para **Netlify, Vercel, Apache e Nginx** + fallback via `<meta>` no HTML.
- Links externos com `target="_blank"` usam `rel="noopener noreferrer"` (evita *tabnabbing*).
- **Sem coleta de dados de cartão** no site — o checkout é delegado a provedor certificado PCI-DSS.
- Parâmetro de URL na página de pagamento é tratado por **whitelist** e inserido via `textContent`
  (imune a XSS — há teste cobrindo isso).
- HTTPS forçado (redirect 301) e listagem de diretórios desabilitada nas configs de servidor.
- `.well-known/security.txt` para divulgação responsável.

### LGPD (Lei 13.709/2018)
- **Política de Privacidade** e **Termos de Uso** completos.
- **Banner de consentimento de cookies**: o analytics só é carregado **após** o "Aceitar"
  (a função `loadAnalytics()` em `script.js` é o ponto de integração).
- Disclosure do uso de Google Fonts, provedor de pagamento e WhatsApp.

### SEO
- `<title>`/`description` otimizados, **Open Graph** e **Twitter Card**, `canonical`, `robots`.
- **Dados estruturados (JSON-LD)**: `LocalBusiness`, `FAQPage` e `Offer` dos planos.
- `robots.txt`, `sitemap.xml`, `favicon.svg` e `site.webmanifest`.
- Hierarquia de cabeçalhos corrigida: **um único `<h1>`** + `h2` nos slides/seções.

### Acessibilidade & Responsividade
- Skip link, `:focus-visible`, `aria-expanded`/`aria-label` no menu, `aria-pressed` no som.
- Menu mobile refatorado (sem o "hack" de `padding-top`), usando `display: contents` para
  preservar o layout desktop. Fecha com clique em link e com **Esc**.
- `prefers-reduced-motion` respeitado.

### Performance / fluidez
- **Build minificado** (HTML/CSS/JS) — ~31% menor antes do gzip/brotli.
- `will-change: transform` nas animações contínuas pesadas (bandeja/balão) — evita re-rasterizar
  o `drop-shadow` a cada frame (principal causa de travamento ao rolar).
- Carrossel pausa quando a aba fica **oculta** e respeita `prefers-reduced-motion`.
- Site sem imagens raster (tudo SVG inline) e sem dependências JS em runtime (vanilla).

### Testes
- **Playwright** (E2E): carrossel, FAQ, menu mobile, consentimento de cookies, CTAs, página de
  pagamento e **axe-core** (acessibilidade WCAG 2.1 A/AA). Rodam na fonte **e** no `dist/` minificado.
- **html-validate** para validação de marcação.

---

## ⚠️ Placeholders a preencher (procure por `TODO`)

| Onde | O quê |
|---|---|
| `index.html`, `pagamento.js`, footer | **Número de WhatsApp** `559700000000` → número real (55 + DDD + número) |
| `pagamento.js` → `CHECKOUT_URLS` | Link do checkout do seu provedor (Mercado Pago/Stripe/PagSeguro) por plano |
| `pagamento.html` → `#pixKey` | Sua **chave Pix** real |
| `politica-de-privacidade.html` | **CNPJ** e e-mail do **Encarregado (DPO)** |
| `index.html` footer | CNPJ e perfis sociais (Instagram) reais |
| Todos os arquivos | Trocar o domínio `cupomtefe.com.br` se for outro |
| Adicionar `og-image.png` (1200×630) | Imagem de compartilhamento social |
| `.well-known/security.txt` | E-mail de segurança e `Expires` |

---

## 🚀 Deploy (cabeçalhos de segurança)

Escolha o arquivo conforme o host — **eles fazem a CSP/HSTS valerem de verdade** (o `<meta>` é só fallback):

- **Netlify / Cloudflare Pages** → use `_headers` (já na raiz).
- **Vercel** → use `vercel.json`.
- **Apache / cPanel** → use `.htaccess`.
- **Nginx** → `include` o `nginx-security.conf` dentro do bloco `server { }`.

> Ao adicionar analytics, lembre de incluir o domínio dele em `script-src`/`connect-src` na CSP
> (em **todos** os arquivos de cabeçalho e na `<meta>` do HTML).

---

## 🧪 Rodando localmente e os testes

Pré-requisito: **Node.js 18+**.

```bash
npm install                 # instala devDependencies
npx playwright install chromium   # baixa o navegador de teste (1ª vez)

npm run serve               # abre o site em http://localhost:8080
npm run lint:html           # valida o HTML
npm test                    # roda os testes E2E (sobe o servidor sozinho)
npm run check               # lint + testes
```

## 🏗️ Build de produção

O `npm run build` minifica HTML/CSS/JS e copia os estáticos para `dist/` (os arquivos da raiz
seguem sendo a fonte editável). Reduz ~31% **antes** do gzip/brotli do servidor.

```bash
npm run build               # gera ./dist minificado
npm run serve:dist          # serve o dist em http://localhost:8080
npm run verify:build        # build + roda os 27 testes contra o dist (garante que não quebrou)
```

**Publique o conteúdo da pasta `dist/`** (e não os fontes). Os arquivos de cabeçalho
(`_headers`, `.htaccess`, etc.) já são copiados para dentro do `dist/`.

> O `dist/` é gerado e fica no `.gitignore` — rode o build no deploy (ex.: comando de build
> "`npm run build`" e diretório de publicação "`dist`" no Netlify/Vercel).

---

## 🔤 Nota sobre fontes (privacidade)

As fontes vêm do Google Fonts (CDN). Isso é divulgado na Política de Privacidade. Para hardening
adicional de LGPD/privacidade, é possível **auto-hospedar** as fontes e remover `fonts.googleapis.com`
e `fonts.gstatic.com` da CSP — fica como melhoria opcional.
