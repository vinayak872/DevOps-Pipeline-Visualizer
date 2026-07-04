const mongoose = require("mongoose");

const logger = require("../services/logger");

const connectDB = async () => {
  if (process.env.NODE_ENV === "test") {
    return;
  }

  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error(
      "MONGODB_URI is not configured. Create backend/.env from backend/.env.example and set a valid MongoDB connection string."
    );
  }

  mongoose.connection.on("connected", () => {
    logger.info("MongoDB connection established");
  });

  mongoose.connection.on("error", (error) => {
    logger.error(`MongoDB error: ${error.message}`);
  });

  await mongoose.connect(mongoUri);
};

module.exports = connectDB;
