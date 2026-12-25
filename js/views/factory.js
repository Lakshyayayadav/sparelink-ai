/* SpareLink AI — factory dashboard */
window.SL = window.SL || {};
window.SL.views = window.SL.views || {};
window.SL.views.facDashboard = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;

  function render() {
    const s = db().session();
    const acc = db().currentAccount() || s;
    const sup = db().suppliers();
    const inv = db().inventory();
    const reqs = db().requests().filter((r) => r.buyer_account_id === s.accountId);
    const open = reqs.filter((r) => r.status === 'open' || r.status === 'responded');
    // quoted requests still need the buyer, so they stay listed; latest activity first
    const active = reqs.filter((r) => r.status === 'open' || r.status === 'responded' || r.status === 'quoted')
      .sort((a, b) => (b.updated_at || b.created_at || 0) - (a.updated_at || a.created_at || 0));
    const quotes = reqs.filter((r) => r.quote_amount);
    const fulfilled = reqs.filter((r) => r.status === 'fulfilled' || r.status === 'quoted');
    const enqs = db().enquiries().filter((e) => reqs.some((r) => r.id === e.request_id));
    const areas = Object.keys(window.SL_SEED.AREA_GEO);
    const nearby = sup.filter((x) => {
      const d = window.SL.ai.haversine(window.SL_SEED.AREA_GEO[acc.area] || {}, x);
      return d != null && d <= 25;
    }).sort((a, b) => window.SL.ai.haversine(window.SL_SEED.AREA_GEO[acc.area], a) - window.SL.ai.haversine(window.SL_SEED.AREA_GEO[acc.area], b));
    const critical = open.filter((r) => r.priority === 'critical');

    const html = ''
      + '<div class="page-head">'
      + '  <div><h2>Good shift, ' + ui().esc(String(acc.name || 'Engineer').split(' ')[0]) + '</h2>'
      + '  <p>' + ui().esc(acc.org_name) + ' · ' + ui().esc(acc.area) + ' · simulated network view</p></div>'
      + '  <div class="btn-row"><a class="btn btn-ghost btn-sm" href="#/requests">My requests</a><a class="btn btn-sm" href="#/search">New AI search</a></div>'
      + '</div>'

      + '<div class="stat-grid">'
      + '  <div class="stat accent"><span>Open sourcing requests</span><b>' + open.length + '</b><small>' + critical.length + ' critical · ' + (open.length - critical.length) + ' other</small></div>'
      + '  <div class="stat"><span>Suppliers within 25 km</span><b>' + nearby.length + '</b><small>of ' + sup.length + ' in the demo network</small></div>'
      + '  <div class="stat"><span>Part lines searchable</span><b>' + ui().nf(inv.length) + '</b><small>simulated inventory records</small></div>'
      + '  <div class="stat"><span>Enquiries sent</span><b>' + enqs.length + '</b><small>' + fulfilled.length + ' requests quoted/fulfilled</small></div>'
      + '</div>'

      + '<div class="split">'
      + '  <div class="stack">'

      + '    <section class="panel">'
      + '      <div class="panel-head"><h3>Start with a part requirement</h3><span class="hint">AI extraction → exact vs alternative match</span></div>'
      + '      <div class="panel-body" style="background:linear-gradient(160deg,#f6f9ff,#fff)">'
      + '        <p class="small muted" style="margin-bottom:.7rem">Describe the part like you would to a store-keeper. Model numbers, bore size and urgency all sharpen the match.</p>'
      + '        <div class="search-box" style="box-shadow:var(--shadow-sm);border:1px solid var(--line)">'
      + '          <textarea id="dash-q" rows="2" aria-label="Quick part requirement" placeholder="e.g. urgent — 4 nos SKF 6205-2RS bearing 25 mm bore, line stopped"></textarea>'
      + '          <button class="btn" id="dash-go" type="button">Search</button>'
      + '        </div>'
      + '        <div class="btn-row" style="margin-top:.6rem">'
      + '          <button class="btn btn-sm btn-soft" id="dash-demo" type="button">Run urgent bearing demo</button>'
      + '          <a class="btn btn-sm btn-ghost" href="#/marketplace">Browse marketplace</a>'
      + '        </div>'
      + '      </div>'
      + '    </section>'

      + '    <section class="panel">'
      + '      <div class="panel-head"><h3>Open and quoted requests</h3><a class="btn btn-sm btn-ghost" href="#/requests">View all</a></div>'
      + '      <div class="panel-body tight">'
      + (active.length ? '<div class="table-scroll"><table class="data"><thead><tr><th>Part</th><th>Qty</th><th>Priority</th><th>Status</th><th>Quote</th><th>Raised</th><th></th></tr></thead><tbody>'
        + active.slice(0, 6).map((r) => '<tr>'
          + '<td><b>' + ui().esc(r.part_name) + '</b><div class="xs muted mono">' + ui().esc(r.part_ref || '') + '</div></td>'
          + '<td class="num">' + ui().nf(r.quantity) + ' ' + ui().esc(r.unit || 'pcs') + '</td>'
          + '<td>' + ui().priorityPill(r.priority) + '</td>'
          + '<td>' + ui().statusPill(r.status) + '</td>'
          + '<td class="num">' + (r.quote_amount ? '<b>' + ui().money(r.quote_amount) + '</b>' : '—') + '</td>'
          + '<td class="xs muted">' + ui().timeAgo(r.created_at) + '</td>'
          + '<td><a class="btn btn-sm btn-ghost" href="#/request/' + ui().esc(r.id) + '">Open</a></td>'
          + '</tr>').join('') + '</tbody></table></div>'
        : '<div class="empty"><b>No open requests</b>Search for a part and send an enquiry — it will show up here with supplier responses.</div>')
      + '      </div>'
      + '    </section>'

      + '    <section class="panel">'
      + '      <div class="panel-head"><h3>Recently active in your corridor</h3><span class="hint">nearest simulated suppliers</span></div>'
      + '      <div class="panel-body tight"><div class="table-scroll"><table class="data"><thead><tr><th>Supplier</th><th>Type</th><th>Area</th><th>Distance</th><th>Rating</th><th>Parts</th></tr></thead><tbody>'
      + nearby.slice(0, 6).map((x) => {
        const d = window.SL.ai.haversine(window.SL_SEED.AREA_GEO[acc.area] || {}, x);
        const count = inv.filter((i) => i.supplier_id === x.id).length;
        return '<tr><td><b>' + ui().esc(x.name) + '</b>' + (x.verified ? ' <span class="chip chip-green">✓</span>' : '') + '</td>'
          + '<td class="xs muted" style="text-transform:capitalize">' + ui().esc(String(x.supplier_type).replace('_', ' ')) + '</td>'
          + '<td class="xs">' + ui().esc(x.area) + '</td><td class="num">' + ui().distanceLabel(d) + '</td>'
          + '<td class="num">' + ui().stars(x.rating) + '</td><td class="num">' + count + '</td></tr>';
      }).join('') + '</tbody></table></div></div>'
      + '    </section>'
      + '  </div>'

      + '  <aside class="stack">'
      + '    <div class="panel"><div class="panel-head"><h3>Plant network</h3><span class="hint">' + ui().esc(acc.area) + '</span></div>'
      + '      <div class="map-card">' + ui().mapSvg({ buyer: window.SL_SEED.AREA_GEO[acc.area], suppliers: sup }) + '<div class="map-tip"></div></div>'
      + '      <div class="map-legend"><span><i style="background:#a39c89"></i>Supplier</span><span><i style="background:#a39c89"></i>Your plant</span></div>'
      + '    </div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">Demo flow</p>'
      + '      <div class="timeline">'
      + '        <div class="tl-item done"><span class="tl-dot"></span><div><b class="small">Urgent bearing needed</b><p class="xs muted" style="margin:0">Run the AI demo search</p></div></div>'
      + '        <div class="tl-item ' + (reqs.length ? 'done' : '') + '"><span class="tl-dot"></span><div><b class="small">Compare nearby suppliers</b><p class="xs muted" style="margin:0">Exact vs alternatives</p></div></div>'
      + '        <div class="tl-item ' + (enqs.length ? 'done' : '') + '"><span class="tl-dot"></span><div><b class="small">Send sourcing request</b><p class="xs muted" style="margin:0">' + enqs.length + ' enquiry line(s) delivered</p></div></div>'
      + '        <div class="tl-item ' + (quotes.length ? 'done' : '') + '"><span class="tl-dot"></span><div><b class="small">Supplier quotes back</b><p class="xs muted" style="margin:0">' + (quotes.length ? quotes.length + ' request(s) quoted' : 'Switch to supplier demo') + '</p></div></div>'
      + '      </div>'
      + '      <button class="btn btn-block btn-soft btn-sm" id="switch-sup" type="button">Switch to supplier demo</button>'
      + '    </div></div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">Data notice</p>'
      + '      <p class="xs muted" style="margin:0">All supplier listings, stock quantities and prices are <b>simulated demo data</b> for the Nagpur region. They are not live verified inventory.</p>'
      + '    </div></div>'
      + '  </aside>'
      + '</div>';

    return { html: html, title: 'Dashboard', sub: 'Plant sourcing overview', mount: mount };
  }

  function mount(root) {
    const q = root.querySelector('#dash-q');
    const go = root.querySelector('#dash-go');
    ui().bindMapTips(root);
    function run() {
      const v = q.value.trim();
      if (!v) { ui().toast('Type what you need first.', 'err'); q.focus(); return; }
      window.SL.state.query = v;
      window.SL.state.mode = 'nl';
      window.SL.state.parsed = null;
      window.SL.state.results = null;
      location.hash = '#/search';
      window.SL.app.render();
      setTimeout(() => {
        const btn = document.querySelector('#go');
        if (btn) btn.click();
      }, 120);
    }
    go.addEventListener('click', run);
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    root.querySelector('#dash-demo').addEventListener('click', () => {
      window.SL.state.query = 'Urgent — line is stopped. Need 4 nos of SKF 6205-2RS deep groove ball bearing, bore 25 mm, for the conveyor gearbox at our Butibori plant. Need it today.';
      window.SL.state.mode = 'nl';
      window.SL.state.parsed = null;
      window.SL.state.results = null;
      location.hash = '#/search';
      window.SL.app.render();
      setTimeout(() => { const btn = document.querySelector('#go'); if (btn) btn.click(); }, 120);
    });
    const sw = root.querySelector('#switch-sup');
    if (sw) sw.addEventListener('click', () => window.SL.app.switchToSupplier());
  }

  return { render: render };
})();
