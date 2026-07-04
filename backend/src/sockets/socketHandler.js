import jwt from 'jsonwebtoken';
import config from '../config/config.js';
import userModel from '../models/user.model.js';

// Socket auth mirrors the HTTP `authenticate` middleware's contract: same
// JWT secret, same access-token payload shape ({ userId, sessionId, role }).
// The client is expected to send the same access token it already holds in
// memory for REST calls, via `io(url, { auth: { token } })`.
export const registerSocketHandlers = (io) => {
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication token is required'));
      }

      const decoded = jwt.verify(token, config.JWT_SECRET);
      const user = await userModel.findById(decoded.userId).select('role store status');

      if (!user || user.status === 'disabled') {
        return next(new Error('Invalid or disabled user'));
      }

      socket.user = {
        userId: user._id.toString(),
        role: user.role,
        store: user.store ? user.store.toString() : null,
      };

      return next();
    } catch (error) {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, store } = socket.user;

    // Every user always gets their own room for personal notifications.
    socket.join(`user:${userId}`);

    // store_owner always has a store; admin may or may not (admins aren't
    // tied to a single store) — only join if one exists.
    if (store) {
      socket.join(`store:${store}`);
    }
  });
};