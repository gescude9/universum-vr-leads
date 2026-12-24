const fs = require('fs'), path = require('path');
const { patchApp } = require('./hours-patch');
const cfg = JSON.parse(fs.readFileSync('site.json', 'utf8'));
const pairs = cfg.pairs ? require('./pairs-patch') : null;
function promoApp(s) {
  if (s.includes('__uniPromoTag')) return s;
  const re = /((?:Total estimado|Estimated total): ["'] ?\+ ?)([A-Za-z_$][\w$]*)\.totalLabel/g;
  const out = s.replace(re, '$1$2.totalLabel+(window.__uniPromoTag?window.__uniPromoTag():"")');
  if (out === s) throw new Error('promo: totalLabel not found');
  return out;
}
function promoHtml(h) {
  if (h.includes('/promo.js')) return h;
  if (cfg.promoMode !== 'gift') h = h.replace('</head>', '<link rel="stylesheet" href="/promo.css?v=1">\n</head>');
  const tag = '<script src="/promo.js?v=1" data-exp="' + cfg.exp + '"' + (cfg.promoMode ? ' data-mode="' + cfg.promoMode + '"' : '') + ' defer></script>\n';
  const i = h.search(/<script src="\/app\.js/);
  if (i < 0) throw new Error('promo: app.js tag not found');
  return h.slice(0, i) + tag + h.slice(i);
}
(async () => {
  for (const f of cfg.files) {
    const r = await fetch(cfg.site + '/' + (f === 'index.html' ? '' : f));
    if (!r.ok) throw new Error(f + ' HTTP ' + r.status);
    let buf = Buffer.from(await r.arrayBuffer());
    if (f === 'app.js') { let s = buf.toString('utf8'); if (!s.includes('__UNI_SPECIAL')) s = patchApp(s, cfg.step); if (pairs) s = pairs.patchPairs(s); buf = Buffer.from(promoApp(s), 'utf8'); }
    if (f === 'index.html') { let h = promoHtml(buf.toString('utf8')); if (pairs) h = pairs.patchPairsHtml(h); buf = Buffer.from(h, 'utf8'); }
    const o = path.join('dist', f); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, buf); console.log(f, buf.length);
  }
  for (const f of ['promo.js'].concat(cfg.promoMode === 'gift' ? [] : ['promo.css'], pairs ? ['pairs.css'] : [])) fs.copyFileSync(f, path.join('dist', f));
})().catch((e) => { console.error(e); process.exit(1); });
