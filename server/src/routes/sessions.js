const express = require('express');
const router = express.Router();
const Session = require('../models/Session');
const Event = require('../models/Event');

// GET /api/sessions
// Returns all sessions sorted by last_seen desc, projected to required fields only.
router.get('/', async (req, res) => {
  try {
    const sessions = await Session.find(
      {},
      { session_id: 1, first_seen: 1, last_seen: 1, event_count: 1, pages_visited: 1, _id: 0 }
    ).sort({ last_seen: -1 });

    return res.json(sessions);
  } catch (error) {
    console.error('GET /api/sessions error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/sessions/:session_id/events
// Returns all events for the given session, sorted by timestamp ascending (user journey order).
router.get('/:session_id/events', async (req, res) => {
  try {
    const { session_id } = req.params;

    // Verify the session exists first so we can give a proper 404
    const exists = await Session.exists({ session_id });
    if (!exists) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const events = await Event.find(
      { session_id },
      { _id: 0, __v: 0 }
    ).sort({ timestamp: 1 });

    return res.json(events);
  } catch (error) {
    console.error(`GET /api/sessions/${req.params.session_id}/events error:`, error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
