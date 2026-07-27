// User routes — CRUD endpoints for /api/users
const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { generateId } = require('../utils/helpers');

router.get('/', (req, res) => {
  const users = store.getAllUsers();
  res.json(users);
});

router.get('/:id', (req, res) => {
  const user = store.getUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

router.post('/', (req, res) => {
  const { name, email, role } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  const user = {
    id: generateId('u'),
    name,
    email,
    role: role || 'developer',
    createdAt: new Date().toISOString(),
  };

  store.createUser(user);
  res.status(201).json(user);
});

module.exports = router;
