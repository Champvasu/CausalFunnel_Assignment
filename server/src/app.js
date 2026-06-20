const express = require('express');
const cors    = require('cors');
const path    = require('path');

const eventsRouter   = require('./routes/events');
const sessionsRouter = require('./routes/sessions');
const heatmapRouter  = require('./routes/heatmap');

const app = express();

// CORS setup
const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
app.use(cors({
  origin: allowedOrigin,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));

// allow ingestion from any origin
app.use('/api/events', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  next();
});

app.use(express.json());

// static assets
app.get('/tracker.js', (req, res) => {
  res.sendFile(path.join(__dirname, '../../tracker/tracker.js'));
});

app.get('/demo', (req, res) => {
  res.sendFile(path.join(__dirname, '../../tracker/demo.html'));
});

// routes
app.use('/api/events',   eventsRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/heatmap',  heatmapRouter);

// health check
app.get('/health', (_req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
