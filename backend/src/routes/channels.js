const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

const memberSelect = {
  include: {
    user: { select: { id: true, name: true, avatar: true, status: true, title: true } }
  }
};

// GET all channels the user can see
router.get('/', async (req, res) => {
  try {
    const channels = await prisma.channel.findMany({
      where: { OR: [{ isPrivate: false }, { members: { some: { userId: req.user.id } } }] },
      include: {
        members: memberSelect,
        _count: { select: { messages: true, members: true } }
      },
      orderBy: { name: 'asc' }
    });
    res.json(channels);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// POST create channel — app-level admins only
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { name, description, isPrivate, memberIds } = req.body;
    if (!name) return res.status(400).json({ error: 'Channel name required' });
    const channel = await prisma.channel.create({
      data: {
        name: name.toLowerCase().replace(/\s+/g, '-'),
        description,
        isPrivate: isPrivate || false,
        members: {
          create: [
            { userId: req.user.id, isAdmin: true },
            ...(memberIds || []).filter(id => id !== req.user.id).map(id => ({ userId: id }))
          ]
        }
      },
      include: { members: memberSelect }
    });
    res.status(201).json(channel);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// GET single channel
router.get('/:id', async (req, res) => {
  try {
    const channel = await prisma.channel.findUnique({
      where: { id: req.params.id },
      include: {
        members: memberSelect,
        _count: { select: { messages: true } }
      }
    });
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    res.json(channel);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// PUT update channel — channel admin or app admin
router.put('/:id', async (req, res) => {
  try {
    const { name, description } = req.body;
    const isMember = await prisma.channelMember.findFirst({ where: { channelId: req.params.id, userId: req.user.id, isAdmin: true } });
    if (!isMember && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
    const channel = await prisma.channel.update({
      where: { id: req.params.id },
      data: { ...(name ? { name } : {}), ...(description !== undefined ? { description } : {}) }
    });
    res.json(channel);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// DELETE channel — app admin only
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const channel = await prisma.channel.findUnique({ where: { id: req.params.id } });
    if (!channel) return res.status(404).json({ error: 'Not found' });
    if (channel.name === 'general') return res.status(400).json({ error: 'Cannot delete #general' });
    await prisma.reaction.deleteMany({ where: { message: { channelId: req.params.id } } });
    await prisma.message.deleteMany({ where: { channelId: req.params.id } });
    await prisma.channelMember.deleteMany({ where: { channelId: req.params.id } });
    await prisma.callParticipant.deleteMany({ where: { call: { channelId: req.params.id } } });
    await prisma.call.deleteMany({ where: { channelId: req.params.id } });
    await prisma.channel.delete({ where: { id: req.params.id } });
    res.json({ message: 'Channel deleted' });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error' }); }
});

// POST join public channel
router.post('/:id/join', async (req, res) => {
  try {
    const channel = await prisma.channel.findUnique({ where: { id: req.params.id } });
    if (!channel) return res.status(404).json({ error: 'Not found' });
    if (channel.isPrivate) return res.status(403).json({ error: 'Private channel — invite required' });
    await prisma.channelMember.upsert({
      where: { userId_channelId: { userId: req.user.id, channelId: req.params.id } },
      update: {},
      create: { userId: req.user.id, channelId: req.params.id }
    });
    res.json({ message: 'Joined' });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// POST invite users — channel admin only
router.post('/:id/invite', async (req, res) => {
  try {
    const isChannelAdmin = await prisma.channelMember.findFirst({
      where: { channelId: req.params.id, userId: req.user.id, isAdmin: true }
    });
    if (!isChannelAdmin && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only channel admins can invite members' });
    }
    const { userIds } = req.body;
    if (!userIds?.length) return res.status(400).json({ error: 'No users provided' });
    await prisma.channelMember.createMany({
      data: userIds.map(userId => ({ userId, channelId: req.params.id })),
      skipDuplicates: true
    });
    // Return updated channel with members
    const channel = await prisma.channel.findUnique({
      where: { id: req.params.id },
      include: { members: memberSelect }
    });
    res.json(channel);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// DELETE remove a member — channel admin only
router.delete('/:id/members/:userId', async (req, res) => {
  try {
    const isChannelAdmin = await prisma.channelMember.findFirst({
      where: { channelId: req.params.id, userId: req.user.id, isAdmin: true }
    });
    if (!isChannelAdmin && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only channel admins can remove members' });
    }
    // Cannot remove another admin unless you are app admin
    const target = await prisma.channelMember.findFirst({
      where: { channelId: req.params.id, userId: req.params.userId }
    });
    if (!target) return res.status(404).json({ error: 'Member not found' });
    if (target.isAdmin && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Cannot remove another admin' });
    }
    await prisma.channelMember.delete({
      where: { userId_channelId: { userId: req.params.userId, channelId: req.params.id } }
    });
    res.json({ message: 'Member removed' });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// PUT promote/demote admin — channel admin or app admin
router.put('/:id/members/:userId/admin', async (req, res) => {
  try {
    const isChannelAdmin = await prisma.channelMember.findFirst({
      where: { channelId: req.params.id, userId: req.user.id, isAdmin: true }
    });
    if (!isChannelAdmin && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only channel admins can manage roles' });
    }
    const { isAdmin } = req.body;
    const updated = await prisma.channelMember.update({
      where: { userId_channelId: { userId: req.params.userId, channelId: req.params.id } },
      data: { isAdmin: Boolean(isAdmin) },
      include: { user: { select: { id: true, name: true, avatar: true, status: true } } }
    });
    res.json(updated);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// DELETE leave channel
router.delete('/:id/leave', async (req, res) => {
  try {
    await prisma.channelMember.delete({ where: { userId_channelId: { userId: req.user.id, channelId: req.params.id } } });
    res.json({ message: 'Left channel' });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

module.exports = router;
