// Corrected api-gateway/src/server.js

require('dotenv').config();
const cors = require('cors');
const express = require('express');
const Redis = require('ioredis');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const proxy = require('express-http-proxy');

const logger = require('./utils/logger');
// FIX 1: The auth middleware is exported as an object { validtoken }
const { validtoken } = require('./middleware/authMiddleware'); 
const errorHandler = require('./middleware/errorHandler');
// FIX 2: Removed the incorrect and problematic import from the post-service
// const { validate } = require('../../post-service/src/models/postschema');

const app = express();
const port = process.env.PORT || 3000;

const redisClient = new Redis(process.env.REDIS_URI);

app.use(helmet());
app.use(cors());
app.use(express.json());

const endpointRateLimit = rateLimit({ /* ... your rate limit config ... */ });
app.use(endpointRateLimit);

app.use((req, res, next) => {
    logger.info(`Received ${req.method} request to ${req.url}`);
    next();
});

const proxyOptions = {
    proxyReqPathResolver: (req) => req.originalUrl.replace(/^\/v1/, "/api"),
    proxyErrorHandler: (err, res, next) => {
        logger.error(`Proxy error occurred: ${err.message}`);
        return res.status(500).json({ message: "Internal error occurred" });
    },
};

// --- Proxy for Public Authentication Routes ---
app.use('/v1/auth', proxy(process.env.IDENTITY_SERVICE_URI, proxyOptions));

// --- Proxy for Protected Post Routes ---
app.use(
    '/v1/posts',
    validtoken, // FIX 3: Use the correctly imported 'validtoken' function
    proxy(process.env.POST_SERVICE_URI, {
        ...proxyOptions,
        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            // This function runs AFTER validtoken has successfully run and set req.user
            if (srcReq.user && srcReq.user.userId) {
                // Now we can safely add the verified user ID to the header
                proxyReqOpts.headers['x-user-id'] = srcReq.user.userId;
            }
            return proxyReqOpts;
        },
    })
);

// for media 
app.use(
    '/v1/media',
    validtoken, // FIX 3: Use the correctly imported 'validtoken' function
    proxy(process.env.MEDIA_SERVICE_URI, {
        ...proxyOptions,
        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            // This function runs AFTER validtoken has successfully run and set req.user
            if (srcReq.user && srcReq.user.userId) {
                // Now we can safely add the verified user ID to the header
                proxyReqOpts.headers['x-user-id'] = srcReq.user.userId;
            }
        // Safely get the content-type header, defaulting to an empty string if it's not present.
const contentType = srcReq.headers['content-type'] || '';

// Check if the header does NOT start with 'multipart/form-data'
if (!contentType.startsWith('multipart/form-data')) {
    // If it doesn't, set the proxy request's content-type to JSON.
    proxyReqOpts.headers['content-type'] = "application/json";
}
            return proxyReqOpts;
        },
        parseReqBody: false
    })
);

app.use(
    '/v1/search',
    validtoken, // FIX 3: Use the correctly imported 'validtoken' function
    proxy(process.env.SEARCH_SERVICE_URI, {
        ...proxyOptions,
        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            // This function runs AFTER validtoken has successfully run and set req.user
            if (srcReq.user && srcReq.user.userId) {
                // Now we can safely add the verified user ID to the header
                proxyReqOpts.headers['x-user-id'] = srcReq.user.userId;
            }
            return proxyReqOpts;
        },
    })
);

app.use(errorHandler);

app.listen(port, () => {
    logger.info(`Gateway running on port ${port}`);
    logger.info(`Identity service target: ${process.env.IDENTITY_SERVICE_URI}`);
    logger.info(`Post service target: ${process.env.POST_SERVICE_URI}`);
     logger.info(`Post service target: ${process.env.MEDIA_SERVICE_URI}`);
          logger.info(`Post service target: ${process.env.SEARCH_SERVICE_URI}`);

});
