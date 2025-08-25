const joi = require('joi');

const validatePost = (data) => {
    const schema = joi.object({
        content: joi.string().min(3).max(5000).required(),
        mediaId: joi.array()
    });

    return schema.validate(data);
};

// FIX: Changed this to export the function directly for easier use
module.exports = validatePost;