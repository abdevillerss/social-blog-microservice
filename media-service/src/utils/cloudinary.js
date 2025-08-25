const cloudinary = require('cloudinary').v2;
const logger = require('./logger');

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadtocloudinary = (file) => {
    return new Promise((resolve, reject) => {
        if (!file) {
            return reject(new Error("No file provided for upload."));
        }
        
        const uploadStream = cloudinary.uploader.upload_stream({
                resource_type: "auto"
            },
            (error, result) => {
                if (error) {
                    logger.error("Cloudinary upload error occurred", error);
                    reject(error);
                } else {
                    resolve(result);
                }
            }
        );

        uploadStream.end(file.buffer);
    });
};

const deleteFromCloudinary = (public_id) => {
    return new Promise((resolve, reject) => {
        if (!public_id) {
            return reject(new Error("Public ID is required to delete a file."));
        }

        cloudinary.uploader.destroy(public_id, (error, result) => {
            if (error) {
                logger.error("Cloudinary delete error occurred", error);
                reject(error);
            } else {
                resolve(result);
            }
        });
    });
};

module.exports = {
    uploadtocloudinary,
    deleteFromCloudinary
};