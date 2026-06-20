import React, { useState, useEffect, useRef } from 'react';
import { fetchHeatmapPages, fetchHeatmapData } from '../api/client';
import { Map, AlertCircle, RefreshCw, Layers } from 'lucide-react';

const DISPLAY_W = 1000;
const DISPLAY_H = 1200;

export default function HeatmapView() {
  const [pages, setPages]               = useState([]);
  const [selectedPage, setSelectedPage] = useState('');
  const [clicks, setClicks]             = useState([]);
  const [loadingPages, setLoadingPages] = useState(true);
  const [loadingClicks, setLoadingClicks] = useState(false);
  const [error, setError]               = useState(null);
  const [opacity, setOpacity]           = useState(0.7);
  const [iframeFailed, setIframeFailed] = useState(false);

  const canvasRef = useRef(null);
  const iframeTimeoutRef = useRef(null);

  // Load the page list once on mount
  useEffect(() => {
    loadPages();
    return () => {
      if (iframeTimeoutRef.current) {
        clearTimeout(iframeTimeoutRef.current);
      }
    };
  }, []);

  // Load clicks and set up iframe load failure timeout whenever the selected page changes
  useEffect(() => {
    setIframeFailed(false);
    if (iframeTimeoutRef.current) {
      clearTimeout(iframeTimeoutRef.current);
      iframeTimeoutRef.current = null;
    }

    if (selectedPage) {
      loadHeatmapData(selectedPage);

      // Only set load timeout if not same-origin/local demo page
      const isDemoPage = selectedPage.includes('/demo') || selectedPage.includes('demo.html');
      if (!isDemoPage) {
        iframeTimeoutRef.current = setTimeout(() => {
          setIframeFailed(true);
        }, 3000);
      }
    } else {
      setClicks([]);
    }
  }, [selectedPage]);

  // Redraw canvas whenever clicks or opacity change
  useEffect(() => {
    drawHeatmap(clicks);
  }, [clicks, opacity]);

  function handleIframeLoad() {
    if (iframeTimeoutRef.current) {
      clearTimeout(iframeTimeoutRef.current);
      iframeTimeoutRef.current = null;
    }
  }

  // ── Data fetchers ────────────────────────────────────────────────────────
  async function loadPages() {
    try {
      setLoadingPages(true);
      setError(null);
      const list = await fetchHeatmapPages();
      setPages(list);
      if (list.length > 0) setSelectedPage(list[0]);
    } catch (err) {
      console.error(err);
      setError('Could not load pages. Is the backend running?');
    } finally {
      setLoadingPages(false);
    }
  }

  async function loadHeatmapData(pageUrl) {
    try {
      setLoadingClicks(true);
      setError(null);
      const data = await fetchHeatmapData(pageUrl);
      setClicks(data);
    } catch (err) {
      console.error(err);
      setError('Could not load click data for this page.');
      setClicks([]);
    } finally {
      setLoadingClicks(false);
    }
  }

  // ── Canvas drawing ───────────────────────────────────────────────────────
  function drawHeatmap(clickList) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, DISPLAY_W, DISPLAY_H);

    if (!clickList || clickList.length === 0) return;

    const currentIframeWidth = DISPLAY_W;
    const currentIframeHeight = DISPLAY_H;

    // 1. Paint additive radial blobs (greyscale weight map)
    clickList.forEach((event) => {
      let cx = event.x;
      let cy = event.y;

      if (event.viewport_width && event.viewport_height) {
        const scaleX = currentIframeWidth / event.viewport_width;
        const scaleY = currentIframeHeight / event.viewport_height;

        // dev-only warning if scale factors differ by more than 20%
        if (import.meta.env.DEV) {
          const diff = Math.abs(scaleX - scaleY) / Math.max(scaleX, scaleY);
          if (diff > 0.2) {
            console.warn(
              `[Heatmap Scaling] Scale factors differ by ${(diff * 100).toFixed(1)}% ` +
              `(scaleX: ${scaleX.toFixed(2)}, scaleY: ${scaleY.toFixed(2)}) for event. ` +
              `Viewport: ${event.viewport_width}x${event.viewport_height}`
            );
          }
        }

        cx = event.x * scaleX;
        cy = event.y * scaleY;
      }

      const r  = 30;
      const g  = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      g.addColorStop(0, 'rgba(0,0,0,0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 2. Thermal colourisation pass (blue → cyan → green → yellow → red)
    try {
      const img  = ctx.getImageData(0, 0, DISPLAY_W, DISPLAY_H);
      const pix  = img.data;
      for (let i = 0; i < pix.length; i += 4) {
        const a = pix[i + 3];
        if (a === 0) continue;
        let r = 0, g = 0, b = 0;
        if      (a < 40)  { b = 255; g = Math.floor((a / 40) * 255); }
        else if (a < 100) { g = 255; b = Math.floor(255 - ((a - 40)  / 60) * 255); }
        else if (a < 180) { g = 255; r = Math.floor(((a - 100) / 80) * 255); }
        else              { r = 255; g = Math.max(0, Math.floor(255 - ((a - 180) / 75) * 255)); }
        pix[i]     = r;
        pix[i + 1] = g;
        pix[i + 2] = b;
        pix[i + 3] = Math.min(255, Math.floor(a * 1.8));
      }
      ctx.putImageData(img, 0, 0);
    } catch (e) {
      // getImageData throws a SecurityError when the iframe src is cross-origin.
      // The dots are still visible; just skip colourisation.
      console.warn('Heatmap colourisation skipped (cross-origin canvas taint):', e.message);
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────
  if (loadingPages) {
    return (
      <div className="empty-state">
        <Spinner />
        <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Loading pages…</p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h1>Click Heatmap</h1>
          <p className="subtitle" style={{ marginBottom: 0 }}>
            Visualise where users click most on each page.
          </p>
        </div>
        <button className="btn-secondary" onClick={loadPages} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <RefreshCw size={16} /> Reload Pages
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="card" style={{ borderLeft: '4px solid #ef4444', marginBottom: 24 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <AlertCircle size={22} style={{ color: '#ef4444', flexShrink: 0 }} />
            <span style={{ color: '#ef4444' }}>{error}</span>
          </div>
        </div>
      )}

      {/* Empty state — no click data at all */}
      {pages.length === 0 && !error && (
        <div className="card empty-state">
          <Map size={48} style={{ margin: '0 auto 16px', color: 'var(--text-light)' }} />
          <h3>No click data yet</h3>
          <p style={{ color: 'var(--text-muted)' }}>
            Open the demo page and click around, then come back here.
          </p>
        </div>
      )}

      {/* Main content */}
      {pages.length > 0 && (
        <div>
          {/* Controls card */}
          <div className="card" style={{ marginBottom: 24, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>

              {/* Page selector */}
              <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label className="meta-label">Select Page</label>
                <select
                  className="select-input"
                  value={selectedPage}
                  onChange={(e) => setSelectedPage(e.target.value)}
                  style={{ margin: 0, maxWidth: 480 }}
                >
                  {pages.map((p, i) => <option key={i} value={p}>{p}</option>)}
                </select>
              </div>

              {/* Opacity slider */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 200 }}>
                <Layers size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600 }}>
                    <span className="meta-label">Overlay Opacity</span>
                    <span>{Math.round(opacity * 100)}%</span>
                  </div>
                  <input
                    type="range" min="0.1" max="1" step="0.05"
                    value={opacity}
                    onChange={(e) => setOpacity(parseFloat(e.target.value))}
                    style={{ accentColor: 'var(--primary)', cursor: 'pointer', marginTop: 6 }}
                  />
                </div>
              </div>

              {/* Click count badge */}
              <span className="badge badge-blue" style={{ fontSize: '0.85rem', padding: '6px 12px', flexShrink: 0 }}>
                {clicks.length} clicks
              </span>
            </div>
          </div>

          {/* Loading clicks spinner */}
          {loadingClicks && (
            <div className="card empty-state" style={{ marginBottom: 24 }}>
              <Spinner />
              <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Loading click data…</p>
            </div>
          )}

          {/* Canvas viewport / Fallback Coordinate List */}
          {iframeFailed ? (
            <div style={{ display: loadingClicks ? 'none' : 'flex', flexDirection: 'column', gap: '16px', width: DISPLAY_W, margin: '0 auto' }}>
              <div className="card" style={{ borderLeft: '4px solid #f59e0b', background: '#fffbeb', padding: '16px' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <AlertCircle size={22} style={{ color: '#d97706', flexShrink: 0 }} />
                  <span style={{ color: '#b45309', fontWeight: 500 }}>
                    This page can't be embedded for the heatmap view (it blocks iframe embedding). Showing click data as a coordinate list instead.
                  </span>
                </div>
              </div>
              
              <div className="table-container card" style={{ padding: 0, maxHeight: '400px', overflowY: 'auto' }}>
                <table className="analytics-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>X Coordinate</th>
                      <th>Y Coordinate</th>
                      <th>Viewport Size</th>
                      <th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clicks.map((c, i) => (
                      <tr key={i} style={{ cursor: 'default' }} onClick={(e) => e.stopPropagation()}>
                        <td style={{ fontWeight: '600' }}>{i + 1}</td>
                        <td style={{ fontFamily: 'monospace' }}>{c.x}px</td>
                        <td style={{ fontFamily: 'monospace' }}>{c.y}px</td>
                        <td>{c.viewport_width && c.viewport_height ? `${c.viewport_width} × ${c.viewport_height}` : 'N/A'}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{new Date(c.timestamp).toLocaleString()}</td>
                      </tr>
                    ))}
                    {clicks.length === 0 && (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
                          No click data recorded for this page.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{
                position: 'relative',
                width: DISPLAY_W,
                height: 700,
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow-md)',
                background: 'white',
                overflow: 'auto',
                display: loadingClicks ? 'none' : 'block'   // hide while loading, keep mounted
              }}>
                {/* Page iframe */}
                <iframe
                  src={selectedPage}
                  title="Heatmap target page"
                  style={{ width: DISPLAY_W, height: DISPLAY_H, border: 'none', pointerEvents: 'none' }}
                  scrolling="no"
                  onLoad={handleIframeLoad}
                />

                {/* Thermal overlay canvas */}
                <canvas
                  ref={canvasRef}
                  width={DISPLAY_W}
                  height={DISPLAY_H}
                  style={{
                    position: 'absolute', top: 0, left: 0,
                    width: DISPLAY_W, height: DISPLAY_H,
                    pointerEvents: 'none',
                    opacity,
                    zIndex: 10
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Tiny reusable spinner
function Spinner() {
  return (
    <>
      <style>{`@keyframes cf-spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{
        width: 36, height: 36, margin: '0 auto',
        border: '3px solid #eef5ff', borderTopColor: '#4d7cfe',
        borderRadius: '50%', animation: 'cf-spin 0.8s linear infinite'
      }} />
    </>
  );
}
