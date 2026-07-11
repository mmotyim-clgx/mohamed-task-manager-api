'use strict';

const request = require('supertest');
const app = require('../../index');
const taskStore = require('../../store/taskStore');

describe('GET /tasks', () => {
  beforeEach(() => {
    taskStore.clear();
  });

  it('should return an empty array when no tasks exist', async () => {
    const response = await request(app).get('/tasks');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('should return all tasks as a JSON array', async () => {
    taskStore.create({ title: 'Task 1', description: 'First task' });
    taskStore.create({ title: 'Task 2', description: 'Second task', status: 'in-progress' });

    const response = await request(app).get('/tasks');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body[0]).toHaveProperty('id');
    expect(response.body[0]).toHaveProperty('title', 'Task 1');
    expect(response.body[1]).toHaveProperty('title', 'Task 2');
  });

  it('should include all required fields in task objects', async () => {
    taskStore.create({ title: 'Test Task', description: 'A test task', status: 'done' });

    const response = await request(app).get('/tasks');

    expect(response.body[0]).toHaveProperty('id');
    expect(response.body[0]).toHaveProperty('title');
    expect(response.body[0]).toHaveProperty('description');
    expect(response.body[0]).toHaveProperty('status');
    expect(response.body[0]).toHaveProperty('createdAt');
    expect(response.body[0]).toHaveProperty('updatedAt');
  });
});

describe('GET /tasks/:id', () => {
  beforeEach(() => {
    taskStore.clear();
  });

  it('should return a task by id', async () => {
    const task = taskStore.create({ title: 'Find me', description: 'This task should be found' });

    const response = await request(app).get(`/tasks/${task.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(task);
  });

  it('should return 404 when task does not exist', async () => {
    const response = await request(app).get('/tasks/non-existent-id');

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('not found');
  });

  it('should handle UUID format IDs correctly', async () => {
    const task = taskStore.create({ title: 'UUID task' });

    const response = await request(app).get(`/tasks/${task.id}`);

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(task.id);
  });

  it('should return correct task when multiple tasks exist', async () => {
    const task1 = taskStore.create({ title: 'Task 1' });
    const task2 = taskStore.create({ title: 'Task 2' });
    const task3 = taskStore.create({ title: 'Task 3' });

    const response = await request(app).get(`/tasks/${task2.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(task2);
  });
});

describe('POST /tasks', () => {
  beforeEach(() => {
    taskStore.clear();
  });

  it('should create a new task with valid data', async () => {
    const taskData = {
      title: 'New Task',
      description: 'A new task description',
      status: 'todo',
    };

    const response = await request(app).post('/tasks').send(taskData);

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
    expect(response.body.title).toBe('New Task');
    expect(response.body.description).toBe('A new task description');
    expect(response.body.status).toBe('todo');
  });

  it('should create a task with default values when optional fields are omitted', async () => {
    const response = await request(app).post('/tasks').send({ title: 'Simple Task' });

    expect(response.status).toBe(201);
    expect(response.body.title).toBe('Simple Task');
    expect(response.body.description).toBe('');
    expect(response.body.status).toBe('todo');
  });

  it('should trim whitespace from title', async () => {
    const response = await request(app)
      .post('/tasks')
      .send({ title: '  Trimmed Task  ' });

    expect(response.status).toBe(201);
    expect(response.body.title).toBe('Trimmed Task');
  });

  it('should trim whitespace from description', async () => {
    const response = await request(app)
      .post('/tasks')
      .send({
        title: 'Task',
        description: '  Description with spaces  ',
      });

    expect(response.status).toBe(201);
    expect(response.body.description).toBe('Description with spaces');
  });

  it('should assign createdAt and updatedAt timestamps', async () => {
    const beforeTime = new Date();

    const response = await request(app).post('/tasks').send({ title: 'Timestamped Task' });

    const afterTime = new Date();
    expect(response.body).toHaveProperty('createdAt');
    expect(response.body).toHaveProperty('updatedAt');
    expect(new Date(response.body.createdAt).getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
    expect(new Date(response.body.updatedAt).getTime()).toBeLessThanOrEqual(afterTime.getTime());
  });

  it('should support all valid status values', async () => {
    const statuses = ['todo', 'in-progress', 'done'];

    for (const status of statuses) {
      const response = await request(app)
        .post('/tasks')
        .send({ title: `Task with ${status}`, status });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe(status);
    }
  });

  it('should return 400 when title is empty after trimming', async () => {
    const response = await request(app).post('/tasks').send({ title: '   ' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
    expect(response.body.details).toBeDefined();
  });

  it('should return 400 when title is missing', async () => {
    const response = await request(app).post('/tasks').send({ description: 'Missing title' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
    expect(response.body.details[0].message).toContain('required');
  });

  it('should return 400 when title exceeds max length', async () => {
    const longTitle = 'a'.repeat(101);
    const response = await request(app).post('/tasks').send({ title: longTitle });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
    expect(response.body.details[0].message).toContain('100 characters');
  });

  it('should return 400 when description exceeds max length', async () => {
    const longDescription = 'a'.repeat(501);
    const response = await request(app)
      .post('/tasks')
      .send({ title: 'Test', description: longDescription });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
    expect(response.body.details[0].message).toContain('500 characters');
  });

  it('should return 400 when status is invalid', async () => {
    const response = await request(app)
      .post('/tasks')
      .send({ title: 'Test Task', status: 'invalid-status' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
  });

  it('should add task to store', async () => {
    const response = await request(app).post('/tasks').send({ title: 'Store Test Task' });

    expect(response.status).toBe(201);
    const storedTask = taskStore.getById(response.body.id);
    expect(storedTask).toBeDefined();
    expect(storedTask.title).toBe('Store Test Task');
  });
});

describe('PUT /tasks/:id', () => {
  beforeEach(() => {
    taskStore.clear();
  });

  it('should update an existing task with full data', async () => {
    const task = taskStore.create({ title: 'Original Title', description: 'Original desc' });

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({
        title: 'Updated Title',
        description: 'Updated description',
        status: 'in-progress',
      });

    expect(response.status).toBe(200);
    expect(response.body.title).toBe('Updated Title');
    expect(response.body.description).toBe('Updated description');
    expect(response.body.status).toBe('in-progress');
    expect(response.body.id).toBe(task.id);
  });

  it('should update only the title field', async () => {
    const task = taskStore.create({
      title: 'Original',
      description: 'Description',
      status: 'todo',
    });

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ title: 'New Title Only' });

    expect(response.status).toBe(200);
    expect(response.body.title).toBe('New Title Only');
    expect(response.body.description).toBe('Description');
    expect(response.body.status).toBe('todo');
  });

  it('should update only the description field', async () => {
    const task = taskStore.create({ title: 'Title', description: 'Original Desc' });

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ description: 'New Description' });

    expect(response.status).toBe(200);
    expect(response.body.title).toBe('Title');
    expect(response.body.description).toBe('New Description');
  });

  it('should update only the status field', async () => {
    const task = taskStore.create({ title: 'Title', status: 'todo' });

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ status: 'done' });

    expect(response.status).toBe(200);
    expect(response.body.title).toBe('Title');
    expect(response.body.status).toBe('done');
  });

  it('should trim whitespace from updated fields', async () => {
    const task = taskStore.create({ title: 'Original' });

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ title: '  Trimmed  ', description: '  New Desc  ' });

    expect(response.status).toBe(200);
    expect(response.body.title).toBe('Trimmed');
    expect(response.body.description).toBe('New Desc');
  });

  it('should update the updatedAt timestamp', async () => {
    const task = taskStore.create({ title: 'Original' });
    const originalUpdatedAt = task.updatedAt;

    await new Promise((resolve) => setTimeout(resolve, 10));

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ title: 'Updated' });

    expect(response.status).toBe(200);
    expect(new Date(response.body.updatedAt).getTime()).toBeGreaterThan(
      new Date(originalUpdatedAt).getTime(),
    );
  });

  it('should return 404 when task does not exist', async () => {
    const response = await request(app)
      .put('/tasks/non-existent-id')
      .send({ title: 'Updated Title' });

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('not found');
  });

  it('should return 400 when no fields provided', async () => {
    const task = taskStore.create({ title: 'Task' });

    const response = await request(app).put(`/tasks/${task.id}`).send({});

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
    expect(response.body.details[0].message).toContain('At least one field');
  });

  it('should return 400 when title is empty after trimming', async () => {
    const task = taskStore.create({ title: 'Task' });

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ title: '   ' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
    expect(response.body.details[0].message).toContain('cannot be empty');
  });

  it('should return 400 when title exceeds max length', async () => {
    const task = taskStore.create({ title: 'Task' });
    const longTitle = 'a'.repeat(101);

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ title: longTitle });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
  });

  it('should return 400 when description exceeds max length', async () => {
    const task = taskStore.create({ title: 'Task' });
    const longDescription = 'a'.repeat(501);

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ description: longDescription });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
  });

  it('should return 400 when status is invalid', async () => {
    const task = taskStore.create({ title: 'Task' });

    const response = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ status: 'invalid-status' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
  });

  it('should persist changes to store', async () => {
    const task = taskStore.create({ title: 'Original' });

    await request(app)
      .put(`/tasks/${task.id}`)
      .send({ title: 'Persisted Title' });

    const updatedTask = taskStore.getById(task.id);
    expect(updatedTask.title).toBe('Persisted Title');
  });
});

