const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.post('/register', async (req, res) => {
  try {
    const { email, password, name, username, department, title } = req.body;
    if (!email || !password || !name || !username) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] }
    });
    if (existingUser) {
      return res.status(409).json({ error: 'Email or username already exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name, username, department, title },
      select: { id: true, email: true, name: true, username: true, role: true, avatar: true, status: true, department: true, title: true }
    });
    const generalChannel = await prisma.channel.findFirst({ where: { name: 'general' } });
    if (generalChannel) {
      await prisma.channelMember.create({ data: { userId: user.id, channelId: generalChannel.id } });
    }
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    res.status(201).json({ user, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    await prisma.user.update({ where: { id: user.id }, data: { status: 'ONLINE' } });
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    const { password: _, ...userWithoutPassword } = user;
    res.json({ user: { ...userWithoutPassword, status: 'ONLINE' }, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

router.post('/logout', authenticate, async (req, res) => {
  try {
    await prisma.user.update({ where: { id: req.user.id }, data: { status: 'OFFLINE' } });
    res.json({ message: 'Logged out' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/status', authenticate, async (req, res) => {
  try {
    const { status, statusMsg } = req.body;
    const valid = ['ONLINE', 'AWAY', 'DND', 'OFFLINE'];
    if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { status, statusMsg },
      select: { id: true, status: true, statusMsg: true }
    });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
