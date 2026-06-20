// Base URL is set via VITE_API_URL in .env (or .env.production for deploys).
// To point at a deployed backend, change VITE_API_URL before building.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

async function request(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${path}`);
  return res.json();
}

// GET /api/sessions
export function fetchSessions() {
  return request('/sessions');
}

// GET /api/sessions/:session_id/events
export function fetchSessionEvents(sessionId) {
  return request(`/sessions/${encodeURIComponent(sessionId)}/events`);
}

// GET /api/heatmap?page_url=...
export function fetchHeatmapData(pageUrl) {
  return request(`/heatmap?page_url=${encodeURIComponent(pageUrl)}`);
}

// GET /api/heatmap/pages
export function fetchHeatmapPages() {
  return request('/heatmap/pages');
}
