/* SpareLink AI — supplier dashboard, inventory desk, enquiry inbox */
window.SL = window.SL || {};
window.SL.views = window.SL.views || {};

/* ---------------------------------------------------------------- dashboard */
window.SL.views.supDashboard = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;

  function render() {
    const s = db().session();
    const sid = s.supplier_id;
    const me = db().supplierById(sid);
    const inv = db().inventory().filter((i) => i.supplier_id === sid);
    const enq = db().enquiries().filter((e) => e.supplier_id === sid);
    const newEnq = enq.filter((e) => e.status === 'new');
    const stockValue = inv.reduce((a, b) => a + (Number(b.price) || 0) * (Number(b.qty) || 0), 0);
    const quoted = enq.filter((e) => e.status === 'quoted');
    const revenue = quoted.reduce((a, b) => a + (Number(b.quote_amount) || 0), 0);
    const critical = newEnq.filter((e) => e.priority === 'critical');

    const html = ''
      + '<div class="page-head">'
      + '  <div><h2>' + ui().esc(me ? me.name : s.org_name) + '</h2>'
      + '  <p>Supplier desk · ' + ui().esc(me ? me.area : s.area) + ' · ' + (me && me.verified ? 'verified supplier' : 'unverified listing') + '</p></div>'
      + '  <div class="btn-row"><a class="btn btn-ghost btn-sm" href="#/inventory">Manage inventory</a><a class="btn btn-sm" href="#/enquiries">Open inbox' + (newEnq.length ? ' (' + newEnq.length + ')' : '') + '</a></div>'
      + '</div>'

      + (!sid ? '<div class="disclaimer" style="margin-bottom:1rem"><span>This demo account is not linked to a supplier profile, so it has no inventory. Sign in as <b>supplier@demo.in</b> to see the full desk.</span></div>' : '')

      + '<div class="stat-grid">'
      + '  <div class="stat accent"><span>New enquiries</span><b>' + newEnq.length + '</b><small>' + critical.length + ' critical priority</small></div>'
      + '  <div class="stat"><span>Indexed part lines</span><b>' + inv.length + '</b><small>' + ui().nf(inv.reduce((a, b) => a + (Number(b.qty) || 0), 0)) + ' total units</small></div>'
      + '  <div class="stat"><span>Inventory value</span><b>' + ui().money(stockValue) + '</b><small>simulated catalogue value</small></div>'
      + '  <div class="stat"><span>Quotes sent</span><b>' + quoted.length + '</b><small>' + ui().money(revenue) + ' quoted value</small></div>'
      + '</div>'

      + '<div class="split">'
      + '  <div class="stack">'
      + '    <section class="panel">'
      + '      <div class="panel-head"><h3>Incoming enquiries</h3><a class="btn btn-sm btn-ghost" href="#/enquiries">All enquiries</a></div>'
      + '      <div class="panel-body tight">'
      + (enq.length ? '<div class="table-scroll"><table class="data"><thead><tr><th>Part</th><th>Buyer</th><th>Qty</th><th>Priority</th><th>Status</th><th>Received</th><th></th></tr></thead><tbody>'
        + enq.slice().sort((a, b) => (b.created_at || 0) - (a.created_at || 0)).slice(0, 7).map((e) => '<tr>'
          + '<td><b>' + ui().esc(e.part_name) + '</b></td>'
          + '<td class="xs">' + ui().esc(e.buyer_org || '—') + '</td>'
          + '<td class="num">' + ui().nf(e.quantity) + '</td>'
          + '<td>' + ui().priorityPill(e.priority) + '</td>'
          + '<td>' + ui().statusPill(e.status) + '</td>'
          + '<td class="xs muted">' + ui().timeAgo(e.created_at) + '</td>'
          + '<td><a class="btn btn-sm btn-ghost" href="#/enquiries">Reply</a></td></tr>').join('')
        + '</tbody></table></div>'
        : '<div class="empty"><b>No enquiries yet</b>When a factory sends a sourcing request it appears here immediately — sign in as the factory demo and send one.</div>')
      + '      </div>'
      + '    </section>'

      + '    <section class="panel">'
      + '      <div class="panel-head"><h3>Low / out-of-stock lines</h3><span class="hint">restock candidates</span></div>'
      + '      <div class="panel-body tight">'
      + (inv.filter((i) => (Number(i.qty) || 0) <= 10).length
        ? '<div class="table-scroll"><table class="data"><thead><tr><th>Part</th><th>Model</th><th>Stock</th><th>Price</th></tr></thead><tbody>'
        + inv.filter((i) => (Number(i.qty) || 0) <= 10).slice(0, 6).map((i) => '<tr>'
          + '<td>' + ui().esc(i.part_name) + '</td><td class="mono xs">' + ui().esc(i.model_no) + '</td>'
          + '<td class="num">' + ui().nf(i.qty) + '</td><td class="num">' + ui().money(i.price) + '</td></tr>').join('')
        + '</tbody></table></div>'
        : '<div class="empty"><b>Stock levels healthy</b>No part line is at or below 10 units.</div>')
      + '      </div>'
      + '    </section>'
      + '  </div>'

      + '  <aside class="stack">'
      + '    <div class="panel"><div class="panel-head"><h3>Your coverage</h3></div>'
      + '      <div class="map-card">' + ui().mapSvg({ buyer: me ? { lat: me.lat, lng: me.lng } : null, suppliers: me ? [Object.assign({}, me, { highlight: true })] : [] }) + '<div class="map-tip"></div></div>'
      + '      <div class="map-legend"><span><i style="background:#34d399"></i>Your location</span></div>'
      + '    </div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">Desk details</p>'
      + (me ? '<div class="kv"><span>Area</span><b>' + ui().esc(me.area) + '</b></div>'
        + '<div class="kv"><span>Phone</span><b>' + ui().esc(me.phone) + '</b></div>'
        + '<div class="kv"><span>Hours</span><b>' + ui().esc(me.open_hours) + '</b></div>'
        + '<div class="kv"><span>Rating</span><b>' + ui().stars(me.rating) + '</b></div>'
        + '<div class="kv"><span>Avg response</span><b>' + (me.response_mins ? '~' + me.response_mins + ' min' : '—') + '</b></div>'
        + '<div class="kv"><span>Specialties</span><b>' + ui().esc(me.specialties) + '</b></div>' : '<p class="xs muted">Not linked.</p>')
      + '    </div></div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">Data notice</p>'
      + '      <p class="xs muted" style="margin:0">This catalogue is <b>simulated demo data</b>. Edits you make are real database writes and are reflected in search results across the demo.</p>'
      + '    </div></div>'
      + '  </aside>'
      + '</div>';

    return { html: html, title: 'Supplier dashboard', sub: 'Inventory & enquiries', mount: () => ui().bindMapTips(document.getElementById('view')) };
  }

  return { render: render };
})();

