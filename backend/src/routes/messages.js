const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

const messageInclude = {
  sender: { select: { id: true, name: true, avatar: true, title: true } },
  reactions: { include: { user: { select: { id: true, name: true } } } },
  files: true,
  replies: {
    include: { sender: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: 'asc' }
  }
};

router.get('/channel/:channelId', async (req, res) => {
  try {
    const { before, limit = 50 } = req.query;
    const messages = await prisma.message.findMany({
      where: {
        channelId: req.params.channelId,
        parentId: null,
        isDeleted: false,
        ...(before ? { createdAt: { lt: new Date(before) } } : {})
      },
      include: messageInclude,
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit)
    });
    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/channel/:channelId', async (req, res) => {
  try {
    const { content, parentId, fileIds } = req.body;
    if (!content && !fileIds?.length) return res.status(400).json({ error: 'Content required' });
    const message = await prisma.message.create({
      data: {
        content: content || '',
        senderId: req.user.id,
        channelId: req.params.channelId,
        parentId: parentId || null,
        ...(fileIds?.length ? { files: { connect: fileIds.map(id => ({ id })) } } : {})
      },
      include: messageInclude
    });
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { content } = req.body;
    const msg = await prisma.message.findUnique({ where: { id: req.params.id } });
    if (!msg || msg.senderId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    const updated = await prisma.message.update({
      where: { id: req.params.id },
      data: { content, isEdited: true },
      include: messageInclude
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const msg = await prisma.message.findUnique({ where: { id: req.params.id } });
    if (!msg) return res.status(404).json({ error: 'Not found' });
    if (msg.senderId !== req.user.id && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
    await prisma.message.update({ where: { id: req.params.id }, data: { isDeleted: true, content: 'This message was deleted' } });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/:id/react', async (req, res) => {
  try {
    const { emoji } = req.body;
    const existing = await prisma.reaction.findFirst({
      where: { messageId: req.params.id, userId: req.user.id, emoji }
    });
    if (existing) {
      await prisma.reaction.delete({ where: { id: existing.id } });
      return res.json({ removed: true, emoji });
    }
    const reaction = await prisma.reaction.create({
      data: { emoji, userId: req.user.id, messageId: req.params.id },
      include: { user: { select: { id: true, name: true } } }
    });
    res.json(reaction);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/search', async (req, res) => {
  try {
    const { q, channelId } = req.query;
    if (!q) return res.json([]);
    const messages = await prisma.message.findMany({
      where: {
        content: { contains: q, mode: 'insensitive' },
        isDeleted: false,
        ...(channelId ? { channelId } : {})
      },
      include: { sender: { select: { id: true, name: true, avatar: true } }, channel: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20
    });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
