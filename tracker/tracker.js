(function () {
  // ─── Configuration ────────────────────────────────────────────────────────
  // Point this at wherever the backend is deployed.
  var API_ENDPOINT = 'http://localhost:5000/api/events';

  // ─── Session ID ───────────────────────────────────────────────────────────
  // Persisted in localStorage so it survives page refreshes within the same
  // browser (unlike sessionStorage, which resets on tab close).
  var SESSION_STORAGE_KEY = 'cf_session_id';

  function generateSessionId() {
    return 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
  }

  var sessionId = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!sessionId) {
    sessionId = generateSessionId();
    localStorage.setItem(SESSION_STORAGE_KEY, sessionId);
  }

  // ─── Send helper ──────────────────────────────────────────────────────────
  // Fire-and-forget: errors are swallowed so the tracker never breaks the
  // host page. Uses fetch — no UI thread blocking.
  function send(payload) {
    fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(function () { /* swallow silently */ });
  }

  // ─── Page view ────────────────────────────────────────────────────────────
  // Fires once after the DOM is ready.
  document.addEventListener('DOMContentLoaded', function () {
    send({
      session_id:      sessionId,
      type:            'page_view',
      page_url:        location.href,
      timestamp:       new Date().toISOString(),
      viewport_width:  window.innerWidth,
      viewport_height: window.innerHeight
    });
  });

  // ─── Click tracking ───────────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target) return;

    // Traverse up to find closest interactive element (button, link, input, select) up to 5 levels
    var el = target;
    for (var i = 0; i < 5 && el; i++) {
      var tagLower = el.tagName ? el.tagName.toLowerCase() : '';
      if (tagLower === 'button' || tagLower === 'a' || tagLower === 'input' || tagLower === 'select') {
        break;
      }
      if (el.parentElement) {
        el = el.parentElement;
      } else {
        break;
      }
    }
    if (!el) {
      el = target;
    }

    var tag = el.tagName ? el.tagName.toLowerCase() : '';
    var text = '';
    var rawText = el.textContent || el.innerText || '';
    if (rawText) {
      text = rawText.trim().replace(/\s+/g, ' ').substring(0, 60);
    }
    var id = el.id || '';
    var className = '';
    if (el.className && typeof el.className === 'string') {
      className = el.className.trim().replace(/\s+/g, ' ');
    }

    send({
      session_id:      sessionId,
      type:            'click',
      page_url:        location.href,
      timestamp:       new Date().toISOString(),
      x:               e.clientX,
      y:               e.clientY,
      viewport_width:  window.innerWidth,
      viewport_height: window.innerHeight,
      element_tag:     tag,
      element_text:    text,
      element_id:      id,
      element_class:   className
    });
  });
}());
