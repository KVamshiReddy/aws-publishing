function logger(req, res, next) {
  const start = Date.now();
  // Log after 'finish' so the status code is already set on the response.
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });
  next();
}

module.exports = logger;
