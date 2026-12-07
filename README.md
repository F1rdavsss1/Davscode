# DavsCode

Сайт-портфолио, форма заявок, Telegram-бот и учёт обращений в Google Sheets.

## Что куда отправляется

```text
Форма сайта ─┐
             ├─► Google Sheets («Заявки») ─► Telegram владельцу
Бриф в боте ─┘
```

Заявка подтверждается только после записи в Google Sheets. Затем фоновая очередь отправляет уведомление на `TELEGRAM_OWNER_ID`; при сбое она повторяет отправку. Входящие сообщения бота обрабатывает webhook `/api/telegram/webhook`.

PostgreSQL сейчас **не используется**. `DATABASE_URL` и `db/schema.sql` оставлены для возможного будущего переезда. Все персональные переменные храните в `.env.local` локально и в настройках хостинга; не добавляйте их в Git или README.

## Требования

- Node.js **20.12 или новее** и npm (скрипты проекта используют `process.loadEnvFile`).
- Google Cloud проект с включённым Google Sheets API и сервисным аккаунтом.
- Telegram-бот, созданный через [@BotFather](https://t.me/BotFather).
- Для production webhook — опубликованный сайт с HTTPS.

## Быстрый запуск сайта

В PowerShell из корня `DavsCode`:

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
notepad .env.local
npm run dev
```

Откройте адрес, который покажет Next.js (обычно `http://localhost:3000`). Без настроенных интеграций страницы сайта откроются, но форма не сможет сохранить заявку, а бот не заработает. Чтобы включить полный цикл, сначала настройте переменные ниже.

Не копируйте `.env.example` поверх уже заполненного `.env.local`: в локальном файле находятся ваши настройки и секреты.

## Настройка `.env.local`

Откройте `.env.local` и задайте значения. Файл игнорируется Git.

| Переменная | Для чего нужна |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Публичный HTTPS-адрес сайта без завершающего `/`; нужен для ссылок, sitemap и webhook. Для production укажите фактический домен. |
| `NEXT_PUBLIC_TELEGRAM_USERNAME` | Личный Telegram-контакт, на который ведёт ссылка «Написать». Можно указать `@username` или `https://t.me/username`. |
| `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` | Username бота из BotFather; используется для кнопки открытия бота. |
| `TELEGRAM_BOT_TOKEN` | Токен бота из BotFather. |
| `TELEGRAM_OWNER_ID` | Числовой Telegram ID владельца. Сюда бот отправляет уведомления о заявках. |
| `TELEGRAM_WEBHOOK_SECRET` | Секрет для проверки входящих webhook-запросов. Сгенерируйте случайное значение. |
| `GOOGLE_SHEETS_ID` | ID Google-таблицы, в которой хранятся заявки. |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Email сервисного аккаунта Google. |
| `GOOGLE_PRIVATE_KEY` | `private_key` из JSON-ключа сервисного аккаунта; переносы строк задаются как `\n`. |
| `CRON_SECRET` | Защищает `/api/cron/jobs`; в Vercel задаётся как переменная проекта. |
| `IP_HASH_SECRET` | Секрет для необратимого хеширования IP-адресов. Задайте отдельное случайное значение. |
| `LEAD_RATE_LIMIT_PER_HOUR` | Лимит заявок с одного адреса за час; по умолчанию `5`. |
| `TRUSTED_IP_HEADER` | Обычно оставьте пустым: в Vercel код использует `x-real-ip` автоматически. |
| `REPORT_TIMEZONE` | Часовой пояс отчётов; по умолчанию `Europe/Moscow`. |

`NEXT_PUBLIC_YM_ID`, `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_TIKTOK_URL` и `NEXT_PUBLIC_YOUTUBE_URL` необязательны. Пустые соцссылки скрываются, пустой ID Метрики отключает аналитику. `TELEGRAM_API_BASE` нужен только при использовании прокси или собственного Telegram Bot API. `DATABASE_URL` для текущего запуска не требуется.

### Где взять значения

#### Сайт и контакты

- `NEXT_PUBLIC_SITE_URL` — полный адрес опубликованного сайта с `https://`, без `/` в конце. В шаблоне стоит `https://davscode.ru`; оставьте его только если это ваш фактический production-домен. Этот URL также станет адресом webhook.
- `NEXT_PUBLIC_TELEGRAM_USERNAME` — ваш личный Telegram username, например `@myname` или `https://t.me/myname`. Это кнопка личной связи, не бот.
- `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` — username бота из BotFather. Проверьте, что это тот же бот, токен которого указан ниже.
- `NEXT_PUBLIC_YM_ID` — числовой ID счётчика из кабинета Яндекс Метрики. Не токен. Если счётчик не создан, оставьте поле пустым.
- `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_TIKTOK_URL`, `NEXT_PUBLIC_YOUTUBE_URL` — публичные ссылки на ваши страницы; неиспользуемые сети оставьте пустыми.

#### Google Sheets — обязательное хранилище заявок

1. В [Google Cloud Console](https://console.cloud.google.com/) создайте или выберите проект и включите [Google Sheets API](https://console.cloud.google.com/apis/library/sheets.googleapis.com).
2. Откройте **IAM & Admin → Service Accounts**, создайте сервисный аккаунт и выпустите для него JSON-ключ. Подробности: [создание сервисного аккаунта](https://cloud.google.com/iam/docs/service-accounts-create) и [создание ключа](https://cloud.google.com/iam/docs/keys-create-delete).
3. Сохраните скачанный JSON в защищённом месте. В файле:
   - значение `client_email` перенесите в `GOOGLE_SERVICE_ACCOUNT_EMAIL`;
   - значение `private_key` перенесите в `GOOGLE_PRIVATE_KEY`.
   Приватный ключ показывается при создании JSON и скачать его заново нельзя. Никогда не присылайте его в чат и не коммитьте в Git.
4. Создайте Google-таблицу и нажмите **Поделиться**. Добавьте адрес `client_email` как **Редактор**; публичный доступ к таблице не включайте.
5. Из URL таблицы `https://docs.google.com/spreadsheets/d/ID_ТАБЛИЦЫ/edit` скопируйте только часть между `/d/` и `/edit` в `GOOGLE_SHEETS_ID`.
6. В `.env.local` укажите `private_key` одной строкой, оставив внутри литеральные `\n`, например: `GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"`.
7. Из корня проекта выполните `npm run sheets:init`. Команда создаст нужные листы и заголовки.

Для текущего проекта не нужен Google API key: доступ к таблице идёт через сервисный аккаунт. `DATABASE_URL` также не нужен — PostgreSQL пока не используется.

#### Telegram — бот и уведомления

1. Откройте [@BotFather](https://t.me/BotFather), отправьте `/newbot` и пройдите настройку. Он выдаст токен — вставьте его в `TELEGRAM_BOT_TOKEN`. Если бот уже создан, используйте его настройки; не перевыпускайте токен без необходимости, так как старый перестанет работать.
2. Username бота из BotFather укажите в `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` — можно в виде `@my_bot` или `https://t.me/my_bot`.
3. В `NEXT_PUBLIC_TELEGRAM_USERNAME` укажите ваш личный аккаунт, если хотите получать прямые обращения. Username бота и личный username — разные переменные.
4. `TELEGRAM_OWNER_ID` — числовой ID владельца, которому бот будет присылать заявки. Узнайте его у ID-бота в Telegram (например, `@userinfobot`); вставляйте только число, не `@username`.
5. Напишите своему боту `/start` с аккаунта владельца. Иначе Telegram не позволит боту первым присылать вам уведомления.

#### Случайные секреты сервера

`TELEGRAM_WEBHOOK_SECRET`, `CRON_SECRET` и `IP_HASH_SECRET` — не берутся у провайдера: это ваши случайные секреты. Сгенерируйте командой ниже **три раза**, каждый раз копируя новый результат в отдельную переменную:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

- `TELEGRAM_WEBHOOK_SECRET` проверяет, что Telegram действительно отправил запрос на webhook.
- `CRON_SECRET` защищает endpoint повторной отправки и должен совпадать в Vercel.
- `IP_HASH_SECRET` используется для хеширования IP; задайте его отдельно и не меняйте без причины.

`LEAD_RATE_LIMIT_PER_HOUR` можно оставить `5`; `REPORT_TIMEZONE` — `Europe/Moscow`; `TRUSTED_IP_HEADER` и `TELEGRAM_API_BASE` обычно оставляют пустыми. На Vercel для IP используется `x-real-ip` автоматически.

### Подготовить Google Sheets

После заполнения всех трёх Google-переменных один раз выполните из корня проекта:

   ```powershell
   npm run sheets:init
   ```

Команда создаёт листы «Заявки», «Аналитика», «Журнал» и «Служебное». Не удаляйте строки и не редактируйте скрытую колонку V листа «Заявки» — в ней хранятся данные, необходимые приложению. Лист «Аналитика» при повторной инициализации пересоздаёт формулы.

### Подготовить Telegram

После deployment production сайта откройте `.env.local` с production `NEXT_PUBLIC_SITE_URL`, `TELEGRAM_BOT_TOKEN` и `TELEGRAM_WEBHOOK_SECRET`, затем выполните `npm run telegram:webhook`. Команда установит webhook и команды бота в Telegram. Для локального запуска используйте отдельного бота и `npm run bot:dev`; не снимайте webhook рабочего бота.

## Локальная работа с ботом

Сначала настройте Google Sheets и выполните `npm run sheets:init`. Запустите сайт:

```powershell
npm run dev
```

Во втором терминале запустите long polling:

```powershell
npm run bot:dev
```

Теперь отправьте боту `/start`. Скрипт получает обновления через Telegram и пересылает их локальному endpoint. Он не работает одновременно с установленным webhook: по умолчанию остановится, чтобы случайно не отключать production-бота. Для локальной проверки используйте отдельного тестового бота. Режим `npm run bot:dev -- --drop-webhook` снимает текущий webhook — не запускайте его для рабочего бота без необходимости.

Если локальный сайт запустился на порту, отличном от 3000, укажите порт webhook-пересылки в терминале бота, например:

```powershell
$env:BOT_DEV_TARGET='http://localhost:3001/api/telegram/webhook'
npm run bot:dev
```

## Проверки перед публикацией

```powershell
npm run typecheck
npm run build
```

Production-сборку локально можно запустить так:

```powershell
npm start
```

Форма при этом запишет настоящую заявку в Google Sheets и поставит Telegram-уведомление в очередь. Для теста используйте отдельную таблицу/бота или явно тестовые данные: не отправляйте тест через подключённые production-учётные данные случайно.

## Публикация на Vercel

1. Подключите репозиторий к Vercel и добавьте необходимые переменные из `.env.local` в **Project Settings → Environment Variables**. Сам `.env.local` в Vercel автоматически не переносится. Секреты задайте отдельно для Production и, если нужны, Preview.
2. Укажите в `NEXT_PUBLIC_SITE_URL` конечный HTTPS-домен сайта без `/` в конце. После изменения публичных переменных пересоберите и задеплойте проект.
3. Выполните первый production-деплой и проверьте, что сайт открывается по конечному домену.
4. Из корня проекта, где локальный `.env.local` содержит production `NEXT_PUBLIC_SITE_URL`, токен и webhook-секрет, выполните:

   ```powershell
   npm run telegram:webhook
   ```

Команда **меняет настройки бота в Telegram**: устанавливает webhook на `https://<ваш-домен>/api/telegram/webhook` и публикует команды бота. Успешный запуск выведет адрес webhook и число ожидающих обновлений. Если webhook не настроен, ссылка откроет чат, но бот не будет получать команды и заявки.

В `vercel.json` настроен ежедневный запуск `/api/cron/jobs` в 06:00 UTC. Для него задайте `CRON_SECRET`: cron повторно обрабатывает уведомления и очищает просроченные служебные записи. Если нужно чаще повторять сбойные уведомления, подключите внешний планировщик, например раз в 5 минут, к `GET https://<ваш-домен>/api/cron/jobs` с заголовком `Authorization: Bearer <CRON_SECRET>`.

## Проверить полный цикл

После деплоя:

1. Откройте production-бота и отправьте `/start`.
2. Отправьте одну тестовую заявку через форму сайта и одну через бриф бота, используя тестовые данные.
3. Проверьте лист «Заявки»: в колонке «Источник» должно быть «Сайт» или «Бот».
4. Проверьте, что владельцу пришло Telegram-уведомление с номером заявки.
5. Не удаляйте тестовые строки — оставьте пометку в колонке «Заметки» или переведите запись в «Отказ». Безопаснее тестировать на отдельной таблице и боте.

## Если что-то не работает

- **Ссылка открывает бота, но он молчит:** проверьте `TELEGRAM_BOT_TOKEN`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` и установленный webhook. После production-деплоя выполните `npm run telegram:webhook`.
- **Форма не сохраняет заявку:** проверьте три `GOOGLE_*` переменные, доступ сервисного аккаунта к таблице и выполните `npm run sheets:init`.
- **Владелец не получает уведомление:** проверьте числовой `TELEGRAM_OWNER_ID`, откройте бота владельцем через `/start`, затем в боте выполните `/stats`. Ошибочные уведомления можно вернуть в очередь командой `/retry`.
- **Сломалась локальная проверка бота:** убедитесь, что работает `npm run dev`, и посмотрите, нет ли production webhook на используемом токене. Не снимайте webhook рабочего бота; для локальной разработки используйте отдельного тестового бота.
- **Ошибка cron:** проверьте `CRON_SECRET` в Vercel и ежедневный запуск Cron Jobs в настройках проекта.

## Важные файлы

- `src/config/site.ts` — контакты, услуги, цены, сроки и ссылки.
- `src/content/cases.ts` — проекты портфолио.
- `src/content/faq.ts` — вопросы и ответы.
- `src/app/api/lead/route.ts` — приём заявок сайта.
- `src/app/api/telegram/webhook/route.ts` — входящие обновления Telegram.
- `src/lib/jobs.ts` — уведомления владельцу и повторная доставка.

## Перед публичным запуском

- Заполните в `src/app/privacy/page.tsx` срок хранения данных и описание трансграничной обработки; сейчас в этих местах остались шаблоны.
- Убедитесь, что опубликованные контакты и ссылки ведут на нужные аккаунты.
- Проверьте цены и сроки в `src/config/site.ts`.
- Просмотрите кейсы и подписи к учебным проектам в `src/content/cases.ts`.
