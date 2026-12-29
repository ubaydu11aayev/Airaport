# SkyPort: aeroport tizimi

React, Three.js, Express va SQLite. Node.js 24 kerak.

```
npm install
npm run build
npm start
```

Manzil: http://localhost:4000. Kod ustida ishlash uchun `npm run dev` (o'zgarishlar darhol ko'rinadi, lekin ko'proq xotira oladi). API testi: `node test/api.mjs`.

## Sinov hisoblari

| Rol | Email | Parol |
|---|---|---|
| Admin | admin@skyport.test | Admin-2026 |
| Xodim | xodim@skyport.test | Xodim-2026 |
| Yo'lovchi | yolovchi@skyport.test | Yolovchi-2026 |

Bular faqat kompyuterdagi sinov bazasi uchun. Internetdagi saytda ishlamaydi: u yerda parollar tasodifiy yaratiladi.

## Tuzilishi

- `shared/` – samolyot o'lchamlari, o'rindiq sxemasi, aeroportlar (server va brauzer birga ishlatadi)
- `server/` – API, sessiya, baza. Ma'lumotlar `data/airaport.db` ichida; faylni o'chirsangiz, boshidan yaratiladi
- `models-src/` – asl GLB fayllar, `tools/convert-models.mjs` – ularni `public/models/` ga moslaydi
- `tools/compress-models.mjs` – `public/models/` ni siqadi (meshopt, WebP). Modelni qayta yasagandan keyin ishga tushiring
- `src/three/` – 3D: `exterior.js` (samolyot va bayroqli bo'yoq), `interior.js` (salon), `earth.js` (haqiqiy Yer), `city.worker.js` (OpenStreetMap binolari), `crew.js` (kabina, styuardessa), `sky.js` (bulutlar, kun, shom, tun), `flag.js` (bayroq)
- Yangi model qo'shish: `shared/aircraft.js` ga o'lchamlarini, `src/pages/Fleet.jsx` dagi `ORDER` ga nomini yozing
- `src/pages/` – sahifalar

## Cheklovlar

- Reyslar, narxlar va yo'lovchilar sinov ma'lumotlari. To'lov tizimi ulanmagan.
- Parolni tiklash havolasi email o'rniga server terminalida chiqadi.
- Tashqi 3D modellar tayyor GLB: Flightradar24/FlightGear, **GPL-2.0** (`public/models/CREDITS.md`). Loyihani boshqalarga tarqatsangiz, uni ham GPL-2.0 shartida, manba kodi bilan berish kerak. ATR 72 ATR 42 dan uzaytirilgan. O'rindiqlar (FlightGear, GPL-2.0) va yo'lovchilar (Microsoft Rocketbox, MIT) ham tayyor modellar; devor, shift va yuk javonlari kod bilan chizilgan.
- Tashqaridagi Yer suratlari, relyefi va tungi chiroqlari internetdan yuklanadi (EOX, AWS, NASA, OpenFreeMap): ochgan odamning IP manzili shu xizmatlarga ko'rinadi. Internet bo'lmasa bulutli osmon qoladi.

## Internetga chiqarish (Vercel + Turso)

1. Turso'da baza oching, manzili va tokenini `.env.example` namunasidagi `.env.local` ga yozing.
2. `node --env-file=.env.local tools/cloud-setup.mjs`: jadvallar va reyslarni yaratadi, admin va xodim parolini `.env.local` ga yozadi.
3. Vercel loyihasiga `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `CRON_SECRET` ni qo'shing va deploy qiling.

Har kuni `/api/cron` keyingi kunlar jadvalini to'ldiradi. Vercel'da joylar holati har 5 soniyada yangilanadi, kompyuterda esa darhol.

## Litsenziya

GPL-2.0 (`LICENSE`), chunki samolyot va salon modellari shu litsenziyada. Barcha manbalar: `public/models/CREDITS.md`.

## Eslatmalar

- Bort raqamlari (UK-SP..) va SkyPort bo'yog'i o'ylab topilgan.
