# SupportDesk — Портал ИТ-аутсорсинга

Многотенантная SaaS-платформа для управления заявками и клиентами. Предназначена для ИТ-аутсорсинговых компаний и MSP (Managed Service Providers): позволяет вести тикет-систему, управлять клиентами, командой и тарифными планами в едином интерфейсе.

---

## Возможности

| Модуль | Описание |
|---|---|
| **Доска заявок** | Канбан и табличный вид, комментарии, внутренние заметки, уникальный номер в системе |
| **Клиентский каталог** | Управление компаниями-клиентами и их контактами |
| **Управление командой** | Сотрудники аутсорсера: агенты и администраторы |
| **Брендирование портала** | Кастомизация логотипа, цветов, названия для каждого тенанта |
| **Подписка** | Просмотр тарифного плана и лимитов |
| **Список тенантов** | Управление агентствами (уровень платформы) |
| **Управление тарифами** | Создание и редактирование тарифных планов |
| **Аналитика платформы** | Агрегированные метрики по всем тенантам |
| **Журнал аудита** | Полная история действий для соответствия требованиям |
| **Системное здоровье** | Мониторинг состояния платформы |
| **Дашборд** | Ключевые показатели, адаптированные под роль пользователя |

**Дополнительно:** командная палитра `Ctrl+K` / `Cmd+K`, переключение темы (светлая/тёмная), интерфейс на русском и английском языках.

---

## Роли и доступы

Система содержит три группы пользователей с шестью ролями:

| Группа | Роли | Доступ |
|---|---|---|
| **Платформа** | `platform_admin`, `platform_staff` | Управление всеми тенантами, тарифами, аудитом, аналитикой |
| **Агентство** | `agency_admin`, `agency_agent` | Управление заявками, клиентами, командой своего тенанта |
| **Клиент** | `customer_admin`, `customer_user` | Создание и просмотр своих заявок, профиль компании |

---

## Стек технологий

| Слой | Технология |
|---|---|
| Фронтенд | React 18 + TypeScript |
| Роутинг | React Router v7 |
| База данных и авторизация | Supabase (PostgreSQL + Auth) |
| Состояние / кеширование | TanStack React Query v5 |
| Стили | Tailwind CSS |
| Иконки | Lucide React |
| Сборка | Vite 5 |

---

## Локальный запуск

### Требования

- Node.js >= 20
- Аккаунт [Supabase](https://supabase.com) (бесплатный tier подходит)

### 1. Клонировать репозиторий

```bash
git clone https://github.com/your-org/supportdesk.git
cd supportdesk
```

### 2. Установить зависимости

```bash
npm install
```

### 3. Настроить переменные окружения

```bash
cp .env.example .env
```

Открыть `.env` и заполнить:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Значения берутся из панели Supabase: **Project Settings → API**.

### 4. Применить миграции базы данных

Миграции находятся в `supabase/migrations/`. Применить через [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
supabase db push
```

Или вручную в SQL-редакторе Supabase, выполнив файлы из `supabase/migrations/` в алфавитном порядке.

### 5. Запустить dev-сервер

```bash
npm run dev
```

Приложение доступно по адресу `http://localhost:5173`.

---

## Сборка для продакшна

```bash
npm run build
```

Готовые файлы появятся в папке `dist/`. Для локального просмотра собранной версии:

```bash
npm run preview
```

---

## Деплой в Kubernetes (Traefik)

Проект поставляется с готовыми манифестами в папке `k8s/`.

### 1. Собрать Docker-образ

Supabase-ключи **запекаются в бандл** на этапе сборки — передайте их как build-аргументы:

```bash
docker build \
  --build-arg VITE_SUPABASE_URL=https://your-project-id.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=your-anon-key-here \
  -t registry.example.com/supportdesk:1.0.0 .

docker push registry.example.com/supportdesk:1.0.0
```

### 2. Настроить манифесты

| Файл | Что изменить |
|---|---|
| `k8s/deployment.yaml` | Поле `image:` — укажите адрес своего образа |
| `k8s/ingress.yaml` | `supportdesk.example.com` — замените на свой домен |
| `k8s/secret.yaml` | Заполните значениями для CI/CD-пайплайна |

### 3. Применить в кластер

```bash
kubectl apply -k k8s/
```

Команда создаст namespace `supportdesk`, Deployment (2 реплики), Service и IngressRoute для Traefik с автоматическим TLS через Let's Encrypt.

**Требования к кластеру:**
- Traefik v2/v3 с установленными CRD (`traefik.io/v1alpha1`)
- Настроенный `certificatesResolvers.letsencrypt` в конфигурации Traefik

### Структура k8s-манифестов

```
k8s/
  namespace.yaml      — namespace: supportdesk
  deployment.yaml     — 2 реплики, RollingUpdate, liveness/readiness-пробы на /healthz
  service.yaml        — ClusterIP :80
  ingress.yaml        — IngressRoute: HTTP→HTTPS редирект + TLS (Let's Encrypt)
  secret.yaml         — шаблон для секретов
  kustomization.yaml  — точка входа для kubectl apply -k
```

---

## Структура проекта

```
src/
  components/
    portal/           — общие компоненты интерфейса (Header, Sidebar, Modal, WidgetCard)
    widgets/          — функциональные модули (TicketBoard, ClientDirectory, ...)
  hooks/              — React Query хуки для работы с данными
  lib/
    auth.tsx          — контекст авторизации
    supabase.ts       — клиент Supabase
    i18n.tsx          — интернационализация (ru/en)
    theme.tsx         — переключение темы
  pages/              — страницы приложения (Landing, Portal)
  types/              — TypeScript-типы
supabase/
  migrations/         — SQL-миграции схемы базы данных
k8s/                  — манифесты Kubernetes
```

---

## Переменные окружения

| Переменная | Описание | Обязательна |
|---|---|---|
| `VITE_SUPABASE_URL` | URL вашего Supabase-проекта | Да |
| `VITE_SUPABASE_ANON_KEY` | Публичный anon-ключ Supabase | Да |
