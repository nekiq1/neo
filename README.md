# NEO Digital Studio

Портфолио и сайт-визитка разработчика: фирменный первый экран с нейросетью, разделы в стиле Liquid Glass, калькулятор стоимости, заявки и админ-панель.
React + TypeScript + Vite, чистый CSS. API — Node без сторонних пакетов. Founded by Neki.

## Локальный запуск (Node 20+)

1. Скопируйте `.env.example` в `.env` и впишите `ADMIN_PASSWORD` (от 8 символов).
2. Выполните:

```bash
npm install
npm run build
npm start          # сайт: http://localhost:3000 , админка: http://localhost:3000/#admin
```

Разработка с горячей перезагрузкой: в одном окне `npm run api`, в другом `npm run dev`
(адрес http://localhost:5173/ — уже без `/neo/`).
Проверки: `npm test` (API), `npm run typecheck`.

## Railway (рекомендуется)

1. Загрузите проект в GitHub, в Railway: **New Project → Deploy from GitHub repo**. Настройки берутся из `railway.json`.
2. Добавьте к сервису **Volume** с путём `/data`. Без него заявки и фото пропадут при следующем деплое.
3. **Variables**: `ADMIN_PASSWORD`, `SESSION_SECRET`, по желанию `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
4. **Settings → Networking → Generate Domain**.

Держите один экземпляр сервиса: файловое хранилище не рассчитано на несколько.

## Vercel

1. **Add New → Project**, выберите репозиторий. Настройки берутся из `vercel.json`.
2. Подключите **Upstash Redis** (Storage / Marketplace). Переменные `KV_REST_API_URL`/`KV_REST_API_TOKEN` или `UPSTASH_REDIS_REST_*` подхватятся.
3. Добавьте те же `ADMIN_PASSWORD`, `SESSION_SECRET`, Telegram и сделайте Redeploy.

## Telegram-уведомления

Создайте бота у @BotFather, напишите ему `/start`, узнайте свой chat id (`https://api.telegram.org/bot<ТОКЕН>/getUpdates`).
Проверка: админка → «Копии и настройки» → «Проверить Telegram».

## Админка (`/#admin`, иконка профиля в шапке сайта)

Доступ задаётся только в `.env` / переменных хостинга: `ADMIN_PASSWORD` (от 8 символов) и `SESSION_SECRET`. В коде пароля нет.


Обзор (визиты, заявки, суммы), заявки со статусами, поиском, заметками и CSV, тарифы и калькулятор,
работы с загрузкой фото, тексты и контакты, акция, отзывы, вопросы, реквизиты, резервная копия.

Исходный контент лежит в `public/data.json`. После первого «Сохранить» сайт берёт данные из хранилища сервера;
чтобы вернуться к файлу — «Сбросить контент».

GitHub Pages (статика) продолжает работать через `.github/workflows/deploy.yml`: админка там в режиме черновика
(скачивает `data.json`), заявки уходят в `VITE_FORM_ENDPOINT` или вручную в Telegram.
Папка `docs/` — старая сборка, workflow её не использует.

## Работы в портфолио

Каждая работа = 3 кадра: сайт на ноутбуке → iPhone → админ-панель (`public/work/<id>.webp`, `<id>-phone.webp`, `<id>-admin.webp`).
Админки, кроме ГрафФар, — демонстрационные экраны с пометкой «Демо-данные». Кадры делаются в админке через загрузку фото.

## Перед запуском

- [ ] Новый пароль. Старый был в `.env.example` и остаётся в истории git — не используйте его нигде.
- [ ] Проверить ссылку Telegram и цены.
- [ ] Заполнить «Документы». Закон 152-ФЗ требует хранить персональные данные россиян в РФ: Railway и Vercel
      находятся за рубежом. Для работы с клиентами из РФ уточните это у юриста или разместите сервер в России
      (тот же `npm start` работает на любом VPS).
- [ ] Свой домен: заменить адрес в `public/robots.txt` и `public/sitemap.xml`.
- [ ] Проверить сайт с мобильного интернета без VPN.

## Откуда графика

Скриншоты — из портфолио 2026. Neo Barber — концепт. Иконки Lucide (ISC), логотипы технологий Simple Icons (CC0),
шрифты Manrope, Unbounded и JetBrains Mono — Google Fonts.
