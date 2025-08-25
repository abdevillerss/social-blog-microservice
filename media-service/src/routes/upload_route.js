const express= require('express');
const multer= require('multer');

const logger= require('../utils/logger');
const {uploadmedia}= require('../controller/media-controller');
const authentication= require('../middleware/auth-middleware');


const router= express.Router();
const upload = multer({
    storage : multer.memoryStorage(),
    limits :{
        fileSize: 20 * 1024 * 1024
    }
}).single('file')

// The correct way to use Multer as middleware
router.post('/upload', 
    authentication, // This runs first
    upload,         // This runs second, parsing the file
    (req, res, next) => { // This is a new handler for Multer-specific errors
        // Multer handles the upload and puts the file on req.file
        // If an error occurs, it's passed to Express's error handler
        // If there's no error, we can proceed
        // If your Multer instance handles errors with a callback (like below), you would handle it here.
        // A simpler pattern is to use a global error handler for all Multer errors.
        next();
    },
    uploadmedia // This runs last, after Multer has processed the file
);

// A simple way to handle Multer errors globally
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        logger.error('Multer error:', error.message);
        return res.status(400).json({
            success: false,
            message: "A multer error occurred",
            error: error.message
        });
    }
    next(error);
});


module.exports= router;