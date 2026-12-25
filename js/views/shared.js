/* SpareLink AI — shared views: marketplace, requests, request detail, assistant, network, notifications */
window.SL = window.SL || {};
window.SL.views = window.SL.views || {};

/* ---------------------------------------------------------------- marketplace */
window.SL.views.marketplace = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;
  const local = { q: '', cat: 'All', sort: 'name', page: 1, per: 12 };

  function allCats() {
    const set = new Set(db().inventory().map((i) => i.category));
    return ['All'].concat(Array.from(set).sort());
  }

  function rows() {
    const sup = {};
    db().suppliers().forEach((s) => { sup[s.id] = s; });
    const acc = db().currentAccount();
    const geo = (window.SL_SEED.AREA_GEO || {})[acc && acc.area] || { lat: 21.145, lng: 79.088 };
    let out = db().inventory().filter((i) => i.status !== 'inactive').map((i) => ({
      item: i, supplier: sup[i.supplier_id] || { name: 'Unknown', area: '—', rating: 0, phone: '', open_hours: '', lat: null, lng: null },
      distance_km: sup[i.supplier_id] ? window.SL.ai.haversine(geo, sup[i.supplier_id]) : null
    }));
    const q = local.q.trim().toLowerCase();
    if (q) {
      out = out.filter((r) => (String(r.item.part_name) + ' ' + r.item.model_no + ' ' + r.item.brand + ' ' + r.item.category + ' ' + r.item.specs + ' ' + r.item.keywords + ' ' + r.supplier.name).toLowerCase().indexOf(q) > -1);
    }
    if (local.cat !== 'All') out = out.filter((r) => r.item.category === local.cat);
    if (local.sort === 'price') out.sort((a, b) => a.item.price - b.item.price);
    else if (local.sort === 'stock') out.sort((a, b) => b.item.qty - a.item.qty);
    else if (local.sort === 'distance') out.sort((a, b) => (a.distance_km || 999) - (b.distance_km || 999));
    else if (local.sort === 'rating') out.sort((a, b) => b.supplier.rating - a.supplier.rating);
    else out.sort((a, b) => String(a.item.part_name).localeCompare(String(b.item.part_name)));
    return out;
  }

  function render() {
    if (!db().inventory().length) return { html: '<div class="panel"><div class="empty"><b>Loading…</b></div></div>', title: 'Marketplace', sub: '', mount: () => {} };
    const list = rows();
    const pages = Math.max(1, Math.ceil(list.length / local.per));
    if (local.page > pages) local.page = pages;
    const view = list.slice((local.page - 1) * local.per, local.page * local.per);
    const cats = allCats();

    const html = ''
      + '<div class="page-head"><div><h2>Supplier marketplace</h2><p>' + ui().nf(list.length) + ' simulated part lines from ' + db().suppliers().length + ' Nagpur-area suppliers</p></div>'
      + '<span class="banner-demo">Simulated inventory</span></div>'

      + '<div class="panel" style="margin-bottom:1rem"><div class="panel-body">'
      + '  <div style="display:flex;gap:.6rem;flex-wrap:wrap;align-items:center">'
      + '    <input class="input" id="mk-q" placeholder="Search part, model no., brand or supplier…" value="' + ui().esc(local.q) + '" style="flex:1;min-width:220px">'
      + '    <select class="select" id="mk-cat" style="width:auto">' + cats.map((c) => '<option' + (c === local.cat ? ' selected' : '') + '>' + ui().esc(c) + '</option>').join('') + '</select>'
      + '    <select class="select" id="mk-sort" style="width:auto">'
      + [['name', 'A–Z'], ['price', 'Lowest price'], ['distance', 'Nearest'], ['stock', 'Most stock'], ['rating', 'Best rated']].map((o) => '<option value="' + o[0] + '"' + (o[0] === local.sort ? ' selected' : '') + '>' + o[1] + '</option>').join('')
      + '    </select>'
      + '  </div>'
      + '</div></div>'

      + (view.length ? '<div class="stack-sm" id="mk-list">' + view.map(cardOf).join('') + '</div>'
        : '<div class="panel"><div class="empty"><b>Nothing matches</b>Clear the search or pick another category.</div></div>')

      + (pages > 1 ? '<div class="row-between" style="margin-top:1rem"><span class="xs muted">Page ' + local.page + ' of ' + pages + '</span>'
        + '<div style="display:flex;gap:.4rem"><button class="btn btn-sm btn-ghost" id="mk-prev" type="button" ' + (local.page === 1 ? 'disabled' : '') + '>← Prev</button>'
        + '<button class="btn btn-sm btn-ghost" id="mk-next" type="button" ' + (local.page === pages ? 'disabled' : '') + '>Next</button></div></div>' : '');

    return { html: html, title: 'Marketplace', sub: 'Browse simulated supplier inventory', mount: mount };
  }

  function cardOf(r) {
    const i = r.item;
    const me = db().currentAccount();
    const isMine = me && me.role === 'supplier' && me.supplier_id === i.supplier_id;
    return ''
      + '<article class="part-card ' + (i.condition !== 'new' ? 'match-alt' : '') + '">'
      + '  <div class="pc-top"><div style="min-width:0">'
      + '    <div class="pc-sub" style="margin-bottom:.3rem"><span class="chip chip-outline">' + ui().esc(i.category) + '</span>'
      + '<span class="chip chip-outline mono">' + ui().esc(i.model_no) + '</span>'
      + (i.condition !== 'new' ? '<span class="chip chip-amber">' + ui().esc(i.condition) + '</span>' : '')
      + (isMine ? '<span class="chip chip-blue">your listing</span>' : '') + '</div>'
      + '    <h4 class="pc-title">' + ui().esc(i.part_name) + '</h4>'
      + '    <div class="pc-sub"><span>' + ui().esc(i.brand) + '</span><span>·</span><span>' + ui().esc(i.specs) + '</span></div>'
      + '  </div><div class="pc-price"><b>' + ui().money(i.price) + '</b><span>per ' + ui().esc(i.unit || 'pcs') + '</span></div></div>'
      + '  <div class="pc-foot"><div class="pc-supplier">'
      + '<span class="avatar" style="width:22px;height:22px;font-size:.58rem">' + ui().esc(ui().initials(r.supplier.name)) + '</span>'
      + '<b>' + ui().esc(r.supplier.name) + '</b>'
      + (r.supplier.verified ? '<span class="chip chip-green">✓</span>' : '')
      + '<span class="muted">' + ui().esc(r.supplier.area) + ' · ' + ui().distanceLabel(r.distance_km) + ' · ' + ui().stars(r.supplier.rating) + '</span>'
      + '</div><div style="display:flex;gap:.4rem;align-items:center;flex-wrap:wrap">'
      + '<span class="pill ' + (i.qty > 10 ? 'pill-ok' : i.qty > 0 ? 'pill-urgent' : 'pill-critical') + '">' + ui().nf(i.qty) + ' ' + ui().esc(i.unit || 'pcs') + '</span>'
      + '<span class="chip chip-outline">' + (i.lead_time_days === 0 ? 'same day' : i.lead_time_days + 'd lead') + '</span>'
      + (isMine ? '<a class="btn btn-sm btn-ghost" href="#/inventory">Manage</a>'
        : '<button class="btn btn-sm" data-mk-enq="' + ui().esc(i.id) + '" type="button">Enquire</button>')
      + '</div></div></article>';
  }

  function mount(root) {
    const q = root.querySelector('#mk-q');
    const cat = root.querySelector('#mk-cat');
    const sort = root.querySelector('#mk-sort');
    let t;
    q.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        local.q = q.value; local.page = 1;
        if (!q.isConnected) return; // already left this page
        const typing = document.activeElement === q, at = q.selectionStart;
        window.SL.app.render();
        const fresh = document.getElementById('mk-q'); // render() replaced the box: put the cursor back
        if (typing && fresh) { fresh.focus(); fresh.setSelectionRange(at, at); }
      }, 240);
    });
    cat.addEventListener('change', () => { local.cat = cat.value; local.page = 1; window.SL.app.render(); });
    sort.addEventListener('change', () => { local.sort = sort.value; local.page = 1; window.SL.app.render(); });
    const prev = root.querySelector('#mk-prev');
    const next = root.querySelector('#mk-next');
    if (prev) prev.addEventListener('click', () => { local.page = Math.max(1, local.page - 1); window.SL.app.render(); });
    if (next) next.addEventListener('click', () => { local.page += 1; window.SL.app.render(); });

    root.querySelectorAll('[data-mk-enq]').forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-mk-enq');
      const item = db().inventory().find((i) => i.id === id);
      const sup = db().supplierById(item.supplier_id);
      if (!sup) { ui().toast('This listing has no supplier profile, so it cannot receive enquiries.', 'err'); return; }
      const acc = db().currentAccount();
      const geo = (window.SL_SEED.AREA_GEO || {})[acc && acc.area] || { lat: 21.145, lng: 79.088 };
      const r = {
        item: item, supplier: sup, kind: 'exact', confidence: 90,
        distance_km: window.SL.ai.haversine(geo, sup), reasons: ['Selected directly from your marketplace browse.'],
        cautions: item.condition !== 'new' ? [item.condition + ' unit — confirm condition'] : [],
        eta: item.lead_time_days === 0 ? 'Same-day pickup' : item.lead_time_days + ' days lead',
        total_price: item.price, available_qty: item.qty
      };
      const p = window.SL.state.parsed;
      window.SL.state.parsed = p || Object.assign(window.SL.ai.parse(item.part_name), {
        category: item.category, brand: item.brand, models: item.model_no ? [item.model_no] : [],
        quantity: 1, unit: item.unit || 'pcs', priority: 'urgent'
      });
      window.SL.views.search.openEnquiry(r);
    }));
  }

  return { render: render };
})();

