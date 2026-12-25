/* SpareLink AI — admin views: network overview, suppliers, accounts */
window.SL = window.SL || {};
window.SL.views = window.SL.views || {};

window.SL.views.adminOverview = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;

  function render() {
    const sups = db().suppliers();
    const inv = db().inventory();
    const reqs = db().requests();
    const enqs = db().enquiries();
    const logs = db().getCache().search_logs || [];
    const accs = db().getCache().accounts || [];
    const value = inv.reduce((a, b) => a + (Number(b.price) || 0) * (Number(b.qty) || 0), 0);
    const open = reqs.filter((r) => r.status === 'open');
    const quoted = reqs.filter((r) => r.status === 'quoted' || r.status === 'fulfilled');
    const crit = reqs.filter((r) => r.priority === 'critical');
    const conv = reqs.length ? Math.round((quoted.length / reqs.length) * 100) : 0;

    // top searched categories
    const catCount = {};
    logs.forEach((l) => {
      let p = {};
      try { p = JSON.parse(l.parsed || '{}'); } catch (e) { p = {}; }
      const k = p.category || 'Unclassified';
      catCount[k] = (catCount[k] || 0) + 1;
    });
    const topCats = Object.keys(catCount).map((k) => [k, catCount[k]]).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxCat = topCats.length ? topCats[0][1] : 1;

    // area coverage
    const areaCount = {};
    sups.forEach((s) => { areaCount[s.area] = (areaCount[s.area] || 0) + 1; });

    const html = ''
      + '<div class="page-head"><div><h2>Network overview</h2><p>SpareLink AI · Nagpur industrial belt · simulated inventory</p></div>'
      + '  <div class="btn-row"><a class="btn btn-ghost btn-sm" href="#/admin-suppliers">Suppliers</a><a class="btn btn-sm" href="#/requests">All requests</a></div></div>'

      + '<div class="stat-grid">'
      + '  <div class="stat accent"><span>Marketplace value</span><b>' + ui().money(value) + '</b><small>' + ui().nf(inv.length) + ' part lines · ' + sups.length + ' suppliers</small></div>'
      + '  <div class="stat"><span>Sourcing requests</span><b>' + reqs.length + '</b><small>' + open.length + ' open · ' + crit.length + ' critical</small></div>'
      + '  <div class="stat"><span>Quote conversion</span><b>' + conv + '%</b><small>' + quoted.length + ' quoted or fulfilled</small></div>'
      + '  <div class="stat"><span>Registered accounts</span><b>' + accs.length + '</b><small>' + accs.filter((a) => a.role === 'factory').length + ' factories · ' + accs.filter((a) => a.role === 'supplier').length + ' suppliers</small></div>'
      + '</div>'

      + '<div class="split">'
      + '  <div class="stack">'
      + '    <section class="panel">'
      + '      <div class="panel-head"><h3>Demand signal — most searched categories</h3><span class="hint">from ' + logs.length + ' AI searches</span></div>'
      + '      <div class="panel-body">'
      + (topCats.length ? topCats.map((c) => ''
        + '<div style="margin-bottom:.6rem">'
        + '  <div class="row-between" style="font-size:.82rem;margin-bottom:.2rem"><b>' + ui().esc(c[0]) + '</b><span class="muted">' + c[1] + ' search' + (c[1] > 1 ? 'es' : '') + '</span></div>'
        + '  <div style="height:8px;background:var(--surface-3);border-radius:4px;overflow:hidden"><i style="display:block;height:100%;width:' + Math.max(8, Math.round((c[1] / maxCat) * 100)) + '%;background:linear-gradient(90deg,#5c574a,#2a2723)"></i></div>'
        + '</div>').join('')
        : '<p class="small muted" style="margin:0">No AI searches logged yet. Run a search from the factory demo to populate demand signals.</p>')
      + '      </div>'
      + '    </section>'

      + '    <section class="panel">'
      + '      <div class="panel-head"><h3>Latest sourcing requests</h3><span class="hint">all accounts</span></div>'
      + '      <div class="panel-body tight">'
      + (reqs.length ? '<div class="table-scroll"><table class="data"><thead><tr><th>Buyer</th><th>Part</th><th>Qty</th><th>Priority</th><th>Status</th><th>Quote</th><th>Age</th></tr></thead><tbody>'
        + reqs.slice().sort((a, b) => (b.created_at || 0) - (a.created_at || 0)).slice(0, 8).map((r) => '<tr>'
          + '<td class="xs"><b>' + ui().esc(r.buyer_org) + '</b></td>'
          + '<td class="xs">' + ui().esc(r.part_name) + '</td>'
          + '<td class="num">' + ui().nf(r.quantity) + '</td>'
          + '<td>' + ui().priorityPill(r.priority) + '</td>'
          + '<td>' + ui().statusPill(r.status) + '</td>'
          + '<td class="num">' + (r.quote_amount ? ui().money(r.quote_amount) : '—') + '</td>'
          + '<td class="xs muted">' + ui().timeAgo(r.created_at) + '</td></tr>').join('')
        + '</tbody></table></div>'
        : '<div class="empty"><b>No requests yet</b>Sourcing requests raised by factories appear here.</div>')
      + '      </div>'
      + '    </section>'

      + '    <section class="panel">'
      + '      <div class="panel-head"><h3>Enquiry delivery status</h3><span class="hint">in-app vs simulated channels</span></div>'
      + '      <div class="panel-body tight">'
      + (enqs.length ? '<div class="table-scroll"><table class="data"><thead><tr><th>Supplier</th><th>Part</th><th>Channel</th><th>Delivery</th><th>Status</th></tr></thead><tbody>'
        + enqs.slice().sort((a, b) => (b.created_at || 0) - (a.created_at || 0)).slice(0, 8).map((e) => {
          const s = db().supplierById(e.supplier_id) || {};
          return '<tr><td class="xs">' + ui().esc(s.name || '—') + '</td><td class="xs">' + ui().esc(e.part_name) + '</td>'
            + '<td class="xs mono">' + ui().esc(e.channel) + '</td>'
            + '<td>' + (e.delivery_state === 'simulated' ? '<span class="chip chip-amber">simulated</span>' : '<span class="chip chip-green">delivered</span>') + '</td>'
            + '<td>' + ui().statusPill(e.status) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="empty"><b>No enquiries yet</b>Enquiries are created when a factory sends a sourcing request.</div>')
      + '      </div>'
      + '    </section>'
      + '  </div>'

      + '  <aside class="stack">'
      + '    <div class="panel"><div class="panel-head"><h3>Supplier coverage</h3></div>'
      + '      <div class="map-card">' + ui().mapSvg({ suppliers: sups }) + '<div class="map-tip"></div></div>'
      + '      <div class="panel-body">' + Object.keys(areaCount).sort((a, b) => areaCount[b] - areaCount[a]).map((a) => '<div class="kv"><span>' + ui().esc(a) + '</span><b>' + areaCount[a] + '</b></div>').join('') + '</div>'
      + '    </div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">Demo integrity</p>'
      + '      <ul class="help-list">'
      + '        <li>All inventory is <b>simulated</b> — labelled in the UI and in every listing.</li>'
      + '        <li>AI matching, request creation, supplier quotes and notifications are <b>real database operations</b>.</li>'
      + '        <li>Email / WhatsApp delivery is simulated; the in-app channel is genuinely delivered.</li>'
      + '        <li>Authentication is a demo session stored in this browser — not production access control.</li>'
      + '      </ul>'
      + '    </div></div>'
      + '  </aside>'
      + '</div>';

    return { html: html, title: 'Admin', sub: 'Network oversight', mount: () => ui().bindMapTips(document.getElementById('view')) };
  }

  return { render: render };
})();

window.SL.views.adminSuppliers = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;

  function render() {
    const sups = db().suppliers();
    const inv = db().inventory();
    const enq = db().enquiries();
    const html = ''
      + '<div class="page-head"><div><h2>Suppliers</h2><p>' + sups.length + ' supplier profiles across the Nagpur belt</p></div>'
      + '<a class="btn btn-sm btn-ghost" href="#/admin">← Network overview</a></div>'
      + '<div class="panel"><div class="panel-body tight"><div class="table-scroll"><table class="data"><thead><tr>'
      + '<th>Supplier</th><th>Type</th><th>Area</th><th>Rating</th><th>Verified</th><th>Parts</th><th>Units</th><th>Enquiries</th><th>Phone</th>'
      + '</tr></thead><tbody>'
      + sups.map((s) => {
        const lines = inv.filter((i) => i.supplier_id === s.id);
        const units = lines.reduce((a, b) => a + (Number(b.qty) || 0), 0);
        return '<tr><td><b>' + ui().esc(s.name) + '</b><div class="xs muted">' + ui().esc(s.specialties) + '</div></td>'
          + '<td class="xs" style="text-transform:capitalize">' + ui().esc(String(s.supplier_type).replace('_', ' ')) + '</td>'
          + '<td class="xs">' + ui().esc(s.area) + '</td>'
          + '<td class="num">' + ui().stars(s.rating) + '</td>'
          + '<td>' + (s.verified ? '<span class="pill pill-ok">Verified</span>' : '<span class="pill pill-muted">Pending</span>') + '</td>'
          + '<td class="num">' + lines.length + '</td><td class="num">' + ui().nf(units) + '</td>'
          + '<td class="num">' + enq.filter((e) => e.supplier_id === s.id).length + '</td>'
          + '<td class="xs mono">' + ui().esc(s.phone) + '</td></tr>';
      }).join('')
      + '</tbody></table></div></div></div>'
      + '<div class="disclaimer" style="margin-top:1rem"><span>Supplier profiles and their stock are <b>simulated demo records</b> for the Nagpur region.</span></div>';
    return { html: html, title: 'Suppliers', sub: 'Network directory', mount: () => {} };
  }

  return { render: render };
})();

