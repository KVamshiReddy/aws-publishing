const { v4: uuidv4 } = require('uuid');

function generateId(prefix) {
  return prefix + '-' + uuidv4().split('-')[0];
}

function timestamp() {
  return new Date().toISOString();
}

module.exports = { generateId, timestamp };