/* ---------------------------------------------------------------- requests list */
window.SL.views.requests = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;

  function render() {
    const s = db().session();
    const role = s.role;
    let rows = db().requests();
    if (role === 'factory') rows = rows.filter((r) => r.buyer_account_id === s.accountId);
    if (role === 'supplier') {
      const ids = new Set(db().enquiries().filter((e) => e.supplier_id === s.supplier_id).map((e) => e.request_id));
      rows = rows.filter((r) => ids.has(r.id) || r.target_supplier_id === s.supplier_id);
    }
    rows = rows.slice().sort((a, b) => (b.created_at || 0) - (a.created_at || 0));

    const open = rows.filter((r) => r.status === 'open');
    const quoted = rows.filter((r) => r.status === 'quoted');
    const done = rows.filter((r) => r.status === 'fulfilled' || r.status === 'closed');

    const html = ''
      + '<div class="page-head"><div><h2>' + (role === 'factory' ? 'My sourcing requests' : role === 'supplier' ? 'Requests for my desk' : 'All sourcing requests') + '</h2>'
      + '<p>' + rows.length + ' request' + (rows.length === 1 ? '' : 's') + ' · ' + open.length + ' open · ' + quoted.length + ' quoted · ' + done.length + ' closed</p></div>'
      + (role === 'factory' ? '<a class="btn btn-sm" href="#/search">New AI search</a>' : '')
      + '</div>'
      + (rows.length ? '<div class="panel"><div class="panel-body tight"><div class="table-scroll"><table class="data"><thead><tr>'
        + '<th>Part</th><th>' + (role === 'factory' ? 'Sent to' : 'Buyer') + '</th><th>Qty</th><th>Priority</th><th>Status</th><th>Quote</th><th>Needed by</th><th>Raised</th><th></th>'
        + '</tr></thead><tbody>'
        + rows.map((r) => {
          const enqs = db().enquiries().filter((e) => e.request_id === r.id);
          const quotes = enqs.filter((e) => e.quote_amount).length;
          const target = db().supplierById(r.target_supplier_id);
          const other = target ? target.name : (enqs.length ? enqs.length + ' supplier' + (enqs.length > 1 ? 's' : '') : 'Network broadcast');
          return '<tr>'
            + '<td><b>' + ui().esc(r.part_name) + '</b><div class="xs muted mono">' + ui().esc(r.part_ref || '') + '</div></td>'
            + '<td class="xs">' + ui().esc(role === 'factory' ? other : r.buyer_org) + '</td>'
            + '<td class="num">' + ui().nf(r.quantity) + ' ' + ui().esc(r.unit || 'pcs') + '</td>'
            + '<td>' + ui().priorityPill(r.priority) + '</td>'
            + '<td>' + ui().statusPill(r.status) + '</td>'
            + '<td class="num">' + (r.quote_amount ? ui().money(r.quote_amount) : '—') + (quotes > 1 ? '<div class="xs muted">lowest of ' + quotes + '</div>' : '') + '</td>'
            + '<td class="xs">' + ui().esc(r.needed_by || '—') + '</td>'
            + '<td class="xs muted">' + ui().timeAgo(r.created_at) + '</td>'
            + '<td><a class="btn btn-sm btn-ghost" href="#/request/' + ui().esc(r.id) + '">Open</a></td></tr>';
        }).join('')
        + '</tbody></table></div></div></div>'
        : '<div class="panel"><div class="empty"><b>No sourcing requests yet</b>' + (role === 'factory' ? 'Run an AI search and send an enquiry — the request and all supplier responses are tracked here.' : 'When a factory sends you an enquiry it appears here.') + '</div></div>');

    return { html: html, title: 'Sourcing requests', sub: 'Priority-tracked enquiries', mount: () => {} };
  }

  return { render: render };
})();

