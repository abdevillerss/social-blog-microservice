const { uploadtocloudinary } = require('../utils/cloudinary');
const logger = require('../utils/logger');
const Media = require('../models/media'); // Make sure you are importing your Media model

const uploadmedia = async (req, res) => {
    logger.info("--- Starting media upload process ---");

    try {
        if (!req.file) {
            logger.error("No file found in the request.");
            return res.status(400).json({
                success: false,
                message: "No file uploaded."
            });
        }

        const { originalname, mimetype } = req.file;
        const userId = req.user;
        logger.info(`File details received: ${originalname}, Type: ${mimetype}`);

        // --- Step 1: Cloudinary Upload ---
        logger.info("1. About to upload to Cloudinary...");
        const uploadmediafinal = await uploadtocloudinary(req.file);
        logger.info(`2. Successfully uploaded to Cloudinary. Public ID: ${uploadmediafinal.public_id}`);

        // --- Step 2: Prepare Document ---
        const newlyuploadfile = new Media({
            publicId: uploadmediafinal.public_id,
            originalname,
            mimeType: mimetype,
            url: uploadmediafinal.secure_url,
            userId
        });
        logger.info("3. Mongoose document created in memory.");

        // --- Step 3: MongoDB Save ---
        logger.info("4. About to save to MongoDB...");
        await newlyuploadfile.save();
        logger.info("5. Successfully saved to MongoDB.");

        // --- Step 4: Send Response ---
        logger.info("6. Sending success response to client.");
        res.status(200).json({
            success: true,
            mediaId: newlyuploadfile._id,
            url: newlyuploadfile.url,
            message: "New file uploaded successfully."
        });

    } catch (error) {
        logger.error("--- CATCH BLOCK EXECUTED ---");
        logger.error("An error occurred:", error);
        res.status(500).json({
            success: false,
            message: "An internal server error occurred."
        });
    }
};

// This is the correct export
module.exports = { uploadmedia };