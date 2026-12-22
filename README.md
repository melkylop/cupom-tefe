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
| `fx.css` + `fx.js` | Camada de interação: cursor, hover, paralaxe, letras, revelações (ver seção 🎨) |
| `scene3d.js` | Modelos 3D interativos em WebGL puro (lua, planeta — também em miniatura na marca —, cupom, logo do rodapé) |
| `img/` | Fotos do topo em WebP (480 e 960 px) — ver "Fotos do topo" |
| `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-maskable.svg`, `icon-192.png`, `icon-512.png`, `site.webmanifest` | Ícone da aba (o mesmo planeta da marca e do rodapé), ícones de app e manifest PWA |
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
- Link de checkout só é aceito se for `https:` (um link colado errado não vira `javascript:`).
- **Cadeia de suprimentos:** GitHub Actions fixadas por SHA, checkout do CI sem credenciais
  persistidas e `npm audit` zerado (inclusive nas dependências de desenvolvimento).

### LGPD (Lei 13.709/2018)
- **Política de Privacidade** e **Termos de Uso** completos.
- **Banner de consentimento de cookies**: o analytics só é carregado **após** o "Aceitar"
  (a função `loadAnalytics()` em `script.js` é o ponto de integração).
- Disclosure do provedor de pagamento e do WhatsApp. As fontes são do próprio site (nenhum dado vai ao Google).

### SEO
- `<title>`/`description` otimizados, **Open Graph** e **Twitter Card**, `canonical`, `robots`.
- **Dados estruturados (JSON-LD)**: `LocalBusiness`, `FAQPage` e `Offer` dos planos.
- `robots.txt`, `sitemap.xml`, ícones (`favicon.svg` + PNGs de reserva) e `site.webmanifest`.
- Hierarquia de cabeçalhos corrigida: **um único `<h1>`** + `h2` nos slides/seções.

### Acessibilidade & Responsividade
- Skip link, `:focus-visible`, `aria-expanded`/`aria-label` no menu, `aria-pressed` no som.
- Menu mobile refatorado (sem o "hack" de `padding-top`), usando `display: contents` para
  preservar o layout desktop. Fecha com clique em link e com **Esc**.
- Links internos (skip link, menu) levam o **foco do teclado** junto com a rolagem; a home tem `<main>`.
- O carrossel pausa com o mouse em cima **e** com o foco do teclado dentro dele (WCAG 2.2.2); o swipe
  só troca de slide se o gesto for mais lateral que vertical.
- Links de texto sobre o creme usam o vermelho escuro da paleta (`--red-deep`, contraste 5,2:1).
- `prefers-reduced-motion` respeitado.
- **Celular, tablet e computador** (testado em iPhone SE/14/Pro Max, Galaxy 360px, Pixel 7, iPad mini/Air em pé e deitado):

  | Largura | Menu | Topo (slides) | Planos |
  |---|---|---|---|
  | até 720 px (celular) | hambúrguer | foto com o balão de adesivo no canto; título e texto logo abaixo — tudo na 1ª tela do iPhone | 1 por linha (cada card inteiro na tela) |
  | 721–900 px (tablet em pé) | hambúrguer | foto + balão à esquerda, título e texto à direita | 3 lado a lado, compactos |
  | 901–1100 px (tablet deitado) | do computador, compacto | 3 colunas, como no computador | 3 lado a lado |
  | acima de 1100 px | completo | 3 colunas; fonte ajustada pela altura da janela | 3 lado a lado |

  Nenhuma página rola para o lado (os títulos das seções encolhem com a tela), a altura do topo usa
  `svh` (barras do navegador do celular à mostra) e no rodapé do celular não sobram "·" soltos.

### Performance / fluidez
- **Build minificado** (HTML/CSS/JS) — ~31% menor antes do gzip/brotli.
- `will-change: transform` nas animações contínuas pesadas (bandeja/balão) — evita re-rasterizar
  o `drop-shadow` a cada frame (principal causa de travamento ao rolar).
