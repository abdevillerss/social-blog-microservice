const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

const validtoken = (req, res, next) => {
    // Corrected the spelling to 'authorization'
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        logger.warn(" invalid token: No token provided");
        // Added 'return' to stop execution
        return res.status(401).json({
            success: false,
            message: "Access denied. No token provided."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        // This block runs after verification
        if (err) {
            // This now correctly handles verification errors (e.g., expired token)
            logger.info("Token verification failed: ", err.message);
            return res.status(403).json({ 
                success: false,
                message: "Invalid token."
            });
        }
        
        // This code now runs ONLY on successful verification
        req.user = user;
        next();
    });
};

module.exports = { validtoken };