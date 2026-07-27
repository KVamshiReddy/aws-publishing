// Task routes — CRUD endpoints for /api/tasks
// Note: specific sub-resource routes (e.g. PUT /:id/assign) must be registered before generic /:id routes
const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { generateId, timestamp } = require('../utils/helpers');

const VALID_STATUSES = ['todo', 'in-progress', 'done'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];

router.post('/', (req, res) => {
  const { title, description, status, priority, assignee, tags } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  if (status && !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  if (priority && !VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `Invalid priority. Must be one of: ${VALID_PRIORITIES.join(', ')}` });
  }

  const task = {
    id: generateId('t'),
    title,
    description: description || '',
    status: status || 'todo',
    priority: priority || 'medium',
    assignee: assignee || null,
    tags: tags || [],
    createdAt: timestamp(),
    updatedAt: timestamp(),
  };

  store.createTask(task);
  res.status(201).json(task);
});

router.get('/', (req, res) => {
  let tasks = store.getAllTasks().map(({ comments, ...rest }) => rest);

  if (req.query.status) {
    tasks = tasks.filter(t => t.status === req.query.status);
  }

  if (req.query.search) {
    const q = req.query.search.toLowerCase();
    tasks = tasks.filter(t =>
      t.title.toLowerCase().includes(q) ||
      (t.description || '').toLowerCase().includes(q)
    );
  }

  res.json(tasks);
});

router.post('/:id/comments', (req, res) => {
  const task = store.getTaskById(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const { text, author } = req.body;
  if (!text) return res.status(400).json({ error: 'text is required' });
  if (!author) return res.status(400).json({ error: 'author is required' });

  const user = store.getUserById(author);
  if (!user) return res.status(400).json({ error: 'User not found' });

  const comment = {
    id: generateId('c'),
    text,
    author,
    timestamp: timestamp(),
  };

  store.addComment(req.params.id, comment);
  res.status(201).json(comment);
});

router.get('/:id/comments', (req, res) => {
  const comments = store.getComments(req.params.id);
  if (comments === null) return res.status(404).json({ error: 'Task not found' });
  res.json(comments);
});

router.put('/:id/assign', (req, res) => {
  const task = store.getTaskById(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const user = store.getUserById(req.body.userId);
  if (!user) {
    return res.status(400).json({ error: 'User not found' });
  }

  const updated = store.updateTask(req.params.id, { assignedTo: req.body.userId });
  res.json(updated);
});

router.get('/:id', (req, res) => {
  const task = store.getTaskById(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  const { comments, ...rest } = task;
  res.json(rest);
});

router.put('/:id', (req, res) => {
  const existing = store.getTaskById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }

  // Strip read-only fields so callers can't overwrite identity, creation time, or comments.
  const { id, createdAt, comments, ...changes } = req.body;

  if (changes.status && !VALID_STATUSES.includes(changes.status)) {
    return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  if (changes.priority && !VALID_PRIORITIES.includes(changes.priority)) {
    return res.status(400).json({ error: `Invalid priority. Must be one of: ${VALID_PRIORITIES.join(', ')}` });
  }

  changes.updatedAt = timestamp();

  const updated = store.updateTask(req.params.id, changes);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const deleted = store.deleteTask(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.status(204).send();
});

module.exports = router;