- Carrossel pausa quando a aba fica **oculta** e respeita `prefers-reduced-motion`.
- Site sem imagens raster (tudo SVG inline) e sem dependências JS em runtime (vanilla).

### Testes
- **Playwright** (E2E): carrossel, FAQ, menu mobile, consentimento de cookies, CTAs, página de
  pagamento e **axe-core** (acessibilidade WCAG 2.1 A/AA). Rodam na fonte **e** no `dist/` minificado.
- `tests/fx.spec.js`: a camada de interação não gera erro de JS/CSP/Trusted Types, os títulos
  divididos em letras mantêm o nome acessível, nada fica escondido com `prefers-reduced-motion`,
  o cursor continua o do sistema, a foto do topo só reage com o cursor em cima, as fotos têm texto
  alternativo, os títulos dizem "em dobro" e os palcos 3D são decorativos (`aria-hidden`).
- **html-validate** para validação de marcação.

---

## 🎨 Camada de interação (FX) e modelos 3D

Fica **por cima** do site, sem mudar o layout: não há regra nova de tamanho, margem ou posição
para os elementos existentes (os efeitos usam `translate`/`rotate`/`scale` individuais,
`text-shadow` e camadas absolutas). A direção de arte é **"o cursor é o sol" — mas só sobre as
coisas**: o cursor é sempre o do sistema e nada segue o mouse no vazio. Quando ele passa sobre um
objeto, a luz dos modelos 3D, a sombra dura dos cards e a extrusão dos títulos reagem a ele, com
sombreamento em retícula (*halftone*) de quadrinho, combinando com o estilo do site.

| Onde | O que acontece |
|---|---|
| Página inteira | Cursor do sistema; botões e links magnéticos no hover; links com texto que rola no hover |
| Topo | Foto "em dobro" em cartão de quadrinho (cartão colorido atrás, selo "2×" girando, estrelinhas): com o cursor em cima, inclina em 3D, as camadas descolam, a foto aproxima e um brilho acompanha o cursor; clique faz o cartão pular. O balão inclina no hover e solta estrelinhas no clique. Os slides trocam sozinhos a cada 3,5 s (pausa com o mouse sobre o carrossel), com barra de progresso. No desktop, o título e o subtítulo da direita mudam de tamanho conforme a largura **e a altura** da janela, para caberem inteiros na tela, acima das setas, sem rolar (mesmo num notebook com barra de favoritos) |
| Títulos | Letras que esticam como borracha no hover, extrusão 3D cuja sombra foge do cursor enquanto ele está sobre o título, revelação ao rolar |
| Como funciona | Título discreto e os **4 passos em destaque**: o passo clicado fica amarelo, levanta, inclina e o número pulsa em vermelho; o card mostra **"Passo X de 4"** com barrinha de progresso e um botão **"Ver os planos"**. A **lua 3D** (ao lado do card, nunca sobre os botões) muda de fase a cada passo (nova → cheia) |
| Planos | Cards compactos (cabem inteiros na tela de notebook e de celular; a partir de 721 px ficam 3 lado a lado). **Planeta 3D** com anéis e luas (os modelos só olham para o cursor com ele em cima); a lua de cada plano se destaca quando o card é focado. Cards inclinam com o mouse, o selo balança e o botão enche de cor a partir do ponto de entrada |
| Parceiros | **Cupom 3D** com brilho que passa pela superfície; clique para virar |
| FAQ | Abre e fecha com altura animada |
| Marca | Planetinha 3D à direita de "TEFÉ", do tamanho da palavra: o mesmo planeta vermelho de "Escolha sua órbita" (anel creme/amarelo e 3 luas), em miniatura — gira, flutua, cresce no hover, dá para arrastar e cutucar. Sem WebGL aparece um SVG com o mesmo desenho. Aparece em todas as larguras |
| Rodapé | Logo vira miniatura 3D; letras da mensagem flutuam em gravidade zero com o cursor sobre ela; WhatsApp em botão verde |
| Som | Sons sintetizados (WebAudio) só quando o botão **Som** estiver ligado |