/* ---------------------------------------------------------------- request detail */
window.SL.views.requestDetail = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;

  function render(param) {
    const r = db().requests().find((x) => x.id === param);
    if (!r) return { html: '<div class="panel"><div class="empty"><b>Request not found</b>It may have been removed. <a href="#/requests">Back to requests</a></div></div>', title: 'Request', sub: '', mount: () => {} };
    const s = db().session();
    const enqs = db().enquiries().filter((e) => e.request_id === r.id);
    const target = db().supplierById(r.target_supplier_id);
    const item = db().inventory().find((i) => i.id === r.matched_inventory_id);
    const isSupplier = s.role === 'supplier' && (enqs.some((e) => e.supplier_id === s.supplier_id) || r.target_supplier_id === s.supplier_id);
    const steps = [
      ['Request created', true],
      ['Enquiry delivered to supplier', enqs.length > 0],
      ['Supplier responded', r.status === 'responded' || r.status === 'quoted' || r.status === 'fulfilled'],
      ['Quote received', r.status === 'quoted' || r.status === 'fulfilled'],
      ['Fulfilled', r.status === 'fulfilled']
    ];
    let active = 0;
    steps.forEach((st, i) => { if (st[1]) active = i; });

    const html = ''
      + '<div class="page-head"><div><h2>' + ui().esc(r.part_name) + '</h2>'
      + '<p>' + ui().esc(r.buyer_org) + ' · raised ' + ui().timeAgo(r.created_at) + ' · ' + ui().esc(r.needed_by || '') + '</p></div>'
      + '<div class="btn-row"><a class="btn btn-ghost btn-sm" href="#/requests">← All requests</a>'
      + '<button class="btn btn-ghost btn-sm" id="rd-print" type="button">Save as PDF</button>'
      + (s.role === 'factory' && r.status !== 'fulfilled' && r.status !== 'closed' ? '<button class="btn btn-sm" id="rd-fulfil" type="button">Mark fulfilled</button>' : '')
      + '</div></div>'

      + '<div class="split">'
      + '  <div class="stack">'
      + '    <section class="panel"><div class="panel-body">'
      + '      <div class="pc-sub" style="margin-bottom:.6rem">' + ui().priorityPill(r.priority) + ui().statusPill(r.status) + '<span class="chip chip-outline">Qty ' + ui().nf(r.quantity) + ' ' + ui().esc(r.unit || 'pcs') + '</span>'
      + (r.part_ref ? '<span class="chip chip-outline mono">' + ui().esc(r.part_ref) + '</span>' : '') + '</div>'
      + '<div class="kv"><span>Buyer</span><b>' + ui().esc(r.buyer_org) + '</b></div>'
      + '<div class="kv"><span>Contact</span><b>' + ui().esc(r.buyer_contact || '—') + '</b></div>'
      + '<div class="kv"><span>Needed by</span><b>' + ui().esc(r.needed_by || '—') + '</b></div>'
      + (item ? '<div class="kv"><span>Matched listing</span><b>' + ui().esc(item.part_name) + ' · ' + ui().esc(item.model_no) + '</b></div>' : '')
      + (r.offered_price ? '<div class="kv"><span>Listed price</span><b>' + ui().money(r.offered_price) + ' × ' + r.quantity + ' = ' + ui().money(r.offered_price * r.quantity) + '</b></div>' : '')
      + (r.notes ? '<div class="divider"></div><p class="small" style="margin:0"><b>Buyer message:</b><br>' + ui().esc(r.notes) + '</p>' : '')
      + '    </div></section>'

      + '    <section class="panel"><div class="panel-head"><h3>Supplier responses</h3><span class="hint">' + enqs.length + ' enquiry line(s)</span></div>'
      + '      <div class="panel-body tight">'
      + (enqs.length ? enqs.map((e) => {
        const sup = db().supplierById(e.supplier_id) || {};
        return '<div style="padding:.75rem 1.1rem;border-bottom:1px solid var(--line)">'
          + '<div class="row-between"><div><b class="small">' + ui().esc(sup.name || 'Supplier') + '</b>'
          + '<div class="xs muted">' + ui().esc(sup.area || '') + ' · ' + ui().esc(sup.phone || '') + ' · received ' + ui().timeAgo(e.created_at) + '</div></div>'
          + '<div style="display:flex;gap:.4rem;align-items:center">' + ui().statusPill(e.status)
          + (e.delivery_state === 'simulated' ? '<span class="chip chip-amber">simulated channel</span>' : '')
          + '</div></div>'
          + (e.quote_amount ? '<div class="ai-note" style="margin-top:.5rem;background:var(--green-bg);color:#0b5637"><span class="spark" style="color:var(--green)">₹</span><span><b>Quote: ' + ui().money(e.quote_amount) + '</b> — ' + ui().esc(e.quote_note || '') + '</span></div>' : '')
          + '</div>';
      }).join('')
        : '<div class="empty"><b>No supplier response yet</b>Enquiries were delivered to the supplier inbox. Sign in as the supplier to reply with a quote.</div>')
      + '      </div></section>'
      + '  </div>'

      + '  <aside class="stack">'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">Request timeline</p>'
      + '      <div class="timeline">' + steps.map((st, i) => '<div class="tl-item ' + (st[1] ? 'done' : '') + '"><span class="tl-dot"></span><div><b class="small">' + st[0] + '</b></div></div>').join('') + '</div>'
      + '      <p class="xs muted" style="margin:.5rem 0 0">Step ' + (active + 1) + ' of ' + steps.length + '</p>'
      + '    </div></div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">' + (target ? 'Target supplier' : 'Broadcast') + '</p>'
      + (target ? '<div class="kv"><span>Name</span><b>' + ui().esc(target.name) + '</b></div>'
        + '<div class="kv"><span>Area</span><b>' + ui().esc(target.area) + '</b></div>'
        + '<div class="kv"><span>Phone</span><b>' + ui().esc(target.phone) + '</b></div>'
        + '<div class="kv"><span>Rating</span><b>' + ui().stars(target.rating) + '</b></div>'
        : '<p class="xs muted" style="margin:0">Sent to ' + enqs.length + ' supplier' + (enqs.length === 1 ? '' : 's') + ' in the demo network.</p>')
      + '    </div></div>'
      + (isSupplier && enqs.some((e) => e.status !== 'quoted') ? '<div class="panel"><div class="panel-body">'
        + '<p class="section-title">Your action</p>'
        + '<button class="btn btn-block" id="rd-quote" type="button">Send quote to buyer</button>'
        + '</div></div>' : '')
      + '    <div class="panel"><div class="panel-body"><p class="section-title">Data notice</p>'
      + '      <p class="xs muted" style="margin:0">Part details originate from <b>simulated</b> inventory records.</p></div></div>'
      + '  </aside>'
      + '</div>';

    return { html: html, title: 'Request detail', sub: ui().esc(r.part_name), mount: mount };
  }

  function mount(root) {
    const id = (location.hash || '').split('/')[2];
    const printBtn = root.querySelector('#rd-print');
    if (printBtn) printBtn.addEventListener('click', () => {
      const r = db().requests().find((x) => x.id === id);
      if (!r) return;
      const enqs = db().enquiries().filter((e) => e.request_id === id);
      const sup = db().supplierById(r.target_supplier_id) || {};
      const host = document.getElementById('sl-print');
      if (!host) return;
      host.innerHTML = '<div class="pr-sheet">'
        + '<div class="pr-head"><div><h1>' + ui().esc(r.part_name) + '</h1>'
        + '<div class="pr-meta">Sourcing request ' + ui().esc(r.id) + ' \u00b7 raised ' + new Date(r.created_at).toLocaleString('en-IN') + '</div></div>'
        + '<div class="pr-brand">SpareLink AI<br><span class="pr-meta">Nagpur industrial network (demo)</span></div></div>'
        + '<div class="pr-grid">'
        + '<div class="pr-row"><span>Buyer</span><b>' + ui().esc(r.buyer_org) + '</b></div>'
        + '<div class="pr-row"><span>Contact</span><b>' + ui().esc(r.buyer_contact || '\u2014') + '</b></div>'
        + '<div class="pr-row"><span>Part reference</span><b>' + ui().esc(r.part_ref || '\u2014') + '</b></div>'
        + '<div class="pr-row"><span>Quantity</span><b>' + ui().nf(r.quantity) + ' ' + ui().esc(r.unit || 'pcs') + '</b></div>'
        + '<div class="pr-row"><span>Priority</span><b>' + ui().esc(r.priority || 'standard') + '</b></div>'
        + '<div class="pr-row"><span>Needed by</span><b>' + ui().esc(r.needed_by || '\u2014') + '</b></div>'
        + '<div class="pr-row"><span>Status</span><b>' + ui().esc(r.status || '\u2014') + '</b></div>'
        + '<div class="pr-row"><span>Target supplier</span><b>' + ui().esc(sup.name || 'Broadcast to network') + '</b></div>'
        + '</div>'
        + (r.notes ? '<div class="pr-section">Buyer message</div><div class="pr-notes">' + ui().esc(r.notes) + '</div>' : '')
        + '<div class="pr-section">Supplier responses (' + enqs.length + ')</div>'
        + (enqs.length ? enqs.map((e) => {
            const s2 = db().supplierById(e.supplier_id) || {};
            return '<div class="pr-response"><b>' + ui().esc(s2.name || 'Supplier') + '</b> \u00b7 ' + ui().esc(s2.area || '')
              + ' \u00b7 status: ' + ui().esc(e.status)
              + (e.quote_amount ? '<br><span class="pr-quote">Quote: \u20b9' + ui().nf(e.quote_amount) + '</span>' + (e.quote_note ? ' \u2014 ' + ui().esc(e.quote_note) : '') : '<br>No quote yet')
              + '</div>';
          }).join('') : '<div class="pr-response">No supplier responses recorded yet.</div>')
        + '<div class="pr-foot">Simulated demo data \u2014 SpareLink AI hackathon prototype. Inventory shown is not live verified stock.</div>'
        + '</div>';
      document.body.classList.add('print-mode');
      const cleanup = () => {
        document.body.classList.remove('print-mode');
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      window.print();
    });
    const fulfil = root.querySelector('#rd-fulfil');
    if (fulfil) fulfil.addEventListener('click', async () => {
      try {
        await db().patch('requests', id, { status: 'fulfilled', updated_at: Date.now() });
        ui().toast('Request marked fulfilled.', 'ok');
        window.SL.app.render();
      } catch (e) { ui().toast('Update failed: ' + e.message, 'err'); }
    });
    const q = root.querySelector('#rd-quote');
    if (q) q.addEventListener('click', () => {
      const s = db().session();
      const e = db().enquiries().find((x) => x.request_id === id && x.supplier_id === s.supplier_id);
      if (e) {
        location.hash = '#/enquiries';
        window.SL.app.render();
        window.SL.views.enquiries.openQuote(e);
      }
    });
  }

  return { render: render };
})();

