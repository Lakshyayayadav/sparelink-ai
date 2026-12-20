/* SpareLink AI — demo auth screen */
window.SL = window.SL || {};
window.SL.views = window.SL.views || {};
window.SL.views.auth = (function () {
  const ui = () => window.SL.ui;

  function render() {
    const html = ''
      + '<div class="auth-wrap">'
      + '  <aside class="auth-aside">'
      + '    <a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true">S</span><span>SpareLink AI<small>Nagpur industrial network</small></span></a>'
      + '    <div>'
      + '      <h2>Find the part.<br>Restart the line.</h2>'
      + '      <p>AI part search across the Nagpur–Butibori–MIHAN supplier belt. Exact matches and potential alternatives are always kept separate.</p>'
      + '      <div class="auth-points">'
      + '        <div class="auth-point"><i aria-hidden="true">1</i><span>Describe the requirement or upload a photo — the AI extracts model, size, quantity and urgency.</span></div>'
      + '        <div class="auth-point"><i aria-hidden="true">2</i><span>Compare nearby suppliers on price, stock, distance and lead time.</span></div>'
      + '        <div class="auth-point"><i aria-hidden="true">3</i><span>Send a priority-tagged enquiry that lands in the supplier\'s dashboard instantly.</span></div>'
      + '      </div>'
      + '    </div>'
      + '    <p class="xs" style="color:#a39c89;position:relative;margin:0">All inventory shown is <strong style="color:#d9d2c2">simulated demo data</strong> for the Nagpur region — not live verified stock.</p>'
      + '  </aside>'
      + '  <main class="auth-main">'
      + '    <div class="auth-card">'
      + '      <h1 id="auth-title">Sign in</h1>'
      + '      <p id="auth-sub">Factory, supplier and admin demo accounts are pre-seeded.</p>'
      + '      <div class="auth-err" id="auth-err" role="alert"></div>'
      + '      <form id="auth-form" novalidate>'
      + '        <div class="role-toggle" role="tablist" aria-label="Account type">'
      + '          <button type="button" class="is-on" data-role="factory" role="tab" aria-selected="true">Factory</button>'
      + '          <button type="button" data-role="supplier" role="tab" aria-selected="false">Supplier</button>'
      + '        </div>'
      + '        <div class="field"><label for="f-name" id="name-label" style="display:none">Organisation name</label>'
      + '          <input class="input" id="f-name" autocomplete="organization" placeholder="Organisation name" style="display:none"></div>'
      + '        <div class="field"><label for="f-email">Work email</label>'
      + '          <input class="input" id="f-email" type="email" autocomplete="username" value="factory@demo.in" required></div>'
      + '        <div class="field"><label for="f-pass">Password</label>'
      + '          <input class="input" id="f-pass" type="password" autocomplete="current-password" value="demo1234" required></div>'
      + '        <button class="btn btn-block btn-lg" id="auth-submit" type="submit">Sign in to workspace</button>'
      + '      </form>'
      + '      <p class="auth-switch" id="auth-switch">Need an account? <a href="#" id="switch-mode">Create a demo account</a></p>'
      + '      <div class="demo-accounts">'
      + '        <p>One-click demo roles</p>'
      + '        <div class="demo-login">'
      + '          <button type="button" data-fill="factory@demo.in"><span><b>Factory</b> · Suryodaya Precision</span><span>factory@demo.in</span></button>'
      + '          <button type="button" data-fill="supplier@demo.in"><span><b>Supplier</b> · Bharat Bearings</span><span>supplier@demo.in</span></button>'
      + '          <button type="button" data-fill="admin@demo.in"><span><b>Admin</b> · Network oversight</span><span>admin@demo.in</span></button>'
      + '        </div>'
      + '        <p class="xs muted" style="margin:.7rem 0 0;text-transform:none;letter-spacing:0;font-weight:500">All demo passwords: <span class="mono">demo1234</span></p>'
      + '      </div>'
      + '      <p class="auth-switch" style="margin-top:.8rem"><a href="index.html">← Back to landing page</a></p>'
      + '    </div>'
      + '  </main>'
      + '</div>';
    return { html: html, mount: mount };
  }

  function mount(root) {
    const form = root.querySelector('#auth-form');
    const email = root.querySelector('#f-email');
    const pass = root.querySelector('#f-pass');
    const name = root.querySelector('#f-name');
    const err = root.querySelector('#auth-err');
    const title = root.querySelector('#auth-title');
    const sub = root.querySelector('#auth-sub');
    const nameLabel = root.querySelector('#name-label');
    const submit = root.querySelector('#auth-submit');
    const switchLink = root.querySelector('#switch-mode');
    const switchP = root.querySelector('#auth-switch');
    const toggles = Array.from(root.querySelectorAll('.role-toggle button'));
    let mode = 'signin';
    let role = 'factory';

    function setRole(r) {
      role = r;
      toggles.forEach((b) => {
        const on = b.getAttribute('data-role') === r;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (mode === 'signin') email.value = r === 'supplier' ? 'supplier@demo.in' : 'factory@demo.in';
    }

    function setMode(m) {
      mode = m;
      const signup = m === 'signup';
      title.textContent = signup ? 'Create a demo account' : 'Sign in';
      sub.textContent = signup ? 'This creates a real record in the demo database for this browser session.' : 'Factory, supplier and admin demo accounts are pre-seeded.';
      submit.textContent = signup ? 'Create account & continue' : 'Sign in to workspace';
      nameLabel.style.display = signup ? 'block' : 'none';
      name.style.display = signup ? 'block' : 'none';
      switchP.innerHTML = signup
        ? 'Already have an account? <a href="#" id="switch-mode">Sign in</a>'
        : 'Need an account? <a href="#" id="switch-mode">Create a demo account</a>';
      switchP.querySelector('#switch-mode').addEventListener('click', onClickSwitch);
      err.classList.remove('is-on');
    }

    function onClickSwitch(e) {
      e.preventDefault();
      setMode(mode === 'signup' ? 'signin' : 'signup');
    }

    toggles.forEach((b) => b.addEventListener('click', () => setRole(b.getAttribute('data-role'))));
    switchLink.addEventListener('click', onClickSwitch);
    root.querySelectorAll('[data-fill]').forEach((b) => {
      b.addEventListener('click', () => {
        if (mode !== 'signin') setMode('signin');
        const v = b.getAttribute('data-fill');
        setRole(v.indexOf('supplier') === 0 ? 'supplier' : 'factory');
        email.value = v;
        pass.value = 'demo1234';
        form.requestSubmit();
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.classList.remove('is-on');
      const em = email.value.trim().toLowerCase();
      const pw = pass.value;
      if (!em || !pw) { err.textContent = 'Email and password are required.'; err.classList.add('is-on'); return; }
      submit.disabled = true;
      submit.innerHTML = '<span class="spin"></span> Working…';
      try {
        if (mode === 'signup') {
          const exists = (window.SL.db.getCache().accounts || []).some((a) => String(a.email).toLowerCase() === em);
          if (exists) {
            err.textContent = 'That email already exists in the demo database — sign in instead.';
            err.classList.add('is-on');
          } else {
            const org = (name.value || '').trim() || (role === 'supplier' ? 'New Supplier Co.' : 'New Factory Pvt Ltd');
            const hash = await window.SL.db.hash(pw);
            const created = await window.SL.db.create('accounts', {
              id: window.SL.db.uid('acc'), email: em, password_hash: hash,
              name: (role === 'supplier' ? 'Supplier Admin' : 'Maintenance Lead'), role: role,
              org_name: org, area: 'Butibori MIDC', phone: '+91 90000 00000',
              supplier_id: '', created_at: Date.now()
            });
            const acc = await window.SL.db.ensureSupplierProfile(created);
            window.SL.db.setSession({ accountId: acc.id, email: acc.email, role: acc.role, name: acc.name, org_name: acc.org_name, supplier_id: acc.supplier_id || '', at: Date.now() });
            window.SL.ui.toast('Demo account created. Welcome, ' + org + '.', 'ok');
            location.hash = '#/dashboard';
            window.SL.app.render();
            return;
          }
        } else {
          const res = await window.SL.db.login(em, pw);
          if (res.error) {
            err.textContent = res.error;
            err.classList.add('is-on');
          } else {
            window.SL.ui.toast('Signed in as ' + res.account.org_name, 'ok');
            location.hash = '#/dashboard';
            window.SL.app.render();
            return;
          }
        }
      } catch (ex) {
        console.error(ex);
        err.textContent = 'Sign-in failed: ' + (ex.message || 'unknown error');
        err.classList.add('is-on');
      }
      submit.disabled = false;
      submit.textContent = mode === 'signup' ? 'Create account & continue' : 'Sign in to workspace';
    });
  }

  return { render: render };
})();
