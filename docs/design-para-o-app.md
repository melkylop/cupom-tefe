# Cupom Tefé — guia de design do site para o app

Este documento descreve o design, o layout e a experiência (UX/UI) do site do Cupom Tefé para que o
**app Cupom Tefé** tenha a mesma cara, a mesma voz e a mesma sensação de uso.

- Site no ar: https://melkylop.github.io/cupom-tefe/
- Código do site (fonte da verdade): https://github.com/melkylop/cupom-tefe
  - `styles.css` (tokens e componentes), `fx.css` (movimento), `index.html` (conteúdo),
    `pagamento.html` + `pagamento.js` (fluxo de pagamento e Pix).
  - Se algum arquivo citado aqui não estiver na `main`, procure na branch `seguranca-e-desempenho`
    (pull request #3, ainda não mesclado).

**Regra de ouro:** não invente cores, fontes, raios ou sombras fora deste guia. Se o app já tem um
tema, troque os valores dele pelos tokens da seção 2. Onde o app precisar de algo que o site não
tem (ex.: tela do cupom), siga as mesmas regras visuais (seção 11).

---

## 1. Personalidade da marca

- **Ideia central:** "cidade em dobro" — assinatura de cupons **compre 1, leve 2** em Tefé/AM.
- **Tema visual:** espaço sideral de desenho animado (planetas com anel, luas, órbitas, estrelas ✦)
  misturado com **estética de quadrinho / neo-brutalismo**:
  - contorno preto grosso em tudo (4–5 px);
  - **sombra dura deslocada, sem desfoque** (ex.: 6 px para a direita e 6 px para baixo, preta);
  - cores chapadas e saturadas (amarelo, vermelho, creme);
  - elementos levemente **inclinados** (−3° a +4°), como adesivos colados;
  - retícula de pontinhos (halftone) como textura de sombra.
- **Voz:** português do Brasil, informal, bem-humorado e regional (amazonense). Frases curtas.
  Títulos em CAIXA ALTA. Exemplos: "FOME EM DOBRO.", "ESCOLHA SUA ÓRBITA",
  "Tentamos lançar isso na lua. Mas a NASA negou. Por enquanto, fica só em Tefé!".
- **Nomes dos planos** são gírias locais de fome: **Fastio** (pouca fome), **Brocado** (com fome),
  **Larica total** (fome máxima, VIP).

---

## 2. Tokens de design

### 2.1 Cores

| Token | Hex | Uso |
|---|---|---|
| `yellow` | `#FFCC00` | **Fundo principal** de quase todas as telas; botão padrão; chips |
| `yellow-warm` | `#FFB800` | Reserva (variação quente do amarelo) |
| `red` | `#E83C26` | Seções de destaque (fundo), preço grande, botão do plano destaque, selos |
| `red-deep` | `#C42E1B` | Texto vermelho **pequeno** sobre creme/branco, links, números de economia |
| `cream` | `#FFF6E0` | Cards, caixas, texto sobre vermelho |
| `ink` | `#0A0A0A` | Contornos, texto, sombras (nunca use cinza para sombra) |
| `white` | `#FFFFFF` | Card em destaque, botões neutros, fundo do QR Code |
| `blue` | `#2BB8E0` | Apoio (cartão atrás de foto, luas) |
| `purple` | `#8B3DFF` | Apoio (cartão atrás de foto do açaí, luas) |
| `green` | `#7FCE43` | Apoio (aviso de segurança com 18% de opacidade, sucesso) |
| `whatsapp` | `#25D366` | Só botões de WhatsApp (texto em `ink`) |
| `coffee` | `#6B3E26` | Selo "mais barato que um cafezinho" |
| `deal-bg` | `#FFF0EC` | Fundo da caixa "Comparado ao Fastio" |
| `gold` | `#FFD75E` | Textos dourados do plano VIP |
| `gold-deep` | `#E0A800` | Linhas tracejadas do plano VIP |

**Dourado brilhante (plano VIP):** gradiente linear a 100°:
`#E0A800 0% → #FFE9A3 28% → #FFCC00 50% → #FFF4CC 72% → #E0A800 100%`
(no site ele "desliza" em loop de 4,5 s sobre o preço).

**Fundo do card VIP:** `ink` com dois brilhos radiais por cima —
amarelo `rgba(255,204,0,0.18)` no canto superior direito e vermelho `rgba(232,60,38,0.16)` no
canto inferior esquerdo.

### 2.2 Contraste (WCAG) — já calculado

| Texto / fundo | Contraste | Pode usar para |
|---|---|---|
| ink / yellow | 13,1 : 1 | tudo |
| ink / cream | 18,4 : 1 | tudo |
| ink / whatsapp | 10,0 : 1 | tudo |
| gold / ink | 14,3 : 1 | tudo |
| cream / red-deep | 5,2 : 1 | tudo |
| red-deep / cream | 5,2 : 1 | tudo (por isso os links são `red-deep`) |
| cream / coffee | 8,3 : 1 | tudo |
| **cream / red** | **3,8 : 1** | **só texto grande** (≥ 24 px, ou ≥ 19 px na fonte display) |
| **red / cream** | **3,8 : 1** | **só texto grande** (o preço de 52 px está ok) |

No app, botões vermelhos com texto creme precisam de rótulo **≥ 19 px na fonte display**; se for
menor, use fundo `red-deep`.

### 2.3 Bordas, raios e sombras

| Token | Valor | Onde |
|---|---|---|
| `border` | 4 px sólida `ink` | botões secundários, caixas |
| `border-thick` | 5 px sólida `ink` | cards, botões principais, itens do FAQ |
| borda de selo | 3 px `ink` | tags, chips, selos |
| borda fina | 2 px `ink` (ou tracejada) | caixa do código Pix, barras de progresso |
| `radius-pill` | 100 px | **todos os botões**, tags, chips |
| `radius-card` | 24 px | cards de plano, janela das páginas internas |
| `radius-item` | 20 px | itens de FAQ, categorias, banner |
| `radius-sm` | 12–14 px | selos, caixa do Pix, aviso |
| `shadow` | `6 6 0 ink` | cards |
| `shadow-sm` | `4 4 0 ink` | botões, itens |
| `shadow-lg` | `10 10 0 ink` | card ativo/destacado, estado "levantado" |
| `shadow-xs` | `3 3 0 ink` / `2 2 0 ink` | tags e chips |

> **Sombra sempre com desfoque zero**, deslocada para baixo e para a direita, na cor `ink`.
> Isso é a assinatura visual do Cupom Tefé.

### 2.4 Espaçamento e grade

- Base de 4 px. Valores mais usados: 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 48.
- Margem lateral no celular: **16–20 px**. Padding interno de card: **24 px** (18–16 px no celular).
- Espaço entre cards de plano: 28 px (34 px quando empilhados no celular).
- Largura máxima de conteúdo: 1280 px (seções) / 860 px (páginas internas) — útil para tablet.

### 2.5 Movimento

| Token | Valor | Uso |
|---|---|---|
| `ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | transições gerais |
| `spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | "pop" com ultrapassagem (selos, ícones) |
| `out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | entradas de tela e de conteúdo |
| pressão | 150 ms | botões |
| hover/cor | 200 ms | — |
| entrada | 600–900 ms | slides, cards, textos |
| autoplay do carrossel | 3,5 s | — |

### 2.6 Tokens em JSON (para importar no app)

```json
{
  "color": {
    "yellow": "#FFCC00", "yellowWarm": "#FFB800", "red": "#E83C26", "redDeep": "#C42E1B",
    "cream": "#FFF6E0", "ink": "#0A0A0A", "white": "#FFFFFF", "blue": "#2BB8E0",
    "purple": "#8B3DFF", "green": "#7FCE43", "whatsapp": "#25D366", "coffee": "#6B3E26",
    "dealBg": "#FFF0EC", "gold": "#FFD75E", "goldDeep": "#E0A800"
  },
  "goldShine": { "angleDeg": 100, "stops": [[0, "#E0A800"], [0.28, "#FFE9A3"], [0.5, "#FFCC00"], [0.72, "#FFF4CC"], [1, "#E0A800"]] },
  "border": { "thin": 2, "badge": 3, "regular": 4, "thick": 5, "color": "#0A0A0A" },
  "radius": { "pill": 100, "card": 24, "item": 20, "sm": 14, "xs": 12 },
  "shadow": {
    "lg": { "x": 10, "y": 10, "blur": 0, "color": "#0A0A0A" },
    "md": { "x": 6, "y": 6, "blur": 0, "color": "#0A0A0A" },
    "sm": { "x": 4, "y": 4, "blur": 0, "color": "#0A0A0A" },
    "xs": { "x": 3, "y": 3, "blur": 0, "color": "#0A0A0A" }
  },
  "font": { "display": "Bagel Fat One", "body": "Inter", "hand": "Caveat" },
  "easing": {
    "ease": [0.22, 1, 0.36, 1], "spring": [0.34, 1.56, 0.64, 1], "outExpo": [0.16, 1, 0.3, 1]
  },
  "duration": { "press": 150, "hover": 200, "enter": 800, "slide": 600, "autoplay": 3500 }
}
```

---

## 3. Tipografia

| Papel | Fonte | Pesos | Onde |
|---|---|---|---|
| Display | **Bagel Fat One** | só 400 (já é pesadíssima) | títulos, preços, botões, tags, números, perguntas do FAQ |
| Texto | **Inter** | 400, 500, 600, 700 | parágrafos, listas, legendas, avisos |
| Manuscrita | **Caveat** | 600, 700 | rótulos "Nível 01", "cidade em dobro", anotações, data das páginas legais |

- As três são do Google Fonts, com licença **SIL Open Font License** (uso comercial e em app
  liberado). No app, baixe os **TTF completos** do Google Fonts — os `.woff2` da pasta `fonts/` do
  site são recortes só para web.
- **Títulos em CAIXA ALTA**, espaçamento entre letras de +0,02 a +0,05 em.
- **Caveat sempre um pouco inclinada** (−2° a −3°) e normalmente em `red`.
- **Títulos com "extrusão":** sombra de texto dura, 5 px × 5 px, sem desfoque — `ink` quando o
  título é creme sobre vermelho; `white` quando o título é preto sobre amarelo. Logotipo: 3 px × 3 px
  `white`.

Escala sugerida para o app (celular):

| Elemento | Tamanho |
|---|---|
| Título de destaque (slide) | 36–52 px, altura de linha 0,95 |
| Título de seção | 30–34 px |
| Nome do plano | 22–28 px |
| Preço (número) | 46–52 px (centavos e "R$" em 24 px) |
| Botão | 15–18 px, espaçamento +0,05 em |
| Pergunta do FAQ | 18–24 px |
| Texto | 15–16 px, altura de linha 1,45–1,6 |
| Legenda / nota | 12–14 px |
| Rótulo manuscrito | 17–22 px |

Caracteres especiais usados na identidade: **●** (no logotipo `CUPOM●TEFÉ`), **✦** (estrelas e
marcadores de lista), **→** (setas em links), **×** (selo "2×"). Confira se aparecem na fonte do app.

---

## 4. Elementos gráficos da marca

- **Logotipo:** `CUPOM●TEFÉ` em Bagel Fat One, cor `ink`, o **●** em `red` (70% do tamanho), sombra
  de texto 3 px `white`. Abaixo, "cidade em dobro" em Caveat 600, `red`, inclinada −3°.
- **Ícone/planeta:** `favicon.svg` e `icon-maskable.svg` do site — planeta amarelo com anel creme e
  contorno preto, inclinado −20°. Use como ícone do app e como mascote em estados vazios.
- **Estrela ✦:** branca (ou creme) com contorno preto de 2–3 px, "piscando" (escala 1 → 0,85 e
  giro de 20°, 3–4 s, em loop). Espalhe poucas e nas bordas, nunca em cima de texto.
- **Balão-estrela ("burst"):** forma de explosão de quadrinho, branca, contorno preto 6, sombra dura
  6 px, inclinada −8° e "respirando" (escala 1 → 1,03 em 6 s). SVG exato:

  ```svg
  <svg viewBox="0 0 200 200"><path d="M100,5 L115,40 L155,20 L150,60 L195,55 L165,90 L195,125 L150,120 L160,160 L115,140 L100,195 L85,140 L40,160 L50,120 L5,125 L35,90 L5,55 L50,60 L45,20 L85,40 Z" fill="white" stroke="#0a0a0a" stroke-width="6" stroke-linejoin="round"/></svg>
  ```

  Dentro dele: palavra pequena em Caveat ("combo", "oferta", "especial") e duas linhas em Bagel
  vermelho ("FOME / DUPLA", "PIZZA / DUPLA", "AÇAÍ / DUPLO"), centralizadas um pouco acima do meio.
- **Foto "em dobro":** foto quadrada num cartão com borda 5 px, raio 30, sombra 10 px, inclinado −3°;
  atrás dele um cartão colorido (`red`, `blue` ou `purple`) inclinado +7°; um selo redondo amarelo
  "2×" (texto `red` com sombra `ink` 2 px) no canto superior direito, inclinado +12°, com um anel de
  texto girando devagar (16 s por volta); retícula de pontos nos cantos da foto.
- **Retícula (halftone):** pontos de 1,3 px a cada 8 px, preto a 50% — textura de sombra.

---

## 5. Componentes

### 5.1 Botão principal (pílula)

- Fundo `yellow`, borda 5 px `ink`, raio pílula, fonte Bagel 18 px (+0,05 em), padding 16 × 24
  (12 × 24 dentro de cards), sombra `4 4 0 ink`.
- **Pressionado:** desloca 2 px para baixo/direita e a sombra encolhe para `2 2 0` — parece um
  adesivo sendo apertado contra a página. (No site, o hover faz o inverso: sobe 2 px, sombra 6 px,
  fundo `white`.)
- Variantes:
  - **Destaque** (plano do meio, "QUERO SER PARCEIRO"): fundo `red`, texto `cream`.
  - **VIP:** fundo dourado brilhante (2.1), texto `ink`.
  - **WhatsApp:** fundo `#25D366`, texto `ink`, ícone do WhatsApp à esquerda.
  - **Secundário/copiar:** fundo `cream`.
- No celular os botões ocupam a **largura inteira** do card, com 12 px entre um e outro.

### 5.2 Card

- Fundo `cream`, borda 5 px, raio 24, padding 24, sombra `6 6 0 ink`.
- **Card em destaque** (Brocado): fundo `white`, inclinado −1,5°, 4% maior, à frente dos vizinhos.
  Tag pendurada no topo: "Mais escolhido" — pílula `red`, texto `cream` em Bagel 14 px, borda 3 px,
  sombra `3 3 0`, inclinada −3°, centralizada 16 px acima da borda do card.
- **Card VIP** (Larica total): fundo `ink` com brilhos (2.1), textos `cream`, detalhes `gold`, tag
  "Pra quem quer esbanjar" dourada inclinada +2°, preço com o dourado brilhante.

### 5.3 Anatomia do card de plano (de cima para baixo)

1. **Nível** — Caveat 20 px, `red` (no VIP: `gold`), inclinado −2°: "Nível 01".
2. **Nome** — Bagel 22–28 px, caixa alta: "BROCADO".
3. *(só Brocado)* **Selo do cafezinho** (5.5).
4. **Bloco de preço** entre duas linhas tracejadas de 3 px: "R$" (Bagel 24) + número (Bagel 52,
   `red`) + centavos (Bagel 24) + "/mês" (Inter 16, 600). Abaixo, "= R$ 7,98 por cupom" em Inter 14
   700 — no Brocado esse trecho tem **marca-texto amarelo** (fundo `yellow`, raio 6).
   *(só Brocado e Larica total)* Na última linha do bloco, o **aviso de fundador** (5.15): selo
   "PREÇO DE FUNDADOR" + "preço normal ~~R$ 69,90~~".
5. *(Brocado e Larica total)* **Chip do momento** — pílula `yellow`, borda 3 px, Bagel 15, sombra
   `2 2 0`, inclinada −1,5°: "Todo fim de semana em dobro". O Fastio **não** tem chip.
6. **Economia** — Inter 15 600 com o valor em Bagel 20 `red-deep`: "Economize até **R$ 350** por mês".
7. *(só Brocado)* **Caixa "Comparado ao Fastio"** (5.6).
8. **Benefícios** — lista sem marcadores nativos, cada item começa com "✦ ", Inter 15 500.
9. **Botão** (5.1) e, no Brocado, o link do anual logo abaixo: "ou **R$ 438,90 por ano** →"
   (Inter 14 600, sublinhado de 2 px, valor em `red-deep`).

### 5.4 Chips, tags e selos

Sempre pílula, borda 3 px `ink`, sombra curta (2–3 px), Bagel 13–15 px, levemente inclinados.

### 5.5 Selo "mais barato que um cafezinho" (Brocado)

Fundo `coffee`, borda 3 px, raio 14, sombra `3 3 0`, inclinado +4°. Linha 1 em Bagel 15 `yellow`:
"R$ 1,33 por dia"; linha 2 em Inter 11,5 700 `cream`: "mais barato que um cafezinho!". Emoji ☕
saindo do canto superior direito, inclinado +14°. Em telas estreitas ele vira uma faixa logo abaixo
do nome do plano (sem cobrir o título).

### 5.6 Caixa "Comparado ao Fastio" (o empurrão do plano do meio)

Fundo `deal-bg`, borda 3 px `red-deep`, raio 14, sombra `3 3 0`. Rótulo "Comparado ao Fastio:" numa
pílula `red-deep` (Caveat 17 700, `cream`, inclinada −2°) apoiada na borda de cima. Três números
lado a lado em Bagel 22 `red-deep` com legenda Inter 12 700:

| Número | Legenda |
|---|---|
| **+R$ 10** | 33% a mais |
| **+67%** | de cupons |
| **−20%** | em cada cupom |

### 5.7 Passos "Como funciona"

- Pílulas `cream` com borda 5 px, sombra 6 px e um círculo preto de 46 px com o número (Bagel 26,
  `cream`). No celular: grade 2 × 2.
- **Passo ativo:** fundo `yellow`, inclinado −2°, levantado 4 px, sombra 10 px; o círculo do número
  fica `red` com um anel pulsando (1,8 s).
- **Cartão de explicação:** `cream`, raio 24, sombra 10 px; no topo "PASSO 1 DE 4" (Bagel 18,
  `red-deep`) + barra de progresso com 4 segmentos (10 px de altura, borda 2 px, preenchidos de
  `yellow`); texto Inter 19–25 com a primeira frase em Bagel `red-deep`; botão "Ver os planos →"
  (pílula `red-deep`, texto `cream`).

### 5.8 Categorias de parceiros

Tile `white`, borda 5 px, raio 20, sombra 4 px; emoji de 36–44 px em cima e nome em Bagel 15–18.
Grade de 2 colunas no celular (3 no tablet). Ao tocar: inclina −2°, fundo `yellow`, emoji salta.

### 5.9 FAQ (sanfona)

Item `cream`, borda 5 px, raio 20, sombra 4 px. Pergunta em Bagel 18–24; à direita um "+" `red` de
36 px que gira 45° (vira "×") quando abre, com efeito de mola. Resposta em Inter 16 500, altura de
linha 1,6, entrando com fade + 8 px.

### 5.10 Aviso de segurança

Fundo verde a 18% (`rgba(127,206,67,0.18)`), borda 2 px `ink`, raio 14, ícone 🔒, Inter 14 500.
Texto: "**Pagamento seguro.** Este site não coleta dados de cartão…" (no app: "Este app…").

### 5.11 Bloco Pix

- QR Code sobre fundo **branco**, borda 4 px, raio 14, padding 6, ~220 px (nunca menor que 180 px).
- Legenda abaixo em Inter 14 700: "Valor já incluído: R$ 39,90" (ou "Digite o valor do seu plano no
  app do banco." quando não há plano).
- Caixa do código "Copia e Cola": fonte monoespaçada 13–14 px, fundo `cream`, borda 2 px
  **tracejada** `ink`, raio 12, quebra em qualquer ponto.
- Botão secundário "Copiar código Pix" → vira "Código copiado ✓" por 2 s (no app, some a vibração de
  sucesso).
- Linha "Chave Pix (e-mail): **sandesmelky@gmail.com**" e, por último, o botão verde "Enviar
  comprovante no WhatsApp".

### 5.12 Banner/folha inferior (ex.: consentimento)

Cartão `white`, borda 5 px, raio 20, sombra 6 px, entra subindo 24 px em 0,4 s. Botões: principal
`yellow` e secundário `cream`.

### 5.13 Carrossel do topo

Slide = balão-estrela + foto "em dobro" + título gigante + 2 frases curtas. Controles: setas em
círculos brancos de 52–64 px (borda 5 px, sombra 4 px) e indicadores (pontos de 10 px, ativo 14 px,
e uma linha de progresso de 30–50 × 4 px que enche em 3,5 s). Entrada do slide: desliza 30 px da
direita com fade em 0,6 s.

### 5.14 Rodapé / tela "Sobre"

Fundo `red`, borda superior 5 px `ink`, textos `cream`. Planeta no topo, frase em Bagel 22–38:
"TENTAMOS LANÇAR ISSO NA LUA. MAS A NASA NEGOU. POR ENQUANTO, FICA SÓ EM TEFÉ!". Links em Bagel 16–18
`cream`; WhatsApp como pílula verde; links legais em Inter 14 600; linha final em Inter 14 500:
"© 2026 Cupom Tefé · feito em Tefé/AM" e, na linha de baixo, "Melkyzedek Lopes Sandes · CPF
010.701.842-09 · ET Emmade, 300 – Tefé/AM" (identificação exigida por lei; mostre também no app).

### 5.15 Aviso de preço de fundador (Brocado e Larica total)

Última linha do bloco de preço (5.3), logo abaixo do preço — nunca no topo do card, onde o selo do
cafezinho (5.5) cobriria o texto. Uma linha só, que pode quebrar em duas no celular:

- **Selo** "PREÇO DE FUNDADOR": pílula sem borda, fundo `red-deep`, texto `cream`, Inter 11 px 800,
  caixa alta, espaçamento 0,05 em, padding 2 × 9 px. No card VIP: fundo `gold`, texto `ink`.
- **Preço normal riscado**: "preço normal ~~R$ 69,90~~" (Larica total: ~~R$ 149,90~~) em Inter 13 600,
  cor `ink` (VIP: `cream`). O valor vem em 700, riscado com traço `red` de 2 px. "preço normal" e o
  valor ficam sempre juntos na mesma linha.
- Leitor de tela: o texto é lido como está ("Preço de fundador, preço normal R$ 69,90"); o risco é só
  visual, por isso as palavras "preço normal" são obrigatórias.
- O Fastio **não** tem esse aviso.

---

## 6. Telas do app (mapeadas a partir do site)

| Tela do app | Equivale no site | Observações |
|---|---|---|
| Boas-vindas / Início | Carrossel do topo + "Como funciona" | 3 slides (hambúrguer, pizza, açaí); 4 passos |
| Planos | Seção "ESCOLHA SUA ÓRBITA" | No celular, **Brocado vem primeiro** e fica em destaque |
| Pagamento | `pagamento.html` | Pix (QR + Copia e Cola), cartão (checkout externo), ajuda no WhatsApp |
| Parceiros | "PARCEIROS EM ÓRBITA" | Grade de categorias + chamada "É dono de negócio em Tefé?" |
| Dúvidas | "DÚVIDAS FREQUENTES" | Sanfona |
| Sobre / Contato / Legal | Rodapé + Política + Termos | Links para as páginas legais do site |
| Cupom (QR para o parceiro) | *não existe no site* | Ver seção 11 |

Fundo padrão de tela: **`yellow`**. Telas de "palco" (Como funciona, Sobre): **`red`**. Conteúdo
sempre em cards `cream`/`white` com borda e sombra dura.

---

## 7. Conteúdo oficial (use estes textos)

### 7.1 Planos

| | **Fastio** | **Brocado** (destaque) | **Larica total** (VIP) |
|---|---|---|---|
| Nível | Nível 01 | Nível 02 | Nível 03 · VIP |
| Tag | — | Mais escolhido | Pra quem quer esbanjar |
| Preço | R$ 29,90/mês | R$ 39,90/mês | R$ 99,90/mês |
| Preço de fundador | — | sim · normal ~~R$ 69,90~~ | sim · normal ~~R$ 149,90~~ |
| Por cupom | = R$ 9,97 por cupom | = R$ 7,98 por cupom (marca-texto) | — |
| Momento | — (sem chip) | Todo fim de semana em dobro | Todos os parceiros em dobro |
| Economia | Economize até R$ 210 por mês | Economize até R$ 350 por mês | Economia sem limite |
| Botão | QUERO ESSE | QUERO ESSE | QUERO SER VIP |

Benefícios:

- **Fastio:** ✦ 3 cupons liberados · ✦ Ofertas mensais
- **Brocado:** ✦ 5 cupons liberados · ✦ Todas as categorias · ✦ Ofertas mensais ·
  ✦ Atendimento via WhatsApp — mais o selo do cafezinho (5.5) e a caixa "Comparado ao Fastio" (5.6)
- **Brocado anual:** R$ 438,90 por ano (valor de 11 mensalidades, 12 meses de acesso), pagamento
  único; desistência em até 7 dias
  com reembolso integral; renovação só com confirmação do cliente.
- **Larica total:** ✦ Acesso total · ✦ Cupons ilimitados* · ✦ Ofertas semanais e acesso
  antecipado · ✦ Atendimento VIP prioritário no WhatsApp · ✦ Selo VIP dourado no app · ✦ Combos
  e brindes exclusivos · ✦ Convites para degustações e lançamentos

Notas (abaixo dos cards):

- "Planos mensais sem multa · cancele quando quiser · Brocado também no anual" (Caveat 22).
- Nota em letra pequena (Inter 11 px 500, centralizada), em duas linhas:
  "Os cupons do Fastio e do Brocado são liberados todo mês e zeram ao completar 30 dias: os que sobrarem não acumulam."
  "*Uso justo: até 1 cupom por parceiro por mês."
- **Não** há nota de "economia estimada": a economia é cupons × R$ 70 (o item grátis mais caro).

Regras de texto já decididas pelo dono:

- Escreva "33% a mais" — **nunca** "só 33% a mais".
- Os cards **não** usam "1 + 1"; os cupons aparecem como "N cupons liberados".
- O anual custa o valor de **11** mensalidades (R$ 438,90) e dá 12 meses, mas **não** escreva
  "mês grátis" no card.
- Os cupons **não acumulam**: são liberados todo mês e o saldo zera assim que se completam 30 dias,
  quando o plano libera os cupons do novo período. No app, mostre o saldo e a data em que ele zera.
- Uso justo do Larica total: até 1 cupom por parceiro por mês. Por isso o chip dele é
  "Todos os parceiros em dobro", e não "Todo dia em dobro".
- Brocado e Larica total mostram o **preço de fundador** com o preço normal riscado (5.15).
- "Mais escolhido" só pode aparecer enquanto for verdade (Código de Defesa do Consumidor).
- O preço precisa ser **igual em todo lugar** (cards, pagamento, Termos, Pix).

### 7.2 Como funciona

1. **Abra o app** — "Baixe o app Cupom Tefé. Faça seu cadastro em 30 segundos e veja os parceiros
   próximos."
2. **Escolha seu plano** — "Comece pelo plano que combina com você. Três níveis, sem fidelidade,
   cancele quando quiser."
3. **Mostre o cupom** — "No estabelecimento, faça seu pedido e peça um igual. No momento do
   pagamento, informe que vai usar o Cupom Tefé e mostre o QR code gerado no app. O parceiro lê o
   cupom e valida sua refeição."
4. **Leve em dobro** — "Pague um e leve dois. Tefé inteira em dobro."

### 7.3 Slides do topo

| Balão | Título | Texto |
|---|---|---|
| combo · FOME DUPLA | FOME EM DOBRO. | Hambúrguer artesanal com batata e refri. Peça um. O segundo é por nossa conta. / Vale em todas as lanchonetes parceiras de Tefé. |
| oferta · PIZZA DUPLA | PIZZA TÃO BOA QUE VEM EM DOBRO. | Massa fresca, queijo derretido, pepperoni. Compre uma redonda inteira. / A segunda? Por nossa conta. Pizzaria parceira em todo bairro de Tefé. |
| especial · AÇAÍ DUPLO | AÇAÍ QUE VEM EM DOBRO. | O roxo de Tefé em dose dupla. Tigela com toppings inclusos. / Energia da floresta para o dia inteiro. Sorveterias parceiras espalhadas pela cidade. |

Fotos: `img/hero-hamburguer-960.webp`, `img/hero-pizza-960.webp`, `img/hero-acai-960.webp` (cartão
de trás: `red`, `blue` e `purple`, respectivamente).

### 7.4 Categorias de parceiros

🍔 Lanchonetes · 🍕 Pizzarias · 🍽️ Restaurantes · 🍦 Sorveterias · ☕ Cafeterias · 💇 Salões
Chamada: "É dono de negócio em Tefé?" / "Vire parceiro Cupom Tefé e atraia clientes novos toda
semana." / botão "QUERO SER PARCEIRO".

### 7.5 Dúvidas frequentes

- **Como funciona o "compre 1 ganhe 1"?** Você escolhe um produto, paga normalmente, e leva o segundo
  grátis. Basta apresentar o cupom do app no parceiro.
- **Posso cancelar quando quiser?** Sim. Os planos mensais não têm multa: cancela direto pelo app, em
  segundos. No Brocado anual, você pode desistir em até 7 dias com reembolso integral.
- **Em quais bairros funciona?** Cupom Tefé atende toda a cidade de Tefé/AM. Nossos parceiros estão
  nos principais bairros, e novos chegam toda semana.
- **Os cupons acumulam?** Não. Os cupons são liberados todo mês e o saldo zera assim que se completam
  30 dias; aí o seu plano libera os cupons do novo período. Os que sobrarem não passam para o período
  seguinte — aproveite enquanto vale.
- **Quais formas de pagamento?** Cartão de crédito, débito recorrente e Pix automático. Tudo com
  criptografia.

### 7.6 Contato e dados

- WhatsApp: **(97) 99903-8833** → link `https://wa.me/5597999038833?text=<mensagem codificada>`.
  Mensagens prontas do site: "Olá! Quero assinar o {plano} ({preço}/mês). Pode me ajudar a
  finalizar?" e "Olá! Acabei de pagar o {plano} via Pix. Segue o comprovante:".
- E-mail: **iwakatech@gmail.com** (contato, privacidade e segurança). No site ele aparece nos Termos e
  na Política de Privacidade, mas **não** no rodapé, onde o contato é só pelo WhatsApp.
- Identificação (Decreto 7.962/2013): Cupom Tefé, nome comercial de **Melkyzedek Lopes Sandes**,
  pessoa física, **CPF 010.701.842-09**, endereço **ET Emmade, 300 – Tefé/AM**. Mostre no app
  (tela Sobre/Contato e tela de pagamento).
- Política de Privacidade e Termos de Uso: páginas `politica-de-privacidade.html` e
  `termos-de-uso.html` do site — o app deve linkar para elas.

---

## 8. Pix no app (mesmo padrão do site)

O site usa o **BR Code estático** do Banco Central. Dados:

- chave `sandesmelky@gmail.com` · nome `CUPOM TEFE` · cidade `TEFE` (sem acentos, máx. 25 e 15
  caracteres);
- valores: Fastio `29.90`, Brocado `39.90`, Brocado anual `438.90`, Larica total `99.90`;
- sem plano → código sem o campo de valor.

Algoritmo (JavaScript / React Native):

```js
const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;
const crc16 = (s) => {
  let c = 0xffff;
  for (let i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
};
export const pixPayload = (amount) => {
  const body = tlv('00', '01') +
    tlv('26', tlv('00', 'br.gov.bcb.pix') + tlv('01', 'sandesmelky@gmail.com')) +
    tlv('52', '0000') + tlv('53', '986') +
    (amount ? tlv('54', amount) : '') +
    tlv('58', 'BR') + tlv('59', 'CUPOM TEFE') + tlv('60', 'TEFE') +
    tlv('62', tlv('05', '***')) + '6304';
  return body + crc16(body);
};
```

Mesmo algoritmo em Dart (Flutter):

```dart
String _tlv(String id, String v) => '$id${v.length.toString().padLeft(2, '0')}$v';

String _crc16(String s) {
  var c = 0xFFFF;
  for (final unit in s.codeUnits) {
    c ^= unit << 8;
    for (var b = 0; b < 8; b++) {
      c = (c & 0x8000) != 0 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
  }
  return c.toRadixString(16).toUpperCase().padLeft(4, '0');
}

String pixPayload([String? amount]) {
  final body = _tlv('00', '01') +
      _tlv('26', _tlv('00', 'br.gov.bcb.pix') + _tlv('01', 'sandesmelky@gmail.com')) +
      _tlv('52', '0000') + _tlv('53', '986') +
      (amount != null ? _tlv('54', amount) : '') +
      _tlv('58', 'BR') + _tlv('59', 'CUPOM TEFE') + _tlv('60', 'TEFE') +
      _tlv('62', _tlv('05', '***')) + '6304';
  return body + _crc16(body);
}
```

**Resultados esperados** (use como teste automático no app — são os mesmos do site):

| Plano | Código Pix Copia e Cola |
|---|---|
| sem valor | `00020126430014br.gov.bcb.pix0121sandesmelky@gmail.com5204000053039865802BR5910CUPOM TEFE6004TEFE62070503***6304B807` |
| Fastio | `00020126430014br.gov.bcb.pix0121sandesmelky@gmail.com520400005303986540529.905802BR5910CUPOM TEFE6004TEFE62070503***6304FDD8` |
| Brocado | `00020126430014br.gov.bcb.pix0121sandesmelky@gmail.com520400005303986540539.905802BR5910CUPOM TEFE6004TEFE62070503***63041739` |
| Brocado anual | `00020126430014br.gov.bcb.pix0121sandesmelky@gmail.com5204000053039865406438.905802BR5910CUPOM TEFE6004TEFE62070503***63045E1A` |
| Larica total | `00020126430014br.gov.bcb.pix0121sandesmelky@gmail.com520400005303986540599.905802BR5910CUPOM TEFE6004TEFE62070503***6304F535` |

O CRC foi conferido com o exemplo oficial do manual do Banco Central. Para desenhar o QR Code use
qualquer biblioteca de QR (nível de correção **M**, margem branca de 4 módulos). Os SVGs prontos do
site estão em `img/pix/`.

---

## 9. Movimento e interação

- **Sensação geral:** "borrachuda" e divertida — coisas entram com mola, selos balançam, botões
  afundam ao toque. Nada de transições lentas e sóbrias.
- **Toque em botão/card:** afunda 2 px na direção da sombra e a sombra diminui (150 ms, `ease`).
  No app, some uma vibração leve.
- **Entradas:**
  - conteúdo sobe 18 px com fade em 0,8 s (`out-expo`);
  - balão/selo surge de escala 0,35 e giro −28° com `spring` em 1 s;
  - foto entra de escala 0,7 e giro +9° em 1,1 s;
  - letras dos títulos sobem uma a uma (meio em, giro 12°, escala 0,6).
- **Loops discretos:** estrelas piscando (3–4 s), foto flutuando ±14 px (5 s), balão respirando
  (6 s), anel do selo "2×" girando (16 s), brilho dourado do VIP (4,5 s).
- **Carrossel:** troca a cada 3,5 s com a linha de progresso; **pausa** enquanto o usuário interage
  (no site: mouse em cima, foco do teclado ou aba escondida) e recomeça a contagem a cada troca
  manual; no app, pause também enquanto o dedo estiver na tela. Só muda com deslize **horizontal**
  (deslocamento > 50 px e maior que o vertical), para não atrapalhar a rolagem.
- **Partículas:** ao tocar na foto ou no balão, estrelinhas ✦ coloridas espirram e somem em 0,9 s.
- **Som:** o site tem sons opcionais, **desligados por padrão** ("Som off"). No app, mantenha
  desligado por padrão.
- **Modelos 3D:** o site tem planeta, lua e cupom em 3D (WebGL próprio, decorativos). No app são
  **opcionais** — prefira ilustrações estáticas (o planeta do `favicon.svg`) ou animações leves;
  não deixe o app pesado por causa deles.
- **Movimento reduzido:** se o sistema pedir menos movimento, desligue loops, partículas e
  entradas (tudo aparece direto).

---

## 10. Acessibilidade e qualidade

- Respeite a tabela de contraste (2.2). Texto pequeno vermelho = `red-deep`.
- Área de toque mínima de **44–48 px**.
- Emojis e estrelas decorativas ficam escondidos do leitor de tela; botões só com ícone precisam de
  rótulo ("Anterior", "Próximo", "Copiar código Pix").
- Não use só cor para indicar estado (o passo ativo também inclina e ganha sombra maior).
- Deixe o texto crescer com a fonte do sistema: os cards crescem na vertical, nada é cortado.
- O site **não tem modo escuro**: a identidade é amarela. No app, não inverta as cores no modo escuro
  do sistema — mantenha a paleta.

---

## 11. Como criar telas que o site não tem

Use as mesmas peças:

- **Fundo** `yellow` (ou `red` para telas de destaque) + **cards** `cream`/`white` com borda 5 px,
  raio 20–24 e sombra dura 6 px.
- **Títulos** em Bagel caixa alta; **rótulos** em Caveat inclinada; **textos** em Inter.
- **Ações** em pílulas (`yellow` padrão, `red` destaque, verde WhatsApp).
- Sugestão para a **tela do cupom** (QR mostrado ao parceiro): "ticket" `cream` com borda 5 px e um
  picote tracejado de 3 px separando a parte de cima (nome do parceiro em Bagel, chip do plano,
  "1 + 1" em Bagel `red` grande) da de baixo (QR Code sobre `white`, código curto em monoespaçada,
  validade em Caveat `red-deep`); selo "2×" amarelo inclinado no canto.
- **Estados vazios:** planeta do ícone + frase bem-humorada em Bagel + botão.
- **Feedback de sucesso:** texto curto com ✓, estrelinhas ✦ e vibração de sucesso.

---

## 12. Notas de implementação por tecnologia

- **Sombra dura:**
  - *Flutter:* `BoxShadow(color: ink, offset: Offset(6, 6), blurRadius: 0)` funciona em Android e iOS.
  - *React Native:* `shadow*`/`elevation` não fazem sombra sem desfoque no Android. Faça um
    componente que desenha uma `View` preta com o mesmo raio, deslocada 6 px atrás do card.
  - *Web/PWA:* `box-shadow: 6px 6px 0 #0a0a0a`.
- **Estrela com contorno:** texto com traço (Flutter: `Paint()..style = PaintingStyle.stroke`
  num `Text` atrás do preenchido; React Native: SVG com `stroke`), ou 4 sombras de texto de 2 px.
- **Dourado brilhante:** gradiente linear com os 5 pontos de 2.1; o brilho em loop é opcional.
- **Inclinações:** pequenas rotações fazem parte da identidade — use em tags, selos, chips e no card
  em destaque, **nunca** em textos longos, campos de formulário ou listas.
- **Fontes:** registre Bagel Fat One (um peso), Inter (400–700) e Caveat (600 e 700).

---

## 13. Checklist: "parece o site?"

- [ ] Fundo amarelo `#FFCC00` e textos pretos `#0A0A0A`
- [ ] Contornos pretos de 4–5 px em cards e botões
- [ ] Sombras duras, sem desfoque, para baixo e para a direita
- [ ] Botões em pílula, rótulo em Bagel Fat One
- [ ] Títulos em caixa alta com sombra de "extrusão"
- [ ] Rótulos em Caveat vermelha levemente inclinada
- [ ] Estrelas ✦ e tema de planetas/órbita
- [ ] Brocado em destaque (branco, inclinado, "Mais escolhido", selo do cafezinho, caixa
      "Comparado ao Fastio")
- [ ] Larica total preto com dourado
- [ ] Preços e textos iguais aos da seção 7
- [ ] Pix com QR Code já com o valor + botão "Copiar código Pix" (códigos da seção 8)
- [ ] Contraste conferido (seção 2.2) e áreas de toque ≥ 44 px
- [ ] Movimento reduzido respeitado; sons desligados por padrão
