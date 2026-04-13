const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { onlineUsers, emitNotification } = require('./socketState');
const prisma = new PrismaClient();

// Extract @mention usernames from message content
function extractMentions(content) {
  const matches = content.match(/@([a-zA-Z0-9_]+)/g) || [];
  return matches.map(m => m.slice(1).toLowerCase());
}

// Create a notification and emit it to user if online
async function createNotification(_io, { userId, type, content, refId }) {
  await emitNotification(prisma, { userId, type, content, refId });
}

function setupSocketHandlers(io) {
  // Auth middleware
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('No token'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    onlineUsers.set(userId, socket.id);

    try {
      await prisma.user.update({ where: { id: userId }, data: { status: 'ONLINE' } });
      io.emit('user:status', { userId, status: 'ONLINE' });

      // Auto-join all channel and DM rooms
      const [channels, dms] = await Promise.all([
        prisma.channelMember.findMany({ where: { userId }, select: { channelId: true } }),
        prisma.dMParticipant.findMany({ where: { userId }, select: { directMessageId: true } })
      ]);
      channels.forEach(({ channelId }) => socket.join(`channel:${channelId}`));
      dms.forEach(({ directMessageId }) => socket.join(`dm:${directMessageId}`));
      socket.join(`user:${userId}`);
    } catch (err) {
      console.error('Socket connect error:', err);
    }

    // ─── TYPING ──────────────────────────────────────────────────────────
    socket.on('typing:start', ({ channelId, dmId }) => {
      const room = channelId ? `channel:${channelId}` : `dm:${dmId}`;
      socket.to(room).emit('typing:start', { userId, channelId, dmId });
    });

    socket.on('typing:stop', ({ channelId, dmId }) => {
      const room = channelId ? `channel:${channelId}` : `dm:${dmId}`;
      socket.to(room).emit('typing:stop', { userId, channelId, dmId });
    });

    // ─── MESSAGES ─────────────────────────────────────────────────────────
    socket.on('message:new', async (data) => {
      const { channelId, dmId, content, parentId, fileIds } = data;
      try {
        const message = await prisma.message.create({
          data: {
            content: content || '',
            senderId: userId,
            ...(channelId ? { channelId } : {}),
            ...(dmId ? { directMessageId: dmId } : {}),
            ...(parentId ? { parentId } : {}),
            ...(fileIds?.length ? { files: { connect: fileIds.map(id => ({ id })) } } : {})
          },
          include: {
            sender: { select: { id: true, name: true, username: true, avatar: true, title: true } },
            reactions: { include: { user: { select: { id: true, name: true } } } },
            files: true,
            replies: { include: { sender: { select: { id: true, name: true, avatar: true } } } }
          }
        });

        const room = channelId ? `channel:${channelId}` : `dm:${dmId}`;
        io.to(room).emit('message:new', message);

        if (dmId) {
          await prisma.directMessage.update({ where: { id: dmId }, data: { updatedAt: new Date() } });
          // Notify DM participants
          const participants = await prisma.dMParticipant.findMany({
            where: { directMessageId: dmId },
            select: { userId: true }
          });
          const sender = message.sender;
          for (const p of participants) {
            if (p.userId !== userId) {
              await createNotification(io, {
                userId: p.userId,
                type: 'MESSAGE',
                content: `${sender.name} sent you a message: "${content?.slice(0, 60)}${content?.length > 60 ? '...' : ''}"`,
                refId: dmId
              });
            }
          }
        }

        // Handle @mentions
        if (content) {
          const mentionedUsernames = extractMentions(content);
          if (mentionedUsernames.length > 0) {
            const mentionedUsers = await prisma.user.findMany({
              where: { username: { in: mentionedUsernames } },
              select: { id: true, name: true }
            });
            const senderUser = await prisma.user.findUnique({
              where: { id: userId },
              select: { name: true }
            });
            const channelInfo = channelId ? await prisma.channel.findUnique({ where: { id: channelId }, select: { name: true } }) : null;
            for (const mentioned of mentionedUsers) {
              if (mentioned.id !== userId) {
                await createNotification(io, {
                  userId: mentioned.id,
                  type: 'MENTION',
                  content: `${senderUser?.name} mentioned you${channelInfo ? ` in #${channelInfo.name}` : ''}: "${content.slice(0, 80)}${content.length > 80 ? '...' : ''}"`,
                  refId: channelId || dmId
                });
              }
            }
          }
        }

      } catch (err) {
        console.error('message:new error:', err);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('message:edit', async ({ messageId, content }) => {
      try {
        const msg = await prisma.message.findUnique({ where: { id: messageId } });
        if (!msg || msg.senderId !== userId) return;
        const updated = await prisma.message.update({
          where: { id: messageId },
          data: { content, isEdited: true },
          include: {
            sender: { select: { id: true, name: true, avatar: true } },
            reactions: { include: { user: { select: { id: true, name: true } } } },
            files: true,
            replies: { include: { sender: { select: { id: true, name: true, avatar: true } } } }
          }
        });
        const room = msg.channelId ? `channel:${msg.channelId}` : `dm:${msg.directMessageId}`;
        io.to(room).emit('message:edit', updated);
      } catch (err) {
        console.error('message:edit error:', err);
      }
    });

    socket.on('message:delete', async ({ messageId }) => {
      try {
        const msg = await prisma.message.findUnique({ where: { id: messageId } });
        if (!msg) return;
        if (msg.senderId !== userId) {
          const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
          if (user.role !== 'ADMIN') return;
        }
        await prisma.message.update({
          where: { id: messageId },
          data: { isDeleted: true, content: 'This message was deleted' }
        });
        const room = msg.channelId ? `channel:${msg.channelId}` : `dm:${msg.directMessageId}`;
        io.to(room).emit('message:delete', { messageId });
      } catch (err) {
        console.error('message:delete error:', err);
      }
    });

    // ─── REACTIONS ────────────────────────────────────────────────────────
    socket.on('reaction:toggle', async ({ messageId, emoji }) => {
      try {
        const existing = await prisma.reaction.findFirst({ where: { messageId, userId, emoji } });
        if (existing) {
          await prisma.reaction.delete({ where: { id: existing.id } });
        } else {
          await prisma.reaction.create({ data: { emoji, userId, messageId } });
        }
        const msg = await prisma.message.findUnique({
          where: { id: messageId },
          include: { reactions: { include: { user: { select: { id: true, name: true } } } } }
        });
        const room = msg.channelId ? `channel:${msg.channelId}` : `dm:${msg.directMessageId}`;
        io.to(room).emit('reaction:update', { messageId, reactions: msg.reactions });
      } catch (err) {
        console.error('reaction:toggle error:', err);
      }
    });

    // ─── CALL SIGNALING ───────────────────────────────────────────────────
    socket.on('call:initiate', async ({ targetId, callType, dmId, channelId, callId }) => {
      const targetSocket = onlineUsers.get(targetId);
      if (targetSocket) {
        io.to(targetSocket).emit('call:incoming', { callerId: userId, callType, dmId, channelId, callId });
        // Notify if target is not online in active window
        const senderUser = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, name: true, username: true, avatar: true } });
        await createNotification(io, {
          userId: targetId,
          type: 'CALL',
          content: `${senderUser?.name} is calling you`,
          refId: callId
        });
      }

      // Create a persistent call message in chat
      try {
        const callMsg = await prisma.message.create({
          data: {
            content: `Outgoing ${callType.toLowerCase()} call...`,
            senderId: userId,
            type: 'CALL',
            callId,
            ...(channelId ? { channelId } : {}),
            ...(dmId ? { directMessageId: dmId } : {})
          },
          include: {
            sender: { select: { id: true, name: true, username: true, avatar: true, title: true } }
          }
        });
        const room = channelId ? `channel:${channelId}` : `dm:${dmId}`;
        io.to(room).emit('message:new', callMsg);
      } catch (err) {
        console.error('Failed to create call message:', err);
      }
    });

    socket.on('call:accept', async ({ callerId, callId }) => {
      const callerSocket = onlineUsers.get(callerId);
      if (callerSocket) io.to(callerSocket).emit('call:accepted', { accepterId: userId, callId });

      try {
        // Find and update the call message to active
        const msg = await prisma.message.findFirst({ where: { callId, type: 'CALL' }, orderBy: { createdAt: 'desc' } });
        if (msg) {
          const updated = await prisma.message.update({
            where: { id: msg.id },
            data: { content: 'Call in progress' },
            include: { sender: { select: { id: true, name: true, avatar: true } } }
          });
          const room = updated.channelId ? `channel:${updated.channelId}` : `dm:${updated.directMessageId}`;
          io.to(room).emit('message:edit', updated);
        }
      } catch (err) {
        console.error('Error updating call accept message:', err);
      }
    });

    socket.on('call:decline', async ({ callerId, callId }) => {
      const callerSocket = onlineUsers.get(callerId);
      if (callerSocket) io.to(callerSocket).emit('call:declined', { declinerId: userId, callId });

      try {
        const msg = await prisma.message.findFirst({ where: { callId, type: 'CALL' }, orderBy: { createdAt: 'desc' } });
        if (msg) {
          const updated = await prisma.message.update({
            where: { id: msg.id },
            data: { content: 'Missed call' },
            include: { sender: { select: { id: true, name: true, avatar: true } } }
          });
          const room = updated.channelId ? `channel:${updated.channelId}` : `dm:${updated.directMessageId}`;
          io.to(room).emit('message:edit', updated);
        }
      } catch (err) {
        console.error('Error updating call decline message:', err);
      }
    });

    socket.on('call:end', async ({ callId, participants }) => {
      participants?.forEach(pid => {
        const pSocket = onlineUsers.get(pid);
        if (pSocket && pid !== userId) io.to(pSocket).emit('call:ended', { callId });
      });

      try {
        const call = await prisma.call.findUnique({ where: { id: callId } });
        if (!call) return;

        const start = new Date(call.startedAt);
        const end = new Date();
        const durationMs = end - start;
        const mins = Math.floor(durationMs / 60000);
        const secs = Math.floor((durationMs % 60000) / 1000);
        const durationStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

        const msg = await prisma.message.findFirst({ where: { callId, type: 'CALL' }, orderBy: { createdAt: 'desc' } });
        if (msg) {
          const statusText = msg.content === 'Call in progress' ? `Call ended • ${durationStr}` : 'Missed call';
          const updated = await prisma.message.update({
            where: { id: msg.id },
            data: { content: statusText },
            include: { sender: { select: { id: true, name: true, avatar: true } } }
          });
          const room = updated.channelId ? `channel:${updated.channelId}` : `dm:${updated.directMessageId}`;
          io.to(room).emit('message:edit', updated);
        }
      } catch (err) {
        console.error('Error updating call end message:', err);
      }
    });

    // WebRTC relay
    socket.on('webrtc:offer', ({ targetId, offer, callId }) => {
      const s = onlineUsers.get(targetId);
      if (s) io.to(s).emit('webrtc:offer', { fromId: userId, offer, callId });
    });

    socket.on('webrtc:answer', ({ targetId, answer, callId }) => {
      const s = onlineUsers.get(targetId);
      if (s) io.to(s).emit('webrtc:answer', { fromId: userId, answer, callId });
    });

    socket.on('webrtc:ice-candidate', ({ targetId, candidate, callId }) => {
      const s = onlineUsers.get(targetId);
      if (s) io.to(s).emit('webrtc:ice-candidate', { fromId: userId, candidate, callId });
    });

    // ─── STATUS ───────────────────────────────────────────────────────────
    socket.on('status:update', async ({ status, statusMsg }) => {
      try {
        const valid = ['ONLINE', 'AWAY', 'DND', 'OFFLINE'];
        if (!valid.includes(status)) return;
        await prisma.user.update({ where: { id: userId }, data: { status, statusMsg } });
        io.emit('user:status', { userId, status, statusMsg });
      } catch (err) {
        console.error('status:update error:', err);
      }
    });

    // Join new channel room (after creating/joining)
    socket.on('channel:join', ({ channelId }) => {
      socket.join(`channel:${channelId}`);
    });

    // ─── DISCONNECT ───────────────────────────────────────────────────────
    socket.on('disconnect', async () => {
      onlineUsers.delete(userId);
      try {
        // Small delay to avoid marking offline on page refresh
        setTimeout(async () => {
          if (!onlineUsers.has(userId)) {
            await prisma.user.update({ where: { id: userId }, data: { status: 'OFFLINE' } });
            io.emit('user:status', { userId, status: 'OFFLINE' });
          }
        }, 3000);
      } catch (err) {
        console.error('disconnect error:', err);
      }
    });
  });
}

module.exports = { setupSocketHandlers };