window.SL.views.adminAccounts = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;

  function render() {
    const accs = db().getCache().accounts || [];
    const reqs = db().requests();
    const html = ''
      + '<div class="page-head"><div><h2>Accounts</h2><p>' + accs.length + ' demo accounts in the project database</p></div>'
      + '<a class="btn btn-sm btn-ghost" href="#/admin">← Network overview</a></div>'
      + '<div class="panel"><div class="panel-body tight"><div class="table-scroll"><table class="data"><thead><tr>'
      + '<th>Organisation</th><th>Contact</th><th>Email</th><th>Role</th><th>Area</th><th>Requests</th><th>Created</th>'
      + '</tr></thead><tbody>'
      + accs.slice().sort((a, b) => String(a.role).localeCompare(String(b.role))).map((a) => '<tr>'
        + '<td><b>' + ui().esc(a.org_name) + '</b></td>'
        + '<td class="xs">' + ui().esc(a.name) + '</td>'
        + '<td class="xs mono">' + ui().esc(a.email) + '</td>'
        + '<td><span class="pill ' + (a.role === 'supplier' ? 'pill-urgent' : a.role === 'admin' ? 'pill-critical' : 'pill-open') + '" style="text-transform:capitalize">' + ui().esc(a.role) + '</span></td>'
        + '<td class="xs">' + ui().esc(a.area || '—') + '</td>'
        + '<td class="num">' + reqs.filter((r) => r.buyer_account_id === a.id).length + '</td>'
        + '<td class="xs muted">' + (a.created_at ? new Date(a.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }) : '—') + '</td>'
        + '</tr>').join('')
      + '</tbody></table></div></div></div>'
      + '<div class="disclaimer" style="margin-top:1rem"><span>Demo authentication: password hashes are stored in the demo table and the session lives in this browser. This is <b>not</b> production-grade access control.</span></div>';
    return { html: html, title: 'Accounts', sub: 'Registered demo users', mount: () => {} };
  }

  return { render: render };
})();
