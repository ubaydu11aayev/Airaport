# Samolyot modellari

Manba: https://github.com/Flightradar24/fr24-3d-models (FlightGear va FGMEMBERS mualliflari). Litsenziya: GNU GPL v2, matni LICENSE-GPL-2.0.txt faylida.

| Fayl | Asl model |
|---|---|
| a320neo.glb | a320.glb, Airbus A320 |
| a321neo.glb | a321.glb, Airbus A321 |
| a350.glb | a359.glb, Airbus A350 |
| b737max.glb | b738.glb, Boeing 737-800 |
| b767.glb | b763.glb, Boeing 767-300 |
| b777.glb | b773.glb, Boeing 777-300 |
| b787.glb | b788.glb, Boeing 787-8 |
| e190.glb | e190.glb, Embraer E190 |
| atr72.glb | atr42.glb, ATR 42-500; fyuzelyaji ATR 72 uzunligigacha uzaytirilgan |

O'zgartirishlar (2026-12-28): glTF 2.0 ga o'girildi, markazi va o'lchami moslandi, ichki qismlar olib tashlandi, bo'yoq, parrak va chiroqlar almashtirildi.
O'zgartirilmagan asl fayllar: loyihadagi models-src/. Konverter: tools/convert-models.mjs.

## Salon

- `cabin.glb`, `seat.jpg`, `carpet.jpg`: FlightGear, GPL-2.0. Ekonom o'rindiq: github.com/FGMEMBERS/E-jet-family (erj190-cabin.ac), biznes o'rindiq: github.com/FGMEMBERS/A320-family (a320.interior.ac). Bittadan o'rindiq ajratildi, teksturalar kulrangga o'girilib qayta bo'yaldi. Aslisi: `models-src/cabin/`, konverter: `tools/convert-cabin.mjs`.
- `people.glb`: Microsoft Rocketbox (github.com/microsoft/Microsoft-Rocketbox), MIT, matni LICENSE-MIT-Rocketbox.txt. Male_Adult_01, Male_Adult_05, Female_Adult_01, Female_Adult_03; o'tirgan holatga bukildi, teksturalar kichraytirildi.

## Yer (sayt ochilganda internetdan yuklanadi)

- Suratlar: Sentinel-2 cloudless 2016, https://s2maps.eu, EOX IT Services GmbH (Copernicus Sentinel ma'lumotlari 2016), CC BY 4.0.
- Relyef: AWS Terrain Tiles (Mapzen, SRTM, GMTED va boshqalar), https://registry.opendata.aws/terrain-tiles/
- Tungi chiroqlar: NASA EOSDIS GIBS, VIIRS City Lights 2012.

## Ekipaj va kabina

- `deck.glb`: A320 uchuvchilar kabinasi, FlightGear, github.com/FGMEMBERS/A320-family, GPL-2.0. Asli: `models-src/cabin/deck/`, konverter: `tools/convert-deck.mjs`. Hamma samolyotda shu kabina kattalashtirilib yoki kichraytirilib ishlatiladi.
- `pilots.glb`, `stewardess.glb`: Microsoft Rocketbox, MIT. Pilot_Male_01, Pilot_Male_02, Pilot_Female_01 (formasi qayta bo'yalgan, yurishi kod bilan harakatlantiriladi).

## Shahar binolari va yo'llar (internetdan yuklanadi)

- OpenFreeMap (https://openfreemap.org), © OpenMapTiles, ma'lumot © OpenStreetMap mualliflari, ODbL. Devordagi derazalar, daraxt va mashinalar kod bilan chizilgan.

Hamma GLB fayllar glTF Transform bilan siqilgan (meshopt, WebP teksturalar), 2026-12-29.
