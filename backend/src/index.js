require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Ensure upload directories exist on startup (wrapped in try/catch for read-only filesystems like Vercel)
try {
  ['uploads/avatars', 'uploads/files'].forEach(dir => {
    const full = path.join(__dirname, '..', dir);
    if (!fs.existsSync(full)) fs.mkdirSync(full, { recursive: true });
  });
} catch (err) {
  console.log('Skipping directory creation (likely read-only filesystem)');
}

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

const { authenticate } = require('./middleware/auth');

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Diagnostic endpoint - minimal, no dependencies
app.get('/api/diag', (req, res) => {
  res.json({
    status: 'ok',
    env_check: {
      DATABASE_URL: process.env.DATABASE_URL ? 'SET (' + process.env.DATABASE_URL.substring(0, 20) + '...)' : 'MISSING',
      DIRECT_URL: process.env.DIRECT_URL ? 'SET' : 'MISSING',
      JWT_SECRET: process.env.JWT_SECRET ? 'SET' : 'MISSING',
      NODE_ENV: process.env.NODE_ENV || 'not set'
    }
  });
});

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

app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected', time: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'disconnected', error: err.message });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('CRITICAL ERROR:', err.message);
  res.status(err.status || 500).json({
    error: `Server Error: ${err.message}`
  });
});

// Only start the full HTTP server + Socket.io when running locally (not on Vercel)
if (require.main === module) {
  const http = require('http');
  const { Server } = require('socket.io');
  const { setupSocketHandlers } = require('./services/socketService');
  const socketState = require('./services/socketState');

  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  socketState.setIO(io);
  setupSocketHandlers(io);

  const PORT = process.env.PORT || 3001;
  server.listen(PORT, () => {
    console.log(`\n🚀 LTM Connect Server running on port ${PORT}`);
    console.log(`📡 WebSocket server ready`);
    console.log(`🌐 API: http://localhost:${PORT}/api\n`);
  });
}

// Export the Express app for Vercel serverless functions
module.exports = app;
