# Task Manager

A simple full-stack Task Manager app built with **Node.js + Express** (backend) and **Vanilla HTML/CSS/JS** (frontend).

## Features

- View all tasks
- Add a new task
- Mark a task as completed / incomplete
- Edit a task title
- Delete a task
- Filter tasks by: All / Incomplete / Completed
- Loading and error states on the frontend

---

## Project Structure

```
task-manager/
├── backend/
│   ├── server.js       # Express REST API
│   └── package.json
├── frontend/
│   ├── index.html      # UI
│   ├── style.css       # Styles
│   └── app.js          # Frontend logic & API calls
└── README.md
```

---

## Setup & Run

### Prerequisites

- [Node.js](https://nodejs.org/) v16+ installed

---

### 1. Start the Backend

```bash
cd backend
npm install
npm start
```

The API will run at **http://localhost:3001**.

---

### 2. Open the Frontend

Open `frontend/index.html` directly in your browser — no build step needed.

> **Note:** Make sure the backend is running before opening the frontend, otherwise tasks won't load.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/tasks` | Return all tasks (optional `?status=completed\|incomplete`) |
| POST | `/tasks` | Create a new task `{ title: string }` |
| PATCH | `/tasks/:id` | Update task `{ completed?: boolean, title?: string }` |
| DELETE | `/tasks/:id` | Delete a task |

### Example Responses

**GET /tasks**
```json
{
  "success": true,
  "data": [
    { "id": "1", "title": "Buy groceries", "completed": false, "createdAt": "2024-01-01T10:00:00.000Z" }
  ]
}
```

**Error response**
```json
{ "success": false, "message": "Title is required and must be a non-empty string." }
```

---

## Assumptions & Trade-offs

- **In-memory storage** is used for simplicity. Tasks are lost on server restart. Adding a JSON file or SQLite would be straightforward if persistence is needed.
- **No authentication** — out of scope for this exercise.
- **Frontend served as a static file** — no bundler or dev server needed; just open `index.html` in any browser.
- **CORS enabled** to allow the static frontend to call the local API without issues.
