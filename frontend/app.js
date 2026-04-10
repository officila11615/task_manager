const API = "http://localhost:3001";

// ── State ──────────────────────────────────────────────
let currentFilter = "all";
let editingId     = null;
let deletingId    = null;
let allTasks      = [];

// ── DOM refs ──────────────────────────────────────────
const taskList      = document.getElementById("task-list");
const loadingState  = document.getElementById("loading-state");
const emptyState    = document.getElementById("empty-state");
const errorBanner   = document.getElementById("error-banner");
const errorBannerMsg= document.getElementById("error-banner-msg");
const todayDate     = document.getElementById("today-date");

// Nav
const navBtns       = document.querySelectorAll(".nav-item");
const badgeAll      = document.getElementById("badge-all");
const badgeIncomplete = document.getElementById("badge-incomplete");
const badgeCompleted  = document.getElementById("badge-completed");
const progressFill  = document.getElementById("progress-fill");
const progressLabel = document.getElementById("progress-label");

// Add modal
const openAddBtn    = document.getElementById("open-add-btn");
const addModal      = document.getElementById("add-modal");
const closeAddBtn   = document.getElementById("close-add-btn");
const taskForm      = document.getElementById("task-form");
const taskInput     = document.getElementById("task-input");
const formError     = document.getElementById("form-error");
const addBtn        = document.getElementById("add-btn");

// Edit modal
const editModal     = document.getElementById("edit-modal");
const closeEditBtn  = document.getElementById("close-edit-btn");
const editForm      = document.getElementById("edit-form");
const editInput     = document.getElementById("edit-input");
const editError     = document.getElementById("edit-error");
const saveEditBtn   = document.getElementById("save-edit-btn");

// Delete modal
const deleteModal   = document.getElementById("delete-modal");
const closeDeleteBtn= document.getElementById("close-delete-btn");
const cancelDeleteBtn=document.getElementById("cancel-delete-btn");
const confirmDeleteBtn=document.getElementById("confirm-delete-btn");

// ── Helpers ───────────────────────────────────────────
const show = (el) => el.classList.remove("hidden");
const hide = (el) => el.classList.add("hidden");

function showFieldError(el, msg) { el.textContent = msg; show(el); }
function clearFieldError(el) { el.textContent = ""; hide(el); }

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });
}

function setTodayDate() {
  todayDate.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric",
  });
}

function updateSidebarStats(tasks) {
  const total     = tasks.length;
  const done      = tasks.filter(t => t.completed).length;
  const pending   = total - done;
  const pct       = total === 0 ? 0 : Math.round((done / total) * 100);

  badgeAll.textContent        = total;
  badgeIncomplete.textContent = pending;
  badgeCompleted.textContent  = done;
  progressFill.style.width    = pct + "%";
  progressLabel.textContent   = pct + "%";
}

// ── API calls ─────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const res  = await fetch(`${API}${path}`, options);
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Request failed.");
  return json;
}

async function loadTasks() {
  show(loadingState);
  hide(emptyState);
  hide(errorBanner);
  taskList.innerHTML = "";

  try {
    const url = currentFilter === "all" ? "/tasks" : `/tasks?status=${currentFilter}`;
    const json = await apiFetch(url);
    allTasks = json.data;
    updateSidebarStats(await apiFetch("/tasks").then(r => r.data)); // always full count
    renderTasks(allTasks);
  } catch (err) {
    errorBannerMsg.textContent = "⚠ Could not connect to the server. Is the backend running?";
    show(errorBanner);
  } finally {
    hide(loadingState);
  }
}

