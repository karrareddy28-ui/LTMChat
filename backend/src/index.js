require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Ensure upload directories exist on startup
['uploads/avatars', 'uploads/files'].forEach(dir => {
  const full = path.join(__dirname, '..', dir);
  if (!fs.existsSync(full)) fs.mkdirSync(full, { recursive: true });
});

const authRoutes = require('./routes/auth');
const channelRoutes = require('./routes/channels');
const messageRoutes = require('./routes/messages');
const dmRoutes = require('./routes/directMessages');
const userRoutes = require('./routes/users');
const fileRoutes = require('./routes/files');
const callRoutes = require('./routes/calls');
const notificationRoutes = require('./routes/notifications');
const searchRoutes = require('./routes/search');
const taskRoutes = require('./routes/tasks');

const { setupSocketHandlers } = require('./services/socketService');
const { authenticate } = require('./middleware/auth');
const socketState = require('./services/socketState');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/channels', authenticate, channelRoutes);
app.use('/api/messages', authenticate, messageRoutes);
app.use('/api/dm', authenticate, dmRoutes);
app.use('/api/users', authenticate, userRoutes);
app.use('/api/files', authenticate, fileRoutes);
app.use('/api/calls', authenticate, callRoutes);
app.use('/api/notifications', authenticate, notificationRoutes);
app.use('/api/search', authenticate, searchRoutes);
app.use('/api/tasks', authenticate, taskRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  });
});

socketState.setIO(io);
setupSocketHandlers(io);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🚀 LTM Connect Server running on port ${PORT}`);
  console.log(`📡 WebSocket server ready`);
  console.log(`🌐 API: http://localhost:${PORT}/api\n`);
});

module.exports = { app, io };