/* ---------------------------------------------------------------- assistant */
window.SL.views.assistant = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;
  const local = { thread: [] };

  function seedThread() {
    if (!local.thread.length) local.thread.push({
      role: 'ai',
      text: 'I\'m the SpareLink sourcing assistant. Tell me what failed and how urgent it is — for example “line stopped, need 4 SKF 6205-2RS bearings, 25 mm bore, Butibori”.<br><br>I can also explain any search result you have on screen, suggest alternatives, or tell you which suppliers to contact first.'
    });
    const seed = window.SL.state.assistantSeed;
    if (seed && seed.parsed && seed.results) {
      local.thread.push({ role: 'user', text: 'Explain the results from my last search.' });
      local.thread.push({ role: 'ai', text: window.SL.ai.explain(seed.parsed, seed.results) + '<br><br>' + window.SL.ai.brainAdvice(seed.results, seed.parsed).map((t) => '• ' + t).join('<br>') });
      window.SL.state.assistantSeed = null; // shown once; the next "Ask the assistant" sets a new one
    }
  }

  function requirementHtml() {
    const parsed = window.SL.state.parsed;
    const results = window.SL.state.results;
    return parsed ? '<div class="kv"><span>Category</span><b>' + ui().esc(parsed.category || '—') + '</b></div>'
        + '<div class="kv"><span>Model</span><b class="mono">' + ui().esc((parsed.models || []).join(', ') || '—') + '</b></div>'
        + '<div class="kv"><span>Bore / OD</span><b>' + (parsed.dims.bore || '—') + ' / ' + (parsed.dims.od || '—') + ' mm</b></div>'
        + '<div class="kv"><span>Quantity</span><b>' + parsed.quantity + ' ' + ui().esc(parsed.unit || 'pcs') + '</b></div>'
        + '<div class="kv"><span>Priority</span><b style="text-transform:capitalize">' + ui().esc(parsed.priority) + '</b></div>'
        + '<div class="kv"><span>Exact / alt</span><b>' + (results ? results.exact.length : 0) + ' / ' + (results ? results.alternatives.length : 0) + '</b></div>'
        : '<p class="small muted" style="margin:0">No active requirement. <a href="#/search">Run an AI search</a> and the assistant will explain those results.</p>';
  }

  function render() {
    seedThread();

    const html = ''
      + '<div class="page-head"><div><h2>AI sourcing assistant</h2><p>Understands part requirements, explains matches, recommends next steps</p></div>'
      + '<div class="btn-row"><a class="btn btn-ghost btn-sm" href="#/search">New search</a></div></div>'
      + '<div class="split">'
      + '  <div class="panel chat-panel">'
      + '    <div class="panel-head"><h3>Conversation</h3><span class="chip chip-green">on-device engine</span></div>'
      + '    <div id="chat" class="chat-scroll">'
      + local.thread.map((m) => ''
        + '<div class="chat-msg' + (m.role === 'user' ? ' user' : '') + '">'
        + '  <span class="avatar"' + (m.role === 'user' ? ' style="background:var(--ink)"' : '') + '>' + (m.role === 'user' ? 'You' : 'AI') + '</span>'
        + '  <div class="chat-bubble">' + m.text + '</div>'
        + '</div>').join('')
      + '    </div>'
      + '    <div style="padding:.8rem;border-top:1px solid var(--line)">'
      + '      <div class="search-box" style="box-shadow:var(--shadow-sm);border:1px solid var(--line)">'
      + '        <input class="input" id="chat-in" placeholder="Ask about the part, fitment, price or suppliers…" style="border:0" aria-label="Message the assistant">'
      + '        <button class="btn" id="chat-send" type="button">Send</button>'
      + '      </div>'
      + '      <div class="btn-row" style="margin-top:.5rem">'
      + '        <button class="btn btn-sm btn-ghost" data-ask="Which suppliers should I contact first?" type="button">Who to contact first?</button>'
      + '        <button class="btn btn-sm btn-ghost" data-ask="Is a refurbished part safe here?" type="button">Is refurb safe?</button>'
      + '        <button class="btn btn-sm btn-ghost" data-ask="What else should I check before ordering?" type="button">What to verify?</button>'
      + '      </div>'
      + '      <p class="xs muted" style="margin:.5rem 0 0">Deterministic on-device reasoning over live database rows — no external LLM key required. The extraction/matching engine is the same one used by search.</p>'
      + '    </div>'
      + '  </div>'
      + '  <aside class="stack">'
      + '    <div class="panel"><div class="panel-head"><h3>Current requirement</h3></div><div class="panel-body" id="chat-req">'
      + requirementHtml()
      + '    </div></div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">What I can do</p>'
      + '      <ul class="help-list">'
      + '        <li>Extract category, model code, dimensions, quantity and urgency</li>'
      + '        <li>Separate exact matches from plausible alternatives</li>'
      + '        <li>Explain <em>why</em> a part matched and what to verify</li>'
      + '        <li>Rank suppliers by distance, stock and response time</li>'
      + '        <li>Draft a sourcing request you can send in one click</li>'
      + '      </ul>'
      + '    </div></div>'
      + '  </aside>'
      + '</div>';

    return { html: html, title: 'AI assistant', sub: 'Requirement reasoning', mount: mount };
  }

  function reply(text) {
    const t = text.toLowerCase();
    const st = window.SL.state;
    const results = st.results;
    const parsed = st.parsed;
    const ai = window.SL.ai;

    if (/\bcontact\b|who first|supplier.*first|which supplier/.test(t)) {
      if (!results || !results.all.length) return 'Run a search first so I know what part we\'re sourcing. Then I\'ll rank the suppliers by distance, stock depth and response time.';
      const top = results.all.slice(0, 3);
      return 'Contact these three in this order:<br><br>' + top.map((r, i) => (i + 1) + '. <b>' + window.SL.ui.esc(r.supplier.name) + '</b> — ' + window.SL.ui.distanceLabel(r.distance_km) + ', ' + window.SL.ui.replyTime(r.supplier.response_mins) + ', ' + (r.kind === 'exact' ? '<b>exact match</b>' : 'alternative') + ', ' + window.SL.ui.money(r.item.price) + '/unit.<br><span class="xs muted">' + window.SL.ui.esc(r.supplier.phone) + ' · ' + window.SL.ui.esc(r.supplier.open_hours) + '</span>').join('')
        + '<br><br>Send the request to at least two of them — for a stoppage, parallel enquiries beat sequential phone calls.';
    }
    if (/refurb|\bused\b|second hand|recondition/.test(t)) {
      const alts = results ? results.all.filter((r) => r.item.condition !== 'new').sort((a, b) => a.item.price - b.item.price) : [];
      if (!alts.length) return 'There are no refurbished or used options in the current result set. In general, a refurbished unit is acceptable for non-critical duty if it comes with a replacement note and you verify the seal, grease and radial play before fitting. For a critical machine, prefer new stock.';
      const a = alts[0];
      return 'There ' + (alts.length === 1 ? 'is 1 refurbished/used option' : 'are ' + alts.length + ' refurbished/used options') + '. Cheapest: <b>' + window.SL.ui.esc(a.item.part_name) + '</b> from ' + window.SL.ui.esc(a.supplier.name) + ' at ' + window.SL.ui.money(a.item.price) + ' (' + window.SL.ui.esc(a.item.condition) + ', ' + window.SL.ui.distanceLabel(a.distance_km) + ').<br><br>Acceptable when: ' + (a.item.condition === 'refurbished' ? 'the shop gives a written replacement note' : 'you inspect it before payment') + ', dimensional tolerance is re-checked, and the machine is not on continuous critical duty. ' + (parsed && parsed.priority === 'critical' ? 'Because this request is <b>critical</b>, I\'d buy new stock today and keep the refurb as a standby.' : 'For planned maintenance it is a legitimate cost saving.');
    }
    if (/verify|\bcheck\b(?! valve)|risk|fitment|wrong/.test(t)) {
      const pts = [];
      if (parsed) {
        if (parsed.models && parsed.models.length) pts.push('Confirm the model code <b>' + window.SL.ui.esc(parsed.models[0]) + '</b> matches the nameplate or the failed part, including seal/shield suffix (2RS vs ZZ).');
        if (parsed.dims && (parsed.dims.bore || parsed.dims.od)) pts.push('Measure the failed part: bore ' + (parsed.dims.bore || '?') + ' mm, OD ' + (parsed.dims.od || '?') + ' mm. Also check width — a 6205 (15 mm) is not interchangeable with a 6305 (17 mm).');
        pts.push('Ask the supplier to confirm the box is factory sealed and share the batch/lot number.');
        pts.push('Confirm GST invoice, warranty terms and whether pickup or delivery is included.');
      } else pts.push('Run a search first and I\'ll give you the specific checks for that part.');
      return pts.map((p) => '• ' + p).join('<br>');
    }
    if (/price|cost|cheap|budget|\brates?\b/.test(t)) {
      if (!results || !results.all.length) return 'No pricing context yet — run a search and I\'ll compare unit prices, total cost for your quantity and any refurbished savings.';
      const sorted = results.all.slice().sort((a, b) => a.item.price - b.item.price);
      return 'Price range for this requirement: <b>' + window.SL.ui.money(sorted[0].item.price) + ' – ' + window.SL.ui.money(sorted[sorted.length - 1].item.price) + '</b> per unit.<br><br>'
        + 'Lowest: ' + window.SL.ui.esc(sorted[0].item.part_name) + ' at ' + window.SL.ui.money(sorted[0].item.price) + ' from ' + window.SL.ui.esc(sorted[0].supplier.name) + ' (' + window.SL.ui.distanceLabel(sorted[0].distance_km) + ').<br>'
        + 'For ' + (parsed ? parsed.quantity : 1) + ' units that is ' + window.SL.ui.money(sorted[0].item.price * (parsed ? parsed.quantity : 1)) + '.<br><br>Note the cheapest option is not always the fastest — check the lead time column before choosing.';
    }
    if (/alternative|instead|equivalent|substitute/.test(t)) {
      if (!results || !results.alternatives.length) return 'No alternatives are listed right now. If you widen the radius or allow refurbished stock, more options will surface.';
      return 'Clear alternatives currently listed:<br><br>' + results.alternatives.slice(0, 3).map((r) => '• <b>' + window.SL.ui.esc(r.item.part_name) + '</b> — ' + window.SL.ui.esc(r.supplier.name) + ', ' + window.SL.ui.money(r.item.price) + ', ' + window.SL.ui.distanceLabel(r.distance_km) + '<br><span class="xs muted">' + window.SL.ui.esc(r.cautions.join(' ') || 'Similar specification — confirm fitment.') + '</span>').join('<br>')
        + '<br><br>Treat these as <b>verify-first</b>: same family, not the identical part.';
    }
    if (/request|send|enquir|quote/.test(t)) {
      return 'To raise the sourcing request, open the search results and press <b>Send enquiry</b> on a supplier card (or <b>Broadcast</b> to the top three at once). I\'ll prefill the part, quantity and priority. The request is written to the database, an enquiry row is created per supplier, and the supplier\'s inbox plus notification tray update immediately — switch to the supplier demo to see it.';
    }
    // fallback: treat as a new requirement
    const p = ai.parse(text, { source: 'text' });
    const buyer = db().currentAccount();
    const res = ai.match(p, db().inventory(), db().suppliers(), buyer && buyer.area ? buyer.area : 'Butibori MIDC');
    st.parsed = p;
    st.results = res;
    st.query = text; // the search page and a broadcast both use this
    st.mode = 'nl';
    st.compare = [];
    if (!res.all.length) {
      return 'I read that as ' + (p.category ? '<b>' + p.category + '</b>' : 'a spare-parts requirement') + (p.models.length ? ' (code ' + window.SL.ui.esc(p.models[0]) + ')' : '') + ', but found nothing in the simulated network.<br><br>Try adding the model number, bore/OD size or brand — or raise a sourcing request so suppliers can propose a fitment.';
    }
    return ai.explain(p, res) + '<br><br>' + ai.brainAdvice(res, p).map((x) => '• ' + x).join('<br>')
      + '<br><br><span class="xs muted">I\'ve loaded these results — open <a href="#/search">AI part search</a> to compare and send enquiries.</span>';
  }

  function mount(root) {
    const chat = root.querySelector('#chat');
    const input = root.querySelector('#chat-in');
    const send = root.querySelector('#chat-send');

    function push(role, html) {
      local.thread.push({ role: role, text: html });
      const wrap = document.createElement('div');
      wrap.className = 'chat-msg' + (role === 'user' ? ' user' : '');
      wrap.innerHTML = '<span class="avatar"' + (role === 'user' ? ' style="background:var(--ink)"' : '') + '>' + (role === 'user' ? 'You' : 'AI') + '</span>'
        + '<div class="chat-bubble">' + html + '</div>';
      chat.appendChild(wrap);
      chat.scrollTop = chat.scrollHeight;
    }

    function ask(text) {
      if (!text.trim()) return;
      push('user', ui().esc(text));
      input.value = '';
      const tip = document.createElement('div');
      tip.className = 'chat-msg';
      tip.setAttribute('aria-label', 'Assistant is typing');
      tip.innerHTML = '<span class="avatar">AI</span><div class="chat-bubble chat-typing"><i></i><i></i><i></i></div>';
      chat.appendChild(tip);
      chat.scrollTop = chat.scrollHeight;
      setTimeout(() => {
        tip.remove();
        push('ai', reply(text));
        // the answer may have changed the requirement
        root.querySelector('#chat-req').innerHTML = requirementHtml();
      }, 620);
    }

    send.addEventListener('click', () => ask(input.value));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ask(input.value); } });
    root.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => ask(b.getAttribute('data-ask'))));
    chat.scrollTop = chat.scrollHeight;
  }

  return { render: render };
})();

