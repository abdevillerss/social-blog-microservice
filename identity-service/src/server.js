require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const logger = require("./utils/logger");
const helmet = require("helmet");
const cors = require("cors");
const { RateLimiterRedis } = require("rate-limiter-flexible");
const rateLimit  = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const { Redis } = require("ioredis");
const route = require("./routes/identity-service");
const errorHandle = require("./middlewares/errorHandle");

const app = express();

// ------------------
const port = process.env.PORT || 3001;

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => logger.info("Connected to MongoDB"))
  .catch((e) => logger.error("Connection to DB failed", e));

// Redis client
const redisClient = new Redis(process.env.REDIS_URI);

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json())

app.use((req, res, next) => {
  logger.info(`Received ${req.method} to ${req.url}`);
  logger.info(`Body: ${JSON.stringify(req.body)}`);
  next();
});

// ---- GLOBAL RATE LIMITING WITH rate-limiter-flexible ----
const rateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: "rate-limit",
  points: 10, // requests
  duration: 1, // per second
});

app.use((req, res, next) => {
  rateLimiter
    .consume(req.ip)
    .then(() => next())
    .catch(() => {
      logger.warn(`Rate limit exceeded from IP ${req.ip}`);
      res.status(429).json({
        success: false,
        message: "Rate limit exceeded from this IP",
      });
    });
});

// ---- ENDPOINT-SPECIFIC RATE LIMITING WITH express-rate-limit ----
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

// Apply rate limit only to register endpoint
app.use("/api/auth/register", endpointRateLimit);

// Routes
app.use("/api/auth", route);

// Error handler
app.use(errorHandle);

// Start server
app.listen(port, () => {
  logger.info(`Server running on port ${port}`);
});

// Handle unhandled rejections
process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", promise, "reason:", reason);
});