**Como foi feito sem quebrar a segurança:** WebGL escrito à mão (sem three.js nem CDN, já que a
CSP só permite `script-src 'self'`), geometria e texturas geradas por código, nenhum `innerHTML`
(compatível com Trusted Types) e nenhum `style=""` no HTML (só `style.setProperty` via JS).

**Desempenho:** os palcos 3D só iniciam quando entram na tela (`IntersectionObserver`), só
desenham quando algo muda, e pausam com a aba oculta.

**Acessibilidade e dispositivos:**
- Títulos divididos em letras mantêm o texto original para leitores de tela (rótulo oculto +
  letras com `aria-hidden`), e o espaçamento entre letras é corrigido para manter a largura original.
- Com `prefers-reduced-motion`, nada de inclinação, magnetismo ou revelação: o site fica parado.
- Hover, inclinação e magnetismo só existem com mouse (`(hover: hover) and (pointer: fine)`). No
  celular a página fica leve: as cenas grandes são desligadas onde não cabem (sem espaço livre ao
  lado do título), e só a logo 3D do rodapé continua.
- Sem WebGL, cada palco recebe `is-fallback` e o conteúdo original (ex.: o SVG da logo) continua visível.

**Para desligar tudo:** remova de cada HTML a linha `<link rel="stylesheet" href="fx.css">` e os
`<script src="fx.js">` / `<script src="scene3d.js">`. Sem essas três referências os efeitos somem
e o layout é o original (os `<div data-scene>` vazios ficam invisíveis); as fotos do topo continuam,
porque fazem parte do conteúdo.

### Fotos do topo

