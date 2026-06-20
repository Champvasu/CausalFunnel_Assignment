import React from 'react';
import { Activity, List, Map } from 'lucide-react';

export default function NavBar({ currentView, onViewChange }) {
  return (
    <header className="navbar">
      <div className="nav-container">
        <div className="nav-brand">
          <Activity size={24} strokeWidth={2.5} />
          <span>Causalfunnel Analytics</span>
        </div>
        <nav className="nav-links">
          <button
            onClick={() => onViewChange('sessions')}
            className={`nav-item ${currentView === 'sessions' || currentView === 'session_detail' ? 'active' : ''}`}
            style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <List size={18} />
            Sessions
          </button>
          <button
            onClick={() => onViewChange('heatmap')}
            className={`nav-item ${currentView === 'heatmap' ? 'active' : ''}`}
            style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Map size={18} />
            Heatmaps
          </button>
        </nav>
      </div>
    </header>
  );
}
