import express from 'express';
import { db } from '../../database/todo-app/src/prisma/db.ts';
import fieldVerification from '../middleware/fieldVerification.js';

const router = express.Router();

function formatTask(row) {
  return {
    id: row.id,
    name: row.name,
    subject: row.subject,
    status: row.status,
    doDate: row.doDate,
    dueDate: row.dueDate,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

router.get('/todos', async (req, res) => {
  try {
    const tasks = await db.orm.public.Task
      .where({ userId: req.userId, deleted: false })
      .select(
        'id',
        'name',
        'subject',
        'status',
        'doDate',
        'dueDate',
        'notes',
        'createdAt',
        'updatedAt',
      ).all();
    return res.status(200).json({ tasks: tasks.map(formatTask) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

router.get('/profile', async (req, res) => {
  try {
    const profile = await db.orm.public.User
      .where({ id: req.userId, deleted: false })
      .select(
        'id',
        'username',
        'userPicture',
        'theme',
        'coins',
        'lastPage',
        'guestSecret'
      )
      .first();

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    return res.status(200).json({appData: profile });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.post('/todos', async (req, res) => {
  try {
    const incomingTask = req.body.task;
    const verified = fieldVerification(incomingTask);
    if (!verified.valid) {
      return res.status(400).json({ error: verified.error });
    }

    const { name, subject, status, doDate, dueDate, notes } = incomingTask;
    const rawTask = await db.orm.public.Task.create({
      name,
      subject,
      status,
      doDate,
      dueDate,
      notes,
      userId: req.userId,
    });

    const task = formatTask(rawTask);
    return res.status(201).json({ task });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

router.patch('/todos', async (req, res) => {
  try {
    const task = req.body.task
    if (!task) {return res.status(400).json({ message: 'No task provided' })}

    const taskIsValid = fieldVerification(task).valid ? true : false;
    if (!taskIsValid) {return res.status(400).json({ message: 'Task invalid' })}

    const taskId = task.id
    if (!taskId) {return res.status(400).json({ message: 'No task provided' })}

    const updatedTask = await db.orm.public.Task
    .where({ id: taskId, userId: req.userId, deleted: false })
    .updateFirst({
      name: task.name,
      subject: task.subject,
      status: task.status,
      doDate: task.doDate,
      dueDate: task.dueDate,
      notes: task.notes,
    });

    if (!updatedTask) {
      return res.status(404).json({ error: 'Task not found' });
    }

    return res.status(200).json({
      task: {
        id: updatedTask.id,
        name: updatedTask.name,
        subject: updatedTask.subject,
        status: updatedTask.status,
        doDate: updatedTask.doDate,
        dueDate: updatedTask.dueDate,
        notes: updatedTask.notes,
        createdAt: updatedTask.createdAt,
        updatedAt: updatedTask.updatedAt,
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
})

router.delete('/todos', async (req, res) => {
  try {
    const taskId = req.body.taskId
    if (!taskId) return res.status(404).json({ error: 'Task not found' })
    const deleted = await db.orm.public.Task.where({ id: taskId, userId: req.userId, deleted: false }).updateFirst({deleted: true, deletedAt: new Date()})
    if (!deleted) {return res.status(404).json({ error: 'Task not found' })}
    return res.status(200).json({ message: 'Deleted' })
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
})

export default router;