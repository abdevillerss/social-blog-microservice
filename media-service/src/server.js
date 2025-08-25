require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const helmet = require("helmet");
const cors = require("cors");
const { Redis } = require("ioredis");
const rateLimit = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const cloudinary = require('cloudinary').v2;

const logger = require("./utils/logger");
const mediaroute = require("./routes/upload_route");
const errorHandle = require("./middleware/errorHandle");
const { connectionrabbit, consume } = require('./utils/rabbitmq');
const { handlePostdelete } = require('./eventHandler/event-media');

const app = express();
let server; // Declare server in the top-level scope

const port = process.env.PORT || 3003;

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => logger.info("Connected to MongoDB"))
  .catch((e) => logger.error("Connection to DB failed", e));

// Cloudinary connection test
cloudinary.api.ping()
  .then(() => logger.info("Connection to Cloudinary is working."))
  .catch(() => logger.error("Could not connect to Cloudinary."));

// Redis client
const redisClient = new Redis(process.env.REDIS_URI);

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  logger.info(`Received ${req.method} to ${req.url}`);
  next();
});

// Endpoint-specific rate limiting
const endpointRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
  }),
});

// Routes
app.use("/api/media/upload", endpointRateLimit); // Example of applying to a specific endpoint
app.use('/api/media', mediaroute);

app.use(errorHandle);

// Start server
async function startServer() {
  try {
    await connectionrabbit();
    await consume('post.delete', handlePostdelete);

    // Assign app.listen to the server variable
    server = app.listen(port, () => {
      logger.info(`Server running on port ${port}`);
    });

  } catch (e) {
    console.error('Full RabbitMQ connection error:', e);
    logger.error('Failed to connect to RabbitMQ', { error: e.message });
  }
}

startServer();

// Handle unhandled errors for graceful shutdown
const gracefulShutdown = (event, error) => {
  logger.error(`${event} received:`, error);
  if (server) {
    server.close(() => {
      logger.info("Server closed. Exiting process.");
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
};

process.on("unhandledRejection", (reason, promise) => gracefulShutdown("Unhandled Rejection", reason));
process.on("uncaughtException", (error) => gracefulShutdown("Uncaught Exception", error));