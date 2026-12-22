# Política de Segurança — Cupom Tefé

## Como reportar uma vulnerabilidade

Se você encontrou uma falha de segurança, por favor **não a divulgue publicamente**.
Entre em contato de forma responsável:

- E-mail: **security@cupomtefe.com.br** <!-- TODO: confirmar este endereço -->
- Inclua: descrição, passos para reproduzir, impacto e, se possível, uma prova de conceito.

Comprometemo-nos a:
1. Confirmar o recebimento em até **5 dias úteis**;
2. Manter você informado sobre a correção;
3. Creditar pesquisadores que reportarem de boa-fé (se desejarem).

Consulte também `/.well-known/security.txt` (formato RFC 9116).

## Escopo

Em escopo: este site (`cupomtefe.com.br`) e seus subdomínios.
Fora de escopo: ataques de negação de serviço (DoS/DDoS), engenharia social e spam.

## Medidas de segurança em vigor

- HTTPS obrigatório (HSTS com `preload`).
- Content-Security-Policy restritiva, sem `unsafe-inline`.
- Cabeçalhos: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`.
- Nenhum dado de cartão é coletado ou armazenado neste site — pagamentos via provedor PCI-DSS.
- Tratamento de dados pessoais conforme a LGPD (ver Política de Privacidade).
- Nenhum recurso de terceiros no carregamento: fontes, imagens e scripts saem do próprio site
  (CSP com `font-src 'self'` e `style-src 'self'`).
- Trusted Types obrigatório (`require-trusted-types-for 'script'`): nada de `innerHTML` com texto da URL.
- CI: GitHub Actions fixadas por SHA, checkout sem credenciais persistidas e `npm audit` sem pendências.
