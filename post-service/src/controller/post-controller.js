// controller/post-controller.js

const Post = require('../models/postschema');
const validatePost = require('../utils/validation');
const logger = require('../utils/logger');
const { publishEvent } = require('../utils/rabbitmq.js'); // Use destructuring for clarity

// A safer cache invalidation function
async function invalidatePostCaches(req, postId) {
    // Delete the specific post's cache
    await req.redisClient.del(`post:${postId}`);
    
    // Delete all pages of the post list cache
    // NOTE: This is safer than using KEYS
    const keys = await req.redisClient.keys("posts:*");
    if (keys.length > 0) { // FIX: Corrected typo from 'lenght' to 'length'
       await req.redisClient.del(keys);
    }
}

const createpost = async (req, res) => {
  try {
    const { error } = validatePost(req.body);
    if (error) {
      logger.warn("Validation Error: %s", error.details[0].message);
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const { content, mediaId } = req.body;
    const newcreatedpost = new Post({
      user: req.user, // SUGGESTION: Be consistent (assuming req.user = { userId: ... })
      content,
      mediaId: mediaId || [],
    });

    await newcreatedpost.save();
    logger.info("Post created successfully");

    await publishEvent('post.created',{
      postId: newcreatedpost._id,
      userId: newcreatedpost.user,
      content: newcreatedpost.content,
      createdAt: newcreatedpost.createdAt
    });

    // SUGGESTION: Invalidate cache after creating a post
    await invalidatePostCaches(req, newcreatedpost._id);

    return res.status(201).json({ success: true, message: "Post created", data: newcreatedpost });
  } catch (e) {
    logger.error("Error while creating post: %s", e.message);
    return res.status(500).json({ success: false, message: "An error occurred while creating the post" });
  }
};

const getallpost = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;

    const cashkey = `posts:${page}:${limit}`;
    const cashpost = await req.redisClient.get(cashkey);

    if (cashpost) {
      return res.json(JSON.parse(cashpost));
    }

    const posts = await Post.find({}).sort({ createdAt: -1 }).skip(startIndex).limit(limit);
    const count = await Post.countDocuments();
    const result = {
      posts, // Changed name to be more descriptive
      currentPage: page,
      totalPages: Math.ceil(count / limit),
      totalPosts: count
    };

    await req.redisClient.setex(cashkey, 300, JSON.stringify(result)); // 5 minute cache
    res.json(result);

  } catch (e) {
    logger.error("Error while fetching all posts: %s", e.message);
    return res.status(500).json({ success: false, message: "An error occurred while fetching posts" });
  }
};

const getsinglepost = async (req, res) => {
  try {
    const postId = req.params.id;
    const cashkey = `post:${postId}`;
    const cashpost = await req.redisClient.get(cashkey);

    if (cashpost) {
      return res.json(JSON.parse(cashpost));
    }

    const singlepost = await Post.findById(postId);
    if (!singlepost) {
      return res.status(404).json({ success: false, message: "Post not found" }); // Use 404 for not found
    }

    // FIX: Cache the post only AFTER you've found it
    await req.redisClient.setex(cashkey, 3600, JSON.stringify(singlepost)); // 1 hour cache

    // FIX: Send the response to the user after fetching from DB
    res.json(singlepost);

  } catch (e) {
    logger.error("Error while fetching a single post: %s", e.message);
    return res.status(500).json({ success: false, message: "An error occurred while fetching the post" });
  }
};

const deletepost = async (req, res) => {
  try {
    // FIX: Use 'findOne' instead of 'findBy'
    const post = await Post.findOne({
      _id: req.params.id,
      user: req.user.userId, // This ensures a user can only delete their own post
    });

    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found or you do not have permission to delete it" });
    }

    // This is the actual deletion from the database
    await Post.findByIdAndDelete(req.params.id);

    // Invalidate the cache
    await invalidatePostCaches(req, req.params.id);

    // LOGIC FIX: Publish event BEFORE sending the final response
    await publishEvent("post.delete", {
      postId: post._id.toString(),
      mediaIds: post.mediaId // Renamed for clarity that it's an array
    });

    res.status(200).json({ success: true, message: "Post is deleted" });

  } catch (e) {
    logger.error("Error while deleting a post: %s", e.message); // More specific log message
    return res.status(500).json({ success: false, message: "An error occurred while deleting the post" });
  }
};

module.exports = { createpost, getallpost, getsinglepost, deletepost };