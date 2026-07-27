// Hardcoded dev key — replace with an env var before deploying to production.
const API_KEY = 'taskflow-dev-key';

function auth(req, res, next) {
  // Health check is intentionally unauthenticated so load balancers can probe it.
  if (req.path === '/api/health') return next();

  const key = req.headers['x-api-key'];
  if (!key || key !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

module.exports = auth;
