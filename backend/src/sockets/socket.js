import { Server } from 'socket.io';
import { registerSocketHandlers } from './socketHandler.js';

let io = null;

// Called once from your main server bootstrap file, e.g.:
//   const httpServer = http.createServer(app);
//   initSocket(httpServer);
//   httpServer.listen(PORT);
// Must be called AFTER app is created but on the underlying http.Server
// instance, not the Express app itself.
export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || '*',
      credentials: true,
    },
  });

  registerSocketHandlers(io);

  return io;
};

// Used by notificationEmitter.js (and anything else that needs to emit)
// instead of importing `io` as a mutable export directly — avoids stale
// references if the server is ever re-initialized (e.g. in tests).
export const getIO = () => io;