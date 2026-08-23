(function(){
  "use strict";

  const STORAGE_KEY = "ledger.tasks.v1";
  const THEME_KEY = "ledger.theme.v1";

  /** @type {Array<{id:string,title:string,category:string,priority:string,due:string|null,done:boolean,createdAt:number}>} */
  let tasks = [];
  let state = {
    status: "all",       // all | pending | done
    category: "all",
    search: "",
    sort: "created"
  };

  // ---------- Elements ----------
  const el = {
    input: document.getElementById("taskInput"),
    addBtn: document.getElementById("addBtn"),
    errorMsg: document.getElementById("errorMsg"),
    categoryInput: document.getElementById("categoryInput"),
    priorityInput: document.getElementById("priorityInput"),
    dueInput: document.getElementById("dueInput"),
    list: document.getElementById("taskList"),
    empty: document.getElementById("emptyState"),
    emptyTitle: document.getElementById("emptyTitle"),
    emptySub: document.getElementById("emptySub"),
    search: document.getElementById("searchInput"),
    sort: document.getElementById("sortSelect"),
    statusFilters: document.getElementById("statusFilters"),
    categoryFilters: document.getElementById("categoryFilters"),
    statTotal: document.getElementById("statTotal"),
    statPending: document.getElementById("statPending"),
    statDone: document.getElementById("statDone"),
    statOverdue: document.getElementById("statOverdue"),
    themeToggle: document.getElementById("themeToggle"),
    themeIcon: document.getElementById("themeIcon"),
    todayDate: document.getElementById("todayDate"),
  };

  const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>';
  const MOON = '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>';

  // ---------- Storage ----------
  function loadTasks(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      tasks = raw ? JSON.parse(raw) : [];
    }catch(e){
      console.error("Could not read saved tasks", e);
      tasks = [];
    }
  }
  function saveTasks(){
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }catch(e){
      console.error("Could not save tasks", e);
    }
  }
  function loadTheme(){
    const saved = localStorage.getItem(THEME_KEY);
    const theme = saved || "light";
    applyTheme(theme);
  }
  function applyTheme(theme){
    document.body.setAttribute("data-theme", theme);
    el.themeIcon.innerHTML = theme === "dark" ? SUN : MOON;
    localStorage.setItem(THEME_KEY, theme);
  }

  // ---------- Helpers ----------
  function uid(){
    return Date.now().toString(36) + Math.random().toString(36).slice(2,8);
  }
  function escapeHtml(str){
    const d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }
  function todayStr(){
    const d = new Date();
    return d.toISOString().slice(0,10);
  }
  function isOverdue(task){
    return !task.done && task.due && task.due < todayStr();
  }
  function formatDue(due){
    if(!due) return null;
    const d = new Date(due + "T00:00:00");
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }
  const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

  // ---------- Validation ----------
  function validateTitle(raw){
    const value = raw.trim();
    if(value.length === 0){
      return { ok:false, message:"Type something before adding a task." };
    }
    if(value.length < 2){
      return { ok:false, message:"Task title is too short." };
    }
    if(value.length > 140){
      return { ok:false, message:"Keep it under 140 characters." };
    }
    const duplicate = tasks.some(t => !t.done && t.title.toLowerCase() === value.toLowerCase());
    if(duplicate){
      return { ok:false, message:"That task is already on your pending list." };
    }
    return { ok:true, value };
  }

  // ---------- CRUD ----------
  function addTask(){
    const result = validateTitle(el.input.value);
    if(!result.ok){
      el.errorMsg.textContent = result.message;
      el.input.focus();
      return;
    }
    el.errorMsg.textContent = "";
    tasks.unshift({
      id: uid(),
      title: result.value,
      category: el.categoryInput.value,
      priority: el.priorityInput.value,
      due: el.dueInput.value || null,
      done: false,
      createdAt: Date.now()
    });
    el.input.value = "";
    el.dueInput.value = "";
    saveTasks();
    render();
    el.input.focus();
  }

  function deleteTask(id){
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    render();
  }

  function toggleDone(id){
    const t = tasks.find(t => t.id === id);
    if(t){
      t.done = !t.done;
      saveTasks();
      render();
    }
  }

  function startEdit(id){
    render(id);
    const input = document.querySelector(`.edit-input[data-id="${id}"]`);
    if(input){
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }

  function commitEdit(id, newTitle){
    const value = newTitle.trim();
    if(value.length === 0){
      deleteTask(id);
      return;
    }
    const t = tasks.find(t => t.id === id);
    if(t){
      t.title = value.slice(0,140);
      saveTasks();
    }
    render();
  }

  // ---------- Filtering / sorting ----------
  function getVisibleTasks(){
    let out = tasks.slice();

    if(state.status === "pending") out = out.filter(t => !t.done);
    if(state.status === "done") out = out.filter(t => t.done);
    if(state.category !== "all") out = out.filter(t => t.category === state.category);
    if(state.search.trim()){
      const q = state.search.trim().toLowerCase();
      out = out.filter(t => t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
    }

    switch(state.sort){
      case "due":
        out.sort((a,b) => {
          if(!a.due && !b.due) return 0;
          if(!a.due) return 1;
          if(!b.due) return -1;
          return a.due.localeCompare(b.due);
        });
        break;
      case "priority":
        out.sort((a,b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
        break;
      case "alpha":
        out.sort((a,b) => a.title.localeCompare(b.title));
        break;
      default:
        out.sort((a,b) => b.createdAt - a.createdAt);
    }
    return out;
  }

  // ---------- Rendering ----------
  function render(editingId){
    const visible = getVisibleTasks();

    el.list.innerHTML = "";
    el.empty.style.display = visible.length === 0 ? "block" : "none";

    if(visible.length === 0){
      if(tasks.length === 0){
        el.emptyTitle.textContent = "Nothing here yet";
        el.emptySub.textContent = "Add your first task above to get started.";
      } else {
        el.emptyTitle.textContent = "No matches";
        el.emptySub.textContent = "Try a different search or filter.";
      }
    }

    visible.forEach(task => {
      const card = document.createElement("div");
      card.className = `task priority-${task.priority}${task.done ? " done" : ""}`;
      card.dataset.id = task.id;

      const overdue = isOverdue(task);
      const dueLabel = formatDue(task.due);

      const isEditing = editingId === task.id;

      card.innerHTML = `
        <button class="check-btn" data-action="toggle" aria-label="Mark task complete">
          <svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6"/></svg>
        </button>
        <div class="task-body">
          ${isEditing
            ? `<input class="edit-input" data-id="${task.id}" value="${escapeHtml(task.title)}" maxlength="140" />`
            : `<div class="task-title" data-action="edit">${escapeHtml(task.title)}</div>`
          }
          <div class="task-meta">
            <span class="tag pri-${task.priority}">${task.priority}</span>
            <span class="tag">${escapeHtml(task.category)}</span>
            ${dueLabel ? `<span class="tag ${overdue ? "overdue" : ""}">${overdue ? "Overdue · " : "Due "}${dueLabel}</span>` : ""}
          </div>
        </div>
        <div class="task-actions">
          <button class="icon-btn edit" data-action="edit" aria-label="Edit task" title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4z"/></svg>
          </button>
          <button class="icon-btn delete" data-action="delete" aria-label="Delete task" title="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
          </button>
        </div>
      `;

      el.list.appendChild(card);
    });

    updateStats();
  }

  function updateStats(){
    const total = tasks.length;
    const done = tasks.filter(t => t.done).length;
    const pending = total - done;
    const overdue = tasks.filter(isOverdue).length;
    el.statTotal.textContent = total;
    el.statPending.textContent = pending;
    el.statDone.textContent = done;
    el.statOverdue.textContent = overdue;
  }

  // ---------- Event delegation ----------
  el.list.addEventListener("click", (e) => {
    const actionEl = e.target.closest("[data-action]");
    if(!actionEl) return;
    const card = e.target.closest(".task");
    const id = card.dataset.id;
    const action = actionEl.dataset.action;

    if(action === "toggle") toggleDone(id);
    if(action === "delete") deleteTask(id);
    if(action === "edit") startEdit(id);
  });

  el.list.addEventListener("keydown", (e) => {
    if(e.target.classList.contains("edit-input") && e.key === "Enter"){
      commitEdit(e.target.dataset.id, e.target.value);
    }
    if(e.target.classList.contains("edit-input") && e.key === "Escape"){
      render();
    }
  });

  el.list.addEventListener("focusout", (e) => {
    if(e.target.classList.contains("edit-input")){
      commitEdit(e.target.dataset.id, e.target.value);
    }
  });

  el.addBtn.addEventListener("click", addTask);
  el.input.addEventListener("keydown", (e) => {
    if(e.key === "Enter") addTask();
  });
  el.input.addEventListener("input", () => { el.errorMsg.textContent = ""; });

  el.search.addEventListener("input", (e) => {
    state.search = e.target.value;
    render();
  });

  el.sort.addEventListener("change", (e) => {
    state.sort = e.target.value;
    render();
  });

  el.statusFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if(!btn) return;
    [...el.statusFilters.children].forEach(c => c.classList.remove("active"));
    btn.classList.add("active");
    state.status = btn.dataset.status;
    render();
  });

  el.categoryFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if(!btn) return;
    [...el.categoryFilters.children].forEach(c => c.classList.remove("active"));
    btn.classList.add("active");
    state.category = btn.dataset.category;
    render();
  });

  el.themeToggle.addEventListener("click", () => {
    const current = document.body.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  // ---------- Init ----------
  function seedIfEmpty(){
    if(tasks.length > 0) return;
    const in3Days = new Date(Date.now() + 3*86400000).toISOString().slice(0,10);
    tasks = [
      { id: uid(), title: "Take a look around Ledger", category:"Personal", priority:"low", due:null, done:false, createdAt: Date.now()-3000 },
      { id: uid(), title: "Try editing a task by clicking its title", category:"Personal", priority:"medium", due: in3Days, done:false, createdAt: Date.now()-2000 },
      { id: uid(), title: "Check off your first task", category:"Personal", priority:"high", due:null, done:true, createdAt: Date.now()-1000 },
    ];
    saveTasks();
  }

  el.todayDate.textContent = new Date().toLocaleDateString(undefined, { weekday:"long", month:"long", day:"numeric" });

  loadTheme();
  loadTasks();
  seedIfEmpty();
  render();

})();
