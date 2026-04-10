const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, "..", "frontend")));

// In-memory task storage
let tasks = [];
let nextId = 1;

// Helper: generate a unique ID
const generateId = () => String(nextId++);

// ----- Routes -----

// GET /tasks - Return all tasks (optional filter: ?status=completed|incomplete)
app.get("/tasks", (req, res) => {
  const { status } = req.query;

  let result = tasks;
  if (status === "completed") {
    result = tasks.filter((t) => t.completed);
  } else if (status === "incomplete") {
    result = tasks.filter((t) => !t.completed);
  }

  res.json({ success: true, data: result });
});

// POST /tasks - Create a new task
app.post("/tasks", (req, res) => {
  const { title } = req.body;

  if (!title || typeof title !== "string" || title.trim() === "") {
    return res.status(400).json({ success: false, message: "Title is required and must be a non-empty string." });
  }

  const task = {
    id: generateId(),
    title: title.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };

  tasks.push(task);
  res.status(201).json({ success: true, data: task });
});

// PATCH /tasks/:id - Update task (toggle completed or update title)
app.patch("/tasks/:id", (req, res) => {
  const { id } = req.params;
  const task = tasks.find((t) => t.id === id);

  if (!task) {
    return res.status(404).json({ success: false, message: `Task with id "${id}" not found.` });
  }

  const { completed, title } = req.body;

  if (completed !== undefined) {
    if (typeof completed !== "boolean") {
      return res.status(400).json({ success: false, message: "completed must be a boolean." });
    }
    task.completed = completed;
  }

  if (title !== undefined) {
    if (typeof title !== "string" || title.trim() === "") {
      return res.status(400).json({ success: false, message: "title must be a non-empty string." });
    }
    task.title = title.trim();
  }

  res.json({ success: true, data: task });
});

// DELETE /tasks/:id - Delete a task
app.delete("/tasks/:id", (req, res) => {
  const { id } = req.params;
  const index = tasks.findIndex((t) => t.id === id);

  if (index === -1) {
    return res.status(404).json({ success: false, message: `Task with id "${id}" not found.` });
  }

  tasks.splice(index, 1);
  res.json({ success: true, message: "Task deleted successfully." });
});

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`Task Manager API running at http://localhost:${PORT}`);
});
