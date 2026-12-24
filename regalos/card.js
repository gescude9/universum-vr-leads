/* Universum · Gift Card renderer (canvas, 1080×1350). Shared by the buy preview, the card page and the redeem page. */
(function () {
  'use strict';
  var W = 1080, H = 1350;

  var THEMES = {
    navidad:     { a: '#7a0f1e', b: '#0c3b2a', accent: '#f4c95d', title: '¡Feliz Navidad!', glyph: '❄' },
    cumple:      { a: '#5b1fa8', b: '#e0458f', accent: '#ffe066', title: '¡Feliz cumpleaños!', glyph: '★' },
    mama:        { a: '#b8336a', b: '#f08a5d', accent: '#fff1c1', title: 'Para la mejor mamá', glyph: '♥' },
    papa:        { a: '#0f2b5b', b: '#1d7a8c', accent: '#f7c548', title: 'Para el mejor papá', glyph: '★' },
    amigas:      { a: '#e04f8a', b: '#7b3fe4', accent: '#fff3a6', title: 'Entre amigas', glyph: '✦' },
    aniversario: { a: '#5a0f2e', b: '#b0304a', accent: '#f6d6a8', title: 'Feliz aniversario', glyph: '♥' },
    otro:        { a: '#0b1f4d', b: '#3a1c71', accent: '#6cc4ff', title: 'Un regalo para ti', glyph: '✦' }
  };

  var EXP_NAMES = { titanic: 'Titanic', colosseum: 'Coliseo', bluemoon: 'Blue Moon', everest: 'Everest', paraiso: 'Paraíso', murchison: 'Murchison', space: 'Space' };

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function ticketsText(category, t) {
    t = t || {};
    if (category === 'juegos') return plural(t.general || 0, 'jugador', 'jugadores');
    var parts = [];
    if (t.general) parts.push(plural(t.general, 'adulto', 'adultos'));
    if (t.kids) parts.push(plural(t.kids, 'niño', 'niños'));
    if (t.seniors) parts.push(plural(t.seniors, 'jubilado', 'jubilados'));
    if (t.family) parts.push(plural(t.family, 'paquete familiar', 'paquetes familiares'));
    return parts.join(' + ') || '—';
  }
  function whatText(g) {
    if (g.category === 'juegos') return 'Juegos VR · Universum Gaming';
    return g.experience ? 'Experiencia VR · ' + (EXP_NAMES[g.experience] || g.experience) : 'Experiencia VR a elección';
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
      document.fonts.load('700 80px Cinzel'), document.fonts.load('800 40px Manrope'), document.fonts.load('500 30px Manrope')
    ]) : Promise.resolve()).catch(function () {});
    return fontsReady;
  }

  // g: { category, experience, day_type, tickets, occasion, from_name, to_name, message, code, expires_at }
  function draw(canvas, g, opts) {
    opts = opts || {};
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var th = THEMES[g.occasion] || THEMES.otro;

    // background
    var bg = ctx.createLinearGradient(0, 0, W, H); bg.addColorStop(0, th.a); bg.addColorStop(1, th.b);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // soft glows
    var gl = ctx.createRadialGradient(W * 0.85, H * 0.12, 10, W * 0.85, H * 0.12, 520);
    gl.addColorStop(0, 'rgba(255,255,255,0.28)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    var gl2 = ctx.createRadialGradient(W * 0.1, H * 0.95, 10, W * 0.1, H * 0.95, 600);
    gl2.addColorStop(0, 'rgba(0,0,0,0.35)'); gl2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gl2; ctx.fillRect(0, 0, W, H);
    // sprinkled glyphs
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.font = '700 46px Manrope'; ctx.textAlign = 'center';
    var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 26; i++) { ctx.fillText(th.glyph, rnd() * W, rnd() * H); }

    // inner frame
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; rr(ctx, 40, 40, W - 80, H - 80, 36); ctx.stroke();

    // logo
    if (logo) { var lh = 90, lw = logo.width * (lh / logo.height); ctx.drawImage(logo, (W - lw) / 2, 92, lw, lh); }
    ctx.textAlign = 'center'; ctx.fillStyle = th.accent;
    ctx.font = '800 28px Manrope'; ctx.fillText('G I F T   C A R D', W / 2, 238);

    // title
    ctx.fillStyle = '#ffffff'; ctx.font = '700 84px Cinzel';
    var tl = wrap(ctx, th.title, W - 200), y = 350;
    tl.forEach(function (l) { ctx.fillText(l, W / 2, y); y += 92; });

    // para / de
    y += 18;
    ctx.font = '500 40px Manrope'; ctx.fillStyle = 'rgba(255,255,255,0.92)';
    if (g.to_name) { ctx.fillText('Para: ' + g.to_name, W / 2, y); y += 56; }
    if (g.from_name) { ctx.fillText('De: ' + g.from_name, W / 2, y); y += 56; }

    // message
    if (g.message) {
      y += 16; ctx.font = 'italic 500 36px Manrope'; ctx.fillStyle = '#ffffff';
      var ml = wrap(ctx, '“' + g.message + '”', W - 260).slice(0, 5);
      ml.forEach(function (l) { ctx.fillText(l, W / 2, y); y += 50; });
    }

    // what's included panel
    var py = Math.max(y + 30, 860), ph = 200;
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; rr(ctx, 110, py, W - 220, ph, 28); ctx.fill();
    ctx.fillStyle = th.accent; ctx.font = '800 30px Manrope'; ctx.fillText(whatText(g).toUpperCase(), W / 2, py + 64);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 44px Manrope'; ctx.fillText(ticketsText(g.category, g.tickets), W / 2, py + 124);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '500 28px Manrope';
    ctx.fillText(g.day_type === 'weekday' ? 'Válida de lunes a jueves' : 'Válida cualquier día', W / 2, py + 170);

    // code
    var cy = py + ph + 60;
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = '600 26px Manrope'; ctx.fillText('TU CÓDIGO', W / 2, cy);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 64px Manrope';
    ctx.fillText(g.code || opts.placeholderCode || 'GC-XXXX-XXXX', W / 2, cy + 70);

    // footer
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '500 24px Manrope';
    var foot = 'Reserva tu día y hora en universum-regalos.vercel.app';
    if (g.expires_at) {
      var d = String(g.expires_at).split('-'); foot += '  ·  Vence ' + d[2] + '/' + d[1] + '/' + d[0];
    }
    ctx.fillText(foot, W / 2, H - 84);
    if (opts.watermark) {
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.5); ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.font = '800 120px Manrope'; ctx.fillText(opts.watermark, 0, 0); ctx.restore();
    }
  }

  window.UniGiftCard = {
    THEMES: THEMES, EXP_NAMES: EXP_NAMES, ticketsText: ticketsText, whatText: whatText,
    ready: function () { return Promise.all([loadLogo(), loadFonts()]); },
    draw: draw
  };
})();
