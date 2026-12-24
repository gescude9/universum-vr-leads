# Universum · Gift Cards

Sitio estático de Gift Cards (https://universum-regalos.vercel.app), proyecto de Vercel `universum-regalos` con Root Directory `regalos`.

- `index.html` + `app.js`: comprar una Gift Card y canjearla.
- `tarjeta.html` + `tarjeta.js`: la tarjeta digital (`/tarjeta?c=CODIGO`).
- `card.js`: dibuja la tarjeta.
- `booking/`: archivos que descargan las páginas de reserva al compilar (canje con `?gift=CODIGO` y códigos de descuento).

Base de datos (Supabase): `private.gift_cards`, `create_gift_card`, `gift_card_view`, `admin_gift_cards`, `admin_gift_card_set_status` y el canje dentro de `submit_prebooking`.
