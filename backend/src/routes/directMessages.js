const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  try {
    const dms = await prisma.directMessage.findMany({
      where: { participants: { some: { userId: req.user.id } } },
      include: {
        participants: { include: { user: { select: { id: true, name: true, avatar: true, status: true } } } },
        messages: { where: { isDeleted: false }, orderBy: { createdAt: 'desc' }, take: 1 }
      },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(dms);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { participantIds } = req.body;
    const allIds = [...new Set([req.user.id, ...participantIds])];
    if (allIds.length === 2) {
      const existing = await prisma.directMessage.findFirst({
        where: {
          AND: allIds.map(id => ({ participants: { some: { userId: id } } }))
        },
        include: {
          participants: { include: { user: { select: { id: true, name: true, avatar: true, status: true } } } }
        }
      });
      if (existing) {
        const count = await prisma.dMParticipant.count({ where: { directMessageId: existing.id } });
        if (count === 2) return res.json(existing);
      }
    }
    const dm = await prisma.directMessage.create({
      data: {
        participants: { create: allIds.map(userId => ({ userId })) }
      },
      include: {
        participants: { include: { user: { select: { id: true, name: true, avatar: true, status: true } } } }
      }
    });
    res.status(201).json(dm);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:id/messages', async (req, res) => {
  try {
    const { before, limit = 50 } = req.query;
    const isMember = await prisma.dMParticipant.findFirst({
      where: { directMessageId: req.params.id, userId: req.user.id }
    });
    if (!isMember) return res.status(403).json({ error: 'Forbidden' });
    const messages = await prisma.message.findMany({
      where: {
        directMessageId: req.params.id,
        parentId: null,
        isDeleted: false,
        ...(before ? { createdAt: { lt: new Date(before) } } : {})
      },
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
        reactions: { include: { user: { select: { id: true, name: true } } } },
        files: true,
        replies: { include: { sender: { select: { id: true, name: true, avatar: true } } } }
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit)
    });
    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/:id/messages', async (req, res) => {
  try {
    const { content, parentId } = req.body;
    const isMember = await prisma.dMParticipant.findFirst({
      where: { directMessageId: req.params.id, userId: req.user.id }
    });
    if (!isMember) return res.status(403).json({ error: 'Forbidden' });
    const message = await prisma.message.create({
      data: { content, senderId: req.user.id, directMessageId: req.params.id, parentId: parentId || null },
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
        reactions: { include: { user: { select: { id: true, name: true } } } },
        files: true,
        replies: { include: { sender: { select: { id: true, name: true, avatar: true } } } }
      }
    });
    await prisma.directMessage.update({ where: { id: req.params.id }, data: { updatedAt: new Date() } });
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
