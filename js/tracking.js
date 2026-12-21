/*
 * Ponto único de rastreamento do site (v12; aviso revisto na v13; v14: Pixel sem aceite prévio;
 * v15: Pixel em todas as visitas, sem recusa no site, evento padrão Contact no clique do WhatsApp;
 * v16: sem aviso de cookies, por decisão do responsável).
 * Chamado no fim das páginas: <script src="js/tracking.js?v=16" defer></script>
 * Ao mudar este arquivo, suba o ?v= em index.html e privacidade.html (a hospedagem guarda .js em cache por 7 dias).
 *
 * Inventário e decisão: docs/rastreamento.md (linha 1, meta-pixel; decisões do usuário em 2026-12-21, repassadas pelo
 * Orquestrador Web). Base legal: decisão do responsável e do jurídico dele (docs/pendencias-juridicas.md, item 1).
 *
 * Regras deste arquivo:
 * - O Meta Pixel carrega sempre que a página abre: um único script, um único init (autoConfig desligado,
 *   disablePushState), PageView uma vez por carregamento.
 * - Clique nos links wa.me: evento próprio "whatsapp_click" (parâmetro local = topo | rodape | flutuante, atributo
 *   data-wa-local do link) e, no mesmo clique, o evento padrão "Contact" sem parâmetros. Um de cada por clique.
 *   Proibidos: Lead, Purchase, CompleteRegistration.
 * - O site não mostra aviso de cookies nem oferece recusa (decisões do responsável). A política de privacidade
 *   descreve o Pixel e como o visitante pode limitá-lo.
 * - Nenhum dado pessoal em parâmetro. Sem correspondência avançada. Sem tag <noscript> do Pixel.
 * - O registro "etc-escolha-cookies" deixado pelo aviso das versões v12 a v15 é apagado do navegador; nada novo é gravado.
 */
(function () {
  'use strict';
  if (window.__etcRastreamento) return;                 /* arquivo incluído duas vezes: só a primeira vale */
  window.__etcRastreamento = true;

  var PIXEL_ID = '1169795692105207';
  var CHAVE_ANTIGA = 'etc-escolha-cookies';               /* do aviso das versões v12 a v15; não é mais usado */

  var pageViewEnviado = false;
  var ultimoClique = null;                                /* guarda por clique: o mesmo evento nunca conta duas vezes */

  /* ---------- Meta Pixel (sempre, desde o carregamento) ---------- */
  function carregarPixel() {
    var f = window;
    if (!f.fbq) {
      var n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      n.disablePushState = true;                          /* sem PageView extra por mudança de endereço */
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(s);
    }
    if (f.__etcPixelIniciado) return;                    /* guarda contra init repetido */
    f.__etcPixelIniciado = true;
    f.fbq('set', 'autoConfig', false, PIXEL_ID);          /* sem eventos automáticos de botão */
    f.fbq('init', PIXEL_ID);
  }
  function enviarPageView() {
    if (pageViewEnviado || window.__etcPageView) return;  /* PageView uma vez por carregamento */
    pageViewEnviado = window.__etcPageView = true;
    window.fbq('track', 'PageView');
  }

  /* ---------- clique no WhatsApp: whatsapp_click + Contact ---------- */
  function cliqueWhatsApp(ev) {
    if (ev.type === 'auxclick' && ev.button !== 1) return;
    if (!window.fbq || ev === ultimoClique) return;
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href*="wa.me/"]') : null;
    if (!a) return;
    var local = a.getAttribute('data-wa-local');
    if (local !== 'topo' && local !== 'rodape' && local !== 'flutuante') return;
    ultimoClique = ev;
    window.fbq('trackCustom', 'whatsapp_click', { local: local });
    window.fbq('track', 'Contact');                       /* evento padrão, sem parâmetros e sem dado pessoal */
  }

  /* ---------- início ---------- */
  function iniciar() {
    try { window.localStorage.removeItem(CHAVE_ANTIGA); } catch (err) { /* sem localStorage: nada a limpar */ }
    document.addEventListener('click', cliqueWhatsApp, true);
    document.addEventListener('auxclick', cliqueWhatsApp, true);
    carregarPixel();                                      /* Pixel + PageView em toda visita */
    enviarPageView();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
