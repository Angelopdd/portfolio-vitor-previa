/*
 * Ponto único de rastreamento do site (v12; texto do aviso revisto na v13).
 * Chamado no fim das páginas: <script src="js/tracking.js?v=13" defer></script>
 * Ao mudar este arquivo, suba o ?v= em index.html e privacidade.html (a hospedagem guarda .js em cache por 7 dias).
 *
 * Inventário e autorização: docs/rastreamento.md (linha 1, meta-pixel, consentimento prévio = sim).
 *
 * Regras deste arquivo:
 * - O Meta Pixel nasce DESLIGADO: nenhum script da Meta, nenhuma requisição e nenhum cookie _fbp/_fbc
 *   antes de o visitante aceitar a categoria "marketing" no aviso de cookies.
 * - Depois do aceite: um único script do Pixel, um único init, PageView uma vez por carregamento.
 * - Clique nos links wa.me: evento próprio "whatsapp_click" (microconversão de intenção, não é lead nem venda),
 *   com o parâmetro local = topo | rodape | flutuante (atributo data-wa-local do link).
 *   Sem aceite, nada é enviado nem guardado para depois.
 * - Nenhum dado pessoal em parâmetro. Sem correspondência avançada. Sem tag <noscript> do Pixel.
 * - Recusar ou revogar: para de enviar, apaga _fbp/_fbc e não recarrega o Pixel.
 * - A escolha fica no localStorage deste navegador por 180 dias.
 * - Link "Preferências de cookies" (atributo data-cookie-prefs) reabre o aviso para mudar ou revogar.
 */
