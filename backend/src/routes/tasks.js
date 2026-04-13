const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { emitNotification } = require('../services/socketState');

const router = express.Router();
const prisma = new PrismaClient();

const taskSelect = {
  id: true, title: true, description: true, status: true, priority: true,
  dueDate: true, createdAt: true, updatedAt: true, channelId: true,
  assignee: { select: { id: true, name: true, username: true, avatar: true } },
  creator:  { select: { id: true, name: true, username: true, avatar: true } },
  files: true
};

// Get tasks relevant to current user (assigned or created), no channel filter
router.get('/', async (req, res) => {
  try {
    const tasks = await prisma.task.findMany({
      where: {
        channelId: null,
        OR: [{ assigneeId: req.user.id }, { creatorId: req.user.id }]
      },
      select: taskSelect,
      orderBy: { createdAt: 'desc' }
    });
    res.json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all tasks (admin uses this for global tasks page)
router.get('/all', async (req, res) => {
  try {
    const tasks = await prisma.task.findMany({
      where: { channelId: null },
      select: taskSelect,
      orderBy: { createdAt: 'desc' }
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get tasks for a specific channel — channel members only
router.get('/channel/:channelId', async (req, res) => {
  try {
    const isMember = await prisma.channelMember.findFirst({
      where: { channelId: req.params.channelId, userId: req.user.id }
    });
    if (!isMember && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not a member of this channel' });
    }
    const tasks = await prisma.task.findMany({
      where: { channelId: req.params.channelId },
      select: taskSelect,
      orderBy: { createdAt: 'desc' }
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create a task
router.post('/', async (req, res) => {
  try {
    const { title, description, assigneeId, priority, dueDate, channelId } = req.body;
    if (!title?.trim()) return res.status(400).json({ error: 'Title is required' });

    // If creating a channel task, requester must be a channel admin
    if (channelId) {
      const isChannelAdmin = await prisma.channelMember.findFirst({
        where: { channelId, userId: req.user.id, isAdmin: true }
      });
      if (!isChannelAdmin && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Only channel admins can assign tasks in this channel' });
      }
    }

    const task = await prisma.task.create({
      data: {
        title: title.trim(),
        description: description || null,
        assigneeId: assigneeId || null,
        creatorId: req.user.id,
        priority: priority || 'MEDIUM',
        dueDate: dueDate ? new Date(dueDate) : null,
        channelId: channelId || null,
        ...(req.body.fileIds?.length ? { files: { connect: req.body.fileIds.map(id => ({ id })) } } : {})
      },
      select: taskSelect
    });

    // Notify the assignee (if different from creator)
    if (task.assignee && task.assignee.id !== req.user.id) {
      const dueDateStr = dueDate
        ? ` (due ${new Date(dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})`
        : '';
      await emitNotification(prisma, {
        userId: task.assignee.id,
        type: 'SYSTEM',
        content: `${req.user.name} assigned you a task: "${title.trim()}"${dueDateStr}`,
        refId: task.id
      });
    }

    res.status(201).json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update a task (status, details, reassign)
router.put('/:id', async (req, res) => {
  try {
    const existing = await prisma.task.findUnique({ where: { id: req.params.id }, select: taskSelect });
    if (!existing) return res.status(404).json({ error: 'Task not found' });

    // For channel tasks, only channel admins can edit
    if (existing.channelId) {
      const isChannelAdmin = await prisma.channelMember.findFirst({
        where: { channelId: existing.channelId, userId: req.user.id, isAdmin: true }
      });
      const isAssignee = existing.assignee?.id === req.user.id;
      if (!isChannelAdmin && !isAssignee && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Not authorized' });
      }
    } else {
      const canEdit = existing.creator?.id === req.user.id ||
                      existing.assignee?.id === req.user.id ||
                      req.user.role === 'ADMIN';
      if (!canEdit) return res.status(403).json({ error: 'Not authorized' });
    }

    const { title, description, status, priority, assigneeId, dueDate } = req.body;
    const data = {};
    if (title !== undefined)       data.title       = title.trim();
    if (description !== undefined) data.description = description || null;
    if (status !== undefined)      data.status      = status;
    if (priority !== undefined)    data.priority    = priority;
    if (assigneeId !== undefined)  data.assigneeId  = assigneeId || null;
    if (dueDate !== undefined)     data.dueDate     = dueDate ? new Date(dueDate) : null;
    if (req.body.fileIds !== undefined) {
      data.files = { set: (req.body.fileIds || []).map(id => ({ id })) };
    }

    const task = await prisma.task.update({
      where: { id: req.params.id },
      data,
      select: taskSelect
    });

    // Notify new assignee if changed
    if (assigneeId && assigneeId !== existing.assignee?.id && assigneeId !== req.user.id) {
      const dueDateStr = task.dueDate
        ? ` (due ${task.dueDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})`
        : '';
      await emitNotification(prisma, {
        userId: assigneeId,
        type: 'SYSTEM',
        content: `${req.user.name} assigned you a task: "${task.title}"${dueDateStr}`,
        refId: task.id
      });
    }

    res.json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete a task
router.delete('/:id', async (req, res) => {
  try {
    const existing = await prisma.task.findUnique({ where: { id: req.params.id }, select: taskSelect });
    if (!existing) return res.status(404).json({ error: 'Task not found' });

    if (existing.channelId) {
      const isChannelAdmin = await prisma.channelMember.findFirst({
        where: { channelId: existing.channelId, userId: req.user.id, isAdmin: true }
      });
      if (!isChannelAdmin && req.user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Only channel admins can delete channel tasks' });
      }
    } else {
      const canDelete = existing.creator?.id === req.user.id || req.user.role === 'ADMIN';
      if (!canDelete) return res.status(403).json({ error: 'Not authorized' });
    }

    await prisma.task.delete({ where: { id: req.params.id } });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
