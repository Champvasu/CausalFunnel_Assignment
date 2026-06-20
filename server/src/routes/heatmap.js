const express = require('express');
const router = express.Router();
const Event = require('../models/Event');

// GET /api/heatmap/pages
// Returns distinct page_url values that have at least one click event.
// Must be registered BEFORE /:anything routes to avoid being shadowed.
router.get('/pages', async (req, res) => {
  try {
    const pages = await Event.distinct('page_url', { type: 'click' });
    return res.json(pages);
  } catch (error) {
    console.error('GET /api/heatmap/pages error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/heatmap?page_url=<url>
// Returns all click events for the given page, projected to { x, y, timestamp } only.
router.get('/', async (req, res) => {
  try {
    const { page_url } = req.query;

    if (!page_url) {
      return res.status(400).json({ error: 'page_url query parameter is required' });
    }

    const clicks = await Event.find(
      { page_url, type: 'click' },
      { x: 1, y: 1, timestamp: 1, _id: 0 }
    );

    return res.json(clicks);
  } catch (error) {
    console.error('GET /api/heatmap error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
