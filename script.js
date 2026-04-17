const STORAGE_KEY = "todo-calendar-items-v1";

const monthLabel = document.getElementById("monthLabel");
const monthSummary = document.getElementById("monthSummary");
const calendarGrid = document.getElementById("calendarGrid");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const todoList = document.getElementById("todoList");
const todoForm = document.getElementById("todoForm");
const editingTodoId = document.getElementById("editingTodoId");
const todoTitle = document.getElementById("todoTitle");
const todoTime = document.getElementById("todoTime");
const todoCategory = document.getElementById("todoCategory");
const todoNote = document.getElementById("todoNote");

const state = {
  currentMonth: new Date(),
  selectedDate: formatDateKey(new Date()),
  todos: loadTodos(),
};

state.currentMonth.setDate(1);

function loadTodos() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
}

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMonthMatrix(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const start = new Date(firstDay);
  start.setDate(start.getDate() - firstDay.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const current = new Date(start);
    current.setDate(start.getDate() + index);
    return current;
  });
}

function getTodosByDate(dateKey) {
  return state.todos
    .filter((todo) => todo.date === dateKey)
    .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
}

function renderCalendar() {
  const monthDate = state.currentMonth;
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const todayKey = formatDateKey(new Date());
  const dates = getMonthMatrix(monthDate);
  const monthlyTodos = state.todos.filter((todo) => {
    const d = new Date(todo.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
  const doneCount = monthlyTodos.filter((todo) => todo.completed).length;

  monthLabel.textContent = `${year}年 ${month + 1}月`;
  monthSummary.textContent = `本月共 ${monthlyTodos.length} 条待办，已完成 ${doneCount} 条`;
  calendarGrid.innerHTML = "";

  dates.forEach((date) => {
    const dateKey = formatDateKey(date);
    const items = getTodosByDate(dateKey);
    const dayButton = document.createElement("button");
    dayButton.type = "button";
    dayButton.className = "calendar-day";

    if (date.getMonth() !== month) dayButton.classList.add("muted");
    if (dateKey === todayKey) dayButton.classList.add("today");
    if (dateKey === state.selectedDate) dayButton.classList.add("selected");

    const dots = items
      .slice(0, 4)
      .map((item) => `<span class="day-dot ${item.completed ? "done" : ""}"></span>`)
      .join("");
    const moreCount = items.length > 4 ? `<span class="day-more">+${items.length - 4}</span>` : "";

    dayButton.innerHTML = `
      <div class="day-top">
        <span class="day-number">${date.getDate()}</span>
        ${items.length ? `<span class="day-count">${items.length}项</span>` : ""}
      </div>
      <div class="day-preview">
        ${items
          .slice(0, 3)
          .map(
            (item) => `<span class="preview-item ${item.completed ? "done" : ""}">${item.time ? item.time + " " : ""}${escapeHtml(item.title)}</span>`
          )
          .join("")}
      </div>
      <div class="day-dots">${dots}${moreCount}</div>
    `;

    dayButton.addEventListener("click", () => {
      state.selectedDate = dateKey;
      renderCalendar();
      renderTodoList();
    });

    calendarGrid.appendChild(dayButton);
  });
}

function renderTodoList() {
  const items = getTodosByDate(state.selectedDate);
  const dateObj = new Date(`${state.selectedDate}T00:00:00`);
  selectedDateLabel.textContent = `${dateObj.getFullYear()}年${dateObj.getMonth() + 1}月${dateObj.getDate()}日`;
  todoList.innerHTML = "";

  if (!items.length) {
    todoList.innerHTML = '<div class="empty-state">这一天还没有待办事项，点击“新增待办”开始记录吧。</div>';
    return;
  }

  const template = document.getElementById("todoItemTemplate");

  items.forEach((item) => {
    const node = template.content.firstElementChild.cloneNode(true);
    node.classList.toggle("completed", item.completed);
    node.querySelector(".todo-time").textContent = item.time || "未设置时间";
    node.querySelector(".todo-category").textContent = item.category;
    node.querySelector(".todo-title").textContent = item.title;
    node.querySelector(".todo-note").textContent = item.note || "";

    const toggleBtn = node.querySelector(".toggle-btn");
    toggleBtn.textContent = item.completed ? "标记未完成" : "标记完成";
    toggleBtn.addEventListener("click", () => toggleTodo(item.id));
    node.querySelector(".edit-btn").addEventListener("click", () => startEdit(item.id));
    node.querySelector(".delete-btn").addEventListener("click", () => deleteTodo(item.id));

    todoList.appendChild(node);
  });
}

function showForm(show = true) {
  todoForm.classList.toggle("hidden", !show);
  if (show) todoTitle.focus();
}

function resetForm() {
  editingTodoId.value = "";
  todoForm.reset();
  todoCategory.value = "工作";
}

function startEdit(id) {
  const todo = state.todos.find((item) => item.id === id);
  if (!todo) return;
  editingTodoId.value = todo.id;
  todoTitle.value = todo.title;
  todoTime.value = todo.time || "";
  todoCategory.value = todo.category;
  todoNote.value = todo.note || "";
  showForm(true);
}

function deleteTodo(id) {
  state.todos = state.todos.filter((item) => item.id !== id);
  saveTodos();
  renderCalendar();
  renderTodoList();
}

function toggleTodo(id) {
  state.todos = state.todos.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item));
  saveTodos();
  renderCalendar();
  renderTodoList();
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

document.getElementById("prevMonth").addEventListener("click", () => {
  state.currentMonth.setMonth(state.currentMonth.getMonth() - 1);
  renderCalendar();
});

document.getElementById("nextMonth").addEventListener("click", () => {
  state.currentMonth.setMonth(state.currentMonth.getMonth() + 1);
  renderCalendar();
});

document.getElementById("todayBtn").addEventListener("click", () => {
  const now = new Date();
  state.currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  state.selectedDate = formatDateKey(now);
  renderCalendar();
  renderTodoList();
});

document.getElementById("addTodoBtn").addEventListener("click", () => {
  resetForm();
  showForm(true);
});

document.getElementById("cancelEditBtn").addEventListener("click", () => {
  resetForm();
  showForm(false);
});

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const payload = {
    id: editingTodoId.value || crypto.randomUUID(),
    date: state.selectedDate,
    title: todoTitle.value.trim(),
    time: todoTime.value,
    category: todoCategory.value,
    note: todoNote.value.trim(),
    completed: false,
  };

  if (!payload.title) return;

  if (editingTodoId.value) {
    const original = state.todos.find((item) => item.id === editingTodoId.value);
    payload.completed = original?.completed ?? false;
    state.todos = state.todos.map((item) => (item.id === payload.id ? payload : item));
  } else {
    state.todos.push(payload);
  }

  saveTodos();
  resetForm();
  showForm(false);
  renderCalendar();
  renderTodoList();
});

renderCalendar();
renderTodoList();
