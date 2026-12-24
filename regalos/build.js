// Universum Gift Cards site: static files + Universum logo. Also serves /booking/* for the booking pages' builds.
const fs = require('fs'), path = require('path');
const FILES = ['index.html', 'tarjeta.html', 'i18n.js', 'app.js', 'card.js', 'tarjeta.js', 'styles.css', 'booking/build-main.js', 'booking/promo.js', 'booking/promo.css'];
(async () => {
  fs.mkdirSync('dist/img', { recursive: true });
  fs.mkdirSync('dist/booking', { recursive: true });
  for (const f of FILES) fs.copyFileSync(f, path.join('dist', f));
  const r = await fetch('https://universum-titanic.vercel.app/img/universum.png');
  if (!r.ok) throw new Error('logo HTTP ' + r.status);
  fs.writeFileSync('dist/img/universum.png', Buffer.from(await r.arrayBuffer()));
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });
