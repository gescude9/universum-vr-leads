/* Universum · Gift Cards (compra y canje) */
(function () {
  'use strict';
  var SB = 'https://ogjuvhhmweigipnfxwma.supabase.co';
  var KEY = 'sb_publishable_NMzEca0aOF4eu0W7UvUyzQ_hBylhpUi';
  var WHATSAPP = '50766414729';
  var SITE = location.origin;
  var PRICES = {
    weekday: { kids: 1557, general: 2080, family: 6260, seniors: 1134 },
    any: { kids: 1871, general: 2602, family: 7828, seniors: 1379 },
    juegos: 2000
  };
  var TYPES = [
    { k: 'general', t: 'Adultos', d: 'Desde 13 años', p: 1 },
    { k: 'kids', t: 'Niños', d: 'Hasta 12 años', p: 1 },
    { k: 'seniors', t: 'Jubilados', d: 'Presentando carnet', p: 1 },
    { k: 'family', t: 'Paquete familiar', d: '2 niños + 2 adultos', p: 4 }
  ];
  var BOOK = {
    titanic: 'https://universum-titanic.vercel.app', colosseum: 'https://universum-coliseo.vercel.app',
    bluemoon: 'https://universum-bluemoon.vercel.app', everest: 'https://universum-everest-reservas.vercel.app',
    paraiso: 'https://universum-paraiso.vercel.app', murchison: 'https://universum-murchison.vercel.app',
    gaming: 'https://universum-gaming.vercel.app'
  };
  var MAX_PEOPLE = 10;
  var GC = window.UniGiftCard;
  function T(x) { return window.UniI18n ? window.UniI18n.t(x) : x; }
  function LANG() { return window.UniI18n ? window.UniI18n.lang : 'es'; }
  var lastGift = null;

  function $(id) { return document.getElementById(id); }
  function money(c) { return '$' + (c / 100).toFixed(2); }
  function rpc(name, body) {
    return fetch(SB + '/rest/v1/rpc/' + name, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json().then(function (d) { if (!r.ok) { var e = new Error((d && d.message) || 'error'); e.data = d; throw e; } return d; }); });
  }

  /* ---------- routing ---------- */
  function route() {
    var h = (location.hash || '').replace('#', '');
    var view = h === 'regalar' || h === 'canjear' ? h : 'home';
    ['home', 'regalar', 'canjear'].forEach(function (v) { $(v).hidden = v !== view; });
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('is-on', t.dataset.tab === view); });
    if (view === 'regalar') { $('buy-form').parentNode.hidden = false; $('buy-done').hidden = true; }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  /* ---------- buy ---------- */
  var st = { category: 'experiencias', experience: '', day_type: 'any', tickets: { general: 2, kids: 0, seniors: 0, family: 0 }, occasion: 'navidad' };

  function people() { var t = st.tickets; return st.category === 'juegos' ? t.general : t.general + t.kids + t.seniors + 4 * t.family; }
  function amount() {
    var t = st.tickets;
    if (st.category === 'juegos') return t.general * PRICES.juegos;
    var p = PRICES[st.day_type];
    return t.general * p.general + t.kids * p.kids + t.seniors * p.seniors + t.family * p.family;
  }
  function renderTix() {
    var box = $('tix'); box.innerHTML = '';
    var list = st.category === 'juegos' ? [{ k: 'general', t: 'Jugadores', d: 'Universum Gaming · Videojuegos', p: 1 }] : TYPES;
    list.forEach(function (ty) {
      var price = st.category === 'juegos' ? PRICES.juegos : PRICES[st.day_type][ty.k];
      var row = document.createElement('div'); row.className = 'tix-row';
      row.innerHTML = '<div><b></b><small></small> <span class="price"></span></div><div class="stepper"><button type="button" aria-label="' + T('Quitar') + '">−</button><output></output><button type="button" aria-label="' + T('Agregar') + '">+</button></div>';
      row.querySelector('b').textContent = T(ty.t);
      row.querySelector('small').textContent = T(ty.d);
      row.querySelector('.price').textContent = ' · ' + money(price);
      var minus = row.querySelectorAll('button')[0], plus = row.querySelectorAll('button')[1], out = row.querySelector('output');
      out.textContent = st.tickets[ty.k];
      minus.disabled = st.tickets[ty.k] <= 0;
      plus.disabled = people() + ty.p > MAX_PEOPLE;
      minus.onclick = function () { st.tickets[ty.k]--; update(); };
      plus.onclick = function () { st.tickets[ty.k]++; update(); };
      box.appendChild(row);
    });
  }
  function cardData(extra) {
    return Object.assign({
      category: st.category, experience: st.category === 'juegos' ? null : (st.experience || null),
      day_type: st.category === 'juegos' ? 'any' : st.day_type,
      tickets: st.category === 'juegos' ? { general: st.tickets.general } : st.tickets,
      occasion: st.occasion, to_name: $('to').value.trim(), from_name: $('from').value.trim(), message: $('msg').value.trim()
    }, extra || {});
  }
  var drawQueued = false;
  function drawPreview() {
    if (drawQueued) return; drawQueued = true;
    requestAnimationFrame(function () { drawQueued = false; GC.draw($('preview'), cardData(), { placeholderCode: 'GC-XXXX-XXXX' }); });
  }
  function update() {
    document.querySelectorAll('#cat-opts .opt').forEach(function (b) { b.classList.toggle('is-on', b.dataset.cat === st.category); });
    document.querySelectorAll('#day-opts .opt').forEach(function (b) { b.classList.toggle('is-on', b.dataset.day === st.day_type); });
    document.querySelectorAll('#occ .chip').forEach(function (b) { b.classList.toggle('is-on', b.dataset.occ === st.occasion); });
    $('exp-block').hidden = st.category === 'juegos';
    $('tix-legend').textContent = T(st.category === 'juegos' ? '2 · Jugadores' : '3 · Boletos');
    renderTix();
    $('total').textContent = money(amount());
    $('msg-count').textContent = $('msg').value.length + '/280';
    drawPreview();
  }
  function initBuy() {
    document.querySelectorAll('#cat-opts .opt').forEach(function (b) {
      b.onclick = function () {
        st.category = b.dataset.cat;
        if (st.category === 'juegos') st.tickets = { general: Math.max(1, Math.min(st.tickets.general || 2, MAX_PEOPLE)), kids: 0, seniors: 0, family: 0 };
        update();
      };
    });
    document.querySelectorAll('#day-opts .opt').forEach(function (b) { b.onclick = function () { st.day_type = b.dataset.day; update(); }; });
    document.querySelectorAll('#occ .chip').forEach(function (b) { b.onclick = function () { st.occasion = b.dataset.occ; update(); }; });
    $('exp-select').onchange = function () { st.experience = this.value; update(); };
    ['to', 'from', 'msg'].forEach(function (id) { $(id).addEventListener('input', update); });
    $('buy-form').addEventListener('submit', submitBuy);
    $('done-again').onclick = function () { $('buy-form').reset(); $('bphone').value = '+507 '; st.tickets = { general: 2, kids: 0, seniors: 0, family: 0 }; update(); };
    update();
  }
  var ERR = {
    buyer_name: 'Escribe tu nombre y apellido.', buyer_phone: 'Escribe tu WhatsApp con código de país, por ejemplo +507 6000-0000.',
    buyer_email: 'Revisa tu correo.', tickets: 'Elige entre 1 y 10 personas.', RATE_LIMITED: 'Demasiados intentos. Espera unos minutos.'
  };
  function showErr(el, msg) { el.textContent = msg; el.hidden = !msg; }
  function submitBuy(e) {
    e.preventDefault();
    var err = $('buy-err'); showErr(err, '');
    if (people() < 1) return showErr(err, T(ERR.tickets));
    if ($('bname').value.trim().length < 2) return showErr(err, T(ERR.buyer_name));
    var phone = $('bphone').value.replace(/[\s().-]/g, '');
    if (!/^\+[1-9]\d{6,14}$/.test(phone)) return showErr(err, T(ERR.buyer_phone));
    var btn = $('buy-btn'); btn.disabled = true; btn.textContent = T('Generando…');
    var payload = cardData({ buyer_name: $('bname').value.trim(), buyer_phone: phone, buyer_email: $('bemail').value.trim(), website: $('website').value, lang: LANG() });
    rpc('create_gift_card', { p: payload }).then(function (d) {
      var link = SITE + '/tarjeta?c=' + encodeURIComponent(d.code);
      $('done-code').textContent = d.code;
      $('done-total').textContent = money(d.amount_cents);
      $('done-link').textContent = link; $('done-link').href = link;
      var en = LANG() === 'en';
      var what = GC.whatText(payload) + ' · ' + GC.ticketsText(payload.category, d.tickets) + (payload.category === 'experiencias' ? (payload.day_type === 'weekday' ? (en ? ' · Monday to Thursday' : ' · lunes a jueves') : (en ? ' · any day' : ' · cualquier día')) : '');
      var text = en
        ? 'Hi Universum 👋 I want to pay for my Gift Card 🎁\n\nCode: ' + d.code + '\n' + what + '\nTotal: ' + money(d.amount_cents) +
          (payload.to_name ? '\nTo: ' + payload.to_name : '') + '\nName: ' + payload.buyer_name + '\n\nCard: ' + link
        : 'Hola Universum 👋 Quiero pagar mi Gift Card 🎁\n\nCódigo: ' + d.code + '\n' + what + '\nTotal: ' + money(d.amount_cents) +
          (payload.to_name ? '\nPara: ' + payload.to_name : '') + '\nA nombre de: ' + payload.buyer_name + '\n\nTarjeta: ' + link;
      $('done-wa').href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
      $('buy-form').parentNode.hidden = true; $('buy-done').hidden = false; window.scrollTo(0, 0);
    }).catch(function (ex) {
      var m = String((ex.data && ex.data.message) || ex.message || '');
      var k = m.replace('VALIDATION:', '');
      showErr(err, T(ERR[k] || 'No pudimos generar tu Gift Card. Inténtalo de nuevo o escríbenos por WhatsApp.'));
    }).then(function () { btn.disabled = false; btn.textContent = T('Generar mi Gift Card y pagar por WhatsApp'); });
  }

  /* ---------- redeem ---------- */
  function initRedeem() {
    $('redeem-form').addEventListener('submit', function (e) { e.preventDefault(); check($('code').value); });
    var q = new URLSearchParams(location.search).get('c');
    if (q) { $('code').value = q; if (!location.hash) location.hash = 'canjear'; check(q); }
  }
  function check(code) {
    code = String(code || '').toUpperCase().replace(/\s+/g, '');
    var err = $('redeem-err'); showErr(err, ''); $('redeem-ok').hidden = true;
    if (!code) return;
    rpc('gift_card_view', { p_code: code }).then(function (g) {
      if (!g || !g.ok) return showErr(err, T('No encontramos ese código. Revísalo o escríbenos por WhatsApp.'));
      if (g.status === 'pending') return showErr(err, T('Esta Gift Card todavía no está activa: falta confirmar el pago.'));
      if (g.status === 'redeemed') return showErr(err, T('Esta Gift Card ya se usó para una reserva.'));
      if (g.status === 'expired') return showErr(err, T('Esta Gift Card venció. Escríbenos por WhatsApp.'));
      showGift(g);
    }).catch(function () { showErr(err, T('No pudimos validar el código. Inténtalo de nuevo.')); });
  }
  function showGift(g) {
    lastGift = g;
    GC.draw($('redeem-card'), g);
    $('r-what').textContent = GC.whatText(g);
    var tx = GC.ticketsText(g.category, g.tickets);
    $('r-tix').textContent = tx; $('r-tix2').textContent = tx;
    $('r-day').textContent = T(g.day_type === 'weekday' ? 'Válida de lunes a jueves' : 'Válida cualquier día') + (g.expires_at ? ' · ' + T('vence') + ' ' + g.expires_at.split('-').reverse().join('/') : '');
    var box = $('r-exps'); box.innerHTML = '';
    var keys = g.category === 'juegos' ? ['gaming'] : (g.experience ? [g.experience] : ['titanic', 'colosseum', 'bluemoon', 'everest', 'murchison', 'paraiso']);
    keys.forEach(function (k) {
      var a = document.createElement('a');
      a.href = BOOK[k] + '/?gift=' + encodeURIComponent(g.code) + (LANG() === 'en' ? '&lang=en' : '');
      a.innerHTML = '<span></span><span>→</span>';
      a.firstChild.textContent = k === 'gaming' ? T('Reservar Juegos VR') : T('Reservar') + ' ' + GC.expName(k);
      box.appendChild(a);
    });
    $('redeem-ok').hidden = false;
  }

  var SAMPLES = {
    navidad: { occasion: 'navidad', to_name: 'Luis', from_name: 'Ana', message: '¡Que lo disfrutes muchísimo!', category: 'experiencias', day_type: 'any', tickets: { general: 2, kids: 1 }, code: 'GC-NAVI-DAD5' },
    cumple: { occasion: 'cumple', to_name: 'Sofía', from_name: 'Tus amigas', message: 'Un viaje a otro mundo en tu día.', category: 'juegos', tickets: { general: 4 }, code: 'GC-CUMP-LE26' },
    amigas: { occasion: 'amigas', to_name: 'Las chicas', from_name: 'Vale', message: 'Plan de amigas, versión VR.', category: 'experiencias', day_type: 'weekday', tickets: { general: 3 }, code: 'GC-AMIG-AS33' }
  };
  GC.ready().then(function () {
    document.querySelectorAll('.fan__card').forEach(function (c) { GC.draw(c, SAMPLES[c.dataset.sample]); });
    initBuy(); drawPreview();
    document.addEventListener('unilang', function () {
      document.querySelectorAll('.fan__card').forEach(function (c) { GC.draw(c, SAMPLES[c.dataset.sample]); });
      update();
      if (lastGift && !$('redeem-ok').hidden) showGift(lastGift);
      if (!$('buy-err').hidden) showErr($('buy-err'), '');
    });
  });
  initRedeem(); route();
})();
