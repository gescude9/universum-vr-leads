(function () {
  'use strict';
  var SB = 'https://ogjuvhhmweigipnfxwma.supabase.co';
  var KEY = 'sb_publishable_NMzEca0aOF4eu0W7UvUyzQ_hBylhpUi';
  function $(id) { return document.getElementById(id); }
  function T(x) { return window.UniI18n ? window.UniI18n.t(x) : x; }
  function err(m) { $('cp-err').textContent = m; $('cp-err').hidden = false; }
  var code = (new URLSearchParams(location.search).get('c') || '').toUpperCase().replace(/\s+/g, '');
  if (!code) { err(T('Falta el código de la Gift Card en el enlace.')); return; }
  Promise.all([
    fetch(SB + '/rest/v1/rpc/gift_card_view', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY }, body: JSON.stringify({ p_code: code }) }).then(function (r) { return r.json(); }),
    window.UniGiftCard.ready()
  ]).then(function (res) {
    var g = res[0];
    if (!g || !g.ok) return err(T('No encontramos esta Gift Card.'));
    if (g.status === 'pending') return err(T('Esta Gift Card se activa cuando confirmemos el pago. Te avisamos por WhatsApp.'));
    var c = $('cp-card'); c.hidden = false;
    var wm = g.status === 'redeemed' ? 'YA USADA' : g.status === 'expired' ? 'VENCIDA' : '';
    window.UniGiftCard.draw(c, g, { watermark: wm });
    function eyebrow() { if (g.to_name) $('cp-eyebrow').textContent = T('Gift Card para') + ' ' + g.to_name; }
    eyebrow(); document.addEventListener('unilang', eyebrow);
    $('cp-actions').hidden = false; $('cp-hint').hidden = !!wm;
    var r = $('cp-redeem');
    if (wm) r.hidden = true; else r.href = '/?c=' + encodeURIComponent(g.code) + '#canjear';
    $('cp-download').onclick = function () {
      c.toBlob(function (b) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'gift-card-universum-' + g.code + '.png';
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      }, 'image/png');
    };
  }).catch(function () { err(T('No pudimos cargar la Gift Card. Inténtalo de nuevo.')); });
})();
