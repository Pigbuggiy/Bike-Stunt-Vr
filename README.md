# Surron Stunt (WebXR · ПК + Meta Quest 3)

Файлы: `index.html` (игра), `models/crf_250f_honda_upgrades.glb` (байк), `server.js` (лобби/мультиплеер).

## Запуск локально
```
npm install
npm start          # http://localhost:8080  (раздаёт игру и WebSocket)
```
Для Quest нужен HTTPS: деплой на Render/Railway/Fly (Node, команда `npm start`) даст `https://...` и `wss://...`.

## GitHub
```
git init && git add . && git commit -m "Surron Stunt"
git branch -M main
git remote add origin https://github.com/<ник>/surron-stunt.git
git push -u origin main
```
GitHub Pages раздаёт только статику — сервер (`server.js`) держите на Node-хостинге, а в меню игры впишите его адрес `wss://...`.

## Управление
ПК: W/S газ/тормоз, A/D руль, Q вилли, F передний тормоз.
Quest: B (правый) сесть/слезть, правый стик — ходьба и газ, обе руки к рулю — хват, повернуть руки — руль, поднять руки — вилли, Y (левый) — тормоз.
Константы: `CRASH_KMH` (падение от удара о стену), `VMAX` (150 км/ч) в `index.html`.
