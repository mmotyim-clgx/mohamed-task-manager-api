'use strict';

const express = require('express');
const taskStore = require('../store/taskStore');
const { createTaskSchema, updateTaskSchema, updateStatusSchema, taskQuerySchema } = require('../schemas/taskSchema');
const { NotFoundError } = require('../middleware/errorHandler');

const router = express.Router();

// GET /tasks - list all tasks, optionally filtered by status query parameter
router.get('/', (req, res, next) => {
  try {
    const { status } = taskQuerySchema.parse(req.query);
    if (status !== undefined) {
      return res.json(taskStore.getByStatus(status));
    }
    res.json(taskStore.getAll());
  } catch (err) {
    next(err);
  }
});

// GET /tasks/stats - return task statistics
router.get('/stats', (req, res) => {
  res.json(taskStore.getStats());
});

// GET /tasks/:id - get a single task
router.get('/:id', (req, res, next) => {
  const task = taskStore.getById(req.params.id);
  if (!task) {
    return next(new NotFoundError(`Task with id "${req.params.id}" not found`));
  }
  res.json(task);
});

// POST /tasks - create a new task
router.post('/', (req, res, next) => {
  try {
    const data = createTaskSchema.parse(req.body);
    const task = taskStore.create(data);
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
});

// PUT /tasks/:id - update an existing task
router.put('/:id', (req, res, next) => {
  try {
    const data = updateTaskSchema.parse(req.body);
    const task = taskStore.update(req.params.id, data);
    if (!task) {
      return next(new NotFoundError(`Task with id "${req.params.id}" not found`));
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
});

// PATCH /tasks/:id/status - update only the status field
router.patch('/:id/status', (req, res, next) => {
  try {
    const data = updateStatusSchema.parse(req.body);
    const task = taskStore.update(req.params.id, data);
    if (!task) {
      return next(new NotFoundError(`Task with id "${req.params.id}" not found`));
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
});

// DELETE /tasks/:id - delete a task
router.delete('/:id', (req, res, next) => {
  const removed = taskStore.remove(req.params.id);
  if (!removed) {
    return next(new NotFoundError(`Task with id "${req.params.id}" not found`));
  }
  res.status(204).send();
});

module.exports = router;
