const { v4: uuidv4 } = require('uuid');

// Returns a short prefixed ID like "t-3f2a1b4c". Uses only the first UUID
// segment (8 hex chars) — collision probability is acceptable at this scale.
function generateId(prefix) {
  return prefix + '-' + uuidv4().split('-')[0];
}

function timestamp() {
  return new Date().toISOString();
}

module.exports = { generateId, timestamp };
