/* SpareLink AI — shared UI helpers: escaping, toasts, modals, map, formatting */
window.SL = window.SL || {};
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '₹' + new Intl.NumberFormat('en-IN').format(Math.round(Number(n) || 0));
  const nf = (n) => new Intl.NumberFormat('en-IN').format(Number(n) || 0);
  const timeAgo = (ts) => {
    const t = Number(ts) || 0;
    if (!t) return '—';
    const diff = Math.max(0, Date.now() - t);
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + 'm ago';
    const h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago';
    const d = Math.floor(h / 24);
    if (d < 7) return d + 'd ago';
    return new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  };
  const initials = (name) => String(name || 'S').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
  const priorityPill = (p) => {
    const map = { critical: 'pill-critical', urgent: 'pill-urgent', standard: 'pill-standard' };
    return '<span class="pill ' + (map[p] || 'pill-standard') + '">' + esc(p || 'standard') + '</span>';
  };
  const statusPill = (s) => {
    const map = { open: 'pill-open', responded: 'pill-urgent', quoted: 'pill-ok', fulfilled: 'pill-ok', closed: 'pill-muted', new: 'pill-new', read: 'pill-muted', declined: 'pill-critical' };
    const labels = { open: 'Open', responded: 'Responded', quoted: 'Quoted', fulfilled: 'Fulfilled', closed: 'Closed', new: 'New', read: 'Read', declined: 'Declined' };
    return '<span class="pill ' + (map[s] || 'pill-muted') + '">' + esc(labels[s] || s || '—') + '</span>';
  };

  /* ---------- toast ---------- */
  function toast(msg, kind) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="t-ico">' + (kind === 'err' ? '!' : '✓') + '</span><span>' + esc(msg) + '</span>';
    wrap.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 320); }, 4200);
  }

  /* ---------- modal ---------- */
  function modal(opts) {
    let back = document.getElementById('sl-modal');
    if (!back) {
      back = document.createElement('div');
      back.id = 'sl-modal';
      back.className = 'modal-back';
      back.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="sl-modal-title"></div>';
      document.body.appendChild(back);
      back.addEventListener('click', (e) => { if (e.target === back) close(); });
    }
    const box = back.querySelector('.modal');
    box.innerHTML = ''
      + '<div class="modal-head"><h3 id="sl-modal-title">' + esc(opts.title || '') + '</h3>'
      + '<button class="close-x" type="button" aria-label="Close dialog">×</button></div>'
      + '<div class="modal-body">' + (opts.body || '') + '</div>'
      + (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '');
    function close() { back.classList.remove('is-on'); }
    box.querySelector('.close-x').addEventListener('click', close);
    back.classList.add('is-on');
    document.addEventListener('keydown', function onEsc(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onEsc); }
    });
    if (opts.onMount) opts.onMount(box, close);
    return { el: box, close: close };
  }

  /* ---------- geo map ---------- */
  const BOUNDS = { minLat: 20.90, maxLat: 21.30, minLng: 78.83, maxLng: 79.17 };
  function project(lat, lng, w, h) {
    const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * w;
    const y = ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * h;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  }

  function mapSvg(opts) {
    const o = opts || {};
    const W = 600, H = 440;
    const geo = window.SL_SEED.AREA_GEO;
    const parts = [];
    parts.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Map of Nagpur industrial corridors with supplier locations">');
    parts.push('<defs><radialGradient id="mg" cx="50%" cy="45%" r="65%"><stop offset="0%" stop-color="#2a2723"/><stop offset="100%" stop-color="#1d1b18"/></radialGradient></defs>');
    parts.push('<rect width="' + W + '" height="' + H + '" fill="url(#mg)"/>');
    // grid
    for (let i = 40; i < W; i += 40) parts.push('<line x1="' + i + '" y1="0" x2="' + i + '" y2="' + H + '" stroke="rgba(255,255,255,.045)"/>');
    for (let j = 40; j < H; j += 40) parts.push('<line x1="0" y1="' + j + '" x2="' + W + '" y2="' + j + '" stroke="rgba(255,255,255,.045)"/>');
    // Outer ring road + arterial corridors (schematic)
    parts.push('<circle cx="' + project(21.139, 79.05, W, H).x + '" cy="' + project(21.139, 79.05, W, H).y + '" r="118" fill="none" stroke="rgba(201, 79, 28,.22)" stroke-width="2" stroke-dasharray="7 6"/>');
    const roads = [
      [[21.145, 79.088], [21.067, 78.98], [20.9265, 78.9977]],           // to Butibori
      [[21.145, 79.088], [21.14, 79.03], [21.067, 78.98]],               // to Hingna
      [[21.145, 79.088], [21.11, 79.07], [21.03, 79.03]],                // to MIHAN
      [[21.145, 79.088], [21.16, 79.133]],                               // Kamptee Rd
      [[21.145, 79.088], [21.244, 78.895]],                              // Kalmeshwar
      [[21.145, 79.088], [21.077, 79.051]],                              // Wardha Rd
      [[21.145, 79.088], [21.152, 78.993]],                              // Amravati Rd
      [[21.145, 79.088], [21.091, 79.095]]                               // Dighori
    ];
    roads.forEach((r) => {
      const d = r.map((p, i) => { const q = project(p[0], p[1], W, H); return (i ? 'L' : 'M') + q.x + ' ' + q.y; }).join(' ');
      parts.push('<path d="' + d + '" fill="none" stroke="rgba(201, 79, 28,.30)" stroke-width="2.4" stroke-linecap="round"/>');
    });
    // zone label pins
    Object.keys(geo).forEach((name) => {
      const g = geo[name];
      const p = project(g.lat, g.lng, W, H);
      parts.push('<text x="' + p.x + '" y="' + (p.y - 13) + '" fill="rgba(201, 79, 28,.62)" font-size="9.5" text-anchor="middle" font-family="Inter,sans-serif" letter-spacing=".02em">' + esc(name.replace(' (Wadi)', '')) + '</text>');
    });
    // buyer
    if (o.buyer) {
      const b = project(o.buyer.lat, o.buyer.lng, W, H);
      parts.push('<circle cx="' + b.x + '" cy="' + b.y + '" r="16" fill="none" stroke="#a39c89" stroke-width="1.4" opacity=".55"/>');
      parts.push('<circle cx="' + b.x + '" cy="' + b.y + '" r="5.5" fill="#a39c89" stroke="#1d1b18" stroke-width="2"/>');
      parts.push('<text x="' + (b.x + 11) + '" y="' + (b.y + 4) + '" fill="#d9d2c2" font-size="10" font-weight="600" font-family="Inter,sans-serif">Your plant</text>');
    }
    // suppliers
    const sup = o.suppliers || [];
    sup.forEach((s) => {
      const p = project(s.lat, s.lng, W, H);
      const hit = s.highlight;
      const r = hit ? 8 : 5.5;
      const fill = hit ? '#34d399' : '#a39c89';
      parts.push('<g class="map-pin" data-tip="' + esc(s.name + (s.distance_km != null ? ' · ' + s.distance_km + ' km' : '')) + '">'
        + '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (r + 6) + '" fill="' + (hit ? 'rgba(52,211,153,.16)' : 'rgba(201, 79, 28,.10)') + '"/>'
        + '<circle class="pin-body" cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="' + fill + '" stroke="#1d1b18" stroke-width="2"/>'
        + '</g>');
    });
    parts.push('</svg>');
    return parts.join('');
  }

  function bindMapTips(root) {
    const svg = root.querySelector('.map-card svg');
    const tip = root.querySelector('.map-tip');
    if (!svg || !tip) return;
    svg.addEventListener('mousemove', (e) => {
      const g = e.target.closest('.map-pin');
      if (!g) { tip.classList.remove('is-on'); return; }
      tip.textContent = g.getAttribute('data-tip');
      tip.classList.add('is-on');
      const box = root.querySelector('.map-card').getBoundingClientRect();
      tip.style.left = Math.min(box.width - 150, Math.max(4, e.clientX - box.left + 10)) + 'px';
      tip.style.top = Math.max(4, e.clientY - box.top - 34) + 'px';
    });
    svg.addEventListener('mouseleave', () => tip.classList.remove('is-on'));
  }

  function distanceLabel(km) {
    if (km == null) return '—';
    return (km < 1 ? (km * 1000).toFixed(0) + ' m' : km.toFixed(1) + ' km');
  }

  const stars = (r) => (Number(r) ? '★ ' + r : 'Not rated yet');
  const replyTime = (m) => (Number(m) ? 'replies in ~' + m + ' min' : 'response time not known yet');

  window.SL.ui = { stars, replyTime, esc, money, nf, timeAgo, initials, priorityPill, statusPill, toast, modal, mapSvg, bindMapTips, project, distanceLabel, BOUNDS };
})();
