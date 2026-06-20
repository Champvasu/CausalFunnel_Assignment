import React, { useState, useEffect } from 'react';
import { fetchSessions, fetchSessionEvents } from '../api/client';
import { ArrowLeft, Monitor, Eye, MousePointer, Info, Calendar, Clock, AlertCircle } from 'lucide-react';

export default function SessionDetail({ sessionId, onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (sessionId) {
      loadSessionDetail();
    }
  }, [sessionId]);

  async function loadSessionDetail() {
    try {
      setLoading(true);
      // Fetch events via the dedicated events endpoint (sorted asc by timestamp)
      const [events, sessions] = await Promise.all([
        fetchSessionEvents(sessionId),
        fetchSessions()
      ]);
      const session = sessions.find((s) => s.session_id === sessionId);
      if (!session) throw new Error('Session not found in sessions list');
      setData({ session, events });
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Could not retrieve session details.');
    } finally {
      setLoading(false);
    }
  }

  // Parse User Agent to get human readable Browser/OS details
  function parseUserAgent(ua) {
    if (!ua) return { browser: 'Unknown', os: 'Unknown' };
    
    let browser = 'Other';
    if (ua.includes('Firefox')) browser = 'Firefox';
    else if (ua.includes('Chrome') && !ua.includes('Chromium')) browser = 'Chrome';
    else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
    else if (ua.includes('Edge')) browser = 'Edge';

    let os = 'Other';
    if (ua.includes('Windows')) os = 'Windows';
    else if (ua.includes('Macintosh') || ua.includes('Mac OS')) os = 'macOS';
    else if (ua.includes('Linux')) os = 'Linux';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

    return { browser, os };
  }

  // Helper to format session duration
  function formatDuration(start, end) {
    const durationMs = new Date(end) - new Date(start);
    const totalSeconds = Math.floor(durationMs / 1000);
    
    if (totalSeconds < 60) return `${totalSeconds}s`;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds}s`;
  }

  // Helper to display short time from date ISO string
  function formatTimeOnly(dateString) {
    return new Date(dateString).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  if (loading) {
    return (
      <div className="empty-state">
        <h2>Loading Session Details...</h2>
        <div style={{ color: '#4d7cfe', margin: '20px auto', width: '40px', height: '40px', border: '3px solid #eef5ff', borderTopColor: '#4d7cfe', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div>
        <button onClick={onBack} className="btn-secondary" style={{ marginBottom: '20px' }}>
          <ArrowLeft size={16} /> Back to Sessions
        </button>
        <div className="card" style={{ borderLeft: '4px solid #ef4444' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <AlertCircle size={24} style={{ color: '#ef4444' }} />
            <div>
              <h3 style={{ color: '#ef4444', margin: 0 }}>Error</h3>
              <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)' }}>{error || 'Session not found.'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { session, events } = data;
  const { browser, os } = parseUserAgent(session.user_agent);

  return (
    <div>
      <button onClick={onBack} className="btn-secondary" style={{ marginBottom: '24px' }}>
        <ArrowLeft size={16} /> Back to Sessions
      </button>

      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '600' }}>Session Detail</span>
        </div>
        <h1 style={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>{session.session_id}</h1>
      </div>

      <div className="detail-grid">
        {/* Sidebar Info Card */}
        <div className="card" style={{ height: 'fit-content' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)', marginBottom: '16px' }}>
            <Monitor size={20} style={{ color: 'var(--primary)' }} />
            <h3 style={{ margin: 0 }}>Device & Metadata</h3>
          </div>

          <div className="meta-item">
            <span className="meta-label">OS</span>
            <span className="meta-value">{os}</span>
          </div>

          <div className="meta-item">
            <span className="meta-label">Browser</span>
            <span className="meta-value">{browser}</span>
          </div>

          <div className="meta-item">
            <span className="meta-label">First Seen</span>
            <span className="meta-value" style={{ fontSize: '0.9rem' }}>
              {formatDateTime(session.first_seen)}
            </span>
          </div>

          <div className="meta-item">
            <span className="meta-label">Last Seen</span>
            <span className="meta-value" style={{ fontSize: '0.9rem' }}>
              {formatDateTime(session.last_seen)}
            </span>
          </div>

          <div className="meta-item">
            <span className="meta-label">Duration</span>
            <span className="meta-value">{formatDuration(session.first_seen, session.last_seen)}</span>
          </div>

          <div className="meta-item">
            <span className="meta-label">Event Count</span>
            <span className="meta-value">{session.event_count} events</span>
          </div>

          <div className="meta-item" style={{ borderBottom: 'none' }}>
            <span className="meta-label">User Agent</span>
            <span className="meta-value" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', wordBreak: 'break-all', fontFamily: 'monospace' }}>
              {session.user_agent}
            </span>
          </div>
        </div>

        {/* Timeline column */}
        <div>
          <h2 style={{ marginBottom: '16px' }}>Chronological Activity Log</h2>
          {events.length === 0 ? (
            <div className="card empty-state">
              <Eye size={40} style={{ margin: '0 auto 12px auto', color: 'var(--text-light)' }} />
              <h3>No events recorded</h3>
              <p style={{ color: 'var(--text-muted)' }}>
                This session has no events stored yet.
              </p>
            </div>
          ) : (
            <div className="timeline">
              {events.map((event, index) => {
                const isClick = event.type === 'click';
                return (
                  <div key={event._id || index} className="timeline-item">
                    <div className="timeline-icon">
                      {isClick ? <MousePointer size={16} /> : <Eye size={16} />}
                    </div>
                    <div className="timeline-content">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                        <span className={`badge ${isClick ? 'badge-blue' : 'badge-gray'}`} style={{ textTransform: 'uppercase' }}>
                          {isClick ? 'Click' : 'Page View'}
                        </span>
                        <span className="timeline-time">{formatTimeOnly(event.timestamp)}</span>
                      </div>
                      <div style={{ marginTop: '10px' }}>
                        <div style={{ fontSize: '0.95rem', fontWeight: '500', color: 'var(--text-main)', wordBreak: 'break-all' }}>
                          {event.page_url}
                        </div>
                        {isClick ? (
                          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            {event.element_tag && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span style={{ color: 'var(--text-muted)' }}>Clicked:</span>
                                <span style={{ 
                                  fontFamily: 'monospace', 
                                  backgroundColor: '#f1f5f9', 
                                  padding: '2px 6px', 
                                  borderRadius: '4px', 
                                  color: '#0f172a',
                                  fontSize: '0.8rem',
                                  fontWeight: '600'
                                }}>
                                  &lt;{event.element_tag}
                                  {event.element_id ? ` id="${event.element_id}"` : ''}
                                  {event.element_class ? ` class="${event.element_class}"` : ''}
                                  &gt;
                                </span>
                                {event.element_text && (
                                  <span style={{ fontStyle: 'italic', color: 'var(--text-main)' }}>
                                    "{event.element_text}"
                                  </span>
                                )}
                              </div>
                            )}
                            <div style={{ display: 'flex', gap: '16px' }}>
                              <div>Coordinates: <strong style={{ color: 'var(--text-main)' }}>X: {event.x}px, Y: {event.y}px</strong></div>
                              <div>Viewport: <strong style={{ color: 'var(--text-main)' }}>{event.viewport_width} &times; {event.viewport_height}</strong></div>
                            </div>
                          </div>
                        ) : (
                          <div style={{ marginTop: '8px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Viewport: <strong style={{ color: 'var(--text-main)' }}>{event.viewport_width} &times; {event.viewport_height}</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
