import React, { useState } from 'react';
import NavBar from './components/NavBar';
import SessionsView from './components/SessionsView';
import SessionDetail from './components/SessionDetail';
import HeatmapView from './components/HeatmapView';

export default function App() {
  const [currentView, setCurrentView] = useState('sessions');
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  const handleSelectSession = (sessionId) => {
    setSelectedSessionId(sessionId);
    setCurrentView('session_detail');
  };

  const handleBackToSessions = () => {
    setSelectedSessionId(null);
    setCurrentView('sessions');
  };

  const handleViewChange = (view) => {
    setCurrentView(view);
    if (view !== 'session_detail') {
      setSelectedSessionId(null);
    }
  };

  return (
    <div className="app-container">
      <NavBar currentView={currentView} onViewChange={handleViewChange} />
      
      <main className="main-content">
        {currentView === 'sessions' && (
          <SessionsView onSelectSession={handleSelectSession} />
        )}
        
        {currentView === 'session_detail' && (
          <SessionDetail sessionId={selectedSessionId} onBack={handleBackToSessions} />
        )}
        
        {currentView === 'heatmap' && (
          <HeatmapView />
        )}
      </main>
    </div>
  );
}
