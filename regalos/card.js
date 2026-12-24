/* Universum · Gift Card renderer (canvas, 1080×1350). Shared by the buy preview, the card page and the redeem page. */
(function () {
  'use strict';
  var W = 1080, H = 1350;

  // a: deep sky, b: second sky, n1/n2: nebula colours, accent: foil/titles
  var THEMES = {
    navidad:     { a: '#06140f', b: '#3a0712', n1: '#c81d3a', n2: '#1f8a5b', accent: '#f6d27a', title: '¡Feliz Navidad!', glyph: 'snow' },
    cumple:      { a: '#12052e', b: '#3b0a4f', n1: '#ff4fa3', n2: '#7b5cff', accent: '#ffe27a', title: '¡Feliz cumpleaños!', glyph: 'star' },
    mama:        { a: '#1c0618', b: '#4a0f2e', n1: '#ff6fae', n2: '#ffb36b', accent: '#ffe3b8', title: 'Para la mejor mamá', glyph: 'heart' },
    papa:        { a: '#020b1f', b: '#06283d', n1: '#2f8cff', n2: '#1fd1c1', accent: '#f6d27a', title: 'Para el mejor papá', glyph: 'star' },
    amigas:      { a: '#16042a', b: '#3d0a3a', n1: '#ff5fb6', n2: '#a35bff', accent: '#ffe9a6', title: 'Entre amigas', glyph: 'star' },
    aniversario: { a: '#16030c', b: '#3d0718', n1: '#e0335a', n2: '#ff9a7a', accent: '#f8dcb0', title: 'Feliz aniversario', glyph: 'heart' },
    otro:        { a: '#030818', b: '#140a3a', n1: '#4a6bff', n2: '#c04dff', accent: '#9fe3ff', title: 'Un regalo para ti', glyph: 'star' }
  };

  var EXP_NAMES = { titanic: 'Titanic', colosseum: 'Gladiador', bluemoon: 'Viaje a la Luna', everest: 'Everest', murchison: 'Aventura Africana', paraiso: 'Paraíso Salvaje' };
  var EXP_NAMES_EN = { titanic: 'Titanic', colosseum: 'Gladiator', bluemoon: 'Trip to the Moon', everest: 'Everest', murchison: 'African Adventure', paraiso: 'Wild Paradise' };
  var TITLES_EN = { navidad: 'Merry Christmas!', cumple: 'Happy Birthday!', mama: 'For the best mom', papa: 'For the best dad', amigas: 'Besties', aniversario: 'Happy anniversary', otro: 'A gift for you' };
  var TX = {
    es: { to: 'Para ', from: 'con cariño, ', code: 'TU CÓDIGO', weekday: 'Válida de lunes a jueves', any: 'Válida cualquier día',
      foot: 'Reserva tu día y hora en universum-regalos.vercel.app', exp: '  ·  Vence ', games: 'Universum Gaming · Videojuegos',
      expOne: 'Experiencia VR · ', expAny: 'Experiencia VR a elección',
      n: { general: ['adulto', 'adultos'], kids: ['niño', 'niños'], seniors: ['jubilado', 'jubilados'], family: ['paquete familiar', 'paquetes familiares'], player: ['jugador', 'jugadores'] } },
    en: { to: 'For ', from: 'with love, ', code: 'YOUR CODE', weekday: 'Valid Monday to Thursday', any: 'Valid any day',
      foot: 'Book your day and time at universum-regalos.vercel.app', exp: '  ·  Expires ', games: 'Universum Gaming · Video games',
      expOne: 'VR Experience · ', expAny: 'VR experience of your choice',
      n: { general: ['adult', 'adults'], kids: ['kid', 'kids'], seniors: ['senior', 'seniors'], family: ['family pack', 'family packs'], player: ['player', 'players'] } }
  };
  function L(lang) { return lang === 'en' ? TX.en : TX.es; }
  function curLang() { return (window.UniI18n && window.UniI18n.lang) || 'es'; }

  function plural(n, w) { return n + ' ' + (n === 1 ? w[0] : w[1]); }
  function ticketsText(category, t, lang) {
    t = t || {}; var n = L(lang || curLang()).n;
    if (category === 'juegos') return plural(t.general || 0, n.player);
    var parts = [];
    if (t.general) parts.push(plural(t.general, n.general));
    if (t.kids) parts.push(plural(t.kids, n.kids));
    if (t.seniors) parts.push(plural(t.seniors, n.seniors));
    if (t.family) parts.push(plural(t.family, n.family));
    return parts.join(' + ') || '—';
  }
  function expName(k, lang) { return ((lang || curLang()) === 'en' ? EXP_NAMES_EN : EXP_NAMES)[k] || k; }
  function whatText(g, lang) {
    var x = L(lang || curLang());
    if (g.category === 'juegos') return x.games;
    return g.experience ? x.expOne + expName(g.experience, lang) : x.expAny;
  }

  function wrap(ctx, text, maxW) {
    var words = String(text || '').split(/\s+/), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function glow(ctx, x, y, r, color, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexA(color, a)); g.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 4-point sparkle
  function sparkle(ctx, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0); ctx.quadraticCurveTo(s * 0.12, s * 0.12, 0, s);
    ctx.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0); ctx.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s); ctx.fill();
    ctx.restore();
  }
  function heart(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 20, s / 20); ctx.beginPath();
    ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -4, -8, -18, 0, -9); ctx.bezierCurveTo(8, -18, 14, -4, 0, 6); ctx.fill(); ctx.restore();
  }
  function flake(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = Math.max(1.2, s / 9); ctx.lineCap = 'round';
    for (var i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s);
      ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.22, -s * 0.78); ctx.moveTo(0, -s * 0.55); ctx.lineTo(-s * 0.22, -s * 0.78); ctx.stroke();
    }
    ctx.restore();
  }
  function foil(ctx, x0, y0, x1, y1, accent) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, hexA(accent, 1)); g.addColorStop(0.35, '#fff8e1'); g.addColorStop(0.5, hexA(accent, 1));
    g.addColorStop(0.7, '#b8862b'); g.addColorStop(1, hexA(accent, 1));
    return g;
  }

  var logo = null, logoReady = null;
  function loadLogo() {
    if (logoReady) return logoReady;
    logoReady = new Promise(function (res) {
      var im = new Image(); im.onload = function () { logo = im; res(); }; im.onerror = function () { res(); }; im.src = '/img/universum.png';
    });
    return logoReady;
  }
  var fontsReady = null;
  function loadFonts() {
    if (fontsReady) return fontsReady;
    fontsReady = (document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load('700 80px Cinzel'), document.fonts.load('800 40px Manrope'), document.fonts.load('500 30px Manrope'), document.fonts.load('italic 500 30px Manrope')
    ]) : Promise.resolve()).catch(function () {});
    return fontsReady;
  }

  // g: { category, experience, day_type, tickets, occasion, from_name, to_name, message, code, expires_at }
  function draw(canvas, g, opts) {
    opts = opts || {};
    var lang = opts.lang || g.lang || curLang(), X = L(lang);
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var th = THEMES[g.occasion] || THEMES.otro;
    var seed = 11; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

    // night sky
    var bg = ctx.createLinearGradient(0, 0, W * 0.4, H); bg.addColorStop(0, th.a); bg.addColorStop(1, th.b);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // nebula clouds
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, W * 0.15, H * 0.18, 520, th.n1, 0.38);
    glow(ctx, W * 0.92, H * 0.38, 560, th.n2, 0.34);
    glow(ctx, W * 0.35, H * 0.82, 600, th.n2, 0.22);
    glow(ctx, W * 0.85, H * 0.95, 420, th.n1, 0.28);
    for (var c = 0; c < 9; c++) glow(ctx, rnd() * W, rnd() * H, 120 + rnd() * 220, c % 2 ? th.n1 : th.n2, 0.10);
    ctx.globalCompositeOperation = 'source-over';
    // stars
    for (var i = 0; i < 260; i++) {
      var sx = rnd() * W, sy = rnd() * H, sr = rnd() < 0.9 ? rnd() * 1.6 + 0.4 : rnd() * 2.6 + 1.6;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + rnd() * 0.65).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    // bokeh
    for (var k = 0; k < 14; k++) {
      ctx.fillStyle = hexA(k % 2 ? th.accent : '#ffffff', 0.03 + rnd() * 0.04);
      ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 18 + rnd() * 46, 0, Math.PI * 2); ctx.fill();
    }
    // theme glyphs drifting
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    for (var q = 0; q < 18; q++) {
      var gx = rnd() * W, gy = rnd() * H, gs = 10 + rnd() * 18;
      if (gy > 1060 && gy < 1230) continue;
      if (th.glyph === 'snow') flake(ctx, gx, gy, gs); else if (th.glyph === 'heart') heart(ctx, gx, gy, gs * 1.4); else sparkle(ctx, gx, gy, gs, 'rgba(255,255,255,0.22)');
    }

    // magic portal (VR) ring behind the title
    var px = W / 2, py = 392;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, px, py, 360, th.accent, 0.16);
    for (var ring = 0; ring < 3; ring++) {
      ctx.beginPath(); ctx.ellipse(px, py, 410 - ring * 24, 140 - ring * 14, -0.06 + ring * 0.05, 0, Math.PI * 2);
      ctx.strokeStyle = hexA(ring === 1 ? th.n2 : th.accent, 0.55 - ring * 0.15); ctx.lineWidth = 3 - ring * 0.6;
      ctx.shadowColor = hexA(th.accent, 0.9); ctx.shadowBlur = 24; ctx.stroke();
    }
    ctx.restore();
    // sparkle trail on the ring
    for (var t = 0; t < 16; t++) {
      var ang = -2.75 + t * 0.2, rx = px + Math.cos(ang) * 410, ry = py + Math.sin(ang) * 140;
      ctx.save(); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 16; sparkle(ctx, rx, ry, 4 + (t % 4) * 3, 'rgba(255,255,255,0.95)'); ctx.restore();
    }

    // gold foil frame with corner ornaments
    ctx.save();
    ctx.strokeStyle = foil(ctx, 0, 0, W, H, th.accent); ctx.lineWidth = 6; rr(ctx, 34, 34, W - 68, H - 68, 40); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.globalAlpha = 0.7; rr(ctx, 52, 52, W - 104, H - 104, 30); ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = foil(ctx, 0, 0, W, H, th.accent);
    [[52, 52], [W - 52, 52], [52, H - 52], [W - 52, H - 52]].forEach(function (p) { ctx.shadowColor = hexA(th.accent, 1); ctx.shadowBlur = 18; sparkle(ctx, p[0], p[1], 22, ctx.fillStyle); });
    ctx.restore();

    // logo with halo
    if (logo) {
      var lh = 104, lw = logo.width * (lh / logo.height);
      if (lw > 460) { lw = 460; lh = logo.height * (lw / logo.width); }
      ctx.save(); ctx.shadowColor = 'rgba(255,255,255,0.55)'; ctx.shadowBlur = 30; ctx.drawImage(logo, (W - lw) / 2, 86, lw, lh); ctx.restore();
    } else {
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '800 64px Manrope'; ctx.fillText('UNIVERSUM', W / 2, 160);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = foil(ctx, W / 2 - 200, 0, W / 2 + 200, 0, th.accent); ctx.font = '800 26px Manrope';
    ctx.fillText('G I F T    C A R D', W / 2, 236);

    // title in gold foil with glow
    ctx.font = '700 86px Cinzel';
    var tl = wrap(ctx, lang === 'en' ? TITLES_EN[g.occasion] || TITLES_EN.otro : th.title, W - 260), y = 420 - (tl.length - 1) * 46;
    ctx.save(); ctx.shadowColor = hexA(th.accent, 0.6); ctx.shadowBlur = 16;
    ctx.fillStyle = foil(ctx, W / 2 - 360, y - 80, W / 2 + 360, y + 40, th.accent);
    tl.forEach(function (l) { ctx.fillText(l, W / 2, y); y += 96; });
    ctx.restore();

    // para / de
    y = Math.max(y + 6, 600);
    ctx.font = '600 40px Manrope'; ctx.fillStyle = '#ffffff';
    if (g.to_name) { ctx.fillText(X.to + g.to_name, W / 2, y); y += 54; }
    if (g.from_name) { ctx.font = '500 32px Manrope'; ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.fillText(X.from + g.from_name, W / 2, y); y += 50; }

    // message
    if (g.message) {
      y += 18; ctx.font = 'italic 500 34px Manrope'; ctx.fillStyle = '#ffffff';
      var ml = wrap(ctx, '“' + g.message + '”', W - 280).slice(0, 5);
      ml.forEach(function (l) { ctx.fillText(l, W / 2, y); y += 48; });
    }

    // what's included: glass panel
    var pY = Math.max(y + 34, 880), pH = 190;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(ctx, 120, pY, W - 240, pH, 30); ctx.fill();
    ctx.strokeStyle = hexA(th.accent, 0.55); ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = th.accent; ctx.font = '800 27px Manrope'; ctx.fillText(whatText(g, lang).toUpperCase(), W / 2, pY + 58);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 46px Manrope'; ctx.fillText(ticketsText(g.category, g.tickets, lang), W / 2, pY + 118);
    ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.font = '500 27px Manrope';
    ctx.fillText(g.day_type === 'weekday' ? X.weekday : X.any, W / 2, pY + 162);

    // code pill
    var cY = pY + pH + 36, cW = 560, cH = 96;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, (W - cW) / 2, cY, cW, cH, 48); ctx.fill();
    ctx.strokeStyle = foil(ctx, (W - cW) / 2, 0, (W + cW) / 2, 0, th.accent); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '700 20px Manrope'; ctx.fillText(X.code, W / 2, cY - 10);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 54px Manrope'; ctx.fillText(g.code || opts.placeholderCode || 'GC-XXXX-XXXX', W / 2, cY + 67);

    // footer
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '500 23px Manrope';
    var foot = X.foot;
    if (g.expires_at) { var d = String(g.expires_at).split('-'); foot += X.exp + d[2] + '/' + d[1] + '/' + d[0]; }
    ctx.fillText(foot, W / 2, H - 82);

    // diagonal shimmer
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var sh = ctx.createLinearGradient(0, H * 0.15, W, H * 0.55);
    sh.addColorStop(0.42, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.07)'); sh.addColorStop(0.58, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H); ctx.restore();

    if (opts.watermark) {
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.5); ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.font = '800 120px Manrope'; ctx.fillText(opts.watermark, 0, 0); ctx.restore();
    }
  }

  window.UniGiftCard = {
    THEMES: THEMES, EXP_NAMES: EXP_NAMES, expName: expName, ticketsText: ticketsText, whatText: whatText,
    ready: function () { return Promise.all([loadLogo(), loadFonts()]); },
    draw: draw
  };
})();