(function () {
  'use strict';
  if (window.__etcRastreamento) return;                 /* arquivo incluído duas vezes: só a primeira vale */
  window.__etcRastreamento = true;

  var PIXEL_ID = '1169795692105207';
  var CHAVE = 'etc-escolha-cookies';                      /* guarda só a escolha: {v, marketing, em} */
  var VERSAO = 1;                                         /* mudou a lista de ferramentas: suba a versão e o aviso volta */
  var VALIDADE = 180 * 24 * 60 * 60 * 1000;               /* 180 dias */
  var POLITICA = 'privacidade.html';

  var pixelCarregado = false;
  var pageViewEnviado = false;
  var marketing = false;                                  /* estado nesta página: começa negado */
  var aviso = null;
  var focoAnterior = null;

  /* ---------- escolha guardada ---------- */
  function lerEscolha() {
    try {
      var e = JSON.parse(window.localStorage.getItem(CHAVE) || 'null');
      if (!e || e.v !== VERSAO || typeof e.marketing !== 'boolean' || typeof e.em !== 'number') return null;
      if (Date.now() - e.em > VALIDADE || e.em > Date.now() + 864e5) return null;
      return e;
    } catch (err) { return null; }
  }
  function gravarEscolha(aceitou) {
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify({ v: VERSAO, marketing: aceitou, em: Date.now() }));
    } catch (err) { /* sem localStorage: a escolha vale só nesta página */ }
  }

  /* ---------- Meta Pixel (só depois do aceite) ---------- */
  function carregarPixel() {
    if (pixelCarregado) return;
    pixelCarregado = true;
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
    f.fbq('set', 'autoConfig', false, PIXEL_ID);          /* sem eventos automáticos de botão */
    f.fbq('init', PIXEL_ID);
  }
  function ativarMarketing() {
    var reativar = pixelCarregado && !marketing;
    marketing = true;
    carregarPixel();
    if (reativar) window.fbq('consent', 'grant');
    if (!pageViewEnviado) {
      pageViewEnviado = true;
      window.fbq('track', 'PageView');
    }
  }
  function apagarCookiesMeta() {
    var partes = location.hostname.split('.');
    var dominios = [''];
    for (var i = 0; i < partes.length - 1; i++) dominios.push('; domain=.' + partes.slice(i).join('.'));
    ['_fbp', '_fbc'].forEach(function (nome) {
      dominios.forEach(function (d) {
        document.cookie = nome + '=; Max-Age=0; path=/' + d + '; Secure; SameSite=Lax';
      });
    });
  }
  function desativarMarketing() {
    if (pixelCarregado && marketing && window.fbq) window.fbq('consent', 'revoke');
    marketing = false;
    apagarCookiesMeta();
  }

  /* ---------- clique no WhatsApp (microconversão, só com aceite) ---------- */
  function cliqueWhatsApp(ev) {
    if (ev.type === 'auxclick' && ev.button !== 1) return;
    if (!marketing || !window.fbq) return;
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href*="wa.me/"]') : null;
    if (!a) return;
    var local = a.getAttribute('data-wa-local');
    if (local !== 'topo' && local !== 'rodape' && local !== 'flutuante') return;
    window.fbq('trackCustom', 'whatsapp_click', { local: local });
  }

  /* ---------- aviso de cookies (mesmo visual do site) ---------- */
  var CSS =
    '.ck{position:fixed;z-index:58;left:24px;bottom:24px;width:min(420px,calc(100% - 48px));background:#0A0A0A;color:#EDEBE6;' +
    'border:1px solid rgba(237,235,230,.22);box-shadow:0 18px 48px rgba(0,0,0,.55);padding:20px 22px 20px;' +
    'font-family:Archivo,"Helvetica Neue",Helvetica,Arial,sans-serif;font-size:14px;line-height:1.55;text-align:left}' +
    '.ck[hidden]{display:none}' +
    '.ck-top{display:flex;align-items:center;justify-content:space-between;gap:12px}' +
    '.ck-tit{margin:0;font-size:11.5px;letter-spacing:.2em;text-transform:uppercase;font-weight:600;color:#EDEBE6;line-height:1.4}' +
    '.ck-tit::before{content:"";display:inline-block;width:14px;height:1px;background:#E8502A;vertical-align:middle;margin-right:10px}' +
    '.ck-x{background:none;border:0;color:#B4B1AA;font:inherit;font-size:24px;line-height:1;width:44px;height:44px;margin:-12px -14px -12px 0;cursor:pointer}' +
    '.ck-x:hover{color:#EDEBE6}' +
    '.ck p{margin:8px 0 0;color:#B4B1AA}' +
    '.ck ul{list-style:none;margin:12px 0 0;padding:0;border-top:1px solid rgba(237,235,230,.11)}' +
    '.ck li{padding:8px 0;border-bottom:1px solid rgba(237,235,230,.11);color:#B4B1AA;font-size:13px;line-height:1.5}' +
    '.ck li b{color:#EDEBE6;font-weight:600}' +
    '.ck a{color:#EDEBE6;text-decoration:underline;text-underline-offset:3px}' +
    '.ck a:hover{color:#E8502A}' +
    '.ck-est{font-size:12.5px}' +
    '.ck-bts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}' +
    '.ck-bt{min-height:46px;padding:12px 14px;background:transparent;color:#EDEBE6;border:1px solid rgba(237,235,230,.35);border-radius:0;' +
    'font:inherit;font-size:11.5px;letter-spacing:.18em;text-transform:uppercase;font-weight:600;cursor:pointer;transition:border-color .3s ease,color .3s ease}' +
    '.ck-bt:hover{border-color:#E8502A;color:#E8502A}' +
    '.ck-bt[aria-pressed="true"]{border-color:#EDEBE6}' +
    '.ck button:focus-visible,.ck a:focus-visible,.ck:focus-visible{outline:2px solid #E8502A;outline-offset:3px}' +
    '@media (max-width:720px){.ck{left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));width:auto;padding:14px 16px 14px;font-size:13px;line-height:1.5}' +
    '.ck p{margin-top:6px}.ck ul{margin-top:8px}.ck li{padding:6px 0;font-size:12px}.ck-bts{margin-top:10px}.ck-bt{min-height:44px}' +
    'html.ck-aberto .wa-float{bottom:calc(var(--ck-h,0px) + 24px + env(safe-area-inset-bottom))}}' +
    '@media (prefers-reduced-motion:no-preference){.ck{animation:ck-in .45s cubic-bezier(.2,.7,.2,1)}' +
    '@keyframes ck-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}}';

  function data(em) {
    var d = new Date(em);
    return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
  }

  function montarAviso() {
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    aviso = document.createElement('section');
    aviso.className = 'ck';
    aviso.id = 'aviso-cookies';
    aviso.setAttribute('aria-labelledby', 'ck-tit');
    aviso.setAttribute('tabindex', '-1');
    aviso.hidden = true;
    aviso.innerHTML =
      '<div class="ck-top"><h2 class="ck-tit" id="ck-tit">Cookies</h2>' +
      '<button type="button" class="ck-x" data-ck="fechar" aria-label="Fechar o aviso sem escolher; cookies de marketing continuam desligados" title="Fechar sem escolher">&times;</button></div>' +
      '<p>Cookies de marketing só são ativados depois da sua escolha. Detalhes na <a href="' + POLITICA + '">política de privacidade</a>.</p>' +
      '<ul>' +
      '<li><b>Marketing (Meta Pixel):</b> mede visitas e cliques no WhatsApp para anúncios da Meta.</li>' +
      '<li><b>Essencial:</b> guarda só a sua escolha neste navegador.</li>' +
      '</ul>' +
      '<p class="ck-est" id="ck-est" hidden></p>' +
      '<div class="ck-bts" role="group" aria-label="Cookies de marketing">' +
      '<button type="button" class="ck-bt" data-ck="aceitar">Aceitar</button>' +
      '<button type="button" class="ck-bt" data-ck="recusar">Recusar</button>' +
      '</div>';
    document.body.insertBefore(aviso, document.body.firstChild);

    aviso.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-ck]');
      if (!b) return;
      var acao = b.getAttribute('data-ck');
      if (acao === 'aceitar') escolher(true);
      else if (acao === 'recusar') escolher(false);
      else fecharAviso();
    });
    aviso.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.stopPropagation(); fecharAviso(); }
    });
    if (window.ResizeObserver) new ResizeObserver(medir).observe(aviso);
    window.addEventListener('resize', medir);
  }

  function medir() {
    if (aviso && !aviso.hidden) document.documentElement.style.setProperty('--ck-h', aviso.offsetHeight + 'px');
  }

  function abrirAviso(pelaPreferencia) {
    if (!aviso) montarAviso();
    var e = lerEscolha();
    var est = aviso.querySelector('#ck-est');
    var bts = aviso.querySelectorAll('.ck-bt');
    if (e) {
      est.textContent = 'Escolha atual: marketing ' + (e.marketing ? 'aceito' : 'recusado') + ' em ' + data(e.em) + '. Você pode mudar quando quiser.';
      est.hidden = false;
    } else {
      est.hidden = true;
    }
    for (var i = 0; i < bts.length; i++) {
      var marcado = e ? ((bts[i].getAttribute('data-ck') === 'aceitar') === e.marketing) : false;
      bts[i].setAttribute('aria-pressed', marcado ? 'true' : 'false');
    }
    aviso.hidden = false;
    document.documentElement.classList.add('ck-aberto');
    medir();
    if (pelaPreferencia) {
      focoAnterior = document.activeElement;
      aviso.focus();
    }
  }

  function fecharAviso() {
    if (!aviso) return;
    aviso.hidden = true;
    document.documentElement.classList.remove('ck-aberto');
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    focoAnterior = null;
  }

  function escolher(aceitou) {
    gravarEscolha(aceitou);
    if (aceitou) ativarMarketing(); else desativarMarketing();
    fecharAviso();
  }

  /* ---------- início ---------- */
  function iniciar() {
    document.addEventListener('click', cliqueWhatsApp, true);
    document.addEventListener('auxclick', cliqueWhatsApp, true);
    document.addEventListener('click', function (ev) {
      var p = ev.target && ev.target.closest ? ev.target.closest('[data-cookie-prefs]') : null;
      if (!p) return;
      ev.preventDefault();
      abrirAviso(true);
    });
    var e = lerEscolha();
    if (e && e.marketing) { ativarMarketing(); return; }
    apagarCookiesMeta();                                  /* sem aceite válido: some com _fbp/_fbc antigos (revogado em outra aba, escolha vencida) */
    if (!e) abrirAviso(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
