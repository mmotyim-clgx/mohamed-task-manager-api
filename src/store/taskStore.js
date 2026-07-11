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

/**
 * Returns all tasks that match the given status.
 * @param {string} status - The status value to filter by ('todo', 'in-progress', 'done').
 * @returns {Array<{id: string, title: string, description: string, status: string, createdAt: string, updatedAt: string}>}
 */
function getByStatus(status) {
  return tasks.filter((task) => task.status === status);
}

/**
 * Returns summary statistics for all tasks.
 * @returns {{ total: number, byStatus: { todo: number, inProgress: number, done: number }, lastCreated: object|null }}
 */
function getStats() {
  const total = tasks.length;
  const { byStatus, lastCreated } = tasks.reduce(
    (acc, t) => {
      if (t.status === 'todo') acc.byStatus.todo += 1;
      else if (t.status === 'in-progress') acc.byStatus.inProgress += 1;
      else if (t.status === 'done') acc.byStatus.done += 1;

      if (!acc.lastCreated || t.createdAt > acc.lastCreated.createdAt) {
        acc.lastCreated = t;
      }
      return acc;
    },
    { byStatus: { todo: 0, inProgress: 0, done: 0 }, lastCreated: null },
  );
  return { total, byStatus, lastCreated };
}

function clear() {
  tasks.length = 0;
}

module.exports = {
  getAll,
  getById,
  getByStatus,
  getStats,
  create,
  update,
  remove,
  clear,
};