// ── Render ────────────────────────────────────────────
function renderTasks(tasks) {
  taskList.innerHTML = "";
  if (!tasks.length) { show(emptyState); return; }
  hide(emptyState);

  tasks.forEach((task, i) => {
    const li = document.createElement("li");
    li.style.animationDelay = `${i * 40}ms`;
    li.className = `task-card${task.completed ? " done" : ""}`;
    li.dataset.id = task.id;

    li.innerHTML = `
      <div class="custom-check-wrap">
        <input type="checkbox" id="chk-${task.id}" ${task.completed ? "checked" : ""} aria-label="Toggle complete" />
        <label class="custom-check-box" for="chk-${task.id}"></label>
      </div>
      <div class="task-body">
        <p class="task-title-text">${escapeHtml(task.title)}</p>
        <div class="task-meta">
          <span class="task-date-text">${formatDate(task.createdAt)}</span>
          <span class="task-badge ${task.completed ? "done" : "pending"}">
            ${task.completed ? "Done" : "In Progress"}
          </span>
        </div>
      </div>
      <div class="task-actions">
        <button class="action-btn edit"   data-id="${task.id}" title="Edit task">✏</button>
        <button class="action-btn delete" data-id="${task.id}" title="Delete task">🗑</button>
      </div>
    `;
    taskList.appendChild(li);
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ── Task list events (toggle / edit / delete) ─────────
taskList.addEventListener("change", async (e) => {
  if (!e.target.type === "checkbox") return;
  const li = e.target.closest(".task-card");
  if (!li) return;
  const id = li.dataset.id;
  try {
    await apiFetch(`/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: e.target.checked }),
    });
    await loadTasks();
  } catch (err) {
    e.target.checked = !e.target.checked;
  }
});

taskList.addEventListener("click", (e) => {
  const editTarget  = e.target.closest(".action-btn.edit");
  const deleteTarget= e.target.closest(".action-btn.delete");

  if (editTarget) {
    const id  = editTarget.dataset.id;
    const li  = taskList.querySelector(`[data-id="${id}"]`);
    const title = li.querySelector(".task-title-text").textContent;
    openEditModal(id, title);
  }
  if (deleteTarget) {
    openDeleteModal(deleteTarget.dataset.id);
  }
});

// ── Navigation ────────────────────────────────────────
navBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    navBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    loadTasks();
  });
});

// ── Add Modal ─────────────────────────────────────────
openAddBtn.addEventListener("click", () => {
  taskInput.value = "";
  clearFieldError(formError);
  show(addModal);
  setTimeout(() => taskInput.focus(), 100);
});

function closeAddModal() { hide(addModal); }
closeAddBtn.addEventListener("click", closeAddModal);
addModal.addEventListener("click", e => { if (e.target === addModal) closeAddModal(); });

taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearFieldError(formError);
  const title = taskInput.value.trim();
  if (!title) { showFieldError(formError, "Title cannot be empty."); return; }

  addBtn.disabled = true;
  addBtn.textContent = "Adding…";
  try {
    await apiFetch("/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    closeAddModal();
    if (currentFilter === "completed") {
      navBtns.forEach(b => b.classList.remove("active"));
      document.getElementById("nav-all").classList.add("active");
      currentFilter = "all";
    }
    await loadTasks();
  } catch (err) {
    showFieldError(formError, err.message);
  } finally {
    addBtn.disabled = false;
    addBtn.textContent = "Add Task";
  }
});

// ── Edit Modal ────────────────────────────────────────
function openEditModal(id, title) {
  editingId       = id;
  editInput.value = title;
  clearFieldError(editError);
  show(editModal);
  setTimeout(() => editInput.focus(), 100);
}
function closeEditModal() { editingId = null; hide(editModal); }
closeEditBtn.addEventListener("click", closeEditModal);
editModal.addEventListener("click", e => { if (e.target === editModal) closeEditModal(); });

editForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearFieldError(editError);
  const title = editInput.value.trim();
  if (!title) { showFieldError(editError, "Title cannot be empty."); return; }

  saveEditBtn.disabled = true;
  saveEditBtn.textContent = "Saving…";
  try {
    await apiFetch(`/tasks/${editingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    closeEditModal();
    await loadTasks();
  } catch (err) {
    showFieldError(editError, err.message);
  } finally {
    saveEditBtn.disabled = false;
    saveEditBtn.textContent = "Save Changes";
  }
});

// ── Delete Modal ──────────────────────────────────────
function openDeleteModal(id) { deletingId = id; show(deleteModal); }
function closeDeleteModal()  { deletingId = null; hide(deleteModal); }
closeDeleteBtn.addEventListener("click",  closeDeleteModal);
cancelDeleteBtn.addEventListener("click", closeDeleteModal);
deleteModal.addEventListener("click", e => { if (e.target === deleteModal) closeDeleteModal(); });

confirmDeleteBtn.addEventListener("click", async () => {
  if (!deletingId) return;
  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = "Deleting…";
  try {
    await apiFetch(`/tasks/${deletingId}`, { method: "DELETE" });
    closeDeleteModal();
    await loadTasks();
  } catch (err) {
    closeDeleteModal();
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = "Delete";
  }
});

// ── Keyboard shortcuts ────────────────────────────────
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAddModal();
    closeEditModal();
    closeDeleteModal();
  }
});

// ── Init ──────────────────────────────────────────────
setTodayDate();
loadTasks();
