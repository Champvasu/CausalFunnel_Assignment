import React, { useState, useEffect } from 'react';
import { fetchSessions } from '../api/client';
import { Search, SlidersHorizontal, Eye, Clock, ListCollapse, AlertCircle } from 'lucide-react';

export default function SessionsView({ onSelectSession }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [browserFilter, setBrowserFilter] = useState('All');
  const [minEvents, setMinEvents] = useState(0);

  useEffect(() => {
    loadSessions();
  }, []);

  async function loadSessions() {
    try {
      setLoading(true);
      const data = await fetchSessions();
      setSessions(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Could not load sessions. Please verify backend is running.');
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

  // Format session durations
  function formatDuration(start, end) {
    const durationMs = new Date(end) - new Date(start);
    const totalSeconds = Math.floor(durationMs / 1000);
    
    if (totalSeconds < 60) return `${totalSeconds}s`;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds}s`;
  }

  // Format clean date strings
  function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  // Compute filtered sessions
  const filteredSessions = sessions.filter(session => {
    const { browser, os } = parseUserAgent(session.user_agent);
    
    // Search filter
    const matchesSearch = 
      session.session_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.pages_visited.some(page => page.toLowerCase().includes(searchTerm.toLowerCase()));
      
    // Browser filter
    const matchesBrowser = browserFilter === 'All' || browser === browserFilter;
    
    // Min events filter
    const matchesEvents = session.event_count >= minEvents;

    return matchesSearch && matchesBrowser && matchesEvents;
  });

  if (loading) {
    return (
      <div className="empty-state">
        <h2>Loading Sessions...</h2>
        <div style={{ color: '#4d7cfe', margin: '20px auto', width: '40px', height: '40px', border: '3px solid #eef5ff', borderTopColor: '#4d7cfe', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ borderLeft: '4px solid #ef4444', marginTop: '20px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <AlertCircle size={24} style={{ color: '#ef4444' }} />
          <div>
            <h3 style={{ color: '#ef4444', margin: 0 }}>Error</h3>
            <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)' }}>{error}</p>
            <button className="btn-secondary" onClick={loadSessions} style={{ marginTop: '12px' }}>Retry</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
        <div>
          <h1>User Sessions</h1>
          <p className="subtitle" style={{ marginBottom: 0 }}>Track active user sessions, page sequences, and clicks on your site.</p>
        </div>
        <button className="btn-primary" onClick={loadSessions}>Refresh</button>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ marginBottom: '24px', padding: '16px' }}>
        <div className="filter-bar">
          <div style={{ display: 'flex', alignItems: 'center', position: 'relative', flexGrow: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '14px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="search-input"
              placeholder="Search Session ID or path..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '40px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <SlidersHorizontal size={16} style={{ color: 'var(--text-muted)' }} />
            
            <select
              className="select-input"
              value={browserFilter}
              onChange={(e) => setBrowserFilter(e.target.value)}
            >
              <option value="All">All Browsers</option>
              <option value="Chrome">Chrome</option>
              <option value="Firefox">Firefox</option>
              <option value="Safari">Safari</option>
              <option value="Edge">Edge</option>
              <option value="Other">Other</option>
            </select>

            <select
              className="select-input"
              value={minEvents}
              onChange={(e) => setMinEvents(Number(e.target.value))}
            >
              <option value={0}>Min Actions: All</option>
              <option value={2}>Min Actions: 2+</option>
              <option value={5}>Min Actions: 5+</option>
              <option value={10}>Min Actions: 10+</option>
            </select>
          </div>
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Showing <strong>{filteredSessions.length}</strong> of <strong>{sessions.length}</strong> total sessions
        </div>
      </div>

      {/* Sessions Grid / Table */}
      {filteredSessions.length === 0 ? (
        <div className="card empty-state">
          <ListCollapse size={48} className="empty-state-icon" style={{ margin: '0 auto 16px auto' }} />
          <h3>No Sessions Found</h3>
          <p style={{ color: 'var(--text-muted)' }}>Try adjusting your filters or record more events on the demo page.</p>
        </div>
      ) : (
        <div className="table-container card" style={{ padding: 0 }}>
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Session ID</th>
                <th>Browser & OS</th>
                <th>First Activity</th>
                <th>Session Duration</th>
                <th>Total Pages</th>
                <th>Actions Count</th>
              </tr>
            </thead>
            <tbody>
              {filteredSessions.map((session) => {
                const { browser, os } = parseUserAgent(session.user_agent);
                return (
                  <tr key={session.session_id} onClick={() => onSelectSession(session.session_id)}>
                    <td style={{ fontWeight: '600', color: 'var(--primary)', fontFamily: 'monospace' }}>
                      {session.session_id.substring(0, 15)}...
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span>{browser}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{os}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={14} style={{ color: 'var(--text-light)' }} />
                        {formatDateTime(session.first_seen)}
                      </div>
                    </td>
                    <td>{formatDuration(session.first_seen, session.last_seen)}</td>
                    <td>
                      <span className="badge badge-gray">{session.pages_visited.length} pages</span>
                    </td>
                    <td>
                      <span className="badge badge-blue">{session.event_count} events</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
