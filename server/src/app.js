const express = require('express');
const cors    = require('cors');
const path    = require('path');

const eventsRouter   = require('./routes/events');
const sessionsRouter = require('./routes/sessions');
const heatmapRouter  = require('./routes/heatmap');

const app = express();

// ── CORS ─────────────────────────────────────────────────────────────────────
// In dev CLIENT_ORIGIN=http://localhost:5173; in production set it to your
// deployed dashboard URL so the browser doesn't block the API calls.
const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(cors({
  origin: allowedOrigin,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));

// Also allow the demo page (same server, different path) to POST events.
// sendBeacon sends with Content-Type: text/plain, so we accept that too.
app.use('/api/events', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  next();
});

app.use(express.json());

// ── Static files (tracker + demo) ────────────────────────────────────────────
app.get('/tracker.js', (req, res) => {
  res.sendFile(path.join(__dirname, '../../tracker/tracker.js'));
});

app.get('/demo', (req, res) => {
  res.sendFile(path.join(__dirname, '../../tracker/demo.html'));
});

// ── API routes ────────────────────────────────────────────────────────────────
app.use('/api/events',   eventsRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/heatmap',  heatmapRouter);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Error handler ─────────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
