'use strict';

const request = require('supertest');
const app = require('../src/index');
const taskStore = require('../src/store/taskStore');

beforeEach(() => {
  taskStore.clear();
});

describe('Tasks API', () => {
  describe('POST /tasks', () => {
    it('creates a new task with valid data', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'Write tests', description: 'Cover CRUD routes' });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        title: 'Write tests',
        description: 'Cover CRUD routes',
        status: 'todo',
      });
      expect(res.body.id).toBeDefined();
      expect(res.body.createdAt).toBeDefined();
      expect(res.body.updatedAt).toBeDefined();
    });

    it('creates a task with an explicit status', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'In progress task', status: 'in-progress' });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('in-progress');
    });

    it('returns 400 when title is missing', async () => {
      const res = await request(app).post('/tasks').send({ description: 'No title' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
      expect(res.body.details.length).toBeGreaterThan(0);
    });

    it('returns 400 when title exceeds 100 characters', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'a'.repeat(101) });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });

    it('returns 400 when description exceeds 500 characters', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'Task', description: 'a'.repeat(501) });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });

    it('returns 400 when status is not a valid enum value', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'Task', status: 'archived' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });
  });

  describe('GET /tasks', () => {
    it('returns an empty array when there are no tasks', async () => {
      const res = await request(app).get('/tasks');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('returns all created tasks', async () => {
      await request(app).post('/tasks').send({ title: 'Task 1' });
      await request(app).post('/tasks').send({ title: 'Task 2' });

      const res = await request(app).get('/tasks');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });
  });

  describe('GET /tasks/:id', () => {
    it('returns a task by id', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Find me' });

      const res = await request(app).get(`/tasks/${created.body.id}`);
      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Find me');
    });

    it('returns 404 for a non-existent task', async () => {
      const res = await request(app).get('/tasks/non-existent-id');
      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/not found/i);
    });
  });

  describe('PUT /tasks/:id', () => {
    it('updates an existing task', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Old title' });

      const res = await request(app)
        .put(`/tasks/${created.body.id}`)
        .send({ title: 'New title', status: 'done' });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('New title');
      expect(res.body.status).toBe('done');
    });

    it('returns 404 when updating a non-existent task', async () => {
      const res = await request(app).put('/tasks/non-existent-id').send({ title: 'X' });
      expect(res.status).toBe(404);
    });

    it('returns 400 when body has no valid fields', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Task' });

      const res = await request(app).put(`/tasks/${created.body.id}`).send({});
      expect(res.status).toBe(400);
    });

    it('returns 400 when status is not a valid enum value', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Task' });

      const res = await request(app)
        .put(`/tasks/${created.body.id}`)
        .send({ status: 'archived' });

      expect(res.status).toBe(400);
    });
  });

  describe('PATCH /tasks/:id/status', () => {
    it('updates only the status field', async () => {
      const created = await request(app)
        .post('/tasks')
        .send({ title: 'Task', description: 'Keep me' });

      const res = await request(app)
        .patch(`/tasks/${created.body.id}/status`)
        .send({ status: 'in-progress' });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('in-progress');
      expect(res.body.title).toBe('Task');
      expect(res.body.description).toBe('Keep me');
    });

    it('returns 404 when updating status of a non-existent task', async () => {
      const res = await request(app).patch('/tasks/non-existent-id/status').send({ status: 'done' });
      expect(res.status).toBe(404);
    });

    it('returns 400 when status is missing', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Task' });

      const res = await request(app).patch(`/tasks/${created.body.id}/status`).send({});
      expect(res.status).toBe(400);
    });

    it('returns 400 when status is not a valid enum value', async () => {
      const created = await request(app).post('/tasks').send({ title: 'Task' });

      const res = await request(app)
        .patch(`/tasks/${created.body.id}/status`)
        .send({ status: 'archived' });

      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('deletes an existing task', async () => {
      const created = await request(app).post('/tasks').send({ title: 'To delete' });

      const res = await request(app).delete(`/tasks/${created.body.id}`);
      expect(res.status).toBe(204);

      const getRes = await request(app).get(`/tasks/${created.body.id}`);
      expect(getRes.status).toBe(404);
    });

    it('returns 404 when deleting a non-existent task', async () => {
      const res = await request(app).delete('/tasks/non-existent-id');
      expect(res.status).toBe(404);
    });
  });
});
