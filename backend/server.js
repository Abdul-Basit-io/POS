import http from "http";
import app from "./src/app.js";
import config from "./src/config/config.js";
import { initSocket } from "./src/sockets/socket.js";

// Socket.IO needs the raw http.Server, not the Express app itself — this is
// the only reason this file changes. Express's request handling behavior is
// completely unaffected; httpServer just wraps `app` as its listener.
const httpServer = http.createServer(app);

initSocket(httpServer);

httpServer.listen(config.PORT, () => {
  console.log("App is running on port", config.PORT);
});