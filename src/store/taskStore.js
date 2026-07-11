'use strict';

const { randomUUID } = require('crypto');

/** @type {Array<{id: string, title: string, description: string, status: 'todo'|'in-progress'|'done', createdAt: string, updatedAt: string}>} */
const tasks = [];

function getAll() {
  return tasks;
}

function getById(id) {
  return tasks.find((task) => task.id === id);
}

function create({ title, description = '', status = 'todo' }) {
  const now = new Date().toISOString();
  const task = {
    id: randomUUID(),
    title,
    description,
    status,
    createdAt: now,
    updatedAt: now,
  };
  tasks.push(task);
  return task;
}

function update(id, updates) {
  const task = getById(id);
  if (!task) return undefined;

  Object.assign(task, updates, { updatedAt: new Date().toISOString() });
  return task;
}

function remove(id) {
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) return false;

  tasks.splice(index, 1);
  return true;
}

function clear() {
  tasks.length = 0;
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
  clear,
};
