
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((origin) => origin.trim()),
      credentials: true,
    },
    serveClient: false,
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) throw new Error('Missing token');
      const payload = jwt.verify(token, env.accessSecret);
      const user = await User.findById(payload.sub).select('name role');
      if (!user) throw new Error('Unknown user');
      socket.user = { id: user.id, name: user.name, role: user.role };
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.emit('session:ready', {
      user: socket.user,
      time: new Date().toISOString(),
    });

    socket.on('site:join', (siteId) => {
      if (!siteId || typeof siteId !== 'string') return;
      for (const room of socket.rooms) {
        if (room.startsWith('site:')) socket.leave(room);
      }
      socket.join(`site:${siteId}`);
      socket.emit('site:joined', { siteId });
    });

    socket.on('site:leave', (siteId) => {
      if (!siteId || typeof siteId !== 'string') return;
      socket.leave(`site:${siteId}`);
    });
  });

  return io;
}

export function emitSiteUpdate(io, siteId) {
  io.to(`site:${siteId}`).emit('site:update', {
    siteId: String(siteId),
    at: new Date().toISOString(),
  });
}

export function emitNotification(io, siteId, notification) {
  io.to(`site:${siteId}`).emit('notification:new', notification);
}
