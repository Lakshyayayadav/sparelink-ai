
/* SpareLink AI — Local Demo Database */
window.SL = window.SL || {};
(function () {
  const T = {
    accounts: 'accounts', suppliers: 'suppliers', inventory: 'inventory',
    requests: 'requests', enquiries: 'enquiries', notifications: 'notifications',
    search_logs: 'search_logs'
  };

  const SESSION_KEY = 'sl_session_v2';
  const TABLE_PREFIX = 'sl_table_v2_';
  const SEEDED_KEY = 'sl_seeded_v2';
  const cache = {};
  const listeners = [];

  function readTable(table) {
    try {
      const rows = JSON.parse(localStorage.getItem(TABLE_PREFIX + table) || '[]');
      return Array.isArray(rows) ? rows : [];
    } catch (e) {
      console.warn('Could not read local table:', table, e);
      return [];
    }
  }

  function writeTable(table, rows) {
    localStorage.setItem(TABLE_PREFIX + table, JSON.stringify(rows));
  }

  async function list(table, params) {
    let rows = readTable(table);
    const p = params || {};

    Object.keys(p).forEach((key) => {
      if (key === 'limit' || key === 'page') return;
      const wanted = String(p[key]).toLowerCase();
      rows = rows.filter((r) =>
        String(r[key] == null ? '' : r[key]).toLowerCase() === wanted
      );
    });

    // rows are stored oldest first, so an unasked-for cap would hide the newest ones
    if (p.limit) {
      const limit = Math.max(1, Number(p.limit));
      const page = Math.max(1, Number(p.page || 1));
      rows = rows.slice((page - 1) * limit, page * limit);
    }
    cache[table] = rows;
    return rows;
  }

  // Re-read what another tab may have written. True when something changed.
  async function refresh() {
    let changed = false;
    for (const table of Object.values(T)) {
      const before = JSON.stringify(cache[table] || []);
      if (JSON.stringify(await list(table)) !== before) changed = true;
    }
    return changed;
  }

  function markSeeded() {
    try { localStorage.setItem(SEEDED_KEY, '1'); } catch (e) {}
  }

  async function create(table, row) {
    const rows = readTable(table);
    const record = Object.assign({}, row);
    if (!record.id) record.id = uid(table.slice(0, 3));
    rows.push(record);
    writeTable(table, rows);
    cache[table] = rows;
    return record;
  }

  async function patch(table, id, row) {
    const rows = readTable(table);
    const i = rows.findIndex((r) => String(r.id) === String(id));
    if (i < 0) throw new Error('Local record not found: ' + table + '/' + id);
    rows[i] = Object.assign({}, rows[i], row, { id: rows[i].id });
    writeTable(table, rows);
    cache[table] = rows;
    return rows[i];
  }

  async function remove(table, id) {
    const rows = readTable(table).filter((r) => String(r.id) !== String(id));
    writeTable(table, rows);
    cache[table] = rows;
    return true;
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) +
      Math.random().toString(36).slice(2, 8);
  }

  async function hash(text) {
    try {
      const buf = await crypto.subtle.digest(
        'SHA-256', new TextEncoder().encode('sl$' + text)
      );
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      let h = 5381;
      for (let i = 0; i < text.length; i++)
        h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
      return 'fnv' + h.toString(16);
    }
  }

  async function seedIfNeeded(onProgress) {
    const seed = window.SL_SEED;
    const existingSup = await list(T.suppliers);
    const existingAcc = await list(T.accounts);
    const existingInv = await list(T.inventory);
    const existingReq = await list(T.requests);

    const supByName = {};
    existingSup.forEach((s) => { supByName[s.name] = s; });

    const accByEmail = {};
    existingAcc.forEach((a) => {
      accByEmail[String(a.email || '').toLowerCase()] = a;
    });

    let added = 0;

    const hasEverything =
      existingSup.length >= seed.SUPPLIERS.length &&
      existingInv.length >= seed.INVENTORY.length &&
      existingAcc.length >= seed.DEMO_ACCOUNTS.length + seed.SUPPLIERS.length &&
      existingReq.length > 0;

    // once seeded, a missing part is one the supplier deleted: do not bring it back
    const seededBefore = localStorage.getItem(SEEDED_KEY) === '1' &&
      existingSup.length > 0 && existingAcc.length > 0;

    if (hasEverything || seededBefore) { markSeeded(); return false; }

    onProgress && onProgress('Preparing simulated supplier network…');

    const supplierIdByKey = {};
    const supToCreate = [];

    for (const s of seed.SUPPLIERS) {
      if (supByName[s.name]) {
        supplierIdByKey[s.key] = supByName[s.name].id;
        continue;
      }

      const geo = seed.AREA_GEO[s.area] || { lat: 21.14, lng: 79.08 };
      const id = uid('sup');
      supplierIdByKey[s.key] = id;

      supToCreate.push({
        id, name: s.name, supplier_type: s.supplier_type,
        area: s.area, address: s.address,
        lat: geo.lat, lng: geo.lng,
        phone: s.phone, email: s.email,
        rating: s.rating, verified: s.verified,
        specialties: s.specialties,
        response_mins: s.response_mins,
        open_hours: s.open_hours
      });
    }

    for (let i = 0; i < supToCreate.length; i += 6) {
      await Promise.all(
        supToCreate.slice(i, i + 6).map((r) => create(T.suppliers, r))
      );
      added += Math.min(6, supToCreate.length - i);
    }

    onProgress && onProgress('Indexing simulated spare-part inventory…');

    const invKeys = new Set(
      existingInv.map((i) => i.supplier_id + '|' + i.part_name + '|' + i.model_no)
    );

    const invRows = [];
    const invByModel = {};

    seed.INVENTORY.forEach((it) => {
      const sid = supplierIdByKey[it.supplier_key];
      if (!sid) return;

      const k = sid + '|' + it.part_name + '|' + it.model_no;
      if (invKeys.has(k)) return;

      invRows.push({
        id: uid('inv'), supplier_id: sid,
        part_name: it.part_name, category: it.category,
        brand: it.brand, model_no: it.model_no,
        specs: it.specs, description: it.description,
        qty: it.qty, unit: it.unit, price: it.price,
        condition: it.condition,
        lead_time_days: it.lead_time_days,
        keywords: it.keywords,
        status: 'active', updated_at: Date.now()
      });
    });

    for (let i = 0; i < invRows.length; i += 8) {
      const batch = await Promise.all(
        invRows.slice(i, i + 8).map((r) => create(T.inventory, r))
      );
      batch.forEach((b) => { invByModel[b.model_no] = b; });
      added += batch.length;
    }

    existingInv.forEach((i) => {
      if (!invByModel[i.model_no]) invByModel[i.model_no] = i;
    });

    onProgress && onProgress('Creating demo accounts…');

    const accToCreate = [];

    for (const a of seed.DEMO_ACCOUNTS) {
      if (accByEmail[a.email]) continue;

      accToCreate.push({
        id: uid('acc'), email: a.email,
        password_hash: await hash(a.password),
        name: a.name, role: a.role,
        org_name: a.org_name, area: a.area,
        phone: a.phone,
        supplier_id: a.supplier_key ? supplierIdByKey[a.supplier_key] : '',
        created_at: Date.now()
      });
    }

    for (const s of seed.SUPPLIERS) {
      if (s.key === 'bbt') continue;
      const email = s.key + '@supplier.demo.in';
      if (accByEmail[email]) continue;

      accToCreate.push({
        id: uid('acc'), email,
        password_hash: await hash('demo1234'),
        name: s.name.split(' ')[0] + ' Desk',
        role: 'supplier', org_name: s.name,
        area: s.area, phone: s.phone,
        supplier_id: supplierIdByKey[s.key],
        created_at: Date.now()
      });
    }

    if (!accByEmail['navbharat@demo.in']) {
      accToCreate.push({
        id: uid('acc'), email: 'navbharat@demo.in',
        password_hash: await hash('demo1234'),
        name: 'Sneha Kalambe',
        role: 'factory', org_name: 'Navbharat AutoCast Ltd',
        area: 'Kalmeshwar', phone: '+91 98901 33220',
        supplier_id: '', created_at: Date.now()
      });
    }

    for (let i = 0; i < accToCreate.length; i += 6) {
      await Promise.all(
        accToCreate.slice(i, i + 6).map((r) => create(T.accounts, r))
      );
      added += Math.min(6, accToCreate.length - i);
    }

    cache.accounts = await list(T.accounts);

    if (!existingReq.length) {
      onProgress && onProgress('Seeding example sourcing requests…');

      const navbharatAcc = cache.accounts.find(
        (a) => a.email === 'navbharat@demo.in'
      );

      const demos = [
        {
          part_name: 'SKF Spherical Roller Bearing 22212 EK',
          part_ref: '22212 EK', quantity: 2,
          priority: 'critical', unit: 'pcs',
          notes: 'Crusher screen bearing seized. Line stopped.',
          supplierKey: 'htm', status: 'open'
        },
        {
          part_name: 'Crompton 5 HP Three-Phase Induction Motor',
          part_ref: 'GD3-5HP-4P', quantity: 1,
          priority: 'urgent', unit: 'pcs',
          notes: 'Blower motor burn-out, need replacement today.',
          supplierKey: 'dmp', status: 'open'
        }
      ];

      const when = Date.now() - 1000 * 60 * 94;

      for (const d of demos) {
        const sid = supplierIdByKey[d.supplierKey];
        const inv = d.part_ref === '22212 EK'
          ? invByModel['22212 EK'] : null;

        const req = await create(T.requests, {
          id: uid('req'),
          buyer_account_id: navbharatAcc ? navbharatAcc.id : '',
          buyer_org: 'Navbharat AutoCast Ltd',
          buyer_contact: '+91 98901 33220',
          part_name: d.part_name, part_ref: d.part_ref,
          quantity: d.quantity, unit: d.unit,
          priority: d.priority, needed_by: 'Within 24 hours',
          notes: d.notes, target_supplier_id: sid || '',
          matched_inventory_id: inv ? inv.id : '',
          offered_price: inv ? inv.price : 0,
          status: d.status, quote_amount: 0, quote_note: '',
          created_at: when, updated_at: when
        });

        const enq = await create(T.enquiries, {
          id: uid('enq'), request_id: req.id,
          supplier_id: sid || '', supplier_account_id: '',
          buyer_org: 'Navbharat AutoCast Ltd',
          part_name: d.part_name, quantity: d.quantity,
          priority: d.priority, message: d.notes,
          channel: 'in_app', status: 'new',
          delivery_state: 'delivered_in_app',
          created_at: when
        });

        const sacc = cache.accounts.find((a) => a.supplier_id === sid);

        if (sacc) {
          await create(T.notifications, {
            id: uid('ntf'), account_id: sacc.id,
            audience: 'supplier',
            title: 'Urgent enquiry received',
            body: 'Navbharat AutoCast Ltd needs ' + d.quantity +
              ' × ' + d.part_name + ' (' + d.priority + ').',
            kind: 'urgent', link: '#/enquiries',
            read: false, created_at: when
          });

          await patch(T.enquiries, enq.id, {
            supplier_account_id: sacc.id
          });
        }

        added++;
      }
    }

    markSeeded();
    return added > 0;
  }

  function session() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch (e) {
      return null;
    }
  }

  function setSession(s) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } catch (e) {}
    notify();
  }

  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    notify();
  }

  // A supplier account needs a supplier profile: search, the marketplace and
  // enquiries all look the supplier up by supplier_id.
  async function ensureSupplierProfile(acc) {
    if (acc.role !== 'supplier' || acc.supplier_id) return acc;
    const geo = window.SL_SEED.AREA_GEO[acc.area] || { lat: 21.145, lng: 79.088 };
    const sup = await create(T.suppliers, {
      id: uid('sup'), name: acc.org_name, supplier_type: 'supplier',
      area: acc.area, address: acc.area + ', Nagpur',
      lat: geo.lat, lng: geo.lng,
      phone: acc.phone, email: acc.email,
      rating: 0, verified: false, specialties: '',
      response_mins: 0, open_hours: 'Hours not listed'
    });
    return patch(T.accounts, acc.id, { supplier_id: sup.id });
  }

  async function login(email, password) {
    const accounts = cache.accounts || await list(T.accounts);
    let acc = accounts.find(
      (a) => String(a.email || '').toLowerCase() ===
      String(email || '').trim().toLowerCase()
    );

    if (!acc) return { error: 'No account found with that email. Try a demo account below.' };

    const h = await hash(password);
    if (acc.password_hash !== h)
      return { error: 'Incorrect password for this demo account.' };

    acc = await ensureSupplierProfile(acc);

    setSession({
      accountId: acc.id, email: acc.email,
      role: acc.role, name: acc.name,
      org_name: acc.org_name,
      supplier_id: acc.supplier_id || '',
      at: Date.now()
    });

    return { account: acc };
  }

  function currentAccount() {
    const s = session();
    if (!s) return null;
    return (cache.accounts || []).find((a) => a.id === s.accountId) || s;
  }

  function subscribe(fn) {
    listeners.push(fn);
    return () => listeners.splice(listeners.indexOf(fn), 1);
  }

  function notify() {
    listeners.forEach((fn) => {
      try { fn(); } catch (e) { console.error(e); }
    });
  }

  window.SL.db = {
    T, list, refresh, create, patch, remove, uid, hash,
    seedIfNeeded, session, setSession, clearSession,
    login, ensureSupplierProfile, currentAccount, subscribe, notify,
    getCache: () => cache,
    suppliers: () => cache.suppliers || [],
    inventory: () => cache.inventory || [],
    requests: () => cache.requests || [],
    enquiries: () => cache.enquiries || [],
    notifications: () => cache.notifications || [],
    supplierById: (id) => (cache.suppliers || []).find((s) => s.id === id) || null
  };
})();
