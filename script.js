const loginScreen = document.getElementById('login-screen');
const mainApp = document.getElementById('main-app');
const userGreeting = document.getElementById('user-greeting');
const themeBtn = document.getElementById('theme-btn');
const logoutBtn = document.getElementById('logout-btn');
const authForm = document.getElementById('auth-form');
const tabLogin = document.getElementById('tab-login');
const tabSignup = document.getElementById('tab-signup');
const authName = document.getElementById('auth-name');
const authEmail = document.getElementById('auth-email');
const authPassword = document.getElementById('auth-password');
const authSubmitBtn = document.getElementById('auth-submit');
const authError = document.getElementById('auth-error');

const todoContainer = document.querySelector('.todo .task-container');
const progressContainer = document.querySelector('.progress .task-container');
const doneContainer = document.querySelector('.done .task-container');

const addBtn = document.querySelector('.new-task');
const modal = document.getElementById('add-task-modal');
const bg = modal.querySelector('.bg');
const addTaskBtn = document.querySelector('.add-task-btn');

const historyBtn = document.getElementById('history-btn');
const historyModal = document.getElementById('history-modal');
const historyBg = document.getElementById('history-bg');
const closeHistoryBtn = document.getElementById('close-history-btn');
const historyContainer = document.getElementById('history-container');

const searchBar = document.getElementById('search-bar'); 
const progressText = document.getElementById('progress-text');
const progressFill = document.getElementById('progress-fill');
const taskStats = document.getElementById('task-stats');

let usersDB = JSON.parse(localStorage.getItem("kanban_users")) || {};
let currentUserEmail = null; 
let isLoginMode = true; 
let draggedTaskIndex = null; 

const themes = ['dark', 'light', 'ocean', 'forest', 'monochrome'];
let savedTheme = localStorage.getItem('theme') || 'dark';
let currentThemeIndex = themes.includes(savedTheme) ? themes.indexOf(savedTheme) : 0;
document.documentElement.setAttribute('data-theme', themes[currentThemeIndex]);

themeBtn.addEventListener('click', () => {
    currentThemeIndex = (currentThemeIndex + 1) % themes.length;
    document.documentElement.setAttribute('data-theme', themes[currentThemeIndex]);
    localStorage.setItem('theme', themes[currentThemeIndex]);
});

function switchAuthMode(loginMode) {
    isLoginMode = loginMode;
    authError.style.display = 'none';
    authForm.reset();
    if (isLoginMode) {
        tabLogin.classList.add('active'); tabSignup.classList.remove('active');
        authName.style.display = 'none'; authName.removeAttribute('required');
        authSubmitBtn.innerText = 'Login';
    } else {
        tabSignup.classList.add('active'); tabLogin.classList.remove('active');
        authName.style.display = 'block'; authName.setAttribute('required', 'true');
        authSubmitBtn.innerText = 'Create Account';
    }
}
tabLogin.addEventListener('click', () => switchAuthMode(true));
tabSignup.addEventListener('click', () => switchAuthMode(false));

function showError(msg) { authError.innerText = msg; authError.style.display = 'block'; }

authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = authEmail.value.trim().toLowerCase();
    const password = authPassword.value;
    const name = authName.value.trim();

    if (isLoginMode) {
        if (!usersDB[email]) return showError("Email not found. Please sign up.");
        if (usersDB[email].password !== password) return showError("Incorrect password.");
        loginUser(email);
    } else {
        if (usersDB[email]) return showError("Email already exists. Please log in.");
        usersDB[email] = { name: name, password: password, tasks: [] };
        saveDB(); loginUser(email);
    }
});

function loginUser(email) {
    currentUserEmail = email;
    loginScreen.classList.remove('active'); mainApp.classList.remove('hidden');
    userGreeting.innerText = `${usersDB[email].name}'s Board`;
    authForm.reset(); renderTasks(); setRandomQuote();
}
logoutBtn.addEventListener('click', () => { location.reload(); });

function saveDB() { localStorage.setItem("kanban_users", JSON.stringify(usersDB)); }
function getUserTasks() { return usersDB[currentUserEmail].tasks; }
function getFormattedTime() { return new Date().toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }

searchBar.addEventListener('input', renderTasks);

