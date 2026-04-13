// Shared socket state - avoids circular dependencies when REST routes need to emit events
const onlineUsers = new Map(); // userId -> socketId
let _io = null;

module.exports = {
  onlineUsers,
  setIO: (io) => { _io = io; },
  getIO: () => _io,

  // Emit a notification to a specific user if they are online
  async emitNotification(prisma, { userId, type, content, refId }) {
    try {
      const notif = await prisma.notification.create({
        data: { userId, type, content, refId }
      });
      const socketId = onlineUsers.get(userId);
      if (socketId && _io) {
        _io.to(socketId).emit('notification:new', notif);
      }
    } catch (err) {
      console.error('emitNotification error:', err);
    }
  }
};