/* ---------------------------------------------------------------- network */
window.SL.views.network = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;

  function render() {
    const s = db().session();
    const acc = db().currentAccount() || s;
    const geo = (window.SL_SEED.AREA_GEO || {})[acc.area] || { lat: 21.145, lng: 79.088 };
    const sups = db().suppliers().map((x) => Object.assign({}, x, { distance_km: window.SL.ai.haversine(geo, x) })).sort((a, b) => a.distance_km - b.distance_km);
    const inv = db().inventory();

    const html = ''
      + '<div class="page-head"><div><h2>Suppliers &amp; coverage map</h2><p>' + sups.length + ' simulated suppliers around ' + ui().esc(acc.area) + '</p></div>'
      + '<span class="banner-demo">Simulated network</span></div>'
      + '<div class="split">'
      + '  <div class="stack">'
      + sups.map((x) => {
        const lines = inv.filter((i) => i.supplier_id === x.id);
        const cats = Array.from(new Set(lines.map((l) => l.category)));
        return '<article class="part-card" style="border-left-color:' + (x.verified ? '#0f7a4a' : '#d9d2c2') + '">'
          + '<div class="pc-top"><div>'
          + '<div class="pc-sub" style="margin-bottom:.3rem"><span class="chip chip-outline" style="text-transform:capitalize">' + ui().esc(String(x.supplier_type).replace('_', ' ')) + '</span>'
          + (x.verified ? '<span class="chip chip-green">✓ verified</span>' : '<span class="chip chip-outline">unverified</span>')
          + '<span class="chip chip-blue">' + ui().distanceLabel(x.distance_km) + '</span></div>'
          + '<h4 class="pc-title">' + ui().esc(x.name) + '</h4>'
          + '<div class="pc-sub"><span>' + ui().esc(x.area) + '</span><span>·</span><span>' + ui().esc(x.specialties) + '</span></div>'
          + '</div><div class="pc-price"><b>' + ui().stars(x.rating) + '</b><span>' + lines.length + ' part lines</span></div></div>'
          + '<div class="pc-foot"><div class="pc-sub"><span>' + ui().esc(x.phone) + '</span><span>·</span><span>' + ui().esc(x.open_hours) + '</span><span>·</span><span>' + ui().replyTime(x.response_mins) + '</span></div>'
          + '<div style="display:flex;gap:.3rem;flex-wrap:wrap">' + cats.slice(0, 3).map((c) => '<span class="chip chip-outline">' + ui().esc(c) + '</span>').join('')
          + '<a class="btn btn-sm btn-ghost" href="#/marketplace">Browse</a></div></div>'
          + '</article>';
      }).join('')
      + '  </div>'
      + '  <aside class="stack">'
      + '    <div class="panel"><div class="panel-head"><h3>Corridor map</h3></div>'
      + '      <div class="map-card">' + ui().mapSvg({ buyer: geo, suppliers: sups }) + '<div class="map-tip"></div></div>'
      + '      <div class="map-legend"><span><i style="background:#a39c89"></i>Supplier</span><span><i style="background:#a39c89"></i>Your plant</span></div>'
      + '    </div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">Corridors</p>'
      + Object.keys(window.SL_SEED.AREA_GEO).map((a) => '<div class="kv"><span>' + ui().esc(a) + '</span><b>' + sups.filter((x) => x.area === a).length + '</b></div>').join('')
      + '    </div></div>'
      + '  </aside>'
      + '</div>';

    return { html: html, title: 'Suppliers & map', sub: 'Proximity ranked', mount: () => ui().bindMapTips(document.getElementById('view')) };
  }

  return { render: render };
})();

