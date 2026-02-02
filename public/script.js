const API_URL = 'http://localhost:3000/api';

// State
let currentUser = null;
let currentDate = new Date();
let selectedDate = new Date(); // Date to show todos for

// DOM Elements
const authView = document.getElementById('auth-view');
const appView = document.getElementById('app-view');
const authForm = document.getElementById('auth-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const authTabs = document.querySelectorAll('.tab-btn');
const authMessage = document.getElementById('auth-message');
const logoutBtn = document.getElementById('logout-btn');
const displayUsername = document.getElementById('display-username');

// Calendar Elements
const calendarGrid = document.getElementById('calendar-grid');
const currentMonthYear = document.getElementById('current-month-year');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');

// Todo Elements
const todoList = document.getElementById('todo-list');
const newTodoInput = document.getElementById('new-todo');
const addTodoBtn = document.getElementById('add-todo-btn');
const selectedDateDisplay = document.getElementById('selected-date-display');
const taskCount = document.getElementById('task-count');

let isLoginMode = true;

// --- Authentication Logic ---

authTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        authTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        isLoginMode = tab.dataset.tab === 'login';
        authForm.querySelector('button').innerHTML = isLoginMode ? 'Login <i class="fas fa-arrow-right"></i>' : 'Sign Up <i class="fas fa-arrow-right"></i>';
        authMessage.textContent = '';
    });
});

authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = usernameInput.value;
    const password = passwordInput.value;

    const endpoint = isLoginMode ? '/login' : '/signup';

    try {
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();

        if (data.success) {
            if (isLoginMode) {
                login(username);
            } else {
                authMessage.style.color = '#10b981';
                authMessage.textContent = 'Signup successful! Please login.';
                // Swith to login tab
                authTabs[0].click();
            }
        } else {
            authMessage.style.color = '#ef4444';
            authMessage.textContent = data.error || 'Something went wrong';
        }
    } catch (err) {
        console.error(err);
        authMessage.textContent = 'Server error';
    }
});

function login(username) {
    currentUser = username;
    displayUsername.textContent = username;
    authView.classList.remove('active');
    setTimeout(() => {
        authView.style.display = 'none';
        appView.style.display = 'flex';
        appView.classList.add('active'); // Trigger animation
    }, 500); // Wait for fade out if we added one, but here we just swap class logic slightly different in CSS
    // Simple view swap for now
    authView.style.display = 'none';
    appView.style.display = 'flex';
    requestAnimationFrame(() => appView.classList.add('active'));

    renderCalendar();
    fetchTodos();
}

logoutBtn.addEventListener('click', () => {
    currentUser = null;
    appView.classList.remove('active');
    appView.style.display = 'none';
    authView.style.display = 'flex';
    setTimeout(() => authView.classList.add('active'), 10);
    usernameInput.value = '';
    passwordInput.value = '';
});

// --- Calendar Logic ---

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    currentMonthYear.textContent = new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    calendarGrid.innerHTML = '';

    // Day Headers
    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    days.forEach(d => {
        const el = document.createElement('div');
        el.className = 'calendar-day-header';
        el.textContent = d;
        calendarGrid.appendChild(el);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Empty slots
    for (let i = 0; i < firstDay; i++) {
        calendarGrid.appendChild(document.createElement('div'));
    }

    // Days
    for (let i = 1; i <= daysInMonth; i++) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day';
        dayEl.textContent = i;

        // Check if selected
        if (selectedDate.getDate() === i && selectedDate.getMonth() === month && selectedDate.getFullYear() === year) {
            dayEl.classList.add('active');
        }

        dayEl.addEventListener('click', () => {
            selectedDate = new Date(year, month, i);
            renderCalendar(); // Re-render to update active state
            fetchTodos();
        });

        calendarGrid.appendChild(dayEl);
    }

    updateDateHeader();
}

function updateDateHeader() {
    selectedDateDisplay.textContent = selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}

prevMonthBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
});

nextMonthBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
});

// --- Todo Logic ---

async function fetchTodos() {
    if (!currentUser) return;
    const dateStr = formatDate(selectedDate);

    try {
        const res = await fetch(`${API_URL}/todos?username=${currentUser}&date=${dateStr}`);
        const data = await res.json();
        renderTodos(data.todos || []);
    } catch (err) {
        console.error(err);
    }
}

function renderTodos(todos) {
    todoList.innerHTML = '';
    taskCount.textContent = `${todos.length} Tasks`;

    if (todos.length === 0) {
        todoList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <p>No tasks for this day.</p>
            </div>
        `;
        return;
    }

    todos.forEach(todo => {
        const item = document.createElement('div');
        item.className = `todo-item ${todo.completed ? 'completed' : ''}`;
        item.innerHTML = `
            <div class="custom-checkbox"></div>
            <span class="todo-text">${todo.text}</span>
        `;
        // In a real app we'd add click handlers to toggle complete
        item.querySelector('.custom-checkbox').addEventListener('click', () => {
            item.classList.toggle('completed');
            // Here we should send update to server, skipping for this simple demo step
        });
        todoList.appendChild(item);
    });
}

addTodoBtn.addEventListener('click', addTodo);
newTodoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTodo();
});

async function addTodo() {
    const text = newTodoInput.value.trim();
    if (!text) return;

    const dateStr = formatDate(selectedDate);

    try {
        const res = await fetch(`${API_URL}/todos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: currentUser,
                date: dateStr,
                todo: text
            })
        });
        const data = await res.json();

        if (data.success) {
            newTodoInput.value = '';
            fetchTodos(); // Refresh list
        }
    } catch (err) {
        console.error(err);
    }
}

function formatDate(date) {
    return date.toISOString().split('T')[0];
}

// Init
renderCalendar();
