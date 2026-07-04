require("dotenv").config();

const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const analyticsRoutes = require("./routes/analyticsRoutes");
const authRoutes = require("./routes/authRoutes");
const buildRoutes = require("./routes/buildRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const healthRoutes = require("./routes/healthRoutes");
const integrationRoutes = require("./routes/integrationRoutes");
const pipelineRoutes = require("./routes/pipelineRoutes");
const { errorHandler } = require("./middleware/errorMiddleware");
const notFound = require("./middleware/notFoundMiddleware");
const logger = require("./services/logger");

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173,http://localhost")
  .split(",")
  .map((origin) => origin.trim());

const isLocalhostOrigin = (origin) => {
  if (!origin) return false;
  try {
    const u = new URL(origin);
    return u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "0.0.0.0";
  } catch (e) {
    return false;
  }
};

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // allow non-browser requests (e.g. curl, server-to-server)
      if (!origin) {
        callback(null, true);
        return;
      }

      // exact match from configured CLIENT_URL
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      // in development allow any localhost origin (different ports)
      if (process.env.NODE_ENV !== "production" && isLocalhostOrigin(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin not allowed"));
    },
    credentials: true
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  morgan("combined", {
    stream: {
      write: (message) => logger.http(message.trim())
    }
  })
);

app.get("/api", (_req, res) => {
  res.json({
    message: "DevOps Pipeline Visualizer API",
    version: "1.0.0",
    docs: "/backend/docs/openapi.yaml"
  });
});

app.use("/api/health", healthRoutes);
app.use("/api/integrations", integrationRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/pipelines", pipelineRoutes);
app.use("/api/builds", buildRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
