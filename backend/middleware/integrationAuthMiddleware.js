const crypto = require("crypto");

const ApiError = require("../utils/ApiError");
const Integration = require("../models/Integration");
const mongoose = require("mongoose");

const readToken = (req) => {
  const bearerToken = req.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  return bearerToken || req.get("x-visualizer-key")?.trim() || "";
};

const tokensMatch = (expected, received) => {
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
};

const authenticateIntegration = async (req, _res, next) => {
  try {
    let expectedToken = process.env.GITHUB_ACTIONS_INGEST_TOKEN?.trim();

    if (!expectedToken) {
      // Avoid database lookup when not connected (e.g., during unit tests)
      if (mongoose.connection.readyState !== 1) {
        next(new ApiError(503, "GitHub Actions ingestion is not configured"));
        return;
      }

      // fallback to DB-stored token if available
      const config = await Integration.findOne({ name: "github-actions" }).select("token").lean();

      if (config?.token) {
        expectedToken = config.token.trim();
      }
    }

    if (!expectedToken) {
      next(new ApiError(503, "GitHub Actions ingestion is not configured"));
      return;
    }

    const receivedToken = readToken(req);

    if (!receivedToken || !tokensMatch(expectedToken, receivedToken)) {
      next(new ApiError(401, "Invalid integration token"));
      return;
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  authenticateIntegration
};