No centro de cada slide, uma foto mostra a ideia de "em dobro" (duas pessoas, cada uma com a sua),
no mesmo quadrado da antiga bandeja ilustrada. Fotos do [Pexels](https://www.pexels.com/license/)
(uso comercial gratuito, sem atribuição obrigatória — os créditos ficam aqui por cortesia):

| Slide | Arquivo | Foto |
|---|---|---|
| Hambúrguer | `img/hero-hamburguer-*.webp` | Angel Ayala — [pexels.com/photo/27744925](https://www.pexels.com/photo/a-man-and-woman-eating-food-at-a-table-27744925/) |
| Pizza | `img/hero-pizza-*.webp` | Екатерина Мясоед — [pexels.com/photo/8734269](https://www.pexels.com/photo/man-and-woman-eating-pizza-8734269/) |
| Açaí | `img/hero-acai-*.webp` | Daylane Oliveira — [pexels.com/photo/6589511](https://www.pexels.com/photo/6589511/) |

**Para trocar por fotos próprias** (recomendado: clientes e parceiros reais de Tefé), substitua os
arquivos mantendo os nomes: quadrados, em WebP, com 480 e 960 px de lado. Atualize também o `alt`
de cada `<img>` no `index.html`.

---

## 💰 Preços e âncoras de preço

| Plano (link de pagamento) | Preço | Cupons | Momento de uso (selo amarelo) | Economia mostrada |
|---|---|---|---|---|
| **Fastio** (`?plano=fastio`) | R$ 29,90/mês (= R$ 9,97 por cupom) | 3 cupons liberados | — | até R$ 210/mês (3 × R$ 70) |
| **Brocado** — *Mais escolhido* (`?plano=brocado`) | R$ 39,90/mês, **preço de fundador** (normal ~~R$ 69,90~~) · = R$ 7,98 por cupom · selo "R$ 1,33 por dia, mais barato que um cafezinho!" | 5 cupons liberados | Todo fim de semana em dobro | até R$ 350/mês (5 × R$ 70) |
| **Brocado anual** (`?plano=brocado-anual`) | R$ 438,90 por ano, pagamento único (valor de 11 mensalidades, 12 meses de acesso; o card **não** anuncia "mês grátis") | — | — | — |
| **Larica total** — *VIP* (`?plano=larica`) | R$ 99,90/mês, **preço de fundador** (normal ~~R$ 149,90~~) | acesso total, cupons ilimitados (uso justo\*) | Todos os parceiros em dobro | sem limite |

**Economia "até R$ X":** a conta é **cupons × R$ 70** (o item grátis mais caro; a média nos parceiros é
de R$ 55). O site não mostra mais a nota "Economia estimada" (nenhuma lei exige), mas o valor precisa
ser verdadeiro: guarde os cardápios/acordos que mostram itens de R$ 70 (CDC, art. 36, parágrafo único).
Se os preços dos parceiros mudarem, refaça a conta nos cards (CDC, art. 37: propaganda enganosa).

Nota abaixo dos cards (letra de 11 px): "Os cupons do Fastio e do Brocado são liberados todo mês e zeram ao completar 30 dias: os que sobrarem não acumulam." O ciclo é de 30
dias (também na pergunta "Os cupons acumulam?" e nos Termos, seção 5).

**Preço de fundador:** nos cards do Brocado e do Larica total, um selo "Preço de fundador" e o preço
normal riscado (`.plan-founder`, abaixo do preço). Os Termos de Uso (seção 3) dizem o mesmo. O preço
riscado só é honesto se ele for mesmo cobrado depois da fase de fundador.

\*"Uso justo: até 1 cupom por parceiro por mês" (na mesma nota e nos Termos de Uso, seção 5).

- **Por que assim:** o Larica total a R$ 99,90 é a âncora alta (o Brocado parece barato perto dele); o
  Fastio a R$ 9,97 por cupom é a "isca" que empurra para o Brocado (R$ 7,98 por cupom, com marca-texto).
  O quadro "Comparado ao Fastio" destaca os números: **+R$ 10 (33% a mais), +67% de cupons e −20%
  em cada cupom**. O selo marrom ao lado do nome destaca "R$ 1,33 por dia, mais barato que um
  cafezinho!". O preço por dia e o "momento de uso" trocam "cupons" por algo concreto; a economia
  em R$ compara o preço com o que a pessoa ganha.
- **Destaque do Brocado:** no computador (acima de 1100 px) o card fica 4% maior, inclinado e na frente;
  no celular (até 720 px) ele aparece **primeiro**.
- **Chip do Larica total:** "Todos os parceiros em dobro" (antes era "Todo dia em dobro", que só seria verdade
  com 30 parceiros ou mais, por causa do uso justo de 1 cupom por parceiro por mês).
- **Card de luxo (Larica total):** fundo preto com dourado (`.plan-luxe`), selo "Pra quem quer esbanjar",
  preço com brilho dourado (some com "reduzir movimento") e botão "QUERO SER VIP". Benefícios extras:
  selo VIP dourado no app, combos e brindes exclusivos, convites para
  degustações e lançamentos. **Só publique benefícios já combinados com os parceiros** (CDC, art. 30:
  o que o anúncio promete vira obrigação).
- **Plano anual:** regras nos Termos de Uso (seções 3 e 4): 7 dias para desistir com reembolso integral
  (CDC, art. 49) e renovação só com confirmação (política confirmada em 21/12/2026).
- **Links antigos** (`?plano=iniciante`, `experiente`, `profissional`) continuam abrindo o plano certo.
- **Telas baixas de notebook** (acima de 900 px de largura e até 800 px de altura, ex.: 1366×768 com a
  barra do navegador): os cards ficam mais justos e os 3 cabem inteiros de uma vez.
- **Para mudar um preço**, altere nos 5 lugares: os cards em `index.html` (seção `#planos`), os dados
  estruturados (`makesOffer`/`priceRange` no `<head>` do `index.html`), o catálogo `PLANS` em
  `pagamento.js` (`price` e `amount`), os valores em `scripts/gerar-pix.mjs` e os Termos de Uso (preço
  do anual e preços normais de fundador). Depois rode `npm run pix` para refazer os QR Codes. Se mudar preço ou quantidade de
  cupons, refaça os números do quadro "Comparado ao Fastio". `tests/pricing.spec.js` e
  `tests/pix.spec.js` conferem que tudo bate.
- **"Mais escolhido"** só pode ficar enquanto for verdade (Código de Defesa do Consumidor).

## 💸 Pix (QR Code e Copia e Cola)

- Chave Pix: `sandesmelky@gmail.com`. Cada plano tem o seu QR Code em `img/pix/`, **já com o valor**;
  sem plano na URL, aparece um QR Code sem valor (o cliente digita).
- Os QR Codes são gerados no próprio computador por `npm run pix` (`scripts/gerar-pix.mjs`), no padrão
  BR Code do Banco Central — a chave nunca passa por um site gerador. O "Copia e Cola" é montado pelo
  `pagamento.js` com os mesmos dados.
- `tests/pix.spec.js` lê cada QR Code de verdade e confere: igual ao Copia e Cola, CRC válido, chave
  certa e valor igual ao preço da página.
- **Trocar a chave Pix:** mude `PIX` em `pagamento.js` **e** em `scripts/gerar-pix.mjs`, mude o
  `#pixKey`/`#pixCode`/`src` do `#pixQr` em `pagamento.html` e rode `npm run pix` e `npm test`.

## 📇 Dados do responsável

- WhatsApp **(97) 99903-8833** (`5597999038833` nos links), e-mail **iwakatech@gmail.com** (contato,
  privacidade/DPO e segurança). O e-mail fica nos Termos, na Política de Privacidade e nos dados
  estruturados, mas **não** no rodapé: lá o contato é só pelo WhatsApp (e o Instagram).
- Identificação exigida pelo Decreto 7.962/2013, art. 2º (nome, CPF ou CNPJ e endereço físico):
  **Melkyzedek Lopes Sandes**, **CPF 010.701.842-09**, **ET Emmade, 300 – Tefé/AM** — no rodapé de
  todas as páginas, na Política de Privacidade, nos Termos e no `address` dos dados estruturados do
  `index.html`. Quando abrir um CNPJ (MEI), troque nesses lugares (`tests/cta.spec.js` confere o rodapé).

## ⚠️ Pendências (procure por `TODO`)

| Onde | O quê |
|---|---|
| `pagamento.js` → `CHECKOUT_URLS` | Link do checkout do seu provedor (Mercado Pago/Stripe/PagSeguro) por plano |
| `index.html` footer | Perfis sociais (Instagram) reais |
| Todos os arquivos | Trocar o domínio `cupomtefe.com.br` se for outro |
| Adicionar `og-image.png` (1200×630) | Imagem de compartilhamento social |
| `.well-known/security.txt` | Renovar o `Expires` (vale até 02/06/2027) |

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

Pré-requisito: **Node.js 22.22+** (o mesmo do CI; o html-validate 11 exige).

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
npm run verify:build        # build + roda os 121 testes contra o dist (garante que não quebrou)
```

**Publique o conteúdo da pasta `dist/`** (e não os fontes). Os arquivos de cabeçalho
(`_headers`, `.htaccess`, etc.) já são copiados para dentro do `dist/`.

> O `dist/` é gerado e fica no `.gitignore` — rode o build no deploy (ex.: comando de build
> "`npm run build`" e diretório de publicação "`dist`" no Netlify/Vercel).

---

## 🔤 Nota sobre fontes (privacidade)

As fontes (Bagel Fat One, Inter e Caveat, licença SIL OFL 1.1) ficam **hospedadas no próprio site**,
na pasta `fonts/`, com as licenças em `fonts/OFL-*.txt`. São os mesmos arquivos e recortes que o Google
Fonts entrega: só o recorte "latin" e, no Bagel Fat One, os recortes com ← → e ●. Resultado: nenhuma
conexão com servidores do Google (o IP do visitante não vai para terceiros), a CSP ficou só com `'self'`
para estilos e fontes, e as duas fontes principais são pré-carregadas (`<link rel="preload">`).
Se o texto do site passar a usar outros caracteres especiais no título (fonte Bagel Fat One), confira se
o recorte "latin" os cobre.
