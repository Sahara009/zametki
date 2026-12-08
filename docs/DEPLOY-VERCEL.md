# Как выложить zametki.journal на Vercel

Vercel — хостинг от создателей Next.js. Бесплатного тарифа (Hobby) хватает, чтобы показать сайт заказчице.
Сайт собирается прямо из репозитория GitHub, и после каждого `git push` Vercel сам обновляет его за 1–2 минуты.

## 1. Отправить свежий код на GitHub

В папке проекта (D:\projects\zametki.journal), в терминале:

```
git add -A
git commit -m "готово к показу"
git push
```

Проверь на github.com/sahara009/zametki, что последние изменения там есть.

## 2. Создать проект на Vercel

1. Зайди на https://vercel.com → **Sign Up** / **Log In** → **Continue with GitHub** (тот же аккаунт, где репозиторий).
2. На главной нажми **Add New… → Project**.
3. В списке **Import Git Repository** найди `zametki` → **Import**.
   Если репозитория нет в списке: **Adjust GitHub App Permissions** → дай Vercel доступ к `zametki`.
4. На экране настройки:
   - **Framework Preset**: Next.js (определится сам);
   - **Root Directory**: `./` (не трогать);
   - **Build Command / Output** — по умолчанию, ничего не менять;
   - **Project Name**: например `zametki` → адрес будет `zametki.vercel.app` (если имя занято — Vercel добавит хвостик).
5. Раскрой **Environment Variables** и добавь:

   | Name | Value | Зачем |
   |---|---|---|
   | `NEXT_PUBLIC_NOINDEX` | `1` | пока это демо — сайт не попадёт в Яндекс/Google |
   | `TELEGRAM_BOT_TOKEN` | токен бота | заказы и сообщения из формы придут в Telegram (можно добавить позже) |
   | `TELEGRAM_CHAT_ID` | id чата | куда слать заказы |

6. Нажми **Deploy**. Через 1–3 минуты появится «Congratulations!» и кнопка **Continue to Dashboard**, а ссылка на сайт — в карточке проекта (Domains).

## 3. Отправить ссылку заказчице

Ссылка вида `https://zametki.vercel.app` открывается с телефона и компьютера, без входа.
Превью ссылки в Telegram/WhatsApp подтянет картинку `public/images/og.jpg`.

Что важно сказать Насте:
- адвент-календарь работает по московской дате, открыть можно только сегодняшнее окошко;
- кнопка «Отправить» в письме-заказе и в контактах сработает, только если добавлены `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID`;
- тексты, цены и подарки адвента — пока заглушки, их нужно прислать.

## 4. Как обновлять

Любые правки → `git push` → Vercel сам пересоберёт сайт (вкладка **Deployments** показывает статус).
Если сборка упала — открой деплой → **Build Logs**, скопируй ошибку мне.

## 5. Когда будет свой домен

1. Vercel → проект → **Settings → Domains → Add** → впиши домен (например `zametki-journal.ru`).
2. У регистратора домена (Reg.ru, Timeweb и т. п.) добавь записи, которые покажет Vercel
   (обычно `A @ 76.76.21.21` и `CNAME www cname.vercel-dns.com`).
3. **Settings → Environment Variables**: поставь `NEXT_PUBLIC_SITE_URL = https://zametki-journal.ru`
   и **удали** `NEXT_PUBLIC_NOINDEX` — сайт откроется для поисковиков. Затем **Deployments → Redeploy**.
4. Добавь сайт в Яндекс Вебмастер и Google Search Console, коды подтверждения — в переменные
   `NEXT_PUBLIC_YANDEX_VERIFICATION` и `NEXT_PUBLIC_GOOGLE_VERIFICATION`, снова Redeploy.

## Ограничения бесплатного Vercel

- Заявки на диск не сохраняются надолго (папка только для чтения) — они приходят в Telegram.
  Для настоящего магазина позже подключим базу (например, Vercel Postgres / Neon).
- Тариф Hobby — для некоммерческих проектов; когда магазин начнёт продавать, перейти на Pro или
  перенести на российский хостинг (Timeweb Cloud и т. п.) — это тоже можно сделать.
