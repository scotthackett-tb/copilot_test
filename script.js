/**
 * Task Manager Application
 * Manages tasks with add, delete, complete, and filter functionality
 */

// ===========================
// State Management
// ===========================
let tasks = [];
let currentFilter = 'all';
let darkMode = null; // null = system preference, true = dark, false = light

// ===========================
// DOM Elements
// ===========================
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const activeCountEl = document.getElementById('active-count');
const completedNumberEl = document.getElementById('completed-number');
const pluralEl = document.getElementById('plural');
const filterButtons = document.querySelectorAll('.btn-filter');
const clearCompletedBtn = document.getElementById('clear-completed');
const darkModeToggle = document.getElementById('dark-mode-toggle');

// ===========================
// Initialize App
// ===========================
document.addEventListener('DOMContentLoaded', () => {
    loadDarkModePreference();
    loadTasksFromStorage();
    renderTasks();
    attachEventListeners();
});

// ===========================
// Event Listeners
// ===========================
function attachEventListeners() {
    // Form submission
    taskForm.addEventListener('submit', handleAddTask);

    // Filter buttons
    filterButtons.forEach(button => {
        button.addEventListener('click', handleFilterChange);
    });

    // Clear completed button
    clearCompletedBtn.addEventListener('click', handleClearCompleted);

    // Dark mode toggle
    darkModeToggle.addEventListener('click', toggleDarkMode);

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

// ===========================
// Task Management Functions
// ===========================

/**
 * Add a new task
 */
function handleAddTask(e) {
    e.preventDefault();

    let taskText = taskInput.value.trim();

    // Input validation: prevent empty tasks
    if (!taskText) {
        taskInput.value = '';
        taskInput.focus();
        announceToScreenReader('Task cannot be empty');
        return;
    }

    const newTask = {
        id: generateId(),
        text: taskText,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);
    saveTasksToStorage();
    renderTasks();

    // Reset form
    taskInput.value = '';
    taskInput.focus();

    // Announce to screen readers
    announceToScreenReader(`Task added: ${taskText}`);
}

/**
 * Toggle task completion status
 */
function toggleTaskComplete(taskId) {
    const task = tasks.find(t => t.id === taskId);
    
    if (task) {
        task.completed = !task.completed;
        saveTasksToStorage();
        renderTasks();

        const status = task.completed ? 'completed' : 'marked as active';
        announceToScreenReader(`Task ${status}: ${task.text}`);
    }
}

/**
 * Delete a task
 */
function deleteTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    const taskElement = document.querySelector(`[data-task-id="${taskId}"]`);
    
    if (taskElement) {
        // Add delete animation
        taskElement.classList.add('deleting');
        
        // Wait for animation to complete
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== taskId);
            saveTasksToStorage();
            renderTasks();

            if (task) {
                announceToScreenReader(`Task deleted: ${task.text}`);
            }
        }, 300);
    }
}

/**
 * Clear all completed tasks
 */
function handleClearCompleted() {
    const completedCount = tasks.filter(t => t.completed).length;
    
    if (completedCount === 0) {
        return;
    }

    if (confirm(`Are you sure you want to delete ${completedCount} completed task${completedCount > 1 ? 's' : ''}?`)) {
        tasks = tasks.filter(t => !t.completed);
        saveTasksToStorage();
        renderTasks();
        announceToScreenReader(`${completedCount} completed task${completedCount > 1 ? 's' : ''} deleted`);
    }
}

/**
 * Handle filter change
 */
function handleFilterChange(e) {
    const filter = e.target.dataset.filter;
    currentFilter = filter;

    // Update active button
    filterButtons.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');

    renderTasks();
    announceToScreenReader(`Showing ${filter} tasks`);
}

// ===========================
// Rendering Functions
// ===========================

/**
 * Render all tasks based on current filter
 */
function renderTasks() {
    const filteredTasks = getFilteredTasks();
    
    // Clear task list
    taskList.innerHTML = '';

    // Show/hide empty state
    if (tasks.length === 0) {
        emptyState.classList.remove('hidden');
        taskList.classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
        taskList.classList.remove('hidden');

        // Render each task
        filteredTasks.forEach(task => {
            const taskElement = createTaskElement(task);
            taskList.appendChild(taskElement);
        });
    }

    // Update statistics
    updateStatistics();
}

/**
 * Create a task element
 */
