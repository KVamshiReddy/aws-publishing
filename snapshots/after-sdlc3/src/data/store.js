// Flat-file persistence layer. Reads and writes JSON files in src/data/ on
// every call — fine for dev/small teams, but swap for a real DB under load.
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname);

function readJSON(filename) {
  const filePath = path.join(DATA_DIR, filename);
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

function writeJSON(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
}

function getAllTasks() {
  return readJSON('tasks.json');
}

function getTaskById(id) {
  const tasks = getAllTasks();
  return tasks.find(t => t.id === id) || null;
}

function createTask(task) {
  const tasks = getAllTasks();
  tasks.push(task);
  writeJSON('tasks.json', tasks);
  return task;
}

function updateTask(id, updates) {
  const tasks = getAllTasks();
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return null;
  // updatedAt is always overwritten here; callers should not set it themselves.
  tasks[idx] = { ...tasks[idx], ...updates, updatedAt: new Date().toISOString() };
  writeJSON('tasks.json', tasks);
  return tasks[idx];
}

function deleteTask(id) {
  const tasks = getAllTasks();
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return false;
  tasks.splice(idx, 1);
  writeJSON('tasks.json', tasks);
  return true;
}

function getAllUsers() {
  return readJSON('users.json');
}

function getUserById(id) {
  const users = getAllUsers();
  return users.find(u => u.id === id) || null;
}

function createUser(user) {
  const users = getAllUsers();
  users.push(user);
  writeJSON('users.json', users);
  return user;
}

// Does not delegate to updateTask() — updateTask always bumps updatedAt, which would be
// a misleading side-effect of posting a comment (a comment is not a task mutation).
function addComment(taskId, comment) {
  const tasks = getAllTasks();
  const idx = tasks.findIndex(t => t.id === taskId);
  if (idx === -1) return null;
  const comments = tasks[idx].comments || [];
  tasks[idx] = { ...tasks[idx], comments: [...comments, comment] };
  writeJSON('tasks.json', tasks);
  return comment;
}

function getComments(taskId) {
  const task = getTaskById(taskId);
  if (!task) return null;
  const comments = task.comments || [];
  return [...comments].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getAllUsers,
  getUserById,
  createUser,
  addComment,
  getComments,
};
