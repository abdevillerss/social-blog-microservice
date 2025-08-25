require('dotenv').config();

const express = require("express");
const mongoose = require("mongoose");
const helmet = require("helmet");
const cors = require("cors");
const { Redis } = require("ioredis");
const { RateLimiterRedis } = require("rate-limiter-flexible");
const { rateLimit } = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");

const logger = require('./utils/logger');
const postroute = require("./routes/post-routes");
const errorHandle = require("./middleware/errorHandle");
const { createpost, getallpost, getsinglepost } = require('./controller/post-controller');
const { connectionrabbit } = require('./utils/rabbitmq');

const app = express();
const port = process.env.port || 3002;

mongoose.connect(process.env.MONGO_URI)
  .then(() => logger.info("Connected to MongoDB"))
  .catch((e) => logger.error("Connection to DB failed", e));

const redisClient = new Redis(process.env.REDIS_URI);

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  logger.info(`Received ${req.method} to ${req.url}`);
  logger.info(`Body: ${JSON.stringify(req.body)}`);
  next();
});

const endpointRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Request limit reached from ${req.ip}`);
    res.status(429).json({
      success: false,
      message: "Express rate limit exceeded from this IP",
    });
  },
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
  }),
});

// Routes
app.use('/api/posts/createpost', endpointRateLimit);

app.use('/api/posts', (req, res, next) => {
  req.redisClient = redisClient,
    next()
}, postroute);

app.use(errorHandle);

// Start server
async function startServer() {
  try {
    await connectionrabbit();
    app.listen(port, () => {
      logger.info(`Server running on port ${port}`);
      console.log(`Server running on port ${port}`);
    });
  } catch (e) {
    console.error('Full RabbitMQ connection error:', e); // Using console.error to make sure it prints
    logger.error('Failed to connect to RabbitMQ', { error: e.message });
  }
}

startServer();

// Handle unhandled rejections
process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", promise, "reason:", reason);
});