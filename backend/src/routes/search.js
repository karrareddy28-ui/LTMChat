const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  try {
    const { q, type } = req.query;
    if (!q || q.trim().length < 2) return res.json({ messages: [], users: [], channels: [] });

    const query = q.trim();

    const [messages, users, channels] = await Promise.all([
      (!type || type === 'messages') ? prisma.message.findMany({
        where: {
          content: { contains: query, mode: 'insensitive' },
          isDeleted: false,
          OR: [
            { channel: { members: { some: { userId: req.user.id } } } },
            { directMessage: { participants: { some: { userId: req.user.id } } } }
          ]
        },
        include: {
          sender: { select: { id: true, name: true, avatar: true } },
          channel: { select: { id: true, name: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: 15
      }) : Promise.resolve([]),

      (!type || type === 'users') ? prisma.user.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { username: { contains: query, mode: 'insensitive' } },
            { title: { contains: query, mode: 'insensitive' } },
            { department: { contains: query, mode: 'insensitive' } }
          ]
        },
        select: { id: true, name: true, username: true, avatar: true, title: true, status: true, department: true },
        take: 8
      }) : Promise.resolve([]),

      (!type || type === 'channels') ? prisma.channel.findMany({
        where: {
          name: { contains: query, mode: 'insensitive' },
          OR: [
            { isPrivate: false },
            { members: { some: { userId: req.user.id } } }
          ]
        },
        select: { id: true, name: true, description: true, isPrivate: true, _count: { select: { members: true } } },
        take: 8
      }) : Promise.resolve([])
    ]);

    res.json({ messages, users, channels });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
