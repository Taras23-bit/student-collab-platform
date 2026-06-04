# StudentCollab — Веб-додаток для спільної роботи студентів

Колаборативна веб-платформа реального часу для студентів спеціальності «Комп'ютерні науки». Курсова робота.

Платформа дозволяє студентам спільно працювати над навчальними проєктами: редагувати документи й код у реальному часі, керувати завданнями на Kanban-дошці, спілкуватися в чаті та обмінюватися файлами.

## Можливості

- Авторизація та ролі користувачів (студент / викладач / адміністратор) на основі JWT
- Створення та управління груповими проєктами
- Спільне редагування документів (TipTap) і коду (Monaco) в реальному часі
- Система завдань — Kanban-дошка з drag-and-drop, дедлайнами та статусами
- Внутрішній чат проєкту
- Завантаження та обмін файлами
- Індикатори присутності учасників (real-time presence)
- Світла та темна теми, повна українська локалізація

## Технологічний стек

**Backend:** NestJS, Node.js, TypeScript, TypeORM, Socket.io, JWT, bcrypt
**Frontend:** React 19, Redux Toolkit, Material-UI (MUI), Vite, Socket.io-client
**База даних:** PostgreSQL (production) / SQLite (development)
**Зберігання файлів:** MinIO (S3-сумісне)
**Розгортання:** Docker, Docker Compose

## Запуск (режим розробки)

Потрібен встановлений Node.js (версія 20+).

### Backend

```bash
cd backend
npm install
npm run start
```

Сервер запуститься на `http://localhost:3000/api`. У режимі розробки використовується SQLite — окрема база даних не потрібна.

### Frontend

В окремому терміналі:

```bash
cd frontend
npm install
npm run dev
```

Інтерфейс буде доступний на `http://localhost:5173`.

### Демо-користувачі

При першому запуску backend автоматично створює демо-акаунти (пароль для всіх — `demo123`):

| Email             | Роль        |
|-------------------|-------------|
| admin@uni.ua      | Адміністратор |
| teacher@uni.ua    | Викладач    |
| student@uni.ua    | Студент     |
| student2@uni.ua   | Студент     |

## Запуск через Docker

```bash
docker compose up --build
```

Підніме PostgreSQL, MinIO, backend і frontend. Інтерфейс — на `http://localhost`.

## Структура проєкту

```
student-collab-platform/
├── backend/          # Серверна частина (NestJS)
│   └── src/
│       ├── auth/         # Авторизація, JWT, ролі
│       ├── projects/     # Управління проєктами
│       ├── documents/    # Документи
│       ├── tasks/        # Завдання (Kanban)
│       ├── chat/         # Чат
│       ├── files/        # Файли
│       ├── realtime/     # WebSocket (Socket.io)
│       └── entities/     # Сутності бази даних
├── frontend/         # Клієнтська частина (React + Vite)
│   └── src/
│       ├── pages/        # Сторінки
│       ├── components/   # Компоненти
│       ├── store/        # Redux (стан)
│       ├── api/          # API-клієнт
│       └── hooks/        # Хуки (зокрема useSocket)
└── docker-compose.yml
```