function renderTasks() {
    todoContainer.innerHTML = ''; progressContainer.innerHTML = ''; doneContainer.innerHTML = '';
    const tasksData = getUserTasks();
    const searchTerm = searchBar.value.toLowerCase().trim(); 
    const today = new Date().toISOString().split('T')[0]; 

    tasksData.forEach((task, index) => {
        if (task.deleted) return; 

        if (searchTerm) {
            const tagStr = task.tag ? task.tag.toLowerCase() : "";
            if (!task.title.toLowerCase().includes(searchTerm) && 
                !task.description.toLowerCase().includes(searchTerm) &&
                !tagStr.includes(searchTerm)) {
                return; 
            }
        }

        const div = document.createElement('div');
        div.classList.add('task');
        if (task.important) div.classList.add("important");

        div.setAttribute('draggable', 'true');
        div.addEventListener('dragstart', () => { draggedTaskIndex = index; div.classList.add('dragging'); });
        div.addEventListener('dragend', () => { draggedTaskIndex = null; div.classList.remove('dragging'); });
        
        let tagHTML = task.tag ? `<span class="task-tag-badge">${task.tag}</span>` : '';
        let dueDateHTML = '';
        if (task.dueDate) {
            let isOverdue = task.dueDate < today && task.status !== 'done';
            dueDateHTML = `<div class="due-date-badge ${isOverdue ? 'overdue' : ''}">📅 ${task.dueDate} ${isOverdue ? '(!)' : ''}</div>`;
        }

        let topBadgesHTML = (tagHTML || dueDateHTML) ? `<div class="task-top-badges">${tagHTML}${dueDateHTML}</div>` : '';

        let subtasksHTML = '';
        if (task.subtasks && task.subtasks.length > 0) {
            subtasksHTML = `<div class="subtasks-list">`;
            task.subtasks.forEach((sub, sIndex) => {
                subtasksHTML += `
                <div class="subtask-item ${sub.done ? 'completed' : ''}">
                    <input type="checkbox" ${sub.done ? 'checked' : ''} onclick="toggleSubtask(${index}, ${sIndex})">
                    <span>${sub.title}</span>
                </div>`;
            });
            subtasksHTML += `</div>`;
        }

        let datesHTML = `<div class="task-dates">
            <span>⏱️ ${task.addedAt.split(',')[0]}</span>
            ${task.startedAt ? `<span>• ⏳ ${task.startedAt.split(',')[0]}</span>` : ''}
            ${task.finishedAt ? `<span>• ✅ ${task.finishedAt.split(',')[0]}</span>` : ''}
        </div>`;

        let buttonsHTML = '<div class="task-actions">';
        let starColor = task.important ? '#eab308' : 'rgba(150,150,150,0.2)';
        let starText = task.important ? '⭐' : '☆';
        buttonsHTML += `<button onclick="toggleImportant(${index})" style="background-color: ${starColor}; flex: 0.3;">${starText}</button>`;
        
        if (task.status === "todo") {
            buttonsHTML += `<button class="btn-start" onclick="updateTaskStatus(${index}, 'progress')">Start</button>`;
        } else if (task.status === "progress") {
            buttonsHTML += `<button class="btn-pause" onclick="updateTaskStatus(${index}, 'todo')">Pause</button>`;
            buttonsHTML += `<button class="btn-finish" onclick="updateTaskStatus(${index}, 'done')">Finish</button>`;
        }
        buttonsHTML += `<button class="btn-delete" onclick="deleteTask(${index})">🗑️</button></div>`;

        div.innerHTML = `
            ${topBadgesHTML}
            <h2>${task.title}</h2>
            <p>${task.description}</p>
            ${subtasksHTML}
            ${datesHTML}
            ${buttonsHTML}
        `;

        if (task.status === "todo") todoContainer.appendChild(div);
        if (task.status === "progress") progressContainer.appendChild(div);
        if (task.status === "done") doneContainer.appendChild(div);
    });
    
    updateCounts();
    updateProgress(); 
}

function updateCounts() {
    const tasksData = getUserTasks();
    const columns = [ { el: document.getElementById('todo-col'), status: 'todo' }, { el: document.getElementById('progress-col'), status: 'progress' }, { el: document.getElementById('done-col'), status: 'done' } ];
    columns.forEach((col) => {
        const count = col.el.querySelector('.top h3');
        count.innerText = tasksData.filter(t => t.status === col.status && !t.deleted).length;
    });
}

function updateProgress() {
    const activeTasks = getUserTasks().filter(t => !t.deleted);
    const total = activeTasks.length;
    const completed = activeTasks.filter(t => t.status === 'done').length;
    
    let percentage = 0;
    if (total > 0) percentage = Math.round((completed / total) * 100);
    
    if(progressText) progressText.innerText = `${percentage}% Completed`;
    if(taskStats) taskStats.innerText = `${completed} / ${total} Done`;
    if(progressFill) progressFill.style.width = `${percentage}%`;
}

document.querySelectorAll('.task-container').forEach(container => {
    container.addEventListener('dragover', e => { e.preventDefault(); container.classList.add('hover-over'); });
    container.addEventListener('dragleave', e => { container.classList.remove('hover-over'); });
    container.addEventListener('drop', e => {
        e.preventDefault();
        container.classList.remove('hover-over');
        if (draggedTaskIndex !== null) {
            let status = 'todo';
            if(container.parentElement.classList.contains('progress')) status = 'progress';
            if(container.parentElement.classList.contains('done')) status = 'done';
            updateTaskStatus(draggedTaskIndex, status);
        }
    });
});