/* ---------------------------------------------------------------- inventory */
window.SL.views.inventory = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;
  let query = '';

  function render() {
    const s = db().session();
    const sid = s.supplier_id;
    const me = db().supplierById(sid);
    const rows = db().inventory().filter((i) => i.supplier_id === sid);
    const filtered = rows.filter((i) => !query || (String(i.part_name) + ' ' + i.model_no + ' ' + i.brand + ' ' + i.category).toLowerCase().indexOf(query.toLowerCase()) > -1);
    const value = rows.reduce((a, b) => a + (Number(b.price) || 0) * (Number(b.qty) || 0), 0);

    const html = ''
      + '<div class="page-head">'
      + '  <div><h2>My inventory</h2><p>' + ui().esc(me ? me.name : s.org_name) + ' · ' + rows.length + ' part lines · ' + ui().money(value) + ' catalogue value</p></div>'
      + '  <div class="btn-row"><button class="btn btn-ghost btn-sm" id="inv-export" type="button">Export CSV</button><button class="btn btn-ghost btn-sm" id="inv-paste" type="button">Paste stock list</button><button class="btn btn-sm" id="inv-add" type="button">+ Add part</button></div>'
      + '</div>'
      + '<div class="panel">'
      + '  <div class="panel-head"><h3>Part lines</h3>'
      + '    <div style="display:flex;gap:.5rem;flex-wrap:wrap"><input class="input" id="inv-q" placeholder="Search my parts…" value="' + ui().esc(query) + '" style="width:220px">'
      + '    <button class="btn btn-sm btn-ghost" id="inv-clear" type="button">Clear</button></div>'
      + '  </div>'
      + '  <div class="panel-body tight">' + table(filtered) + '</div>'
      + '</div>';

    return { html: html, title: 'My inventory', sub: 'Supplier stock desk', mount: mount };
  }

  function table(rows) {
    if (!rows.length) return '<div class="empty"><b>No part lines</b>Add your first part so factories can find it in AI search.</div>';
    return '<div class="table-scroll"><table class="data"><thead><tr>'
      + '<th>Part</th><th>Model</th><th>Category</th><th>Brand</th><th>Condition</th><th>Stock</th><th>Price</th><th>Lead</th><th>Status</th><th></th>'
      + '</tr></thead><tbody>'
      + rows.slice().sort((a, b) => String(a.part_name).localeCompare(String(b.part_name))).map((i) => '<tr>'
        + '<td><b>' + ui().esc(i.part_name) + '</b><div class="xs muted" style="max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + ui().esc(i.specs) + '</div></td>'
        + '<td class="mono xs">' + ui().esc(i.model_no) + '</td>'
        + '<td class="xs">' + ui().esc(i.category) + '</td>'
        + '<td class="xs">' + ui().esc(i.brand) + '</td>'
        + '<td class="xs" style="text-transform:capitalize">' + ui().esc(i.condition) + '</td>'
        + '<td class="num"><span class="pill ' + (Number(i.qty) > 10 ? 'pill-ok' : Number(i.qty) > 0 ? 'pill-urgent' : 'pill-critical') + '">' + ui().nf(i.qty) + '</span></td>'
        + '<td class="num">' + ui().money(i.price) + '</td>'
        + '<td class="num">' + ui().nf(i.lead_time_days) + 'd</td>'
        + '<td>' + (i.status === 'active' ? '<span class="pill pill-ok">Active</span>' : '<span class="pill pill-muted">Inactive</span>') + '</td>'
        + '<td><div style="display:flex;gap:.3rem"><button class="btn btn-sm btn-ghost" data-edit="' + ui().esc(i.id) + '" type="button">Edit</button>'
        + '<button class="btn btn-sm btn-ghost" data-del="' + ui().esc(i.id) + '" type="button" aria-label="Delete part line">×</button></div></td>'
        + '</tr>').join('') + '</tbody></table></div>';
  }

  function mount(root) {
    const s = db().session();
    const redraw = () => window.SL.app.render();

    root.querySelector('#inv-q').addEventListener('input', (e) => {
      query = e.target.value;
      const panel = root.querySelector('.panel-body.tight');
      panel.innerHTML = table(db().inventory().filter((i) => i.supplier_id === s.supplier_id && (!query || (String(i.part_name) + ' ' + i.model_no + ' ' + i.brand + ' ' + i.category).toLowerCase().indexOf(query.toLowerCase()) > -1)));
      bindRows(root);
    });
    root.querySelector('#inv-clear').addEventListener('click', () => { query = ''; redraw(); });
    root.querySelector('#inv-add').addEventListener('click', () => openEditor(null, s));
    root.querySelector('#inv-paste').addEventListener('click', async () => {
      const head = root.querySelector('#inv-paste').parentElement;
      if (head.nextElementSibling && head.nextElementSibling.id === 'paste-box') return;
      head.insertAdjacentHTML('afterend', '<div id="paste-box" style="width:100%"><p class="small">One part per line: name, model, quantity, price. Rows copied from Excel work too.</p><textarea rows="5" style="width:100%" aria-label="Stock list"></textarea><button class="btn btn-sm" type="button">Add these parts</button></div>');
      const box = head.nextElementSibling;
      box.querySelector('button').addEventListener('click', async (ev) => {
        const lines = box.querySelector('textarea').value.split('\n').filter((l) => l.trim());
        const skipped = [];
        let added = 0, unsorted = 0;
        ev.target.disabled = true;
        for (const line of lines) {
          const c = line.split(line.includes('\t') ? '\t' : ',').map((x) => x.trim());
          const qty = parseInt(c[2], 10);
          if (!c[0] || !(qty >= 0)) { skipped.push(line); continue; }
          const guess = window.SL.ai.parse(c[0] + ' ' + (c[1] || ''));
          if (!guess.category) unsorted++;
          await db().create('inventory', { id: db().uid('inv'), supplier_id: s.supplier_id, part_name: c[0], model_no: c[1] || '', qty: qty, price: parseFloat(c[3]) || 0, unit: 'pcs', brand: guess.brand, category: guess.category || 'Other', condition: 'new', status: 'active', specs: '', keywords: '', description: '', lead_time_days: 1, updated_at: Date.now() });
          added++;
        }
        ev.target.disabled = false;
        box.querySelector('textarea').value = skipped.join('\n');
        ui().toast(added + ' added' + (skipped.length ? ', ' + skipped.length + ' left to fix (need name and quantity).' : '. Reopen this page to see them.') + (unsorted ? ' ' + unsorted + ' filed under “Other” — use Edit to set the category so search can find ' + (unsorted > 1 ? 'them.' : 'it.') : ''), added ? 'ok' : 'err');
      });
    });
    root.querySelector('#inv-export').addEventListener('click', () => {
      const rows = db().inventory().filter((i) => i.supplier_id === s.supplier_id);
      const head = ['part_name', 'model_no', 'category', 'brand', 'specs', 'qty', 'unit', 'price', 'condition', 'lead_time_days', 'status'];
      const csv = [head.join(',')].concat(rows.map((r) => head.map((k) => '"' + String(r[k] == null ? '' : r[k]).replace(/"/g, '""') + '"').join(','))).join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'sparelink-inventory.csv';
      a.click();
      ui().toast('Inventory exported as CSV.', 'ok');
    });
    bindRows(root);
  }

  function bindRows(root) {
    root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-edit');
      const row = db().inventory().find((i) => i.id === id);
      openEditor(row, db().session());
    }));
    root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.getAttribute('data-del');
      const row = db().inventory().find((i) => i.id === id);
      ui().modal({
        title: 'Remove part line',
        body: '<p class="small">Remove <b>' + ui().esc(row.part_name) + '</b> from your catalogue? It will stop appearing in AI search results.</p>'
          + '<div class="disclaimer"><span>This deletes the database record. It cannot be undone from this demo.</span></div>',
        footer: '<button class="btn btn-ghost" data-x type="button">Cancel</button><button class="btn btn-danger" data-ok type="button">Remove part</button>',
        onMount: (box, close) => {
          box.querySelector('[data-x]').addEventListener('click', close);
          box.querySelector('[data-ok]').addEventListener('click', async () => {
            try {
              await db().remove('inventory', id);
              close();
              ui().toast('Part line removed.', 'ok');
              window.SL.app.render();
            } catch (e) { ui().toast('Delete failed: ' + e.message, 'err'); }
          });
        }
      });
    }));
  }

  function openEditor(row, s) {
    const isNew = !row;
    const r = row || { part_name: '', model_no: '', category: 'Bearings', brand: '', specs: '', description: '', qty: 0, unit: 'pcs', price: 0, condition: 'new', lead_time_days: 0, keywords: '', status: 'active' };
    const cats = ['Bearings', 'Belts', 'Motors', 'Gearboxes', 'Pumps', 'Seals & Gaskets', 'Electrical', 'Sensors', 'Hydraulics', 'Power Transmission', 'Filters', 'Material Handling', 'Lubricants', 'Fasteners', 'Other'];
    ui().modal({
      title: isNew ? 'Add a part line' : 'Edit part line',
      body: ''
        + '<div class="grid-2" style="gap:.7rem">'
        + '  <div class="field" style="grid-column:1/-1"><label for="e-name">Part name</label><input class="input" id="e-name" value="' + ui().esc(r.part_name) + '" placeholder="SKF Deep Groove Ball Bearing 6205-2RS1"></div>'
        + '  <div class="field"><label for="e-model">Model / part no.</label><input class="input" id="e-model" value="' + ui().esc(r.model_no) + '" placeholder="6205-2RS1"></div>'
        + '  <div class="field"><label for="e-brand">Brand</label><input class="input" id="e-brand" value="' + ui().esc(r.brand) + '" placeholder="SKF"></div>'
        + '  <div class="field"><label for="e-cat">Category</label><select class="select" id="e-cat">' + cats.map((c) => '<option' + (c === r.category ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>'
        + '  <div class="field"><label for="e-cond">Condition</label><select class="select" id="e-cond">'
        + ['new', 'refurbished', 'used'].map((c) => '<option' + (c === r.condition ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>'
        + '  <div class="field" style="grid-column:1/-1"><label for="e-specs">Specification</label><input class="input" id="e-specs" value="' + ui().esc(r.specs) + '" placeholder="Bore 25 mm · OD 52 mm · W 15 mm · Rubber sealed"></div>'
        + '  <div class="field"><label for="e-qty">Stock qty</label><input class="input" id="e-qty" type="number" min="0" value="' + (r.qty || 0) + '"></div>'
        + '  <div class="field"><label for="e-unit">Unit</label><input class="input" id="e-unit" value="' + ui().esc(r.unit || 'pcs') + '"></div>'
        + '  <div class="field"><label for="e-price">Price (₹)</label><input class="input" id="e-price" type="number" min="0" value="' + (r.price || 0) + '"></div>'
        + '  <div class="field"><label for="e-lead">Lead time (days)</label><input class="input" id="e-lead" type="number" min="0" value="' + (r.lead_time_days || 0) + '"></div>'
        + '  <div class="field"><label for="e-status">Status</label><select class="select" id="e-status">'
        + ['active', 'inactive'].map((c) => '<option' + (c === r.status ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>'
        + '  <div class="field"><label for="e-kw">Search keywords</label><input class="input" id="e-kw" value="' + ui().esc(r.keywords) + '" placeholder="6205 2rs bearing 25mm"></div>'
        + '  <div class="field" style="grid-column:1/-1"><label for="e-desc">Description</label><textarea class="textarea" id="e-desc">' + ui().esc(r.description) + '</textarea></div>'
        + '</div>'
        + '<div class="disclaimer"><span>Listing details are written to the demo database and immediately searchable by AI matching.</span></div>',
      footer: '<button class="btn btn-ghost" data-x type="button">Cancel</button><button class="btn" data-save type="button">' + (isNew ? 'Add part' : 'Save changes') + '</button>',
      onMount: (box, close) => {
        box.querySelector('[data-x]').addEventListener('click', close);
        const save = box.querySelector('[data-save]');
        save.addEventListener('click', async () => {
          const val = (id) => box.querySelector('#' + id).value.trim();
          if (!val('e-name')) { ui().toast('Part name is required.', 'err'); return; }
          const payload = {
            part_name: val('e-name'), model_no: val('e-model'), brand: val('e-brand'),
            category: val('e-cat'), condition: val('e-cond'), specs: val('e-specs'),
            qty: Math.max(0, parseInt(val('e-qty'), 10) || 0), unit: val('e-unit') || 'pcs',
            price: Math.max(0, parseFloat(val('e-price')) || 0),
            lead_time_days: Math.max(0, parseInt(val('e-lead'), 10) || 0),
            status: val('e-status'), keywords: val('e-kw'), description: val('e-desc'),
            updated_at: Date.now(), supplier_id: s.supplier_id
          };
          save.disabled = true;
          save.innerHTML = '<span class="spin"></span> Saving…';
          try {
            if (isNew) await db().create('inventory', Object.assign({ id: db().uid('inv') }, payload));
            else await db().patch('inventory', r.id, payload);
            close();
            ui().toast(isNew ? 'Part line added.' : 'Part line updated.', 'ok');
            window.SL.app.render();
          } catch (e) {
            console.error(e);
            save.disabled = false;
            save.textContent = 'Save';
            ui().toast('Save failed: ' + e.message, 'err');
          }
        });
      }
    });
  }

  return { render: render };
})();

/* ---------------------------------------------------------------- enquiries */
window.SL.views.enquiries = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;
  let filter = 'all';

  function render() {
    const s = db().session();
    const all = db().enquiries().filter((e) => e.supplier_id === s.supplier_id)
      .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
    const rows = all.filter((e) => filter === 'all' ? true : filter === 'new' ? e.status === 'new' : e.status === 'quoted');
    const stats = {
      new: all.filter((e) => e.status === 'new').length,
      quoted: all.filter((e) => e.status === 'quoted').length,
      value: all.reduce((a, b) => a + (Number(b.quote_amount) || 0), 0)
    };

    const html = ''
      + '<div class="page-head"><div><h2>Enquiries inbox</h2><p>Real records written by factory sourcing requests</p></div>'
      + '  <div class="btn-row">'
      + ['all', 'new', 'quoted'].map((f) => '<button class="chip-btn ' + (filter === f ? 'is-on' : '') + '" data-filter="' + f + '" type="button">' + f.charAt(0).toUpperCase() + f.slice(1) + '</button>').join('')
      + '  </div></div>'
      + '<div class="stat-grid" style="grid-template-columns:repeat(3,1fr)">'
      + '  <div class="stat accent"><span>Awaiting response</span><b>' + stats.new + '</b><small>reply with a quote</small></div>'
      + '  <div class="stat"><span>Quotes sent</span><b>' + stats.quoted + '</b><small>waiting on buyer</small></div>'
      + '  <div class="stat"><span>Quoted value</span><b>' + ui().money(stats.value) + '</b><small>across this demo desk</small></div>'
      + '</div>'
      + (rows.length ? '<div class="stack-sm">' + rows.map(card).join('') + '</div>'
        : '<div class="panel"><div class="empty"><b>No enquiries in this view</b>Factory sourcing requests addressed to your desk will appear here, with a matching notification.</div></div>');

    return { html: html, title: 'Enquiries', sub: 'Supplier inbox', mount: mount };
  }

  function card(e) {
    const cap = e.priority === 'critical' ? 'pill-critical' : e.priority === 'urgent' ? 'pill-urgent' : 'pill-standard';
    return ''
      + '<article class="part-card" style="border-left-color:' + (e.status === 'new' ? '#e0a02a' : e.status === 'quoted' ? '#0f7a4a' : '#2a2723') + '">'
      + '  <div class="pc-top"><div><div class="pc-sub" style="margin-bottom:.3rem">'
      + '<span class="pill ' + cap + '">' + ui().esc(e.priority) + '</span>'
      + ui().statusPill(e.status)
      + '<span class="chip chip-outline">' + ui().esc(e.buyer_org || 'Factory') + '</span>'
      + (e.delivery_state === 'simulated' ? '<span class="chip chip-amber">simulated ' + ui().esc(String(e.channel).replace('_demo', '')) + '</span>' : '<span class="chip chip-green">in-app delivered</span>')
      + '</div><h4 class="pc-title">' + ui().esc(e.part_name) + '</h4>'
      + '<div class="pc-sub"><span>Qty ' + ui().nf(e.quantity) + '</span><span>·</span><span>' + ui().timeAgo(e.created_at) + '</span></div></div>'
      + '  <div class="pc-price"><b>' + (e.quote_amount ? ui().money(e.quote_amount) : '—') + '</b><span>' + (e.quote_amount ? 'quoted' : 'no quote yet') + '</span></div></div>'
      + (e.message ? '<div class="pc-why"><span aria-hidden="true">✉</span><span>' + ui().esc(e.message) + '</span></div>' : '')
      + (e.quote_note ? '<div class="pc-why" style="background:var(--green-bg)"><span aria-hidden="true">₹</span><span>' + ui().esc(e.quote_note) + '</span></div>' : '')
      + '  <div class="pc-foot"><div class="pc-sub">' + (e.request_id ? '<a href="#/request/' + ui().esc(e.request_id) + '">Linked request</a><span>·</span>' : '') + '<span>Channel: ' + ui().esc(e.channel) + '</span></div>'
      + '    <div style="display:flex;gap:.4rem">'
      + (e.status === 'new' ? '<button class="btn btn-sm btn-ghost" data-read="' + ui().esc(e.id) + '" type="button">Mark read</button>' : '')
      + '<button class="btn btn-sm" data-quote="' + ui().esc(e.id) + '" type="button">' + (e.status === 'quoted' ? 'Update quote' : 'Send quote') + '</button>'
      + '    </div></div>'
      + '</article>';
  }

  function mount(root) {
    root.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
      filter = b.getAttribute('data-filter');
      window.SL.app.render();
    }));
    root.querySelectorAll('[data-read]').forEach((b) => b.addEventListener('click', async () => {
      try {
        await db().patch('enquiries', b.getAttribute('data-read'), { status: 'read' });
        const reqId = (db().enquiries().find((e) => e.id === b.getAttribute('data-read')) || {}).request_id;
        const linked = db().requests().find((r) => r.id === reqId);
        if (linked && linked.status === 'open') await db().patch('requests', reqId, { status: 'responded', updated_at: Date.now() });
        ui().toast('Enquiry marked as read. The buyer sees “responded”.', 'ok');
        window.SL.app.render();
      } catch (e) { ui().toast('Update failed: ' + e.message, 'err'); }
    }));
    root.querySelectorAll('[data-quote]').forEach((b) => b.addEventListener('click', () => {
      const e = db().enquiries().find((x) => x.id === b.getAttribute('data-quote'));
      openQuote(e);
    }));
  }

  function openQuote(e) {
    const inv = db().inventory().filter((i) => i.supplier_id === e.supplier_id);
    // price from the listing the buyer picked, else one whose full name is in the enquiry
    const linked = db().requests().find((r) => r.id === e.request_id) || {};
    const suggestion = inv.find((i) => i.id === linked.matched_inventory_id)
      || inv.find((i) => i.part_name && String(e.part_name).toLowerCase().indexOf(String(i.part_name).toLowerCase()) > -1);
    ui().modal({
      title: 'Quote for ' + e.buyer_org,
      body: ''
        + '<div class="pc-sub" style="margin-bottom:.8rem"><span class="chip chip-outline">' + ui().esc(e.part_name) + '</span><span class="chip chip-outline">Qty ' + e.quantity + '</span>' + ui().priorityPill(e.priority) + '</div>'
        + '<div class="field"><label for="q-amt">Quote amount (₹ total)</label><input class="input" id="q-amt" type="number" min="0" value="' + (e.quote_amount || (suggestion ? suggestion.price * e.quantity : '')) + '"></div>'
        + '<div class="field"><label for="q-note">Message to buyer</label><textarea class="textarea" id="q-note">' + ui().esc(e.quote_note || ('Available ex-stock. Can hand over today between ' + (suggestion ? '3–6 pm' : 'shop hours') + '. Price includes GST.')) + '</textarea></div>'
        + '<div class="disclaimer"><span>The quote is stored against the enquiry and shown to the buyer in their request tracker. No external messaging provider is connected.</span></div>',
      footer: '<button class="btn btn-ghost" data-x type="button">Cancel</button><button class="btn" data-send type="button">Send quote</button>',
      onMount: (box, close) => {
        box.querySelector('[data-x]').addEventListener('click', close);
        const btn = box.querySelector('[data-send]');
        btn.addEventListener('click', async () => {
          const amt = Math.max(0, parseFloat(box.querySelector('#q-amt').value) || 0);
          const note = box.querySelector('#q-note').value.trim();
          if (!amt) { ui().toast('Enter a quote amount.', 'err'); return; }
          btn.disabled = true;
          btn.innerHTML = '<span class="spin"></span> Sending…';
          try {
            await db().patch('enquiries', e.id, { status: 'quoted', quote_amount: amt, quote_note: note });
            const req = db().requests().find((r) => r.id === e.request_id);
            // several suppliers can quote on one broadcast: the request shows the lowest.
            // A finished request keeps the price it was closed at.
            if (req && req.status !== 'fulfilled' && req.status !== 'closed') {
              const best = db().enquiries().filter((x) => x.request_id === e.request_id && x.quote_amount)
                .sort((a, b) => a.quote_amount - b.quote_amount)[0];
              await db().patch('requests', req.id, { status: 'quoted', quote_amount: best.quote_amount, quote_note: best.quote_note, updated_at: Date.now() });
            }
            const buyerAcc = req ? req.buyer_account_id : '';
            if (buyerAcc) {
              await db().create('notifications', {
                id: db().uid('ntf'), account_id: buyerAcc, audience: 'factory',
                title: 'Quote received: ' + e.part_name,
                body: (db().supplierById(e.supplier_id) || {}).name + ' quoted ' + ui().money(amt) + ' for ' + e.quantity + ' units.',
                kind: 'quote', link: '#/request/' + e.request_id, read: false, created_at: Date.now()
              });
            }
            close();
            ui().toast('Quote sent — the buyer is notified in their app.', 'ok');
            window.SL.app.render();
          } catch (ex) {
            console.error(ex);
            btn.disabled = false;
            btn.textContent = 'Send quote';
            ui().toast('Quote failed: ' + ex.message, 'err');
          }
        });
      }
    });
  }

  return { render: render, openQuote: openQuote };
})();
