import { getIO } from '../sockets/socket.js';

// Thin wrapper around Socket.IO room emission. This is the ONLY place in the
// codebase allowed to touch `io` directly for notifications — controllers
// never emit, and the service only ever calls these three functions, per
// the "Controllers must NOT emit socket events directly" requirement.
//
// Every function no-ops safely if the socket server hasn't been initialized
// (e.g. during tests, or if `initSocket()` hasn't run yet) rather than
// throwing and breaking the underlying DB write that triggered it.

export const emitNotificationNew = (notification) => {
  const io = getIO();
  if (!io) return;

  io.to(`user:${notification.recipient.toString()}`).emit('notification:new', notification);
};

export const emitNotificationRead = (userId, notificationId) => {
  const io = getIO();
  if (!io) return;

  io.to(`user:${userId.toString()}`).emit('notification:read', { notificationId });
};

export const emitNotificationReadAll = (userId) => {
  const io = getIO();
  if (!io) return;

  io.to(`user:${userId.toString()}`).emit('notification:read-all', {});
};