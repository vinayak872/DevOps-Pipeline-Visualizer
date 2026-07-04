const logger = require("../services/logger");

const errorHandler = (error, _req, res, _next) => {
  const statusCode = error.statusCode || 500;

  logger.error(error.stack || error.message);

  if (error.name === "ValidationError") {
    res.status(400).json({
      message: "Validation failed",
      details: Object.values(error.errors).map((entry) => entry.message)
    });
    return;
  }

  if (error.name === "CastError") {
    res.status(400).json({
      message: "Invalid resource identifier"
    });
    return;
  }

  res.status(statusCode).json({
    message: error.message || "Internal server error",
    details: error.details || null
  });
};

module.exports = {
  errorHandler
};

