// In your file: eventHandler/event-search.js

const search = require('../models/search');
const logger = require('../utils/logger');

async function handlesearch(event) {
    // STEP 1: LOG THE INCOMING DATA to see its exact structure
    console.log("--- RAW EVENT DATA RECEIVED ---", event);

    try {
    if (!event || !event.postId) {
            logger.error('Received an invalid event: postId is missing.');
            return;
        }

        const newSearchDocument = new search({
            _id: event.postId, // Use postId for the main ID to keep them in sync
            postId: event.postId,
            userId: event.userId,
            // FIX #2: Read from the field with the typo ('constent')
            content: event.content,
            createdAt: event.createdAt
        });

        await newSearchDocument.save();
        logger.info(`Successfully indexed post with ID: ${event.postId}`);

    } catch (e) {
        // This will now log the detailed validation error
        logger.error('Error while indexing post for search:', e);
    }
}

async function handledelete(event) {
  try {
    const deletedDoc = await search.findOneAndDelete({ postId: event.postId });
    
    if (deletedDoc) {
      logger.info(`Search index deleted for post: ${event.postId}`);
    } else {
      logger.warn(`Could not find search index to delete for post: ${event.postId}`);
    }

  } catch (e) {
    logger.error("Error occurred while deleting search index", e);
  }
}
module.exports = { handlesearch, handledelete };