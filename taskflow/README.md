# TaskFlow API

A lightweight task management API for team collaboration. Built with Express.js.

## Quick Start

```bash
npm install
npm run dev
```

The server starts on `http://localhost:3000` and auto-restarts on file changes.

## API Endpoints

### Tasks
- `GET    /api/tasks`         — List all tasks (supports `?status=` and `?search=` filters)
- `GET    /api/tasks/:id`     — Get a single task
- `POST   /api/tasks`         — Create a task
- `PUT    /api/tasks/:id`     — Update a task
- `DELETE /api/tasks/:id`     — Delete a task

### Users
- `GET    /api/users`         — List all users
- `GET    /api/users/:id`     — Get a single user
- `POST   /api/users`         — Create a user

### System
- `GET    /api/health`        — Health check

## Authentication

Pass the `x-api-key` header with value `taskflow-dev-key` for authenticated requests.

## Data Storage

Data is stored in JSON files under `src/data/`. Changes persist across restarts.
