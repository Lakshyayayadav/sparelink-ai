/* SpareLink AI — application shell, router, notifications chrome */
window.SL = window.SL || {};
window.SL.views = window.SL.views || {};
window.SL.state = {
  query: '',
  mode: 'text',
  imageName: '',
  imageHints: null,
  parsed: null,
  results: null,
  filters: { radius: 40, condition: 'all', sort: 'relevance', onlyStock: true },
  activeRequestId: '',
  lineDown: false,
  priorityBefore: '',
  compare: []
};

(function () {
  const db = () => window.SL.db;
  const ui = () => window.SL.ui;

  const NAV = {
    factory: [
      { group: 'Operate', items: [
        { id: 'dashboard', label: 'Dashboard', ico: '◧', route: '#/dashboard' },
        { id: 'search', label: 'AI part search', ico: '⌕', route: '#/search' },
        { id: 'marketplace', label: 'Marketplace', ico: '▦', route: '#/marketplace' },
        { id: 'requests', label: 'Sourcing requests', ico: '⚡', route: '#/requests', count: 'openRequests' },
        { id: 'assistant', label: 'AI assistant', ico: '✦', route: '#/assistant' }
      ] },
      { group: 'Network', items: [
        { id: 'network', label: 'Suppliers & map', ico: '⌖', route: '#/network' },
        { id: 'notifications', label: 'Notifications', ico: '◔', route: '#/notifications', count: 'unread' }
      ] }
    ],
    supplier: [
      { group: 'Operate', items: [
        { id: 'dashboard', label: 'Dashboard', ico: '◧', route: '#/dashboard' },
        { id: 'enquiries', label: 'Enquiries', ico: '✉', route: '#/enquiries', count: 'newEnquiries' },
        { id: 'inventory', label: 'My inventory', ico: '▤', route: '#/inventory' },
        { id: 'requests', label: 'Sourcing requests', ico: '⚡', route: '#/requests' }
      ] },
      { group: 'Network', items: [
        { id: 'marketplace', label: 'Marketplace', ico: '▦', route: '#/marketplace' },
        { id: 'notifications', label: 'Notifications', ico: '◔', route: '#/notifications', count: 'unread' }
      ] }
    ],
    admin: [
      { group: 'Oversight', items: [
        { id: 'admin', label: 'Network overview', ico: '◧', route: '#/admin' },
        { id: 'admin-suppliers', label: 'Suppliers', ico: '▦', route: '#/admin-suppliers' },
        { id: 'admin-accounts', label: 'Accounts', ico: '◔', route: '#/admin-accounts' },
        { id: 'requests', label: 'All requests', ico: '⚡', route: '#/requests' },
        { id: 'notifications', label: 'Notifications', ico: '✉', route: '#/notifications', count: 'unread' }
      ] }
    ]
  };

  function session() { return db().session(); }

  function counts() {
    const s = session();
    const out = { unread: 0, openRequests: 0, newEnquiries: 0 };
    if (!s) return out;
    out.unread = db().notifications().filter((n) => !n.read && (n.account_id === s.accountId || n.audience === 'all')).length;
    if (s.role === 'factory') out.openRequests = db().requests().filter((r) => r.buyer_account_id === s.accountId && r.status !== 'closed' && r.status !== 'fulfilled').length;
    if (s.role === 'supplier') out.newEnquiries = db().enquiries().filter((e) => e.supplier_id === s.supplier_id && e.status === 'new').length;
    if (s.role === 'admin') out.openRequests = db().requests().filter((r) => r.status === 'open').length;
    return out;
  }

  function parseRoute() {
    const h = (location.hash || '#/dashboard').replace(/^#\/?/, '');
    const bits = h.split('/').filter(Boolean);
    return { name: bits[0] || 'dashboard', param: bits[1] || '' };
  }

  function shell(page) {
    const s = session();
    const c = counts();
    const nav = NAV[s.role] || NAV.factory;
    const route = parseRoute();
    const navHtml = nav.map((g) => ''
      + '<div class="side-label">' + ui().esc(g.group) + '</div>'
      + g.items.map((it) => {
        const n = it.count ? c[it.count] : 0;
        return '<a class="side-link ' + (it.id === page.navId ? 'is-on' : '') + '" href="' + it.route + '" data-nav="' + it.id + '">'
          + '<span class="ico" aria-hidden="true">' + it.ico + '</span><span>' + it.label + '</span>'
          + (n ? '<span class="count">' + n + '</span>' : '') + '</a>';
      }).join('')).join('');

    return ''
      + '<div class="app-shell">'
      + '  <aside class="sidebar" id="sidebar">'
      + '    <a class="brand" href="#/dashboard"><span class="brand-mark" aria-hidden="true">S</span><span>SpareLink AI<small>' + (s.role === 'supplier' ? 'supplier desk' : s.role === 'admin' ? 'network admin' : 'plant sourcing') + '</small></span></a>'
      + navHtml
      + '    <div class="side-demo">'
      + '      <div class="side-label">Demo tools <span class="demo-tag">DEMO ONLY</span></div>'
      + ['factory', 'supplier', 'admin'].filter((r2) => r2 !== s.role).map((r2) => {
          const lbl = r2 === 'factory' ? 'Factory view' : r2 === 'supplier' ? 'Supplier view' : 'Admin view';
          return '<button class="side-link" type="button" data-switch-role="' + r2 + '"><span class="ico" aria-hidden="true">\u2194</span><span>' + lbl + '</span></button>';
        }).join('')
      + '    </div>'
      + '    <div class="side-foot">'
      + '      <div class="side-user"><span class="avatar">' + ui().esc(ui().initials(s.name)) + '</span>'
      + '        <div style="min-width:0"><b>' + ui().esc(s.name) + '</b><span>' + ui().esc(s.org_name) + '</span></div></div>'
      + '      <button class="side-link" id="logout-btn" type="button"><span class="ico" aria-hidden="true">⏻</span><span>Sign out</span></button>'
      + '    </div>'
      + '  </aside>'
      + '  <div class="main-col">'
      + '    <header class="topbar">'
      + '      <button class="icon-btn menu-btn" id="menu-btn" type="button" aria-label="Open navigation">☰</button>'
      + '      <div><h1>' + ui().esc(page.title) + '</h1><div class="sub">' + ui().esc(page.sub || '') + '</div></div>'
      + '      <div class="topbar-right">'
      + (s.role === 'factory' ? '<button class="btn btn-sm btn-signal" id="line-down" type="button">Line down</button>' : '')
      + '        <span class="banner-demo" title="All inventory is simulated">Simulated stock</span>'
      + '        <button class="icon-btn" id="notif-btn" type="button" aria-label="Notifications" aria-expanded="false">Alerts'
      + (c.unread ? '<span class="badge-dot">' + c.unread + '</span>' : '') + '</button>'
      + '        <button class="icon-btn" id="account-btn" type="button" aria-label="Account"><span class="avatar" style="width:22px;height:22px;font-size:.6rem">' + ui().esc(ui().initials(s.name)) + '</span></button>'
      + '      </div>'
      + '      <div class="popover" id="notif-pop"></div>'
      + '    </header>'
      + '    <main class="page" id="view">' + page.html + '</main>'
      + '  </div>'
      + '</div>';
  }

  /* ---------------- demo role switching ---------------- */
  // Remembers the account last used for each role, so "Factory view" returns to the
  // factory that sent the enquiry and "Supplier view" to the supplier that received it.
  const lastByRole = {};

  function switchTo(acc, hash) {
    const cur = session();
    if (cur) lastByRole[cur.role] = cur.accountId;
    db().setSession({ accountId: acc.id, email: acc.email, role: acc.role, name: acc.name, org_name: acc.org_name, supplier_id: acc.supplier_id || '', at: Date.now() });
    window.SL.state.results = null;
    window.SL.state.parsed = null;
    window.SL.state.lineDown = false;
    ui().toast('Switched to ' + (acc.org_name || acc.role) + ' (demo only).', 'ok');
    location.hash = hash;
    render();
  }

  function accountFor(role) {
    const accs = db().getCache().accounts || [];
    return accs.find((a) => a.id === lastByRole[role] && a.role === role)
      || accs.find((a) => String(a.email || '').toLowerCase() === role + '@demo.in');
  }

  // Open the inbox of a supplier that received this factory's request (its latest one by
  // default), preferring the main demo supplier when it is one of several.
  function switchToSupplier(requestId) {
    const s = session();
    const accs = db().getCache().accounts || [];
    const mine = db().requests().filter((r) => r.buyer_account_id === s.accountId);
    const reqId = requestId || (mine.length ? mine[mine.length - 1].id : '');
    const ids = db().enquiries().filter((e) => e.request_id === reqId).map((e) => e.supplier_id);
    const got = accs.filter((a) => a.role === 'supplier' && ids.indexOf(a.supplier_id) > -1);
    const acc = got.find((a) => a.email === 'supplier@demo.in') || got[0] || accountFor('supplier');
    if (!acc) { ui().toast('Demo supplier account not found yet.', 'err'); return; }
    switchTo(acc, '#/enquiries');
  }

  /* ---------------- notifications ---------------- */
  function myNotifs() {
    const s = session();
    const all = db().notifications().slice().sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
    return all.filter((n) => n.account_id === s.accountId || n.audience === 'all' || (s.role === 'admin' && n.audience === 'admin'));
  }
  function notifList() { return myNotifs().slice(0, 12); }

  function renderNotifPop() {
    const pop = document.getElementById('notif-pop');
    if (!pop) return;
    const rows = notifList();
    pop.innerHTML = ''
      + '<div class="popover-head"><span>Notifications</span><button class="btn btn-sm btn-ghost" id="mark-all-read" type="button">Mark all read</button></div>'
      + (rows.length ? rows.map((n) => ''
        + '<div class="notif ' + (n.read ? '' : 'unread') + '" data-notif="' + ui().esc(n.id) + '" data-link="' + ui().esc(n.link || '') + '">'
        + '  <span class="notif-ico">' + (n.kind === 'urgent' ? '⚡' : n.kind === 'quote' ? '₹' : n.kind === 'enquiry' ? '✉' : '◔') + '</span>'
        + '  <div style="min-width:0"><b>' + ui().esc(n.title) + '</b><p>' + ui().esc(n.body) + '</p>'
        + '    <time datetime="' + new Date(n.created_at || Date.now()).toISOString() + '">' + ui().timeAgo(n.created_at) + '</time></div>'
        + '</div>').join('')
        : '<div class="empty" style="padding:1.6rem"><b>No notifications yet</b>Enquiries, quotes and status updates appear here.</div>');
    pop.querySelectorAll('[data-notif]').forEach((el) => {
      el.addEventListener('click', async () => {
        const id = el.getAttribute('data-notif');
        const n = db().notifications().find((x) => x.id === id);
        if (n && !n.read) { try { await db().patch('notifications', id, { read: true }); } catch (e) { /* ignore */ } }
        const link = el.getAttribute('data-link');
        pop.classList.remove('is-on');
        render();
        if (link) location.hash = link;
      });
    });
    const all = document.getElementById('mark-all-read');
    if (all) all.addEventListener('click', async () => {
      const unread = myNotifs().filter((n) => !n.read);
      for (const n of unread) { try { await db().patch('notifications', n.id, { read: true }); } catch (e) { /* ignore */ } }
      render();
    });
  }

  function bindChrome() {
    const pop = document.getElementById('notif-pop');
    const nbtn = document.getElementById('notif-btn');
    if (nbtn && pop) {
      nbtn.addEventListener('click', (e) => {
        e.stopPropagation();
        pop.classList.toggle('is-on');
        nbtn.setAttribute('aria-expanded', pop.classList.contains('is-on') ? 'true' : 'false');
        if (pop.classList.contains('is-on')) renderNotifPop();
      });
    }
    const down = document.getElementById('line-down');
    if (down) down.addEventListener('click', () => window.SL.views.search.setLineDown(true));
    const acc = document.getElementById('account-btn');
    if (acc) acc.addEventListener('click', () => {
      const s = session();
      ui().modal({
        title: 'Demo account',
        body: '<div class="kv"><span>Name</span><b>' + ui().esc(s.name) + '</b></div>'
          + '<div class="kv"><span>Organisation</span><b>' + ui().esc(s.org_name) + '</b></div>'
          + '<div class="kv"><span>Role</span><b style="text-transform:capitalize">' + ui().esc(s.role) + '</b></div>'
          + '<div class="kv"><span>Email</span><b>' + ui().esc(s.email) + '</b></div>'
          + '<div class="disclaimer" style="margin-top:1rem"><span><b>Demo authentication.</b> Session is stored in this browser only and is not production-grade access control. Inventory data is simulated.</span></div>',
        footer: '<button class="btn btn-ghost" data-close type="button">Close</button><button class="btn" id="acct-logout" type="button">Sign out</button>',
        onMount: (box, close) => {
          box.querySelector('[data-close]').addEventListener('click', close);
          box.querySelector('#acct-logout').addEventListener('click', () => { close(); signOut(); });
        }
      });
    });
    const logout = document.getElementById('logout-btn');
    if (logout) logout.addEventListener('click', signOut);
    document.querySelectorAll('[data-switch-role]').forEach((b) => {
      b.addEventListener('click', () => {
        const target = b.getAttribute('data-switch-role');
        const acc = accountFor(target);
        if (!acc) { ui().toast('Demo ' + target + ' account not found yet.', 'err'); return; }
        switchTo(acc, '#/dashboard');
      });
    });
    const menu = document.getElementById('menu-btn');
    const side = document.getElementById('sidebar');
    if (menu && side) menu.addEventListener('click', () => side.classList.toggle('is-open'));
  }

  function signOut() {
    db().clearSession();
    Object.keys(lastByRole).forEach((k) => { delete lastByRole[k]; });
    window.SL.state.results = null;
    window.SL.state.parsed = null;
    window.SL.state.lineDown = false;
    location.hash = '#/login';
    render();
  }

  /* ---------------- router ---------------- */
  const REGISTRY = {
    'login': () => window.SL.views.auth,
    'dashboard': (role) => role === 'supplier' ? window.SL.views.supDashboard : role === 'admin' ? window.SL.views.adminOverview : window.SL.views.facDashboard,
    'search': () => window.SL.views.search,
    'results': () => window.SL.views.search,
    'marketplace': () => window.SL.views.marketplace,
    'requests': () => window.SL.views.requests,
    'request': () => window.SL.views.requestDetail,
    'assistant': () => window.SL.views.assistant,
    'network': () => window.SL.views.network,
    'notifications': () => window.SL.views.notifications,
    'inventory': () => window.SL.views.inventory,
    'enquiries': () => window.SL.views.enquiries,
    'admin': () => window.SL.views.adminOverview,
    'admin-suppliers': () => window.SL.views.adminSuppliers,
    'admin-accounts': () => window.SL.views.adminAccounts
  };

  const NAV_ID = {
    dashboard: 'dashboard', search: 'search', results: 'search', marketplace: 'marketplace',
    requests: 'requests', request: 'requests', assistant: 'assistant', network: 'network',
    notifications: 'notifications', inventory: 'inventory', enquiries: 'enquiries',
    admin: 'admin', 'admin-suppliers': 'admin-suppliers', 'admin-accounts': 'admin-accounts'
  };

  // pages that belong to one role (the browser's Back button can reach them after a role switch)
  const ROLE_ONLY = {
    search: 'factory', results: 'factory', assistant: 'factory', network: 'factory',
    inventory: 'supplier', enquiries: 'supplier',
    admin: 'admin', 'admin-suppliers': 'admin', 'admin-accounts': 'admin'
  };
  let shownFor = '';

  function render() {
    const host = document.getElementById('app');
    const s = session();
    const r = parseRoute();

    if (!s || r.name === 'login') {
      if (s && r.name === 'login') { location.hash = '#/dashboard'; return; }
      const page = window.SL.views.auth.render();
      host.innerHTML = page.html;
      if (page.mount) page.mount(document.getElementById('app'));
      document.title = 'SpareLink AI — Sign in';
      return;
    }

    const factory = REGISTRY[r.name];
    if (!factory) { location.hash = '#/dashboard'; return; }
    if (ROLE_ONLY[r.name] && ROLE_ONLY[r.name] !== s.role) { location.replace('#/dashboard'); return; }
    const view = factory(s.role);
    if (!view || !view.render) { location.hash = '#/dashboard'; return; }
    const page = view.render(r.param);
    page.navId = NAV_ID[r.name] || 'dashboard';
    host.innerHTML = shell(page);
    shownFor = s.accountId;
    bindChrome();
    if (page.mount) page.mount(document.getElementById('view'));
    document.title = 'SpareLink AI — ' + page.title;
  }

  async function boot() {
    const msg = document.getElementById('boot-msg');
    function hideBoot() {
      const el = document.getElementById('boot');
      if (!el) return;
      el.style.transition = 'opacity .25s';
      el.style.opacity = '0';
      setTimeout(() => { if (el.parentNode) el.remove(); }, 260);
    }
    try {
      // register routing before the (possibly slow) first load so deep links work
      window.addEventListener('hashchange', render);
      // one listener for the whole session: render() replaces the popover each time
      document.addEventListener('click', (e) => {
        const pop = document.getElementById('notif-pop');
        const nbtn = document.getElementById('notif-btn');
        if (pop && nbtn && !pop.contains(e.target) && !nbtn.contains(e.target)) pop.classList.remove('is-on');
      });
      // same-browser sync: pick up supplier responses when the user returns to this tab.
      // skipped while a modal is open or a form field has focus, so typing is never interrupted.
      // only redraws when the saved data changed, so unsaved text and a chosen photo are kept.
      window.addEventListener('focus', async () => {
        if (!session()) return;
        if (document.querySelector('#sl-modal.is-on')) return;
        const ae = document.activeElement;
        if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')) return;
        const changed = await db().refresh();
        if (changed || (session() || {}).accountId !== shownFor) render();
      });
      await db().list('suppliers');
      await db().list('inventory');
      await db().list('accounts');
      await db().list('requests');
      await db().list('enquiries');
      await db().list('notifications');
      await db().list('search_logs');
      await db().seedIfNeeded((m) => { if (msg) msg.textContent = m; });
      if (msg) msg.textContent = 'Ready';
      hideBoot();
      if (!location.hash) location.hash = session() ? '#/dashboard' : '#/login';
      render();
      window.SL.app.ready = true;
      document.dispatchEvent(new CustomEvent('sl:ready'));
    } catch (err) {
      console.error(err);
      if (msg) {
        msg.innerHTML = '<b style="color:#b42318">Could not start the workspace.</b><br>'
          + ui().esc(String(err && err.message || err))
          + '<br><span style="font-size:.78rem">The demo data is kept in this browser. Check that site storage is allowed, then reload.</span>';
      }
    }
  }

  window.SL.app = { render, boot, counts, switchToSupplier, navId: NAV_ID };
  window.addEventListener('DOMContentLoaded', boot);
})();
