const request = require('supertest');
const app = require('../app');
const store = require('../data/store');

jest.mock('../data/store');

const API_KEY = 'taskflow-dev-key';

const TASK = { id: 't-001', title: 'Demo task', assignedTo: null, updatedAt: '2025-01-01T00:00:00Z' };
const USER = { id: 'u-001', name: 'Alice Chen' };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('PUT /api/tasks/:id/assign', () => {
  test('sets assignedTo and returns the updated task', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });
    store.getUserById.mockReturnValue(USER);
    store.updateTask.mockImplementation((id, changes) => ({ ...TASK, ...changes }));

    const res = await request(app)
      .put('/api/tasks/t-001/assign')
      .set('x-api-key', API_KEY)
      .send({ userId: 'u-001' });

    expect(res.status).toBe(200);
    expect(res.body.assignedTo).toBe('u-001');
    expect(store.updateTask).toHaveBeenCalledWith('t-001', expect.objectContaining({ assignedTo: 'u-001' }));
  });

  test('returns 404 when the task does not exist', async () => {
    store.getTaskById.mockReturnValue(null);

    const res = await request(app)
      .put('/api/tasks/no-such-task/assign')
      .set('x-api-key', API_KEY)
      .send({ userId: 'u-001' });

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/task not found/i);
  });

  test('returns 400 when the user does not exist', async () => {
    store.getTaskById.mockReturnValue({ ...TASK });
    store.getUserById.mockReturnValue(null);

    const res = await request(app)
      .put('/api/tasks/t-001/assign')
      .set('x-api-key', API_KEY)
      .send({ userId: 'u-999' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/user not found/i);
  });
});
