# Wavy - Музыкальный стриминговый сервис


## Стек технологий

| Слой | Технологии |
|------|------------|
| Front | React, TypeScript, React Router, Zustand, Zod, TailwindCSS, React Hook Form, Axios, Web Audio API, |
| Backend | node.js, fastify, JWT, Prisma, Zod |
| Database | PostgreSQL 16, MINIO |
| Инфраструктура | Docker |
| Тесты | Jest, Supertest |

## Описание проекта

### Идея
    В 2026 веке все слушают музыку, и самый удобный способ - это пользоваться стриминговыми сервисами. Wavy предоставляет такую возможность пользователю.

### Целевая аудитория
* Лица любого пола от 20 до 50 лет которые увлекаются прослушиванием музыки или игрой на музыкальных инструментах 
* Водители приор которые любят включать музыку на всю посреди ночи
## Ключевые экраны и функциональность
Для клиента 
| Экран | Что можно делать |
|-------|------------------|
| Главная | Навигационная панель, Кнопки перехода на страницы избранное/профиль/комнаты синхронного прослушивания/поиск исполнителей и треков по сайту. |
| Карточка исполнителя | Просматривать и включать треки исполнителя |
| Карточка трека | Управление играющим треком |
| Комната синхронного прослушивания | Вход/выход из режим синхронного прослушивания |
| Профиль пользователя | Редактирование информации о себе |
| Избранное | Список избранных треков, просмотр плейлистов, история прослушиваний |
| Станция по жанру | Выбор жанра и последующее прослушивание треков подобранных сервисом |


### Основные фичи 
1. Синхронное прослушивание
2. Поиск по исполнителям и трекам
3. Радио-станция по выбранному жанру
4. Создание плейлистов
5. Хранение истории прослушиваний
6. Загрузка треков

## Сущности системы
| Сущность | Что можно делать |
|-------|------------------|
| User | id, email, passwordHash, role, profileCoverUrl, name, nickname, avatarUrl, createdAt, updatedAt |
| Track | id, uploadedById, title, genre, duration, fileKey, coverUrl, waveform, playCount, createdAt |
| Playlist  | id, name, description, isPublic, coverUrl, userId, createdAt |
| PlaylistOnTracks | playlistId, trackId, order |
| Likes | userId, trackId, createdAt |
| SyncRoom | id, name, currentTrackId, currentTime, isPlaying, leaderId, createdAt |
| Participant | roomId, userId, joinedAt |
| ListeningHistory  | id, userId, trackId, listenedAt, progress |
| GenreImages | id, url, genre |

## ER-диаграмма
[Диаграмма](./ER-диаграмма.drawio.svg)

## Архитектура системы + User story map + Road map (не вмещается в readme файл)
## https://miro.com/welcomeonboard/aGJOL2NxTEJGZThxWmNhbm1FNUM0QmQ2cDk4Rjg3K2dnMmZKWVhlYVl0ZWVXWjd5UC9YUGJ1OXBWcmlrVTFGbWdDUS9XclRaYTJUNkpiMTRJSy80cThleHhmSmQrbGgvUlE0SnhHVWozT3FiKzBVREVYNDh3NFduNWwxSFB1R3d0R2lncW1vRmFBVnlLcVJzTmdFdlNRPT0hdjE=?share_link_id=371525251382

## Переменные окружения
    Находятся в .envExample
## Как запустить проект
Всё поднимается одной командой из корня репозитория:
```
docker compose up --build
```
Это поднимает Postgres, MinIO (+ автоматически создаёт бакет `wavy` и делает его публично читаемым), применяет Prisma-миграции и запускает бэкенд и фронтенд.
* Фронтенд: http://localhost:5173
* Бэкенд: http://localhost:3000
* MinIO-консоль: http://localhost:9001 (minioadmin / minioadmin123)

Остановить: `docker compose down` (добавить `-v`, чтобы снести данные Postgres/MinIO).

## Тесты (бэкенд)
```
cd music-streaming-backend
npm test
```
Юнит-тесты на Jest (`test/jest/`) и интеграционные на Supertest (`test/supertest/`) не требуют поднятой БД/MinIO — приложение собирается через `fastify.ready()`, но ни один из тестов не выполняет реальных запросов к Postgres/MinIO.

## Примерная структура проекта
```plain
wavy/
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── stores/
│   │   ├── api/         
│   │   ├── types/       
│   └── ...
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
|   |   ├── errors/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── prisma/
│   │   └── utils/
│   └── ...
├── docker-compose.yml
└── README.md
```