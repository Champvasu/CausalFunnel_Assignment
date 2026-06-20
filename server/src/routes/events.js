const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const Session = require('../models/Session');

// POST /api/events
// Accepts a single event object OR an array of event objects.
router.post('/', async (req, res) => {
  try {
    // Normalise to array regardless of input shape
    const raw = req.body;
    const items = Array.isArray(raw) ? raw : [raw];

    if (items.length === 0) {
      return res.status(400).json({ error: 'No events provided' });
    }

    // Validate each item has required fields
    for (const ev of items) {
      if (!ev.session_id || !ev.type || !ev.page_url) {
        return res.status(400).json({
          error: 'Each event must have session_id, type, and page_url'
        });
      }
      if (!['page_view', 'click'].includes(ev.type)) {
        return res.status(400).json({
          error: `Invalid event type "${ev.type}". Must be page_view or click`
        });
      }
    }

    const userAgent = req.headers['user-agent'] || '';

    // Build documents for bulk insert
    const docs = items.map((ev) => ({
      session_id: ev.session_id,
      type: ev.type,
      page_url: ev.page_url,
      timestamp: ev.timestamp ? new Date(ev.timestamp) : new Date(),
      x: ev.type === 'click' ? ev.x : undefined,
      y: ev.type === 'click' ? ev.y : undefined,
      viewport_width: ev.viewport_width,
      viewport_height: ev.viewport_height,
      element_tag: ev.type === 'click' ? ev.element_tag : undefined,
      element_text: ev.type === 'click' ? ev.element_text : undefined,
      element_id: ev.type === 'click' ? ev.element_id : undefined,
      element_class: ev.type === 'click' ? ev.element_class : undefined
    }));

    // 1. Bulk-insert all events
    await Event.insertMany(docs, { ordered: false });

    // 2. Atomic session upsert per unique session_id in this batch.
    //    Group events by session to compute per-session aggregates.
    const sessionMap = new Map();
    for (const ev of docs) {
      const ts = ev.timestamp;
      if (!sessionMap.has(ev.session_id)) {
        sessionMap.set(ev.session_id, {
          minTs: ts,
          maxTs: ts,
          count: 1,
          pages: new Set([ev.page_url])
        });
      } else {
        const s = sessionMap.get(ev.session_id);
        if (ts < s.minTs) s.minTs = ts;
        if (ts > s.maxTs) s.maxTs = ts;
        s.count += 1;
        s.pages.add(ev.page_url);
      }
    }

    // Fire upserts concurrently – one per unique session_id in the batch
    const upsertOps = [...sessionMap.entries()].map(([session_id, agg]) =>
      Session.findOneAndUpdate(
        { session_id },
        {
          $setOnInsert: { first_seen: agg.minTs, user_agent: userAgent },
          $set:         { last_seen: agg.maxTs },
          $inc:         { event_count: agg.count },
          $addToSet:    { pages_visited: { $each: [...agg.pages] } }
        },
        { upsert: true, new: false }
      )
    );

    await Promise.all(upsertOps);

    return res.status(201).json({ inserted: docs.length });
  } catch (error) {
    console.error('Error recording events:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
