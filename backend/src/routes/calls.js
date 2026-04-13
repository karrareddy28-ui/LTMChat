const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

router.post('/initiate', async (req, res) => {
  try {
    const { type, channelId, directMessageId } = req.body;
    const call = await prisma.call.create({
      data: {
        type: type || 'VIDEO',
        channelId: channelId || null,
        directMessageId: directMessageId || null,
        participants: { create: { userId: req.user.id } }
      },
      include: { participants: { include: { user: { select: { id: true, name: true, avatar: true } } } } }
    });
    res.status(201).json(call);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/:id/join', async (req, res) => {
  try {
    await prisma.callParticipant.create({ data: { callId: req.params.id, userId: req.user.id } });
    await prisma.call.update({ where: { id: req.params.id }, data: { status: 'ACTIVE' } });
    res.json({ message: 'Joined call' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/:id/leave', async (req, res) => {
  try {
    await prisma.callParticipant.updateMany({
      where: { callId: req.params.id, userId: req.user.id, leftAt: null },
      data: { leftAt: new Date() }
    });
    const active = await prisma.callParticipant.count({ where: { callId: req.params.id, leftAt: null } });
    if (active === 0) {
      await prisma.call.update({ where: { id: req.params.id }, data: { status: 'ENDED', endedAt: new Date() } });
    }
    res.json({ message: 'Left call' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
