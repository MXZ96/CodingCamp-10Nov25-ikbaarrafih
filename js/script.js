document.addEventListener('DOMContentLoaded', () => {
  const todoForm = document.getElementById('todoForm');
  const taskInput = document.getElementById('taskInput');
  const dateInput = document.getElementById('dateInput');
  const priorityInput = document.getElementById('priorityInput');
  const todoList = document.getElementById('todoList');
  const filter = document.getElementById('filter');
  const darkModeToggle = document.getElementById('darkModeToggle');
  const searchInput = document.getElementById('searchInput');
  const clearCompletedBtn = document.getElementById('clearCompleted');
  const emptyState = document.getElementById('emptyState');

  let todos = JSON.parse(localStorage.getItem('todos')) || [];

  const savedDark = localStorage.getItem('darkMode') === 'true';
  if (savedDark) {
    document.body.classList.add('dark-mode');
    document.body.classList.remove('bg-light');
    document.body.classList.add('bg-dark');
    darkModeToggle.textContent = '☀️ Light Mode';
  } else {
    document.body.classList.add('bg-light');
    darkModeToggle.textContent = '🌙 Dark Mode';
  }

  darkModeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark-mode');
    document.body.classList.toggle('bg-light', !isDark);
    document.body.classList.toggle('bg-dark', isDark);
    darkModeToggle.textContent = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
    localStorage.setItem('darkMode', isDark ? 'true' : 'false');
  });

  function updateStats() {
    let total = todos.length;
    let done = todos.filter(t => t.completed).length;
    let pending = total - done;
    let progress = total > 0 ? Math.round((done / total) * 100) : 0;

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-pending').textContent = pending;
    document.getElementById('stat-done').textContent = done;
    document.getElementById('stat-progress').textContent = progress + '%';
    
    const progressBar = document.getElementById('progressBar');
    progressBar.style.width = progress + '%';
    document.getElementById('progress-text').textContent = `${done} / ${total}`;
  }

  function renderTodos(filterType = 'all', search = '') {
    todoList.innerHTML = '';

    const searchLower = (search || '').toLowerCase();
    let visibleCount = 0;

    todos.forEach((todo, index) => {
      const priority = todo.priority || 'Medium';

      if (filterType === 'done' && !todo.completed) return;
      if (filterType === 'pending' && todo.completed) return;

      if (searchLower) {
        const hay = (todo.text + ' ' + (todo.date || '') + ' ' + priority).toLowerCase();
        if (!hay.includes(searchLower)) return;
      }

      visibleCount++;

      const li = document.createElement('li');
      li.className = `list-group-item d-flex justify-content-between align-items-center fade-in ${todo.completed ? 'completed' : ''}`;

      li.innerHTML = `
        <div class="d-flex align-items-center flex-grow-1" style="gap: 1rem;">
          <input type="checkbox" class="form-check-input" ${todo.completed ? 'checked' : ''} data-index="${index}">
          <div class="flex-grow-1">
            <span class="task-text" style="font-weight: 500;">${escapeHtml(todo.text)}</span>
            <div style="margin-top: 0.3rem; display: flex; gap: 0.5rem; align-items: center;">
              <small class="text-muted task-date"><i class="bi bi-calendar me-1"></i>${formatDate(todo.date)}</small>
            </div>
          </div>
        </div>
        <div class="d-flex align-items-center gap-2">
          <span class="badge badge-priority priority-${priority}">${priority}</span>
          <button class="btn btn-sm btn-outline-danger delete-btn" data-index="${index}" style="border-radius: 6px;">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      `;

      todoList.appendChild(li);
    });

    emptyState.style.display = visibleCount === 0 ? 'block' : 'none';

    updateStats();
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'No due date';
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function escapeHtml(unsafe) {
    return String(unsafe)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
  }

  todoForm.addEventListener('submit', e => {
    e.preventDefault();
    const text = taskInput.value.trim();
    const date = dateInput.value;
    const priority = priorityInput.value;

    if (!text || !date) {
      alert('Please fill in all fields.');
      return;
    }

    todos.push({ text, date, priority, completed: false });
    saveTodos();
    renderTodos(filter.value, searchInput.value);
    taskInput.value = '';
    dateInput.value = '';
    priorityInput.value = 'Medium';
    taskInput.focus();
  });

  todoList.addEventListener('click', e => {
    if (e.target.closest('.delete-btn')) {
      const btn = e.target.closest('.delete-btn');
      const idx = Number(btn.dataset.index);
      if (!Number.isNaN(idx)) {
        todos.splice(idx, 1);
      }
    } else if (e.target.matches('.form-check-input')) {
      const index = Number(e.target.dataset.index);
      if (!Number.isNaN(index) && todos[index]) {
        todos[index].completed = !todos[index].completed;
      }
    }
    saveTodos();
    renderTodos(filter.value, searchInput.value);
  });

  filter.addEventListener('change', e => renderTodos(e.target.value, searchInput.value));
  searchInput.addEventListener('input', e => renderTodos(filter.value, e.target.value));

  clearCompletedBtn.addEventListener('click', () => {
    if (confirm('Clear all completed tasks?')) {
      todos = todos.filter(t => !t.completed);
      saveTodos();
      renderTodos(filter.value, searchInput.value);
    }
  });

  todoList.addEventListener('dblclick', e => {
    if (e.target.matches('.task-text')) {
      const span = e.target;
      const li = span.closest('li');
      const index = Number(li.querySelector('.form-check-input').dataset.index);
      const input = document.createElement('input');
      input.type = 'text';
      input.value = todos[index].text;
      input.className = 'form-control task-edit-input';
      span.replaceWith(input);
      input.focus();
      input.select();

      function saveEdit() {
        const v = input.value.trim();
        if (v) todos[index].text = v;
        saveTodos();
        renderTodos(filter.value, searchInput.value);
      }

      input.addEventListener('blur', saveEdit);
      input.addEventListener('keydown', ev => { if (ev.key === 'Enter') input.blur(); });
    }

    if (e.target.matches('.task-date')) {
      const small = e.target;
      const li = small.closest('li');
      const index = Number(li.querySelector('.form-check-input').dataset.index);
      const input = document.createElement('input');
      input.type = 'date';
      input.value = todos[index].date || '';
      input.className = 'form-control task-edit-input';
      small.replaceWith(input);
      input.focus();

      function saveDate() {
        const v = input.value;
        if (v) todos[index].date = v;
        saveTodos();
        renderTodos(filter.value, searchInput.value);
      }

      input.addEventListener('blur', saveDate);
      input.addEventListener('keydown', ev => { if (ev.key === 'Enter') input.blur(); });
    }
  });

  renderTodos();
});
