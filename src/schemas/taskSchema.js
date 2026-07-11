'use strict';

const { z } = require('zod');

const statusEnum = z.enum(['todo', 'in-progress', 'done']);

const taskQuerySchema = z.object({
  status: statusEnum.optional(),
});

const createTaskSchema = z.object({
  title: z
    .string({ error: 'title is required' })
    .trim()
    .min(1, 'title is required')
    .max(100, 'title must be at most 100 characters'),
  description: z.string().trim().max(500, 'description must be at most 500 characters').optional().default(''),
  status: statusEnum.optional().default('todo'),
});

const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'title cannot be empty')
      .max(100, 'title must be at most 100 characters')
      .optional(),
    description: z.string().trim().max(500, 'description must be at most 500 characters').optional(),
    status: statusEnum.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field (title, description, status) must be provided',
  });

const updateStatusSchema = z.object({
  status: statusEnum,
});

module.exports = {
  statusEnum,
  taskQuerySchema,
  createTaskSchema,
  updateTaskSchema,
  updateStatusSchema,
};