/* ---------------------------------------------------------------- notifications */
window.SL.views.notifications = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;

  function render() {
    const s = db().session();
    const rows = db().notifications().filter((n) => n.account_id === s.accountId || n.audience === 'all' || (s.role === 'admin' && n.audience === 'admin'))
      .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
    const unread = rows.filter((n) => !n.read).length;

    const html = ''
      + '<div class="page-head"><div><h2>Notifications</h2><p>' + rows.length + ' total · ' + unread + ' unread</p></div>'
      + '<div class="btn-row"><button class="btn btn-sm btn-ghost" id="ntf-all" type="button" ' + (unread ? '' : 'disabled') + '>Mark all read</button></div></div>'
      + '<div class="panel"><div class="panel-body tight">'
      + (rows.length ? rows.map((n) => ''
        + '<div class="notif ' + (n.read ? '' : 'unread') + '" data-n="' + ui().esc(n.id) + '" style="padding:.9rem 1.1rem">'
        + '  <span class="notif-ico">' + (n.kind === 'urgent' ? '⚡' : n.kind === 'quote' ? '₹' : n.kind === 'enquiry' ? '✉' : '◔') + '</span>'
        + '  <div style="min-width:0;flex:1"><div class="row-between"><b>' + ui().esc(n.title) + '</b><time class="xs muted">' + ui().timeAgo(n.created_at) + '</time></div>'
        + '    <p style="margin:.15rem 0 0">' + ui().esc(n.body) + '</p>'
        + (n.link ? '<a class="xs" href="' + ui().esc(n.link) + '">Open →</a>' : '') + '</div>'
        + '</div>').join('')
        : '<div class="empty"><b>No notifications</b>Quotes, enquiries and request updates appear here.</div>')
      + '</div></div>'
      + '<div class="panel" style="margin-top:1rem"><div class="panel-body">'
      + '  <p class="section-title">Delivery channels in this build</p>'
      + '  <ul class="help-list">'
      + '    <li><b>In-app</b> — genuinely delivered: rows are written to the project database and appear in the supplier/buyer notification trays.</li>'
      + '    <li><b>Email / WhatsApp / SMS</b> — recorded as <span class="chip chip-amber">simulated</span>. No external messaging provider (Composio, Twilio, SMTP) is connected in this build, so nothing is actually sent off-platform.</li>'
      + '  </ul>'
      + '</div></div>';

    return { html: html, title: 'Notifications', sub: 'Alerts & delivery status', mount: mount };
  }

  function mount(root) {
    const all = root.querySelector('#ntf-all');
    if (all) all.addEventListener('click', async () => {
      const s = db().session();
      const rows = db().notifications().filter((n) => !n.read && (n.account_id === s.accountId || n.audience === 'all'));
      for (const n of rows) { try { await db().patch('notifications', n.id, { read: true }); } catch (e) { /* ignore */ } }
      ui().toast('All notifications marked read.', 'ok');
      window.SL.app.render();
    });
    root.querySelectorAll('[data-n]').forEach((el) => el.addEventListener('click', async (e) => {
      if (e.target.tagName === 'A') return;
      const id = el.getAttribute('data-n');
      const n = db().notifications().find((x) => x.id === id);
      if (n && !n.read) { try { await db().patch('notifications', id, { read: true }); } catch (er) { /* ignore */ } }
      if (n && n.link) { location.hash = n.link; return; }
      window.SL.app.render();
    }));
  }

  return { render: render };
})();