function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.setAttribute('data-task-id', task.id);
    li.setAttribute('role', 'listitem');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark task as ${task.completed ? 'incomplete' : 'complete'}`);
    checkbox.addEventListener('change', () => toggleTaskComplete(task.id));

    const taskContent = document.createElement('div');
    taskContent.className = 'task-content';

    const taskText = document.createElement('span');
    taskText.className = 'task-text';
    taskText.textContent = task.text;

    const taskTimestamp = document.createElement('span');
    taskTimestamp.className = 'task-timestamp';
    taskTimestamp.textContent = formatDate(task.createdAt);
    taskTimestamp.setAttribute('aria-label', `Created ${formatDateLong(task.createdAt)}`);

    taskContent.appendChild(taskText);
    taskContent.appendChild(taskTimestamp);

    const taskActions = document.createElement('div');
    taskActions.className = 'task-actions';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-icon btn-delete';
    deleteBtn.innerHTML = '🗑️';
    deleteBtn.setAttribute('aria-label', `Delete task: ${task.text}`);
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    taskActions.appendChild(deleteBtn);

    li.appendChild(checkbox);
    li.appendChild(taskContent);
    li.appendChild(taskActions);

    return li;
}

/**
 * Get filtered tasks based on current filter
 */
function getFilteredTasks() {
    switch (currentFilter) {
        case 'active':
            return tasks.filter(t => !t.completed);
        case 'completed':
            return tasks.filter(t => t.completed);
        default:
            return tasks;
    }
}

/**
 * Update task statistics
 */
function updateStatistics() {
    const activeCount = tasks.filter(t => !t.completed).length;
    const completedCount = tasks.filter(t => t.completed).length;

    activeCountEl.textContent = activeCount;
    completedNumberEl.textContent = completedCount;
    pluralEl.textContent = activeCount === 1 ? '' : 's';

    // Update clear completed button visibility
    if (completedCount > 0) {
        clearCompletedBtn.style.display = 'inline-flex';
    } else {
        clearCompletedBtn.style.display = 'none';
    }
}

// ===========================
// Dark Mode Functions
// ===========================

/**
 * Toggle dark mode
 */
function toggleDarkMode() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    let newTheme;

    if (currentTheme === 'dark') {
        newTheme = 'light';
        darkMode = false;
    } else if (currentTheme === 'light') {
        // Go back to system preference
        newTheme = null;
        darkMode = null;
    } else {
        // No theme set, enable dark mode
        newTheme = 'dark';
        darkMode = true;
    }

    applyDarkMode(newTheme);
    saveDarkModePreference(newTheme);

    const themeLabel = newTheme === 'dark' ? 'dark mode' : newTheme === 'light' ? 'light mode' : 'system theme';
    announceToScreenReader(`Switched to ${themeLabel}`);
}

/**
 * Apply dark mode to the document
 */
function applyDarkMode(theme) {
    if (theme === null) {
        document.documentElement.removeAttribute('data-theme');
    } else {
        document.documentElement.setAttribute('data-theme', theme);
    }
}

/**
 * Save dark mode preference to localStorage
 */
function saveDarkModePreference(theme) {
    try {
        if (theme === null) {
            localStorage.removeItem('taskManagerTheme');
        } else {
            localStorage.setItem('taskManagerTheme', theme);
        }
    } catch (error) {
        console.error('Error saving theme preference:', error);
    }
}

/**
 * Load dark mode preference from localStorage
 */
function loadDarkModePreference() {
    try {
        const savedTheme = localStorage.getItem('taskManagerTheme');
        if (savedTheme === 'dark' || savedTheme === 'light') {
            darkMode = savedTheme === 'dark';
            applyDarkMode(savedTheme);
        }
    } catch (error) {
        console.error('Error loading theme preference:', error);
    }
}

// ===========================
// Storage Functions
// ===========================

/**
 * Save tasks to localStorage
 */
function saveTasksToStorage() {
    try {
        localStorage.setItem('taskManagerTasks', JSON.stringify(tasks));
    } catch (error) {
        console.error('Error saving tasks to localStorage:', error);
    }
}

/**
 * Load tasks from localStorage
 */
function loadTasksFromStorage() {
    try {
        const storedTasks = localStorage.getItem('taskManagerTasks');
        if (storedTasks) {
            tasks = JSON.parse(storedTasks);
        }
    } catch (error) {
        console.error('Error loading tasks from localStorage:', error);
        tasks = [];
    }
}

// ===========================
// Utility Functions
// ===========================

/**
 * Generate unique ID for tasks
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

/**
 * Format date for display (short format)
 */
function formatDate(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {
        return 'Just now';
    } else if (diffMins < 60) {
        return `${diffMins}m ago`;
    } else if (diffHours < 24) {
        return `${diffHours}h ago`;
    } else if (diffDays < 7) {
        return `${diffDays}d ago`;
    } else {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
}

/**
 * Format date for accessibility (long format)
 */
function formatDateLong(isoString) {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Announce message to screen readers
 */
function announceToScreenReader(message) {
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.className = 'visually-hidden';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    setTimeout(() => {
        document.body.removeChild(announcement);
    }, 1000);
}

/**
 * Handle keyboard shortcuts
 */
function handleKeyboardShortcuts(e) {
    // Focus on input field when pressing '/' key
    if (e.key === '/' && document.activeElement !== taskInput) {
        e.preventDefault();
        taskInput.focus();
    }

    // Clear input with Escape key
    if (e.key === 'Escape' && document.activeElement === taskInput) {
        taskInput.value = '';
        taskInput.blur();
    }
}

// ===========================
// Export for testing (optional)
// ===========================
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        tasks,
        addTask: handleAddTask,
        deleteTask,
        toggleTaskComplete,
        getFilteredTasks
    };
}
