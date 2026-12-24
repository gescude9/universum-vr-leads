/* Universum · códigos de descuento (REINALDO10, IAN10, …)
 * Inserta el campo de código, lo valida con check_promo_code y lo agrega
 * al payload de submit_prebooking. El servidor recalcula el descuento. */
(function () {
  'use strict';
  var SB = 'https://ogjuvhhmweigipnfxwma.supabase.co';
  var KEY = 'sb_publishable_NMzEca0aOF4eu0W7UvUyzQ_hBylhpUi';
  var EXP = (document.currentScript && document.currentScript.getAttribute('data-exp')) || '';
  var MODE = (document.currentScript && document.currentScript.getAttribute('data-mode')) || 'full';
  var promo = null, last = null, seq = 0, pending = false;
  var GIFT = (new URLSearchParams(location.search).get('gift') || '').toUpperCase().replace(/\s+/g, '');
  var gift = null; // validated gift card

  function en() { return /^en/i.test(document.documentElement.lang || ''); }
  var T = {
    es: { label: '¿Tienes un código de descuento?', apply: 'Aplicar', ph: 'Ej.: CODIGO10', checking: 'Revisando código…',
      bad: 'Ese código no es válido.', ok: function (c, p, n) { return '✅ Código ' + c + ' aplicado: −' + p + '%' + (n ? ' · total con descuento ' + n : ' en tu total'); },
      tag: function (c, p) { return ' (código ' + c + ' −' + p + '%)'; } },
    en: { label: 'Have a discount code?', apply: 'Apply', ph: 'e.g. CODE10', checking: 'Checking code…',
      bad: 'That code is not valid.', ok: function (c, p, n) { return '✅ Code ' + c + ' applied: −' + p + '%' + (n ? ' · discounted total ' + n : ' off your total'); },
      tag: function (c, p) { return ' (code ' + c + ' −' + p + '%)'; } }
  };
  function L() { return en() ? T.en : T.es; }

  // Etiqueta para el mensaje de WhatsApp (app.js la llama al armar el texto).
  window.__uniPromoTag = function () {
    if (last && last.gift_code) return en() ? ' (Gift Card ' + last.gift_code + ', paid)' : ' (Gift Card ' + last.gift_code + ', pagada)';
    return last && last.promo_code ? L().tag(last.promo_code, last.discount_percent) : '';
  };

  // Agregar el código al payload de la pre-reserva.
  var of = window.fetch;
  if (of) {
    window.fetch = function (url, opts) {
      try {
        if (typeof url === 'string' && /\/rpc\/submit_prebooking$/.test(url) && opts && typeof opts.body === 'string') {
          var b = JSON.parse(opts.body);
          if (b && b.p_payload && gift) {
            delete b.p_payload.promo_code;
            b.p_payload.gift_code = gift.code;
            opts = Object.assign({}, opts, { body: JSON.stringify(b) });
          } else if (b && b.p_payload && !b.p_payload.promo_code && promo) {
            b.p_payload.promo_code = promo.code;
            opts = Object.assign({}, opts, { body: JSON.stringify(b) });
          }
          return of.call(this, url, opts).then(function (r) {
            r.clone().json().then(function (d) {
              if (r.ok) last = d;
              else if (gift && d && /VALIDATION:gift_/.test(d.message || '')) giftError(String(d.message).replace('VALIDATION:', ''));
            }).catch(function () {});
            return r;
          });
        }
      } catch (e) {}
      return of.apply(this, arguments);
    };
  }

  function money(totalText, pct) {
    var m = String(totalText || '').match(/^(\D*?)\s*([\d,]+(?:\.\d+)?)\s*$/);
    if (!m) return '';
    var n = parseFloat(m[2].replace(/,/g, ''));
    if (!(n > 0)) return '';
    var d = Math.round(n * 100 * (100 - pct) / 100) / 100;
    return (m[1] ? m[1] + (/\s$/.test(m[1]) || m[1] === '$' ? '' : ' ') : '') + d.toFixed(2);
  }

  var GT = {
    es: { title: '🎁 Gift Card', paid: 'Pagada: tu reserva sale en $0.', pick: 'Selecciona exactamente: ', weekday: 'Válida de lunes a jueves.',
      any: 'Válida cualquier día.', bad: 'No pudimos validar esta Gift Card: ', notpaid: 'todavía no está activa.', used: 'ya se usó.', expired: 'venció.',
      wrong: 'es para otra experiencia.', none: 'no existe.',
      err: { gift_tickets: 'Los boletos no coinciden con tu Gift Card. Selecciona exactamente: ', gift_day: 'Tu Gift Card es válida de lunes a jueves. Elige otro día.',
        gift_code: 'Esta Gift Card ya no está disponible.', gift_expired: 'Esta Gift Card venció.', gift_experience: 'Esta Gift Card es para otra experiencia.', gift_promo: 'La Gift Card no se combina con otros códigos.' },
      n: { general: ['adulto', 'adultos'], kids: ['niño', 'niños'], seniors: ['jubilado', 'jubilados'], family: ['paquete familiar', 'paquetes familiares'], player: ['jugador', 'jugadores'] } },
    en: { title: '🎁 Gift Card', paid: 'Paid: your booking total is $0.', pick: 'Select exactly: ', weekday: 'Valid Monday to Thursday.',
      any: 'Valid any day.', bad: 'We could not validate this Gift Card: ', notpaid: 'it is not active yet.', used: 'it was already used.', expired: 'it has expired.',
      wrong: 'it is for another experience.', none: 'it does not exist.',
      err: { gift_tickets: 'The tickets do not match your Gift Card. Select exactly: ', gift_day: 'Your Gift Card is valid Monday to Thursday. Pick another day.',
        gift_code: 'This Gift Card is no longer available.', gift_expired: 'This Gift Card has expired.', gift_experience: 'This Gift Card is for another experience.', gift_promo: 'The Gift Card cannot be combined with other codes.' },
      n: { general: ['adult', 'adults'], kids: ['kid', 'kids'], seniors: ['senior', 'seniors'], family: ['family pack', 'family packs'], player: ['player', 'players'] } }
  };
  function G() { return en() ? GT.en : GT.es; }
  function giftTix(g) {
    var t = g.tickets || {}, n = G().n, out = [];
    function one(v, w) { if (v) out.push(v + ' ' + w[v === 1 ? 0 : 1]); }
    if (EXP === 'gaming') one(t.general, n.player);
    else { one(t.general, n.general); one(t.kids, n.kids); one(t.seniors, n.seniors); one(t.family, n.family); }
    return out.join(' + ');
  }
  var giftBox = null;
  function giftRender(errText) {
    if (!giftBox) return;
    giftBox.querySelector('.uni-gift-t').textContent = G().title + ' ' + (gift ? gift.code : GIFT);
    giftBox.querySelector('.uni-gift-d').textContent = gift ? G().paid + ' ' + G().pick + giftTix(gift) + '. ' + (gift.day_type === 'weekday' ? G().weekday : G().any) : '';
    var e = giftBox.querySelector('.uni-gift-e');
    if (errText !== undefined) { e.textContent = errText || ''; e.hidden = !errText; e.style.display = errText ? 'block' : 'none'; }
  }
  function giftError(k) {
    var m = G().err[k] || G().err.gift_code;
    if (k === 'gift_tickets' && gift) m += giftTix(gift) + '.';
    giftRender(m);
    if (giftBox && giftBox.scrollIntoView) giftBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function initGift(anchor) {
    giftBox = document.createElement('div');
    giftBox.className = 'promo uni-gift'; giftBox.id = 'uni-gift';
    giftBox.innerHTML = '<p class="promo__ok uni-gift-t" style="font-size:1.05rem"></p><p class="uni-gift-d" style="margin:6px 0 0"></p><p class="uni-promo-err uni-gift-e" hidden></p>';
    anchor.parentNode.insertBefore(giftBox, anchor);
    giftRender();
    of.call(window, SB + '/rest/v1/rpc/gift_card_view', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY },
      body: JSON.stringify({ p_code: GIFT })
    }).then(function (r) { return r.json(); }).then(function (g) {
      var why = !g || !g.ok ? G().none : g.status === 'pending' ? G().notpaid : g.status === 'redeemed' ? G().used : g.status === 'expired' ? G().expired
        : ((g.category === 'juegos') !== (EXP === 'gaming') || (g.experience && g.experience !== EXP)) ? G().wrong : '';
      if (why) { giftRender(G().bad + why); return; }
      gift = g; giftRender();
      document.querySelectorAll('.promo:not(.uni-gift)').forEach(function (p) { p.hidden = true; p.style.display = 'none'; });
    }).catch(function () { giftRender(G().bad + G().none); });
    new MutationObserver(function () { giftRender(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  function init() {
    var total = document.querySelector('#step-tickets .total') || (document.getElementById('total') || {}).parentNode;
    if (!total || document.getElementById('uni-promo') || document.getElementById('uni-gift')) return;
    if (GIFT) { initGift(total); return; }
    if (MODE === 'gift') return;
    var wrap = document.createElement('div');
    wrap.className = 'promo'; wrap.id = 'uni-promo';
    wrap.innerHTML = '<label class="field promo__field"><span class="uni-promo-l"></span>' +
      '<span class="promo__row"><input id="uni-promo-input" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" />' +
      '<button type="button" class="promo__btn" id="uni-promo-apply"></button></span>' +
      '<em class="field__err uni-promo-err" hidden></em></label><p class="promo__ok" id="uni-promo-ok" hidden></p>';
    total.parentNode.insertBefore(wrap, total);
    var inp = wrap.querySelector('input'), btn = wrap.querySelector('button'),
      err = wrap.querySelector('.uni-promo-err'), ok = wrap.querySelector('#uni-promo-ok'),
      totEl = document.getElementById('total');

    function texts() {
      wrap.querySelector('.uni-promo-l').textContent = L().label;
      btn.textContent = L().apply; inp.placeholder = L().ph;
      if (!err.hidden) err.textContent = L().bad;
      render();
    }
    function render() {
      if (pending) { ok.hidden = false; ok.textContent = L().checking; return; }
      if (!promo) { ok.hidden = true; ok.textContent = ''; return; }
      ok.hidden = false;
      ok.textContent = L().ok(promo.code, promo.percent, totEl ? money(totEl.textContent, promo.percent) : '');
    }
    function setErr(on) { err.hidden = !on; err.textContent = on ? L().bad : ''; err.style.display = on ? 'block' : ''; }
    function apply() {
      var code = String(inp.value || '').replace(/\s+/g, '').toUpperCase();
      inp.value = code; setErr(false); promo = null;
      var my = ++seq; pending = !!code; render();
      if (!code) return;
      of.call(window, SB + '/rest/v1/rpc/check_promo_code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY },
        body: JSON.stringify({ p_code: code, p_experience: EXP })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (my !== seq) return;
        if (d && d.ok) promo = { code: d.code, percent: d.percent }; else setErr(true);
      }).catch(function () { if (my === seq) setErr(true); })
        .then(function () { if (my === seq) { pending = false; render(); } });
    }
    btn.addEventListener('click', apply);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
    inp.addEventListener('input', function () { if (promo || pending) { seq++; pending = false; promo = null; render(); } setErr(false); });
    if (totEl) new MutationObserver(render).observe(totEl, { childList: true, characterData: true, subtree: true });
    new MutationObserver(texts).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    texts();

    // Código en el enlace: ?codigo=REINALDO10 o ?code=IAN10
    var q = new URLSearchParams(location.search), c = q.get('codigo') || q.get('code') || q.get('promo');
    if (c) { inp.value = c; apply(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
