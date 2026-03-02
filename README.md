# 🏠 Search Self Home

> Твой личный помощник по поиску жилья в Telegram. Без риелторов и комиссий.

## ⚡ Быстрый старт (2 минуты)

### 1. Клонируй и настрой переменные

```bash
git clone https://github.com/yourname/search-self-home.git
cd search-self-home
cp .env.example .env
# Отредактируй .env: добавь TELEGRAM_API_ID и TELEGRAM_API_HASH
# Получить на https://my.telegram.org → API development tools
```

### 2. Авторизуй Telegram-аккаунт (один раз)

```bash
cd backend
npm install
cp ../.env.example ../.env  # если ещё не сделал
npx ts-node src/auth-script.ts
# Введи номер телефона → код из Telegram → 2FA пароль (если есть)
# Скопируй TELEGRAM_SESSION_STRING= из вывода в .env
```

### 3. Запусти всё через Docker

```bash
cd ..  # вернись в корень проекта
docker-compose up --build
```

- 🌐 Frontend: http://localhost:3000
- 🔧 Backend API: http://localhost:3001/api
- 🗄 Prisma Studio: `cd backend && npx prisma studio`

---

## 🛠 Локальная разработка (без Docker)

```bash
# Terminal 1 — только инфраструктура
docker-compose up postgres redis

# Terminal 2 — backend
cd backend
npm install
npx prisma migrate dev --name init
npm run start:dev

# Terminal 3 — frontend
cd frontend
npm install
npm run dev
```

---

## 🚀 Деплой на Railway (один клик)

1. Fork этого репо на GitHub
2. Зайди на [railway.app](https://railway.app) → New Project
3. Добавь сервисы:
   - **PostgreSQL** (плагин)
   - **Redis** (плагин)
   - **GitHub Repo** → папка `/backend`
   - **GitHub Repo** → папка `/frontend`
4. В каждом сервисе добавь переменные из `.env.example`
5. Deploy 🎉

---

## 📐 Архитектура

```
┌─────────────────────┐
│  Frontend (Next.js) │  :3000
│  App Router + Zustand│
└──────────┬──────────┘
           │ REST /api
┌──────────▼──────────┐
│  Backend (NestJS)   │  :3001
│  Controllers/Services│
└──────┬──────┬───────┘
       │      │
  ┌────▼─┐ ┌──▼────────┐
  │Redis │ │ PostgreSQL │
  │BullMQ│ │  Prisma    │
  └──────┘ └────────────┘
       │
┌──────▼──────────────┐
│  GramJS Workers     │
│  MTProto Userbot    │
└──────────┬──────────┘
           │
    Telegram API
```

---

## 🔑 Переменные окружения

| Переменная | Описание | Пример |
|---|---|---|
| `TELEGRAM_API_ID` | ID из my.telegram.org | `12345678` |
| `TELEGRAM_API_HASH` | Hash из my.telegram.org | `abc123...` |
| `TELEGRAM_SESSION_STRING` | Session после auth-script | `1BQANOTEuMDI...` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://...` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `FRONTEND_URL` | URL фронтенда (CORS) | `http://localhost:3000` |
| `BACKEND_PORT` | Порт бэкенда | `3001` |

---

## 📖 User Flow

1. Открой http://localhost:3000
2. **Шаг 1**: Добавь Telegram-группы (t.me/... или @username)
3. **Шаг 2**: Укажи ключевые слова (AND) и чёрный список
4. **Шаг 3**: Выбери период поиска
5. Нажми **«Искать сейчас»** или **«Сохранить и мониторить»**
6. Смотри результаты в ленте — или получай их в свою Telegram-группу

---

## ⚠️ Важные замечания

- Используй **только публичные** Telegram-группы
- Один userbot-аккаунт на весь сервис
- Flood Wait обрабатывается автоматически
- Мы не храним тексты сообщений после показа

---

## 🐛 Troubleshooting

**`TELEGRAM_SESSION_STRING` не работает**
```bash
cd backend && npx ts-node src/auth-script.ts
```

**Ошибка `DATABASE_URL`**
```bash
docker-compose up postgres -d
cd backend && npx prisma migrate dev
```

**Frontend не видит backend**
```bash
# Убедись что NEXT_PUBLIC_API_URL=http://localhost:3001 в .env

# Для запуска приложения в корне проекта выполнить
docker compose down
docker compose up --build

# После изменения в коде нужно выполнить ряд команд для доставки в Docker
docker compose down
docker volume rm search-self-home_redis_data
docker compose build --no-cache backend
docker compose up
```

