const { Server } = require("socket.io");

const { verifyToken } = require("./tokenService");

let io;

const getAllowedOrigins = () =>
  (process.env.CLIENT_URL || "http://localhost:5173,http://localhost")
    .split(",")
    .map((origin) => origin.trim());

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true
    }
  });

  io.use((socket, next) => {
    try {
      const rawToken = socket.handshake.auth?.token || socket.handshake.headers.authorization || "";
      const token = rawToken.replace("Bearer ", "").trim();

      if (!token) {
        next(new Error("Unauthorized"));
        return;
      }

      socket.user = verifyToken(token);
      next();
    } catch (_error) {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.join("dashboard");
    socket.join(`user:${socket.user.id}`);

    socket.on("pipeline:subscribe", (pipelineId) => {
      socket.join(`pipeline:${pipelineId}`);
    });

    socket.on("pipeline:unsubscribe", (pipelineId) => {
      socket.leave(`pipeline:${pipelineId}`);
    });

    socket.emit("connected", {
      message: "Realtime connection established"
    });
  });

  return io;
};

const getIO = () => io;

const emitPipelineEvent = (pipelineId, event, payload) => {
  io?.to("dashboard").to(`pipeline:${pipelineId}`).emit(event, payload);
};

const emitUserEvent = (userId, event, payload) => {
  io?.to(`user:${userId}`).emit(event, payload);
};

module.exports = {
  initSocket,
  getIO,
  emitPipelineEvent,
  emitUserEvent
};