window.updateTaskStatus = function(index, newStatus) {
    let task = usersDB[currentUserEmail].tasks[index];
    if(task.status === newStatus) return; 
    task.status = newStatus;
    if (newStatus === 'progress' && !task.startedAt) task.startedAt = getFormattedTime(); 
    else if (newStatus === 'done') task.finishedAt = getFormattedTime(); 
    saveDB(); renderTasks();
}

window.deleteTask = function(index) {
    let task = usersDB[currentUserEmail].tasks[index];
    task.deleted = true; task.deletedAt = getFormattedTime(); 
    saveDB(); renderTasks();
}

window.toggleImportant = function(index) {
    let task = usersDB[currentUserEmail].tasks[index];
    task.important = !task.important;
    saveDB(); renderTasks();
}

window.toggleSubtask = function(taskIndex, subtaskIndex) {
    let task = usersDB[currentUserEmail].tasks[taskIndex];
    task.subtasks[subtaskIndex].done = !task.subtasks[subtaskIndex].done;
    saveDB(); renderTasks();
}

window.permanentlyDeleteTask = function(index) {
    if(confirm("Are you sure you want to permanently delete this task? This action cannot be undone.")) {
        usersDB[currentUserEmail].tasks.splice(index, 1);
        saveDB(); renderHistory(); renderTasks();   
    }
}

addBtn.addEventListener('click', () => modal.classList.add('active'));
bg.addEventListener('click', () => modal.classList.remove('active'));

addTaskBtn.addEventListener('click', () => {
    let taskTitle = document.querySelector('.task-title').value.trim();
    let taskDesc = document.querySelector('.task-description').value.trim();
    let taskTag = document.querySelector('.task-tag').value.trim(); 
    let taskDueDate = document.querySelector('.task-due-date').value; 
    let subtasksInput = document.querySelector('.task-subtasks').value.trim(); 
    
    if (!taskTitle) return alert("Please enter a task title!");

    let subtasksArr = [];
    if(subtasksInput) {
        subtasksArr = subtasksInput.split(',').map(s => ({ title: s.trim(), done: false })).filter(s => s.title !== "");
    }

    usersDB[currentUserEmail].tasks.push({ 
        title: taskTitle, 
        description: taskDesc, 
        status: "todo",
        addedAt: getFormattedTime(),
        startedAt: null,
        finishedAt: null,
        createdAt: new Date().toISOString(), 
        important: false,
        deleted: false,
        tag: taskTag,        
        dueDate: taskDueDate,
        subtasks: subtasksArr
    });
    
    saveDB(); renderTasks();

    document.querySelector('.task-title').value = "";
    document.querySelector('.task-description').value = "";
    document.querySelector('.task-tag').value = "";
    document.querySelector('.task-due-date').value = "";
    document.querySelector('.task-subtasks').value = "";
    modal.classList.remove('active');
});

function renderHistory() {
    historyContainer.innerHTML = '';
    const tasksData = getUserTasks();
    let hasHistory = false;
    tasksData.forEach((task, index) => {
        if (task.deleted) {
            hasHistory = true;
            historyContainer.innerHTML += `
                <div class="task">
                    <h2 style="font-size: 1.05rem; text-decoration: line-through;">${task.title}</h2>
                    <div class="task-dates"><span><strong>Archived:</strong> ${task.deletedAt}</span></div>
                    <div class="task-actions" style="margin-top: 10px;"><button onclick="permanentlyDeleteTask(${index})" style="background-color: transparent; border: 1px solid var(--danger); width: 100%; padding: 8px; border-radius: 6px; color: var(--danger); cursor: pointer; font-weight: bold;">🗑️ Delete Permanently</button></div>
                </div>`;
        }
    });
    if (!hasHistory) historyContainer.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No completed or deleted tasks yet.</p>';
}

if(historyBtn) { historyBtn.addEventListener('click', () => { renderHistory(); historyModal.classList.add('active'); }); }
if(historyBg) historyBg.addEventListener('click', () => historyModal.classList.remove('active'));
if(closeHistoryBtn) closeHistoryBtn.addEventListener('click', () => historyModal.classList.remove('active'));

const quotes = [ "First, solve the problem. Then, write the code.", "Building something great is like planning the perfect trip—it's all in the details.", "Make it work, make it right, make it fast." ];
function setRandomQuote() { const quoteEl = document.getElementById('motivational-quote'); if(quoteEl) quoteEl.innerText = `"${quotes[Math.floor(Math.random() * quotes.length)]}"`; }