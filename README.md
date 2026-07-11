# Task Manager API

A simple, lightweight REST API for managing tasks, built with Express.js and Zod for input validation. Tasks support a title, description, and status (`todo`, `in-progress`, or `done`), and can be created, listed, retrieved, updated, and deleted through a clean set of HTTP endpoints.

## Features

- CRUD operations for tasks
- Request validation with [Zod](https://zod.dev/)
- Centralized error handling with consistent JSON error responses
- Request logging middleware (method, URL, status code, response time)
- Health check endpoint
- In-memory data store (no database required)

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- npm

## Setup

1. Clone the repository and move into the project directory:

   ```bash
   git clone <repository-url>
   cd task-manager-api
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the server:

   ```bash
   npm start
   ```

   Or run it in development mode with auto-reload (via `nodemon`):

   ```bash
   npm run dev
   ```

   By default, the server listens on port `3000`. Override this with the `PORT` environment variable:

   ```bash
   PORT=4000 npm start
   ```

The API will be available at `http://localhost:3000`.

## API Endpoints

All request/response bodies use JSON. The base URL for task endpoints is `/tasks`.

### Task object shape

```json
{
  "id": "string (UUID)",
  "title": "string",
  "description": "string",
  "status": "todo | in-progress | done",
  "createdAt": "ISO 8601 timestamp",
  "updatedAt": "ISO 8601 timestamp"
}
```

### Health Check

Check that the API is up and running.

```
GET /health
```

```bash
curl http://localhost:3000/health
```

**Response `200 OK`:**

```json
{ "status": "ok" }
```

### List all tasks

```
GET /tasks
```

```bash
curl http://localhost:3000/tasks
```

**Response `200 OK`:** an array of task objects.

### Get a single task

```
GET /tasks/:id
```

```bash
curl http://localhost:3000/tasks/<task-id>
```

**Response:** `200 OK` with the task object, or `404 Not Found` if the task doesn't exist.

### Create a task

```
POST /tasks
```

- `title` (string, required, 1–100 characters)
- `description` (string, optional, max 500 characters, defaults to `""`)
- `status` (one of `todo` | `in-progress` | `done`, optional, defaults to `todo`)

```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{
        "title": "Write README",
        "description": "Document the API endpoints",
        "status": "in-progress"
      }'
```

**Response `201 Created`:** the newly created task object.

### Update a task

```
PUT /tasks/:id
```

Accepts any combination of `title`, `description`, and `status` — at least one field is required.

```bash
curl -X PUT http://localhost:3000/tasks/<task-id> \
  -H "Content-Type: application/json" \
  -d '{
        "title": "Write README (updated)",
        "status": "done"
      }'
```

**Response:** `200 OK` with the updated task object, or `404 Not Found` if the task doesn't exist.

### Update only a task's status

```
PATCH /tasks/:id/status
```

- `status` (one of `todo` | `in-progress` | `done`, required)

```bash
curl -X PATCH http://localhost:3000/tasks/<task-id>/status \
  -H "Content-Type: application/json" \
  -d '{ "status": "done" }'
```

**Response:** `200 OK` with the updated task object, or `404 Not Found` if the task doesn't exist.

### Delete a task

```
DELETE /tasks/:id
```

```bash
curl -X DELETE http://localhost:3000/tasks/<task-id>
```

**Response:** `204 No Content` on success, or `404 Not Found` if the task doesn't exist.

### Error responses

Validation errors return `400 Bad Request`:

```json
{
  "error": "Validation failed",
  "details": [
    { "path": "title", "message": "title is required" }
  ]
}
```

Not-found errors return `404 Not Found`:

```json
{ "error": "Task with id \"<id>\" not found" }
```

Unmatched routes also return `404 Not Found`:

```json
{ "error": "Route not found" }
```

## Running Tests

Tests are written with [Jest](https://jestjs.io/) and [Supertest](https://github.com/ladjs/supertest).

```bash
npm test
```

## Linting

This project uses ESLint for code style checks:

```bash
npm run lint
```

## Project Structure

```
src/
├── index.js                  # Express app setup and server entry point
├── middleware/
│   └── errorHandler.js       # Centralized error handling + NotFoundError
├── routes/
│   └── tasks.js               # Task route handlers
├── schemas/
│   └── taskSchema.js          # Zod validation schemas
└── store/
    └── taskStore.js            # In-memory task data store
tests/
└── tasks.test.js               # API integration tests
```
