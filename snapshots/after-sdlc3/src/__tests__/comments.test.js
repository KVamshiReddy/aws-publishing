const request = require('supertest');
const app = require('../app');
const store = require('../data/store');

jest.mock('../data/store');

const API_KEY = 'taskflow-dev-key';

const TASK = { id: 't-001', title: 'Test task', status: 'todo', priority: 'medium', assignee: null, tags: [], createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' };
const USER = { id: 'u-001', name: 'Alice Chen' };
const USER2 = { id: 'u-002', name: 'Bob Smith' };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('POST /api/tasks/:id/comments', () => {
  it('returns 201 and a comment object with id, text, author, and ISO 8601 timestamp (AC-1)', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });
    store.getUserById.mockReturnValue(USER);
    store.addComment.mockImplementation((_taskId, comment) => comment);

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'Confirmed with Rachel', author: 'u-001' });

    expect(res.status).toBe(201);
    expect(res.body.text).toBe('Confirmed with Rachel');
    expect(res.body.author).toBe('u-001');
    expect(res.body.id).toMatch(/^c-[0-9a-f]{8}$/);
    expect(typeof res.body.timestamp).toBe('string');
    expect(Number.isNaN(new Date(res.body.timestamp).getTime())).toBe(false);
  });

  it('GET returns the same comment that POST created — matching id, text, author, timestamp (AC-2)', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });
    store.getUserById.mockReturnValue(USER);

    let storedComment;
    store.addComment.mockImplementation((_taskId, comment) => {
      storedComment = comment;
      return comment;
    });

    const postRes = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'Confirmed with Rachel', author: 'u-001' });

    expect(postRes.status).toBe(201);

    store.getComments.mockReturnValue([storedComment]);

    const getRes = await request(app)
      .get('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY);

    expect(getRes.status).toBe(200);
    expect(getRes.body).toHaveLength(1);
    expect(getRes.body[0]).toEqual({
      id: postRes.body.id,
      text: postRes.body.text,
      author: postRes.body.author,
      timestamp: postRes.body.timestamp,
    });
  });

  it('returns 404 when the task does not exist (AC-3)', async () => {
    store.getTaskById.mockReturnValue(null);

    const res = await request(app)
      .post('/api/tasks/no-such-id/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'hello', author: 'u-001' });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Task not found' });
    expect(store.addComment).not.toHaveBeenCalled();
  });

  it('returns 400 when text field is absent (AC-4)', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ author: 'u-001' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'text is required' });
    expect(store.addComment).not.toHaveBeenCalled();
  });

  it('returns 400 when text is an empty string (AC-5)', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: '', author: 'u-001' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'text is required' });
    expect(store.addComment).not.toHaveBeenCalled();
  });

  it('returns 400 when text is null (AC-6)', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: null, author: 'u-001' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'text is required' });
    expect(store.addComment).not.toHaveBeenCalled();
  });

  it('returns 400 when author field is absent (AC-6b)', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'hello' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'author is required' });
    expect(store.addComment).not.toHaveBeenCalled();
  });

  it('returns 400 when author is an empty string', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'hello', author: '' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'author is required' });
    expect(store.addComment).not.toHaveBeenCalled();
  });

  it('returns 400 when author is null', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'hello', author: null });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'author is required' });
    expect(store.addComment).not.toHaveBeenCalled();
  });

  it('validates text before author — missing text takes priority over missing author (AC-6c ordering)', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'text is required' });
  });

  it('error responses do not contain stack traces or file paths (AC-6c)', async () => {
    store.getTaskById.mockReturnValue(null);

    const notFound = await request(app)
      .post('/api/tasks/no-such-id/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'hello', author: 'u-001' });

    store.getTaskById.mockReturnValue({ ...TASK });

    const badInput = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({});

    for (const res of [notFound, badInput]) {
      const body = JSON.stringify(res.body);
      expect(body).not.toMatch(/at\s+\w+.*\(.*:\d+:\d+\)/);
      expect(body).not.toMatch(/\/[\w/]+\.js/);
    }
  });

  it('returns 401 when x-api-key header is absent (AC-7)', async () => {
    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .send({ text: 'hello', author: 'u-001' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
    expect(store.addComment).not.toHaveBeenCalled();
  });

  it('returns 400 when author is not a known user ID', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });
    store.getUserById.mockReturnValue(null);

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'hello', author: 'u-999' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'User not found' });
    expect(store.addComment).not.toHaveBeenCalled();
  });

  it('ignores a timestamp field in the request body — server always sets it', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });
    store.getUserById.mockReturnValue(USER);
    store.addComment.mockImplementation((_taskId, comment) => comment);

    const res = await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'hello', author: 'u-001', timestamp: '1970-01-01T00:00:00.000Z' });

    expect(res.status).toBe(201);
    expect(res.body.timestamp).not.toBe('1970-01-01T00:00:00.000Z');
  });

  it('calls store.addComment with the task id and a well-formed comment object', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });
    store.getUserById.mockReturnValue(USER);
    store.addComment.mockImplementation((_taskId, comment) => comment);

    await request(app)
      .post('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY)
      .send({ text: 'hello', author: 'u-001' });

    expect(store.addComment).toHaveBeenCalledWith(
      't-001',
      expect.objectContaining({
        id: expect.stringMatching(/^c-[0-9a-f]{8}$/),
        text: 'hello',
        author: 'u-001',
        timestamp: expect.any(String),
      })
    );
  });
});

describe('GET /api/tasks/:id/comments', () => {
  it('returns 200 and an empty array when the task has no comments (AC-8)', async () => {
    store.getComments.mockReturnValue([]);

    const res = await request(app)
      .get('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns 200 and two comments with all fields, earliest at index 0 (AC-9)', async () => {
    const earlier = { id: 'c-aaaaaaaa', text: 'first comment', author: 'u-001', timestamp: '2025-01-01T10:00:00.000Z' };
    const later   = { id: 'c-bbbbbbbb', text: 'second comment', author: 'u-002', timestamp: '2025-01-01T11:00:00.000Z' };
    store.getComments.mockReturnValue([earlier, later]);

    const res = await request(app)
      .get('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toEqual(earlier);
    expect(res.body[1]).toEqual(later);
  });

  it('each comment in the response contains id, text, author, and timestamp (AC-9 shape)', async () => {
    const comment = { id: 'c-aaaaaaaa', text: 'a comment', author: 'u-001', timestamp: '2025-01-01T10:00:00.000Z' };
    store.getComments.mockReturnValue([comment]);

    const res = await request(app)
      .get('/api/tasks/t-001/comments')
      .set('x-api-key', API_KEY);

    expect(res.status).toBe(200);
    expect(res.body[0]).toHaveProperty('id');
    expect(res.body[0]).toHaveProperty('text');
    expect(res.body[0]).toHaveProperty('author');
    expect(res.body[0]).toHaveProperty('timestamp');
  });

  it('returns 404 when the task does not exist (AC-10)', async () => {
    store.getComments.mockReturnValue(null);

    const res = await request(app)
      .get('/api/tasks/no-such-id/comments')
      .set('x-api-key', API_KEY);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Task not found' });
  });

  it('returns 401 when x-api-key header is absent', async () => {
    const res = await request(app)
      .get('/api/tasks/t-001/comments');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });
});
