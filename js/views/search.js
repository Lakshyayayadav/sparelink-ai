/* SpareLink AI — AI part search, results, comparison, enquiry handoff */
window.SL = window.SL || {};
window.SL.views = window.SL.views || {};
window.SL.views.search = (function () {
  const ui = () => window.SL.ui;
  const db = () => window.SL.db;
  const ai = () => window.SL.ai;
  const S = () => window.SL.state;

  const DEMO_QUERY = 'Urgent — line is stopped. Need 4 nos of SKF 6205-2RS deep groove ball bearing, bore 25 mm, for the conveyor gearbox at our Butibori plant. Need it today.';

  function page(title, sub) {
    return { html: '', title: title, sub: sub, mount: mount };
  }

  function render(param) {
    const s = db().session();
    const st = S();
    const hasResults = !!(st.results && st.parsed);
    const html = ''
      + '<div id="line-slot">' + lineBanner() + '</div>'
      + '<div class="search-hero">'
      + '  <h2>What part do you need?</h2>'
      + '  <p>Describe it in plain language, paste a model number, or upload a photo. SpareLink picks out the model, size and quantity, then searches the Nagpur supplier network.</p>'
      + '  <div class="search-box">'
      + '    <textarea id="q" rows="2" aria-label="Part requirement" placeholder="e.g. urgent — need 4 nos SKF 6205-2RS bearing 25 mm bore for conveyor gearbox, line stopped">' + ui().esc(st.query || '') + '</textarea>'
      + '    <button class="btn" id="go" type="button" style="align-self:stretch">Analyse &amp; search</button>'
      + '  </div>'
      + '  <div class="search-modes" role="group" aria-label="Search mode">'
      + '    <button class="mode-btn ' + (st.mode === 'text' ? 'is-on' : '') + '" data-mode="text" type="button">Part / model no.</button>'
      + '    <button class="mode-btn ' + (st.mode === 'nl' ? 'is-on' : '') + '" data-mode="nl" type="button">Natural language</button>'
      + '    <button class="mode-btn ' + (st.mode === 'image' ? 'is-on' : '') + '" data-mode="image" type="button">Upload photo</button>'
      + '  </div>'
      + '  <div class="suggest-row">'
      + '    <button type="button" data-demo="1">Load the urgent-bearing demo</button>'
      + '    <button type="button" data-suggest="6205 2RS bearing 25mm bore">6205 bearing</button>'
      + '    <button type="button" data-suggest="V belt B-58 for blower pulley">V-belt B-58</button>'
      + '    <button type="button" data-suggest="5 HP three phase induction motor 1440 rpm foot mounted">5 HP motor</button>'
      + '    <button type="button" data-suggest="hydraulic hose 1/2 inch R2 per metre">Hydraulic hose</button>'
      + '  </div>'
      + '</div>'
      + '<div id="img-row" style="margin-top:1rem;display:' + (st.mode === 'image' ? 'block' : 'none') + '">'
      + '  <div class="panel"><div class="panel-body" style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap">'
      + '    <label class="file-drop" style="flex:1;min-width:220px;margin:0" for="img-input"><b>Choose a photo</b> of the failed part or nameplate<span class="xs" style="display:block;margin-top:.25rem">JPG / PNG — stays in your browser, nothing is uploaded</span></label>'
      + '    <input type="file" id="img-input" accept="image/*" style="display:none">'
      + '    <div id="img-preview-wrap"></div>'
      + '  </div></div>'
      + '</div>'
      + '<div id="parsed-slot"></div>'
      + '<div id="results-slot" style="margin-top:1.2rem"></div>';

    return { html: html, title: 'AI part search', sub: 'Requirement extraction · exact vs alternative matching', mount: mount, hasResults: hasResults };
  }

  /* ---------------- line down ---------------- */
  // While on, every search is critical. Undo puts back the priority read from the text.
  function lineBanner() {
    if (!S().lineDown) return '';
    return '<div class="disclaimer" role="status" style="margin-bottom:1rem;align-items:center;justify-content:space-between">'
      + '<span><b>Line down.</b> This search and its enquiries are marked critical.</span>'
      + '<button class="btn btn-sm btn-ghost" id="line-undo" type="button">Undo</button></div>';
  }

  function bindLineUndo() {
    const undo = document.getElementById('line-undo');
    if (undo) undo.addEventListener('click', () => setLineDown(false));
  }

  function setLineDown(on) {
    const st = S();
    if (on && !st.lineDown) st.priorityBefore = st.parsed ? st.parsed.priority : '';
    if (st.parsed) st.parsed.priority = on ? 'critical' : st.priorityBefore || 'standard';
    st.lineDown = on;
    const slot = document.getElementById('line-slot');
    if (!slot) { if (on) location.hash = '#/search'; return; }
    // already on the search page: update in place so typed text and a chosen photo are kept
    slot.innerHTML = lineBanner();
    bindLineUndo();
    const root = document.getElementById('view');
    if (st.parsed && st.results) { renderParsed(root); renderResults(root); }
  }

  function mount(root) {
    const st = S();
    bindLineUndo();
    const q = root.querySelector('#q');
    const go = root.querySelector('#go');
    const imgRow = root.querySelector('#img-row');
    const imgInput = root.querySelector('#img-input');
    const previewWrap = root.querySelector('#img-preview-wrap');

    root.querySelectorAll('[data-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        root.querySelectorAll('[data-mode]').forEach((x) => x.classList.remove('is-on'));
        b.classList.add('is-on');
        st.mode = b.getAttribute('data-mode');
        imgRow.style.display = st.mode === 'image' ? 'block' : 'none';
        if (st.mode === 'image') imgInput.click();
      });
    });

    root.querySelectorAll('[data-suggest]').forEach((b) => {
      b.addEventListener('click', () => { q.value = b.getAttribute('data-suggest'); st.mode = 'nl'; run(); });
    });
    const demo = root.querySelector('[data-demo]');
    if (demo) demo.addEventListener('click', () => {
      q.value = DEMO_QUERY;
      st.mode = 'nl';
      root.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('is-on', x.getAttribute('data-mode') === 'nl'));
      run();
    });

    imgInput.addEventListener('change', () => {
      const f = imgInput.files && imgInput.files[0];
      if (!f) return;
      st.imageName = f.name;
      previewWrap.innerHTML = '';
      if (/^image\//.test(f.type)) {
        const img = document.createElement('img');
        img.className = 'img-preview';
        img.alt = 'Selected part photo preview';
        img.src = URL.createObjectURL(f);
        previewWrap.appendChild(img);
      }
      // On-device fallback: derive hints from the filename, then let the user confirm.
      const stem = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ');
      if (!q.value.trim() || st.mode === 'image') q.value = stem;
      st.imageHints = {
        filename: f.name,
        size_kb: Math.round(f.size / 1024),
        note: 'No vision model is configured in this build, so the photo is not analysed on a server. We read part-like tokens from the filename ("' + stem + '") and you can correct them below before searching. The image never leaves your browser.'
      };
      ui().toast('Photo added — reading filename hints for the part name.', 'ok');
    });

    go.addEventListener('click', run);
    q.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(); }
    });

    async function run() {
      const text = q.value.trim();
      if (!text) { ui().toast('Type what you need — e.g. "6205-2RS bearing 25 mm bore, qty 4, urgent".', 'err'); q.focus(); return; }
      go.disabled = true;
      go.innerHTML = '<span class="spin"></span> Analysing…';
      st.query = text;
      await new Promise((r) => setTimeout(r, 260));

      // filename codes count only for a photo search, and only while they are still in the text
      const flat = (v) => v.toLowerCase().replace(/[^a-z0-9]/g, '');
      const hint = {
        source: st.mode,
        priority: st.lineDown ? 'critical' : '',
        models: st.mode === 'image' && st.imageHints
          ? (st.imageHints.filename.match(/[a-z0-9]*-?[0-9]{3,}[a-z0-9-]*/gi) || []).filter((m) => flat(text).indexOf(flat(m)) > -1) : null
      };
      const parsed = ai().parse(text, hint);
      if (st.lineDown) st.priorityBefore = ai().parse(text).priority;
      const inventory = db().inventory();
      const suppliers = db().suppliers();
      const buyer = db().currentAccount();
      const results = ai().match(parsed, inventory, suppliers, buyer && buyer.area ? buyer.area : 'Butibori MIDC');

      st.parsed = parsed;
      st.results = results;
      st.compare = [];

      try {
        await db().create('search_logs', {
          id: db().uid('log'), account_id: (db().session() || {}).accountId || '',
          org_name: (db().session() || {}).org_name || '', raw_query: text,
          parsed: JSON.stringify({ category: parsed.category, models: parsed.models, brand: parsed.brand, dims: parsed.dims, quantity: parsed.quantity, priority: parsed.priority }),
          result_count: results.all.length, exact_count: results.exact.length,
          alt_count: results.alternatives.length, mode: st.mode, created_at: Date.now()
        });
      } catch (e) { console.warn('search log failed', e); }

      go.disabled = false;
      go.textContent = 'Analyse & search';
      renderParsed(root);
      renderResults(root);
      const slot = root.querySelector('#results-slot');
      if (slot) slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // restore previous state on re-entry
    if (st.parsed && st.results) { renderParsed(root); renderResults(root); }
  }

  /* ---------------- parsed strip ---------------- */
  function renderParsed(root) {
    const st = S();
    const p = st.parsed;
    if (!p) return;
    const slot = root.querySelector('#parsed-slot');
    if (!slot) return;
    const conf = Math.round((p.confidence || 0) * 100);
    const items = [
      ['Category', p.category || 'Detecting…'],
      ['Part / model', p.models.length ? p.models.slice(0, 3).join(', ') : '—'],
      ['Brand', p.brand || 'Any'],
      ['Bore', p.dims.bore ? p.dims.bore + ' mm' : '—'],
      ['OD', p.dims.od ? p.dims.od + ' mm' : '—'],
      ['Quantity', p.quantity + ' ' + (p.unit || 'pcs')],
      ['Priority', (p.priority || 'standard')]
    ];
    slot.innerHTML = ''
      + '<div class="parsed">'
      + '  <div class="parsed-head"><span>AI requirement extraction</span>'
      + '    <span class="chip ' + (conf > 70 ? 'chip-green' : conf > 45 ? 'chip-amber' : 'chip-outline') + '" style="margin-left:auto">' + conf + '% confidence</span>'
      + '    <span class="chip chip-outline">' + ui().esc(p.source === 'image' ? 'from photo + text' : 'from description') + '</span>'
      + '  </div>'
      + '  <div class="parsed-grid">'
      + items.map((it) => '<div class="parsed-item"><span>' + it[0] + '</span><b>' + ui().esc(it[1]) + '</b></div>').join('')
      + '  </div>'
      + (p.source === 'image' && st.imageHints ? '<div class="ai-note" style="background:var(--amber-bg);color:#6d4708"><span class="spark" style="color:#b45309">⚠</span><span>' + ui().esc(st.imageHints.note) + '</span></div>' : '')
      + '  <div class="ai-note"><span>' + ai().explain(p, st.results) + '</span></div>'
      + '  <div class="btn-row" style="margin-top:.8rem">'
      + '    <button class="btn btn-sm btn-ghost" id="refine" type="button">✎ Refine requirement</button>'
      + '    <button class="btn btn-sm btn-soft" id="ask-ai" type="button">Ask the assistant about this</button>'
      + '  </div>'
      + '</div>';

    const refine = slot.querySelector('#refine');
    if (refine) refine.addEventListener('click', () => openRefine());
    const ask = slot.querySelector('#ask-ai');
    if (ask) ask.addEventListener('click', () => {
      window.SL.state.assistantSeed = { parsed: p, results: st.results };
      location.hash = '#/assistant';
    });
  }

  function openRefine() {
    const st = S();
    const p = st.parsed;
    ui().modal({
      title: 'Refine the extracted requirement',
      body: ''
        + '<p class="small muted">The AI guessed these values. Correct anything that is wrong — matching uses these fields.</p>'
        + '<div class="grid-2" style="gap:.7rem">'
        + '  <div class="field"><label for="rf-cat">Category</label><input class="input" id="rf-cat" value="' + ui().esc(p.category) + '"></div>'
        + '  <div class="field"><label for="rf-model">Model / part code</label><input class="input" id="rf-model" value="' + ui().esc(p.models[0] || '') + '"></div>'
        + '  <div class="field"><label for="rf-brand">Brand preference</label><input class="input" id="rf-brand" value="' + ui().esc(p.brand) + '"></div>'
        + '  <div class="field"><label for="rf-qty">Quantity</label><input class="input" id="rf-qty" type="number" min="1" value="' + (p.quantity || 1) + '"></div>'
        + '  <div class="field"><label for="rf-bore">Bore (mm)</label><input class="input" id="rf-bore" type="number" min="0" step="0.1" value="' + (p.dims.bore || '') + '"></div>'
        + '  <div class="field"><label for="rf-od">OD (mm)</label><input class="input" id="rf-od" type="number" min="0" step="0.1" value="' + (p.dims.od || '') + '"></div>'
        + '</div>'
        + '<div class="field"><label for="rf-pri">Priority</label><select class="select" id="rf-pri">'
        + ['critical', 'urgent', 'standard'].map((v) => '<option value="' + v + '"' + (p.priority === v ? ' selected' : '') + '>' + v + '</option>').join('')
        + '</select></div>',
      footer: '<button class="btn btn-ghost" data-x type="button">Cancel</button><button class="btn" data-apply type="button">Re-run matching</button>',
      onMount: (box, close) => {
        box.querySelector('[data-x]').addEventListener('click', close);
        box.querySelector('[data-apply]').addEventListener('click', () => {
          // accept "bearing" or "bearings" for the category stored as "Bearings"
          const typed = box.querySelector('#rf-cat').value.trim();
          p.category = db().inventory().map((i) => i.category).find((c) => String(c).toLowerCase() === typed.toLowerCase())
            || ai().parse(typed).category || typed;
          const mv = box.querySelector('#rf-model').value.trim();
          p.models = mv ? [mv.toUpperCase()] : [];
          p.brand = box.querySelector('#rf-brand').value.trim();
          p.quantity = Math.max(1, parseInt(box.querySelector('#rf-qty').value, 10) || 1);
          p.dims.bore = parseFloat(box.querySelector('#rf-bore').value) || 0;
          p.bore_guessed = false;
          p.dims.od = parseFloat(box.querySelector('#rf-od').value) || 0;
          p.priority = box.querySelector('#rf-pri').value;
          if (st.lineDown && p.priority !== 'critical') {
            st.priorityBefore = p.priority;
            setLineDown(false);
          }
          p.confidence = Math.min(0.97, p.confidence + 0.12);
          const buyer = db().currentAccount();
          st.results = ai().match(p, db().inventory(), db().suppliers(), buyer && buyer.area ? buyer.area : 'Butibori MIDC');
          // the basket holds old rows: swap in the re-scored ones so totals use the new quantity
          const rescored = st.results.exact.concat(st.results.alternatives);
          st.compare = st.compare.map((c) => rescored.find((r) => r.item.id === c.item.id)).filter(Boolean);
          close();
          const root = document.getElementById('view');
          renderParsed(root);
          renderResults(root);
          ui().toast('Requirement updated — results re-ranked.', 'ok');
        });
      }
    });
  }

  /* ---------------- results ---------------- */
  function renderResults(root) {
    const st = S();
    const slot = root.querySelector('#results-slot');
    if (!slot) return;
    if (!st.results) { slot.innerHTML = ''; return; }
    const f = st.filters;
    const p = st.parsed;

    function apply(rows) {
      return rows.filter((r) => {
        if (f.onlyStock && r.item.qty <= 0) return false;
        if (f.radius && r.distance_km != null && r.distance_km > f.radius) return false;
        if (f.condition === 'new' && r.item.condition !== 'new') return false;
        if (f.condition === 'value' && r.item.condition === 'new') return false;
        return true;
      }).sort((a, b) => {
        if (f.sort === 'price') return a.item.price - b.item.price;
        if (f.sort === 'distance') return (a.distance_km == null ? 999 : a.distance_km) - (b.distance_km == null ? 999 : b.distance_km);
        if (f.sort === 'stock') return b.item.qty - a.item.qty;
        return b.confidence - a.confidence;
      });
    }
    const exact = apply(st.results.exact);
    const alts = apply(st.results.alternatives);
    const allRows = exact.concat(alts);

    const radiusOpts = [8, 15, 25, 40].map((r) => '<button class="chip-btn ' + (f.radius === r ? 'is-on' : '') + '" data-radius="' + r + '" type="button">' + r + ' km</button>').join('');
    const condOpts = [['all', 'Any condition'], ['new', 'New only'], ['value', 'Refurb / used']].map((c) => '<button class="chip-btn ' + (f.condition === c[0] ? 'is-on' : '') + '" data-cond="' + c[0] + '" type="button">' + c[1] + '</button>').join('');
    const sortOpts = [['relevance', 'Best match'], ['price', 'Lowest price'], ['distance', 'Nearest'], ['stock', 'Most stock']].map((c) => '<button class="chip-btn ' + (f.sort === c[0] ? 'is-on' : '') + '" data-sort="' + c[0] + '" type="button">' + c[1] + '</button>').join('');

    const supplierPins = allRows.map((r) => ({
      name: r.supplier.name, lat: r.supplier.lat, lng: r.supplier.lng,
      distance_km: r.distance_km, highlight: r.kind === 'exact'
    }));

    slot.innerHTML = ''
      + '<div class="split">'
      + '  <div>'
      + '    <div class="panel" style="margin-bottom:1rem"><div class="panel-body filters">'
      + '      <div class="filter-row"><label>Radius</label>' + radiusOpts + '<span class="xs muted">from your plant</span></div>'
      + '      <div class="filter-row"><label>Condition</label>' + condOpts + '</div>'
      + '      <div class="filter-row"><label>Sort</label>' + sortOpts + '</div>'
      + '    </div></div>'

      + '    <div class="result-section">'
      + '      <div class="result-head"><h3><span style="color:var(--green)">●</span> Exact matches</h3><span class="chip chip-green">' + exact.length + '</span><span class="ln"></span><span class="xs muted">Matched on listed specs</span></div>'
      + (exact.length ? '<div class="stack-sm">' + exact.map((r, i) => card(r, p, i)).join('') + '</div>'
        : '<div class="panel"><div class="empty"><b>No exact matches inside these filters</b>Widen the radius, allow refurbished stock, or check the alternatives below.</div></div>')
      + '    </div>'

      + '    <div class="result-section">'
      + '      <div class="result-head"><h3><span style="color:#e0a02a">●</span> Potential alternatives</h3><span class="chip chip-amber">' + alts.length + '</span><span class="ln"></span><span class="xs muted">Similar, not identical — verify before ordering</span></div>'
      + (alts.length ? '<div class="stack-sm">' + alts.map((r, i) => card(r, p, exact.length + i)).join('') + '</div>'
        : '<div class="panel"><div class="empty"><b>No alternatives found</b>Try a broader description, or send a sourcing request directly so suppliers can propose a match.</div></div>')
      + '    </div>'

      + '    <div class="panel" style="background:var(--surface-2)"><div class="panel-body" style="display:flex;gap:.8rem;align-items:flex-start;flex-wrap:wrap">'
      + '      <div style="flex:1;min-width:220px"><b style="font-size:.9rem">Can\'t find it anywhere?</b>'
      + '      <p class="small muted" style="margin:.2rem 0 0">Post an urgent sourcing request to the whole network and let suppliers propose fitment.</p></div>'
      + '      <button class="btn btn-soft" id="broadcast" type="button">⚡ Broadcast sourcing request</button>'
      + '    </div></div>'
      + '  </div>'

      + '  <aside class="stack">'
      + '    <div class="panel"><div class="panel-head"><h3>Network map</h3><span class="hint">' + allRows.length + ' listings</span></div>'
      + '      <div class="map-card">' + ui().mapSvg({ buyer: st.results.buyerGeo, suppliers: supplierPins }) + '<div class="map-tip"></div></div>'
      + '      <div class="map-legend"><span><i style="background:#34d399"></i>Exact match</span><span><i style="background:#a39c89"></i>Alternative</span><span><i style="background:#a39c89"></i>Your plant</span></div>'
      + '    </div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">Comparison basket</p>'
      + '      <div id="compare-list">' + compareList() + '</div>'
      + '      <button class="btn btn-block btn-soft btn-sm" id="open-compare" type="button" style="margin-top:.6rem">Compare selected</button>'
      + '    </div></div>'
      + '    <div class="panel"><div class="panel-body">'
      + '      <p class="section-title">Assistant guidance</p>'
      + '      <ul class="help-list">' + ai().brainAdvice(st.results, p).map((t) => '<li>' + t + '</li>').join('') + '</ul>'
      + '    </div></div>'
      + '  </aside>'
      + '</div>';

    ui().bindMapTips(slot);

    slot.querySelectorAll('[data-radius]').forEach((b) => b.addEventListener('click', () => { st.filters.radius = Number(b.getAttribute('data-radius')); renderResults(root); }));
    slot.querySelectorAll('[data-cond]').forEach((b) => b.addEventListener('click', () => { st.filters.condition = b.getAttribute('data-cond'); renderResults(root); }));
    slot.querySelectorAll('[data-sort]').forEach((b) => b.addEventListener('click', () => { st.filters.sort = b.getAttribute('data-sort'); renderResults(root); }));

    slot.querySelectorAll('[data-enquire]').forEach((b) => b.addEventListener('click', () => {
      const idx = Number(b.getAttribute('data-enquire'));
      openEnquiry(allRows[idx]);
    }));
    slot.querySelectorAll('[data-cmp]').forEach((b) => b.addEventListener('click', () => {
      const idx = Number(b.getAttribute('data-cmp'));
      toggleCompare(allRows[idx], root);
    }));
    slot.querySelectorAll('[data-view-part]').forEach((b) => b.addEventListener('click', () => {
      openPartDetail(allRows[Number(b.getAttribute('data-view-part'))]);
    }));
    slot.querySelectorAll('[data-unset]').forEach((b) => b.addEventListener('click', () => {
      st.compare.splice(Number(b.getAttribute('data-unset')), 1);
      renderResults(root);
    }));
    const oc = slot.querySelector('#open-compare');
    if (oc) oc.addEventListener('click', openCompare);
    const bc = slot.querySelector('#broadcast');
    if (bc) bc.addEventListener('click', () => openBroadcast());
  }

  // idx is the card's position in the filtered + sorted list the click handlers use
  function card(r, p, idx) {
    const st = S();
    const inBasket = st.compare.some((c) => c.item.id === r.item.id);
    const stock = r.available_qty >= p.quantity;
    return ''
      + '<article class="part-card match-' + (r.kind === 'exact' ? 'exact' : 'alt') + '">'
      + '  <div class="pc-top">'
      + '    <div style="min-width:0">'
      + '      <div class="pc-sub" style="margin-bottom:.3rem">'
      + '        <span class="chip ' + (r.kind === 'exact' ? 'chip-green' : 'chip-amber') + '"><span class="tag-label">' + (r.kind === 'exact' ? 'Exact match' : 'Alternative') + '</span></span>'
      + '        <span class="chip chip-outline">' + ui().esc(r.item.category) + '</span>'
      + '        <span class="chip chip-outline mono">' + ui().esc(r.item.model_no) + '</span>'
      + (r.item.condition !== 'new' ? '<span class="chip chip-amber">' + ui().esc(r.item.condition) + '</span>' : '')
      + '      </div>'
      + '      <h4 class="pc-title">' + ui().esc(r.item.part_name) + '</h4>'
      + '      <div class="pc-sub"><span>' + ui().esc(r.item.brand) + '</span><span>·</span><span>' + ui().esc(r.item.specs) + '</span></div>'
      + '    </div>'
      + '    <div class="pc-price"><b>' + ui().money(r.item.price) + '</b><span>per ' + ui().esc(r.item.unit || 'pcs') + ' · ' + ui().money(r.total_price) + ' for ' + p.quantity + '</span></div>'
      + '  </div>'
      + '  <div class="pc-why"><span>'
      + (r.reasons.length ? r.reasons.join(' ') : 'Similar category and specification — verify fitment before ordering.')
      + (r.cautions.length ? ' <span class="muted">' + ui().esc(r.cautions.join(' ')) + '</span>' : '')
      + '</span></div>'
      + '  <div class="pc-foot">'
      + '    <div class="pc-supplier">'
      + '      <span class="avatar" style="width:22px;height:22px;font-size:.58rem">' + ui().esc(ui().initials(r.supplier.name)) + '</span>'
      + '      <b>' + ui().esc(r.supplier.name) + '</b>'
      + (r.supplier.verified ? '<span class="chip chip-green">✓ verified</span>' : '')
      + '      <span class="muted">' + ui().esc(r.supplier.area) + ' · ' + ui().distanceLabel(r.distance_km) + ' · ' + ui().stars(r.supplier.rating) + '</span>'
      + '    </div>'
      + '    <div style="display:flex;gap:.4rem;align-items:center;flex-wrap:wrap">'
      + '      <span class="pill ' + (stock ? 'pill-ok' : 'pill-urgent') + '">' + ui().nf(r.available_qty) + ' in stock</span>'
      + '      <span class="chip chip-outline">' + ui().esc(r.eta) + '</span>'
      + '      <div class="score-bar" title="Match confidence ' + r.confidence + '%"><i style="width:' + r.confidence + '%"></i></div>'
      + '      <span class="xs muted">' + r.confidence + '%</span>'
      + '    </div>'
      + '  </div>'
      + '  <div class="pc-foot" style="border-top:0;padding-top:0">'
      + '    <div class="pc-sub"><span>Contact: ' + ui().esc(r.supplier.phone) + '</span><span>·</span><span>' + ui().replyTime(r.supplier.response_mins) + '</span><span>·</span><span>' + ui().esc(r.supplier.open_hours) + '</span></div>'
      + '    <div style="display:flex;gap:.4rem;flex-wrap:wrap">'
      + '      <button class="btn btn-sm btn-ghost" data-view-part="' + idx + '" type="button">Details</button>'
      + '      <button class="btn btn-sm btn-ghost" data-cmp="' + idx + '" type="button">' + (inBasket ? '✓ In basket' : '+ Compare') + '</button>'
      + '      <button class="btn btn-sm" data-enquire="' + idx + '" type="button">Send enquiry</button>'
      + '    </div>'
      + '  </div>'
      + '</article>';
  }

  function compareList() {
    const st = S();
    if (!st.compare.length) return '<p class="xs muted" style="margin:0">Add up to 3 results to compare price, stock, distance and lead time side by side.</p>';
    return '<div class="compare-list">' + st.compare.map((c, i) => ''
      + '<div class="row-between" style="font-size:.8rem;border-bottom:1px dashed var(--line);padding-bottom:.3rem">'
      + '  <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>' + ui().esc(c.item.brand + ' ' + c.item.model_no) + '</b><br><span class="xs muted">' + ui().esc(c.supplier.name) + '</span></span>'
      + '  <button class="close-x" data-unset="' + i + '" type="button" aria-label="Remove from comparison">×</button>'
      + '</div>').join('') + '</div>';
  }

  function toggleCompare(r, root) {
    const st = S();
    const i = st.compare.findIndex((c) => c.item.id === r.item.id);
    if (i > -1) st.compare.splice(i, 1);
    else {
      if (st.compare.length >= 3) { ui().toast('You can compare up to 3 suppliers at a time.', 'err'); return; }
      st.compare.push(r);
    }
    renderResults(root);
  }

  function openCompare() {
    const st = S();
    if (st.compare.length < 2) { ui().toast('Select at least two results to compare.', 'err'); return; }
    const rows = [
      ['Match type', (c) => '<span class="pill ' + (c.kind === 'exact' ? 'pill-ok' : 'pill-urgent') + '">' + (c.kind === 'exact' ? 'Exact' : 'Alternative') + '</span>'],
      ['Unit price', (c) => '<b>' + ui().money(c.item.price) + '</b> / ' + ui().esc(c.item.unit || 'pcs')],
      ['Total for ' + st.parsed.quantity, (c) => ui().money(c.total_price)],
      ['Stock', (c) => ui().nf(c.item.qty) + ' ' + ui().esc(c.item.unit || 'pcs')],
      ['Condition', (c) => ui().esc(c.item.condition)],
      ['Supplier', (c) => ui().esc(c.supplier.name)],
      ['Distance', (c) => ui().distanceLabel(c.distance_km)],
      ['Lead time', (c) => ui().esc(c.eta)],
      ['Rating', (c) => ui().stars(c.supplier.rating)],
      ['Match confidence', (c) => c.confidence + '%'],
      ['Warnings', (c) => c.cautions.length ? '<span style="color:var(--amber)">' + ui().esc(c.cautions.join(' ')) + '</span>' : '<span class="muted">—</span>']
    ];
    ui().modal({
      title: 'Supplier comparison',
      body: '<div class="table-scroll"><table class="data"><thead><tr><th>Criterion</th>'
        + st.compare.map((c) => '<th>' + ui().esc(c.item.brand + ' ' + c.item.model_no) + '</th>').join('')
        + '</tr></thead><tbody>'
        + rows.map((r) => '<tr><td class="muted">' + r[0] + '</td>' + st.compare.map((c) => '<td>' + r[1](c) + '</td>').join('') + '</tr>').join('')
        + '</tbody></table></div>',
      footer: '<button class="btn btn-ghost" data-x type="button">Close</button><button class="btn" data-best type="button">Enquire with cheapest</button>',
      onMount: (box, close) => {
        box.querySelector('[data-x]').addEventListener('click', close);
        box.querySelector('[data-best]').addEventListener('click', () => {
          const best = st.compare.slice().sort((a, b) => (a.item.price - b.item.price) || (b.confidence - a.confidence))[0];
          close();
          openEnquiry(best);
        });
      }
    });
  }

  function openPartDetail(r) {
    const sup = r.supplier;
    ui().modal({
      title: r.item.part_name,
      body: ''
        + '<div class="pc-sub" style="margin-bottom:.8rem">'
        + '<span class="chip ' + (r.kind === 'exact' ? 'chip-green' : 'chip-amber') + '">' + (r.kind === 'exact' ? 'Exact match' : 'Alternative') + '</span>'
        + '<span class="chip chip-outline mono">' + ui().esc(r.item.model_no) + '</span>'
        + '<span class="chip chip-outline">' + ui().esc(r.item.category) + '</span></div>'
        + '<div class="kv"><span>Brand</span><b>' + ui().esc(r.item.brand) + '</b></div>'
        + '<div class="kv"><span>Specification</span><b>' + ui().esc(r.item.specs) + '</b></div>'
        + '<div class="kv"><span>Price</span><b>' + ui().money(r.item.price) + ' / ' + ui().esc(r.item.unit || 'pcs') + '</b></div>'
        + '<div class="kv"><span>Stock</span><b>' + ui().nf(r.item.qty) + ' ' + ui().esc(r.item.unit || 'pcs') + '</b></div>'
        + '<div class="kv"><span>Condition</span><b style="text-transform:capitalize">' + ui().esc(r.item.condition) + '</b></div>'
        + '<div class="kv"><span>Lead time</span><b>' + ui().esc(r.eta) + '</b></div>'
        + '<div class="divider"></div>'
        + '<div class="kv"><span>Supplier</span><b>' + ui().esc(sup.name) + '</b></div>'
        + '<div class="kv"><span>Location</span><b>' + ui().esc(sup.address) + '</b></div>'
        + '<div class="kv"><span>Distance</span><b>' + ui().distanceLabel(r.distance_km) + ' from your plant</b></div>'
        + '<div class="kv"><span>Phone</span><b>' + ui().esc(sup.phone) + '</b></div>'
        + '<div class="kv"><span>Hours</span><b>' + ui().esc(sup.open_hours) + '</b></div>'
        + '<div class="kv"><span>Rating</span><b>' + ui().stars(sup.rating) + ' · ' + ui().replyTime(sup.response_mins) + '</b></div>'
        + '<div class="ai-note" style="margin-top:.9rem"><span>Why this surfaced: '
        + (r.reasons.length ? r.reasons.join(' ') : 'similar category and specification')
        + (r.cautions.length ? '<br><b style="color:var(--amber)">Verify:</b> ' + ui().esc(r.cautions.join(' ')) : '')
        + '</span></div>'
        + '<div class="disclaimer" style="margin-top:.8rem"><span><b>Simulated listing.</b> Price and stock are demo values in this build, not live verified inventory.</span></div>',
      footer: '<button class="btn btn-ghost" data-x type="button">Close</button><button class="btn" data-enq type="button">Send sourcing enquiry</button>',
      onMount: (box, close) => {
        box.querySelector('[data-x]').addEventListener('click', close);
        box.querySelector('[data-enq]').addEventListener('click', () => { close(); openEnquiry(r); });
      }
    });
  }

  /* ---------------- enquiry flow ---------------- */
  const NEEDED_BY = { critical: 'Within 4 hours', urgent: 'Within 24 hours', standard: 'Within 2–3 days' };

  function enquiryNote(priority, quantity, unit, part) {
    const open = { critical: 'Critical requirement', urgent: 'Urgent requirement', standard: 'Requirement' }[priority];
    const close = { critical: ' Our line is stopped — please reply as soon as you can.', urgent: ' Appreciate a quick reply.', standard: '' }[priority];
    return open + ' for ' + quantity + ' ' + unit + ' of ' + (part || 'the part above') + '. Please confirm availability, price and earliest pickup.' + close;
  }

  // requirement: pass one when the enquiry does not come from the current search
  function openEnquiry(r, requirement) {
    const st = S();
    const p = requirement || st.parsed || { quantity: 1, priority: 'standard' };
    const acc = db().currentAccount() || {};
    const target = r || null;
    const unit = (target ? target.item.unit : p.unit) || 'pcs';
    const matched = !!(st.results && st.results.all.length);
    const priority = p.priority || 'standard';
    const partName = target ? target.item.part_name : (st.query || '');
    ui().modal({
      title: target ? 'Send sourcing enquiry' : 'Broadcast sourcing request',
      body: ''
        + (target ? '<div class="chip chip-outline" style="margin-bottom:.8rem">' + ui().esc(target.item.part_name) + ' · ' + ui().esc(target.supplier.name) + '</div>' : '')
        + '<div class="grid-2" style="gap:.7rem">'
        + '  <div class="field"><label for="en-part">Part required</label><input class="input" id="en-part" value="' + ui().esc(partName) + '"></div>'
        + '  <div class="field"><label for="en-ref">Model / part code</label><input class="input" id="en-ref" value="' + ui().esc(target ? target.item.model_no : (p.models && p.models[0]) || '') + '"></div>'
        + '  <div class="field"><label for="en-qty">Quantity</label><input class="input" id="en-qty" type="number" min="1" value="' + (p.quantity || 1) + '"></div>'
        + '  <div class="field"><label for="en-pri">Priority</label><select class="select" id="en-pri">'
        + ['critical', 'urgent', 'standard'].map((v) => '<option value="' + v + '"' + (priority === v ? ' selected' : '') + '>' + v.charAt(0).toUpperCase() + v.slice(1) + '</option>').join('')
        + '</select></div>'
        + '</div>'
        + '<div class="field"><label for="en-by">Needed by</label><select class="select" id="en-by">'
        + ['Within 4 hours', 'Within 24 hours', 'Within 2–3 days', 'This week'].map((v) => '<option' + (v === NEEDED_BY[priority] ? ' selected' : '') + '>' + v + '</option>').join('')
        + '</select></div>'
        + '<div class="field"><label for="en-note">Message to supplier</label><textarea class="textarea" id="en-note">'
        + ui().esc(enquiryNote(priority, p.quantity || 1, unit, partName))
        + '</textarea></div>'
        + '<div class="field"><label>Delivery channel</label><div class="stack-sm">'
        + '<label class="chip chip-outline" style="cursor:pointer;padding:.45rem .7rem"><input type="radio" name="ch" value="in_app" checked> In-app supplier dashboard <span class="muted">(real record, delivered)</span></label>'
        + '<label class="chip chip-outline" style="cursor:pointer;padding:.45rem .7rem"><input type="radio" name="ch" value="email_demo"> Email / WhatsApp <span style="color:var(--amber)">(simulated — no external account connected)</span></label>'
        + '</div></div>'
        + '<div class="disclaimer"><span><b>Demo.</b> Requests are written to the project database and appear in the supplier\'s inbox. No real SMS/email/WhatsApp provider is connected in this build, so those channels are recorded as simulated.</span></div>',
      footer: '<button class="btn btn-ghost" data-x type="button">Cancel</button><button class="btn" data-send type="button">Send request</button>',
      onMount: (box, close) => {
        box.querySelector('[data-x]').addEventListener('click', close);
        // the message and deadline follow the priority, quantity and part until the buyer edits them
        const f = (id) => box.querySelector('#' + id);
        let ownNote = false, ownDeadline = false;
        const sync = () => {
          const pri = f('en-pri').value;
          if (!ownDeadline) f('en-by').value = NEEDED_BY[pri];
          if (!ownNote) f('en-note').value = enquiryNote(pri, Math.max(1, parseInt(f('en-qty').value, 10) || 1), unit, f('en-part').value.trim());
        };
        f('en-note').addEventListener('input', () => { ownNote = true; });
        f('en-by').addEventListener('change', () => { ownDeadline = true; });
        f('en-pri').addEventListener('change', sync);
        f('en-qty').addEventListener('input', sync);
        f('en-part').addEventListener('input', sync);
        const send = box.querySelector('[data-send]');
        send.addEventListener('click', async () => {
          const part = box.querySelector('#en-part').value.trim();
          const ref = box.querySelector('#en-ref').value.trim();
          const qty = Math.max(1, parseInt(box.querySelector('#en-qty').value, 10) || 1);
          const pri = box.querySelector('#en-pri').value;
          const by = box.querySelector('#en-by').value;
          const note = box.querySelector('#en-note').value.trim();
          const ch = (box.querySelector('input[name=ch]:checked') || {}).value || 'in_app';
          if (!part) { ui().toast('Enter the part you need.', 'err'); return; }
          send.disabled = true;
          send.innerHTML = '<span class="spin"></span> Sending…';
          try {
            const req = await createRequest({ part, ref, qty, pri, by, note, channel: ch, target: target });
            close();
            const st2 = S();
            st2.lastRequest = req.id;
            ui().modal({
              title: 'Sourcing request sent',
              body: ''
                + '<div class="timeline">'
                + '  <div class="tl-item done"><span class="tl-dot"></span><div><b>Request created</b><p class="small muted" style="margin:0">' + ui().esc(part) + ' · ' + qty + ' ' + ui().esc(unit) + ' · ' + ui().esc(pri) + '</p></div></div>'
                + '  <div class="tl-item done"><span class="tl-dot"></span><div><b>Enquiry delivered to supplier inbox</b><p class="small muted" style="margin:0">' + ui().esc(target ? target.supplier.name : matched ? 'All matching suppliers' : 'All suppliers in the network') + '</p></div></div>'
                + '  <div class="tl-item"><span class="tl-dot"></span><div><b>Supplier responds with a quote</b><p class="small muted" style="margin:0">Switch to the supplier demo to reply from their dashboard.</p></div></div>'
                + '</div>'
                + (ch !== 'in_app' ? '<div class="disclaimer" style="margin-top:.8rem"><span>Email / WhatsApp delivery is <b>simulated</b> in this build — no external messaging integration is connected.</span></div>' : '')
                + '<div class="ai-note" style="margin-top:.8rem"><span>Demo tip: <b>Switch to supplier demo</b> opens the inbox of a supplier that received this enquiry.</span></div>',
              footer: '<button class="btn btn-ghost" data-x type="button">Stay here</button>'
                + '<button class="btn btn-ghost" data-switch type="button">Switch to supplier demo</button>'
                + '<button class="btn" data-track type="button">Track request</button>',
              onMount: (b2, c2) => {
                b2.querySelector('[data-x]').addEventListener('click', c2);
                b2.querySelector('[data-track]').addEventListener('click', () => { c2(); location.hash = '#/request/' + req.id; });
                b2.querySelector('[data-switch]').addEventListener('click', () => {
                  c2();
                  window.SL.app.switchToSupplier(req.id);
                });
              }
            });
          } catch (ex) {
            console.error(ex);
            send.disabled = false;
            send.textContent = 'Send request';
            ui().toast('Could not send the request: ' + (ex.message || 'unknown error'), 'err');
          }
        });
      }
    });
  }

  function openBroadcast() {
    const st = S();
    if (!st.parsed) { ui().toast('Run a search first so we know what to broadcast.', 'err'); return; }
    openEnquiry(null);
  }

  async function createRequest(o) {
    const acc = db().currentAccount() || {};
    const now = Date.now();
    const target = o.target;
    const unit = (target ? target.item.unit : S().parsed && S().parsed.unit) || 'pcs';
    const req = await db().create('requests', {
      id: db().uid('req'), buyer_account_id: db().session().accountId, buyer_org: acc.org_name || 'Demo Factory',
      buyer_contact: acc.phone || '', part_name: o.part, part_ref: o.ref, quantity: o.qty,
      unit: unit, priority: o.pri, needed_by: o.by, notes: o.note,
      target_supplier_id: target ? target.supplier.id : '',
      matched_inventory_id: target ? target.item.id : '',
      offered_price: target ? target.item.price : 0,
      status: 'open', quote_amount: 0, quote_note: '', created_at: now, updated_at: now
    });

    let supplierIds = target ? [target.supplier.id] : Array.from(new Set((S().results ? S().results.all.slice(0, 3) : []).map((r) => r.supplier.id)));
    // nothing matched: ask the whole network, otherwise the request would reach nobody
    if (!supplierIds.length) supplierIds = db().suppliers().map((s) => s.id);
    const accounts = db().getCache().accounts || [];

    for (const sid of supplierIds) {
      const sup = db().supplierById(sid);
      const sacc = accounts.find((a) => a.supplier_id === sid);
      await db().create('enquiries', {
        id: db().uid('enq'), request_id: req.id, supplier_id: sid,
        supplier_account_id: sacc ? sacc.id : '', buyer_org: acc.org_name || 'Demo Factory',
        part_name: o.part, quantity: o.qty, priority: o.pri, message: o.note,
        channel: o.channel || 'in_app',
        status: 'new',
        delivery_state: o.channel === 'in_app' ? 'delivered_in_app' : 'simulated',
        created_at: now
      });
      if (sacc) {
        await db().create('notifications', {
          id: db().uid('ntf'), account_id: sacc.id, audience: 'supplier',
          title: (o.pri === 'critical' ? 'Critical' : o.pri === 'urgent' ? 'Urgent' : 'New') + ' enquiry: ' + o.part,
          body: (acc.org_name || 'A factory') + ' needs ' + o.qty + ' ' + unit + ' — ' + o.by + '.',
          kind: o.pri === 'critical' ? 'urgent' : 'enquiry', link: '#/enquiries', read: false, created_at: now
        });
      }
      if (sup && supplierIds.length <= 3) ui().toast('Enquiry delivered to ' + sup.name + '.', 'ok');
    }
    if (supplierIds.length > 3) ui().toast('Enquiry delivered to ' + supplierIds.length + ' suppliers.', 'ok');

    await db().create('notifications', {
      id: db().uid('ntf'), account_id: db().session().accountId, audience: 'factory',
      title: 'Sourcing request raised: ' + o.part,
      body: 'Sent to ' + supplierIds.length + ' supplier' + (supplierIds.length > 1 ? 's' : '') + '. Track responses in Sourcing requests.',
      kind: 'system', link: '#/request/' + req.id, read: false, created_at: now
    });

    return req;
  }

  return { render: render, openEnquiry: openEnquiry, createRequest: createRequest, setLineDown: setLineDown };
})();
