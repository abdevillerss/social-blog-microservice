// In: controller/search-controller.js

const Search = require('../models/search'); // Ensure 'Search' is the correct model name
const logger = require('../utils/logger');

const searchpost = async (req, res) => {
    try {
        logger.info("Search starting");

        const { query } = req.query;

        if (!query) {
            return res.status(400).json({ success: false, message: "A search query is required." });
        }

        // FIX #1: Corrected search syntax to $text and textScore
        const result = await Search.find(
            { $text: { $search: query } },
            { score: { $meta: "textScore" } }
        )
        .sort({ score: { $meta: "textScore" } })
        .limit(10);

        res.json(result);

    } catch (e) {
        // FIX #2: Corrected log and response messages
        logger.error("Error during post search: %s", e.message);
        return res.status(500).json({ 
            success: false, 
            message: "An error occurred during the search" 
        });
    }
};

module.exports = { searchpost };