describe('PATCH /tasks/:id/status', () => {
  beforeEach(() => {
    taskStore.clear();
  });

  it('should update only the status field', async () => {
    const task = taskStore.create({
      title: 'Task',
      description: 'Desc',
      status: 'todo',
    });

    const response = await request(app)
      .patch(`/tasks/${task.id}/status`)
      .send({ status: 'in-progress' });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('in-progress');
    expect(response.body.title).toBe('Task');
    expect(response.body.description).toBe('Desc');
  });

  it('should accept all valid status values', async () => {
    const task = taskStore.create({ title: 'Task', status: 'todo' });

    for (const status of ['todo', 'in-progress', 'done']) {
      const response = await request(app)
        .patch(`/tasks/${task.id}/status`)
        .send({ status });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe(status);
    }
  });

  it('should update updatedAt timestamp', async () => {
    const task = taskStore.create({ title: 'Task', status: 'todo' });
    const originalUpdatedAt = task.updatedAt;

    await new Promise((resolve) => setTimeout(resolve, 10));

    const response = await request(app)
      .patch(`/tasks/${task.id}/status`)
      .send({ status: 'done' });

    expect(response.status).toBe(200);
    expect(new Date(response.body.updatedAt).getTime()).toBeGreaterThan(
      new Date(originalUpdatedAt).getTime(),
    );
  });

  it('should return 404 when task does not exist', async () => {
    const response = await request(app)
      .patch('/tasks/non-existent-id/status')
      .send({ status: 'done' });

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
  });

  it('should return 400 when status is missing', async () => {
    const task = taskStore.create({ title: 'Task' });

    const response = await request(app).patch(`/tasks/${task.id}/status`).send({});

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
  });

  it('should return 400 when status is invalid', async () => {
    const task = taskStore.create({ title: 'Task' });

    const response = await request(app)
      .patch(`/tasks/${task.id}/status`)
      .send({ status: 'invalid' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation failed');
  });

  it('should not accept other fields', async () => {
    const task = taskStore.create({ title: 'Task' });

    const response = await request(app)
      .patch(`/tasks/${task.id}/status`)
      .send({ status: 'done', title: 'Should be ignored' });

    expect(response.status).toBe(200);
    expect(response.body.title).toBe('Task');
    expect(response.body.status).toBe('done');
  });
});

describe('DELETE /tasks/:id', () => {
  beforeEach(() => {
    taskStore.clear();
  });

  it('should delete an existing task and return 204', async () => {
    const task = taskStore.create({ title: 'Task to Delete' });

    const response = await request(app).delete(`/tasks/${task.id}`);

    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
  });

  it('should remove task from store', async () => {
    const task = taskStore.create({ title: 'Task to Delete' });

    await request(app).delete(`/tasks/${task.id}`);

    const deletedTask = taskStore.getById(task.id);
    expect(deletedTask).toBeUndefined();
  });

  it('should return 404 when task does not exist', async () => {
    const response = await request(app).delete('/tasks/non-existent-id');

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
    expect(response.body.error).toContain('not found');
  });

  it('should not affect other tasks', async () => {
    const task1 = taskStore.create({ title: 'Task 1' });
    const task2 = taskStore.create({ title: 'Task 2' });
    const task3 = taskStore.create({ title: 'Task 3' });

    await request(app).delete(`/tasks/${task2.id}`);

    expect(taskStore.getById(task1.id)).toBeDefined();
    expect(taskStore.getById(task2.id)).toBeUndefined();
    expect(taskStore.getById(task3.id)).toBeDefined();
  });

  it('should handle deleting the same task twice', async () => {
    const task = taskStore.create({ title: 'Task' });

    const firstDelete = await request(app).delete(`/tasks/${task.id}`);
    expect(firstDelete.status).toBe(204);

    const secondDelete = await request(app).delete(`/tasks/${task.id}`);
    expect(secondDelete.status).toBe(404);
  });
});

describe('Integration tests', () => {
  beforeEach(() => {
    taskStore.clear();
  });

  it('should handle complete task lifecycle', async () => {
    // Create
    const createRes = await request(app)
      .post('/tasks')
      .send({ title: 'Lifecycle Task', description: 'A task through its lifecycle' });

    expect(createRes.status).toBe(201);
    const taskId = createRes.body.id;

    // Read
    const getRes = await request(app).get(`/tasks/${taskId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.title).toBe('Lifecycle Task');

    // Update
    const updateRes = await request(app)
      .put(`/tasks/${taskId}`)
      .send({ status: 'in-progress' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.status).toBe('in-progress');

    // Patch status
    const patchRes = await request(app)
      .patch(`/tasks/${taskId}/status`)
      .send({ status: 'done' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.status).toBe('done');

    // Delete
    const deleteRes = await request(app).delete(`/tasks/${taskId}`);
    expect(deleteRes.status).toBe(204);

    // Verify deleted
    const finalRes = await request(app).get(`/tasks/${taskId}`);
    expect(finalRes.status).toBe(404);
  });

  it('should maintain task list state across operations', async () => {
    const task1Res = await request(app).post('/tasks').send({ title: 'Task 1' });
    const task2Res = await request(app).post('/tasks').send({ title: 'Task 2' });

    let listRes = await request(app).get('/tasks');
    expect(listRes.body).toHaveLength(2);

    await request(app).delete(`/tasks/${task1Res.body.id}`);

    listRes = await request(app).get('/tasks');
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].id).toBe(task2Res.body.id);
  });

  it('should validate multiple concurrent operations', async () => {
    const promises = [
      request(app).post('/tasks').send({ title: 'Task 1' }),
      request(app).post('/tasks').send({ title: 'Task 2' }),
      request(app).post('/tasks').send({ title: 'Task 3' }),
    ];

    const responses = await Promise.all(promises);

    expect(responses.every((res) => res.status === 201)).toBe(true);

    const listRes = await request(app).get('/tasks');
    expect(listRes.body).toHaveLength(3);
  });
});
