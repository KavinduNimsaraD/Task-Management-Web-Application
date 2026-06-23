(() => {
  const STORAGE_KEYS = {
    tasks: "taskflow-pro-tasks",
    theme: "taskflow-pro-theme",
  };

  const elements = {
    body: document.body,
    themeToggle: document.getElementById("themeToggle"),
    heroCompletion: document.getElementById("heroCompletion"),
    taskForm: document.getElementById("taskForm"),
    formMessage: document.getElementById("formMessage"),
    titleInput: document.getElementById("title"),
    descriptionInput: document.getElementById("description"),
    dueDateInput: document.getElementById("dueDate"),
    priorityInput: document.getElementById("priority"),
    submitButton: document.getElementById("submitButton"),
    cancelEditButton: document.getElementById("cancelEditButton"),
    searchInput: document.getElementById("searchInput"),
    filterSelect: document.getElementById("filterSelect"),
    sortSelect: document.getElementById("sortSelect"),
    taskList: document.getElementById("taskList"),
    emptyState: document.getElementById("emptyState"),
    taskCountLabel: document.getElementById("taskCountLabel"),
    totalTasks: document.getElementById("totalTasks"),
    activeTasks: document.getElementById("activeTasks"),
    completedTasks: document.getElementById("completedTasks"),
    completionRate: document.getElementById("completionRate"),
    taskCardTemplate: document.getElementById("taskCardTemplate"),
  };

  let tasks = loadTasks();
  let editingTaskId = null;
  let searchTerm = "";
  let selectedFilter = "all";
  let selectedSort = "newest";

  const priorityRank = {
    low: 1,
    medium: 2,
    high: 3,
  };

  initializeTheme();
  setMinimumDate();
  bindEvents();
  render();

  function bindEvents() {
    elements.themeToggle.addEventListener("click", toggleTheme);
    elements.taskForm.addEventListener("submit", handleFormSubmit);
    elements.cancelEditButton.addEventListener("click", cancelEditing);
    elements.searchInput.addEventListener("input", handleSearch);
    elements.filterSelect.addEventListener("change", handleFilterChange);
    elements.sortSelect.addEventListener("change", handleSortChange);
    elements.titleInput.addEventListener("input", clearFormMessageIfNeeded);
    elements.dueDateInput.addEventListener("change", clearFormMessageIfNeeded);
  }

  function loadTasks() {
    try {
      const storedTasks = JSON.parse(localStorage.getItem(STORAGE_KEYS.tasks));
      return Array.isArray(storedTasks) ? storedTasks : [];
    } catch {
      return [];
    }
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
  }

  function initializeTheme() {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    const preferredTheme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const theme = savedTheme || preferredTheme;
    applyTheme(theme === "dark");
  }

  function applyTheme(isDark) {
    elements.body.classList.toggle("dark", isDark);
    elements.themeToggle.setAttribute("aria-pressed", String(isDark));
    elements.themeToggle.querySelector("i").className = isDark ? "fa-solid fa-sun" : "fa-solid fa-moon";
    elements.themeToggle.querySelector("span").textContent = isDark ? "Light Mode" : "Dark Mode";
  }

  function toggleTheme() {
    const isDark = !elements.body.classList.contains("dark");
    localStorage.setItem(STORAGE_KEYS.theme, isDark ? "dark" : "light");
    applyTheme(isDark);
  }

  function setMinimumDate() {
    elements.dueDateInput.min = getTodayValue();
  }

  function getTodayValue() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function handleSearch(event) {
    searchTerm = event.target.value.trim().toLowerCase();
    render();
  }

  function handleFilterChange(event) {
    selectedFilter = event.target.value;
    render();
  }

  function handleSortChange(event) {
    selectedSort = event.target.value;
    render();
  }

  function handleFormSubmit(event) {
    event.preventDefault();

    const title = elements.titleInput.value.trim();
    const description = elements.descriptionInput.value.trim();
    const dueDate = elements.dueDateInput.value;
    const priority = elements.priorityInput.value;

    const validationError = validateTask(title, dueDate);
    if (validationError) {
      showFormMessage(validationError, "error");
      return;
    }

    if (editingTaskId) {
      tasks = tasks.map((task) => {
        if (task.id !== editingTaskId) {
          return task;
        }

        return {
          ...task,
          title,
          description,
          dueDate,
          priority,
          updatedAt: Date.now(),
        };
      });
      showFormMessage("Task updated successfully.", "success");
    } else {
      const newTask = {
        id: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `task-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        title,
        description,
        dueDate,
        priority,
        completed: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      tasks = [newTask, ...tasks];
      showFormMessage("Task added successfully.", "success");
    }

    saveTasks();
    resetForm();
    render();
  }

  function validateTask(title, dueDate) {
    if (!title) {
      return "Task title cannot be empty.";
    }

    if (!dueDate) {
      return "Please choose a due date.";
    }

    if (dueDate < getTodayValue()) {
      return "Due date cannot be in the past.";
    }

    return "";
  }

  function showFormMessage(message, type) {
    elements.formMessage.hidden = false;
    elements.formMessage.textContent = message;
    elements.formMessage.className = `form-message ${type}`;
  }

  function clearFormMessageIfNeeded() {
    if (!elements.formMessage.hidden && elements.formMessage.classList.contains("error")) {
      elements.formMessage.hidden = true;
      elements.formMessage.textContent = "";
      elements.formMessage.className = "form-message";
    }
  }

  function resetForm() {
    editingTaskId = null;
    elements.taskForm.reset();
    elements.priorityInput.value = "medium";
    elements.titleInput.focus();
    elements.submitButton.innerHTML = '<i class="fa-solid fa-plus"></i><span>Add Task</span>';
    elements.cancelEditButton.hidden = true;
    setMinimumDate();
  }

  function cancelEditing() {
    resetForm();
    elements.formMessage.hidden = true;
    elements.formMessage.textContent = "";
    elements.formMessage.className = "form-message";
  }

  function startEditing(taskId) {
    const task = tasks.find((entry) => entry.id === taskId);
    if (!task) {
      return;
    }

    editingTaskId = taskId;
    elements.titleInput.value = task.title;
    elements.descriptionInput.value = task.description;
    elements.dueDateInput.value = task.dueDate;
    elements.priorityInput.value = task.priority;
    elements.submitButton.innerHTML = '<i class="fa-solid fa-pen-to-square"></i><span>Update Task</span>';
    elements.cancelEditButton.hidden = false;
    elements.formMessage.hidden = true;
    elements.titleInput.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteTask(taskId) {
    const task = tasks.find((entry) => entry.id === taskId);
    if (!task) {
      return;
    }

    const shouldDelete = window.confirm(`Delete "${task.title}"? This action cannot be undone.`);
    if (!shouldDelete) {
      return;
    }

    tasks = tasks.filter((entry) => entry.id !== taskId);
    if (editingTaskId === taskId) {
      cancelEditing();
    }
    saveTasks();
    render();
    showFormMessage("Task deleted.", "success");
  }

  function toggleTaskComplete(taskId) {
    tasks = tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            completed: !task.completed,
            updatedAt: Date.now(),
          }
        : task,
    );

    saveTasks();
    render();
  }

  function getFilteredTasks() {
    const filteredTasks = [...tasks].filter((task) => {
      const titleMatch = task.title.toLowerCase().includes(searchTerm);
      const filterMatch = matchesFilter(task, selectedFilter);
      return titleMatch && filterMatch;
    });

    return filteredTasks.sort(sortTasks);
  }

  function matchesFilter(task, filterValue) {
    switch (filterValue) {
      case "active":
        return !task.completed;
      case "completed":
        return task.completed;
      case "high":
      case "medium":
      case "low":
        return task.priority === filterValue;
      default:
        return true;
    }
  }

  function sortTasks(taskA, taskB) {
    switch (selectedSort) {
      case "oldest":
        return taskA.createdAt - taskB.createdAt;
      case "dueDate":
        return compareDueDates(taskA, taskB);
      case "priority":
        return comparePriority(taskB, taskA) || compareDueDates(taskA, taskB) || taskB.createdAt - taskA.createdAt;
      case "newest":
      default:
        return taskB.createdAt - taskA.createdAt;
    }
  }

  function compareDueDates(taskA, taskB) {
    return new Date(`${taskA.dueDate}T23:59:59`).getTime() - new Date(`${taskB.dueDate}T23:59:59`).getTime();
  }

  function comparePriority(taskA, taskB) {
    return (priorityRank[taskA.priority] || 0) - (priorityRank[taskB.priority] || 0);
  }

  function calculateStats() {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.completed).length;
    const active = total - completed;
    const completionRate = total ? Math.round((completed / total) * 100) : 0;

    return { total, completed, active, completionRate };
  }

  function render() {
    const stats = calculateStats();
    const visibleTasks = getFilteredTasks();

    elements.totalTasks.textContent = String(stats.total);
    elements.activeTasks.textContent = String(stats.active);
    elements.completedTasks.textContent = String(stats.completed);
    elements.completionRate.textContent = `${stats.completionRate}%`;
    elements.heroCompletion.textContent = `${stats.completionRate}%`;
    elements.taskCountLabel.textContent = `${visibleTasks.length} ${visibleTasks.length === 1 ? "task" : "tasks"}`;

    elements.taskList.innerHTML = "";

    if (!visibleTasks.length) {
      elements.emptyState.hidden = false;
      return;
    }

    elements.emptyState.hidden = true;

    const fragment = document.createDocumentFragment();
    visibleTasks.forEach((task, index) => {
      const taskCard = createTaskCard(task, index);
      fragment.appendChild(taskCard);
    });

    elements.taskList.appendChild(fragment);
  }

  function createTaskCard(task, index) {
    const card = elements.taskCardTemplate.content.firstElementChild.cloneNode(true);
    card.style.setProperty("--delay", `${index * 60}ms`);
    card.classList.toggle("completed", task.completed);

    const priorityBadge = card.querySelector(".priority-badge");
    const taskTitle = card.querySelector(".task-title");
    const taskDescription = card.querySelector(".task-description");
    const taskDate = card.querySelector(".task-date span");
    const taskStatus = card.querySelector(".task-status");
    const completeToggle = card.querySelector(".task-complete-toggle");
    const editButton = card.querySelector(".task-edit-button");
    const deleteButton = card.querySelector(".task-delete-button");

    priorityBadge.className = `priority-badge ${task.priority}`;
    priorityBadge.textContent = `${capitalize(task.priority)} Priority`;
    taskTitle.textContent = task.title;
    taskDescription.textContent = task.description || "No description added.";
    taskDate.textContent = formatDate(task.dueDate);

    taskStatus.className = `task-status ${task.completed ? "completed" : "active"}`;
    taskStatus.innerHTML = task.completed
      ? '<i class="fa-solid fa-circle-check"></i><span>Completed</span>'
      : '<i class="fa-solid fa-circle-play"></i><span>Active</span>';

    completeToggle.classList.toggle("completed", task.completed);
    completeToggle.innerHTML = task.completed
      ? '<i class="fa-solid fa-rotate-left"></i>'
      : '<i class="fa-solid fa-check"></i>';
    completeToggle.setAttribute("aria-label", task.completed ? `Undo completion for ${task.title}` : `Mark ${task.title} as completed`);
    completeToggle.title = task.completed ? "Undo completion" : "Mark completed";

    editButton.addEventListener("click", () => startEditing(task.id));
    deleteButton.addEventListener("click", () => deleteTask(task.id));
    completeToggle.addEventListener("click", () => toggleTaskComplete(task.id));

    return card;
  }

  function formatDate(dateValue) {
    const date = new Date(`${dateValue}T12:00:00`);
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  }

  function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }
})();
