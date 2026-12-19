// PANKAJ JYOTI SPORTS ACADEMY — Admin Panel (served by the backend Worker)
// Same-origin API: this page is served by the backend itself, so /api/*
// needs no base URL. Admin auth token lives in sessionStorage only.
'use strict';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
let DATA = { content: {} };
let adminToken = sessionStorage.getItem('pjsa_admin_token') || '';
/* Auto-logout (Aadil rule): 2 minute inactivity ya panel se away = logout. Activity par timer reset. */
const IDLE_LIMIT = 120000, IDLE_KEY = 'pjsa_admin_last_active';
const IDLE_MSG = '2 minute kuch nahi kiya — suraksha ke liye logout ho gaya. Dobara login karo.';
let idleTimer = null, idleLastWrite = 0;
function idleLoggedIn() { return !!adminToken && !$('adminPanel').hidden; }
function idleWrite() { idleLastWrite = Date.now(); try { localStorage.setItem(IDLE_KEY, String(idleLastWrite)); } catch (e) {} }
function idleArm(ms) { clearTimeout(idleTimer); idleTimer = setTimeout(idleExpire, Math.max(0, ms)); }
function idleStart() { idleWrite(); idleArm(IDLE_LIMIT); }
function idleActivity() { if (!idleLoggedIn() || document.hidden) return; if (Date.now() - idleLastWrite >= 5000) idleWrite(); idleArm(IDLE_LIMIT); }
function idleExpire() { if (!adminToken) return; logoutAdmin(); const e = $('adminErr'); e.textContent = IDLE_MSG; e.hidden = false; }
function idleStale() { const t = Number(localStorage.getItem(IDLE_KEY) || 0); return !t || Date.now() - t > IDLE_LIMIT; }
['pointerdown', 'touchstart', 'keydown', 'input', 'click'].forEach((ev) => document.addEventListener(ev, idleActivity, { passive: true }));
document.addEventListener('visibilitychange', () => {
  if (!adminToken) return;
  if (document.hidden) { if (idleLoggedIn()) idleWrite(); }
  else {
    const t = Number(localStorage.getItem(IDLE_KEY) || 0);
    const away = Date.now() - t;
    if (!t || away > IDLE_LIMIT) idleExpire(); else idleArm(IDLE_LIMIT - away);
  }
});
window.addEventListener('pagehide', () => { if (idleLoggedIn()) idleWrite(); });
window.addEventListener('pageshow', (e) => {
  if (!e.persisted || !adminToken) return;
  if (idleStale()) idleExpire();
  else idleArm(IDLE_LIMIT - (Date.now() - Number(localStorage.getItem(IDLE_KEY) || 0)));
});


async function api(path, opts) {
  const res = await fetch(path, Object.assign({ headers: { 'content-type': 'application/json' } }, opts || {}));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('Request failed: ' + res.status));
  return data;
}
const waLink = (msg) => 'https://wa.me/' + (DATA.content.whatsapp || '917549666780') + '?text=' + encodeURIComponent(msg);

/* ------------------------------ admin panel ------------------------------ */
const ADMIN_TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'edit', label: 'Edit Website' },
  { id: 'students', label: 'Students' },
  { id: 'admissions', label: 'Admissions' },
  { id: 'payments', label: 'Fees & Payments' },
  { id: 'tournaments', label: 'Tournaments' },
  { id: 'classes', label: 'Classes & Timing' },
  { id: 'coaches', label: 'Coaches' },
  { id: 'shop', label: 'Uniform Shop' },
  { id: 'gallery', label: 'Gallery Upload' },
  { id: 'settings', label: 'Settings' },
];

// field configs for generic admin tables: [key, label, type, options?]
const TABLE_FIELDS = {
  students: [['name', 'Name', 'text'], ['age', 'Age', 'number'], ['phone', 'Phone', 'text'], ['whatsapp', 'WhatsApp', 'text'], ['program', 'Program', 'text'], ['batch', 'Batch', 'text'], ['fee_plan', 'Fee Plan', 'text'], ['belt', 'Belt', 'select', ['White', 'Yellow', 'Orange', 'Green', 'Blue', 'Brown', 'Black']], ['fee_status', 'Fee Status', 'select', ['Paid', 'Pending', 'Overdue']], ['attendance', 'Attendance %', 'number'], ['certificate_ready', 'Certificate Ready (0/1)', 'number']],
  admissions: [['name', 'Name', 'text'], ['age', 'Age', 'number'], ['phone', 'Phone', 'text'], ['batch', 'Batch', 'text'], ['program', 'Program', 'text'], ['fee_plan', 'Fee Plan', 'text'], ['message', 'Message', 'text'], ['status', 'Status', 'select', ['New', 'Contacted', 'Enrolled', 'Rejected']]],
  payments: [['student_id', 'Student ID', 'number'], ['amount', 'Amount (₹)', 'number'], ['method', 'Method', 'select', ['UPI', 'Cash', 'Bank']], ['note', 'Note', 'text']],
  tournaments: [['name', 'Name', 'text'], ['category', 'Category', 'text'], ['description', 'Description', 'text'], ['event_date', 'Date', 'text'], ['status', 'Status', 'select', ['Open', 'Coming Soon', 'Closed']], ['sort_order', 'Order', 'number']],
  classes: [['batch', 'Batch', 'text'], ['days', 'Days', 'text'], ['time', 'Time', 'text'], ['covers', 'Covers', 'text'], ['sort_order', 'Order', 'number']],
  coaches: [['name', 'Name', 'text'], ['role', 'Role', 'text'], ['bio', 'Bio', 'text'], ['photo_url', 'Photo URL', 'text'], ['sort_order', 'Order', 'number']],
  products: [['name', 'Name', 'text'], ['category', 'Category', 'text'], ['description', 'Description', 'text'], ['price', 'Price (₹)', 'number'], ['photo_url', 'Photo URL', 'text'], ['sort_order', 'Order', 'number']],
  orders: [['product_name', 'Product', 'text'], ['buyer_name', 'Buyer', 'text'], ['buyer_phone', 'Buyer Phone', 'text'], ['status', 'Status', 'select', ['New', 'Confirmed', 'Delivered', 'Cancelled']]],
  tournament_registrations: [['tournament_id', 'Tournament ID', 'number'], ['name', 'Name', 'text'], ['age', 'Age', 'number'], ['phone', 'Phone', 'text'], ['status', 'Status', 'select', ['Pending', 'Approved', 'Rejected']]],
  gallery_photos: [['caption', 'Caption', 'text'], ['image_url', 'Image URL', 'text']],
};
const TABLE_TITLES = {
  students: 'Students', admissions: 'Admission Enquiries', payments: 'Fees & Payments',
  tournaments: 'Tournaments', classes: 'Classes & Timing', coaches: 'Coaches',
  products: 'Uniform Shop Products', orders: 'Shop Orders',
  tournament_registrations: 'Tournament Registrations', gallery_photos: 'Gallery Photos',
};

function adminHeaders() {
  return { 'content-type': 'application/json', authorization: 'Bearer ' + adminToken };
}

async function adminApi(path, opts) {
  const res = await fetch(path, Object.assign({ headers: adminHeaders() }, opts || {}));
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) { logoutAdmin(); throw new Error('Session expired — please log in again.'); }
  if (!res.ok) throw new Error(data.error || ('Request failed: ' + res.status));
  return data;
}

function showAdmin() {
  $('adminLoginCard').hidden = true;
  $('adminPanel').hidden = false;
  idleStart();
  if (!$('idleHint')) {
    const hint = document.createElement('p');
    hint.id = 'idleHint';
    hint.className = 'muted';
    hint.textContent = 'Suraksha: 2 minute kuch na karo to apne aap logout ho jayega.';
    $('adminPanel').insertBefore(hint, $('adminTabs'));
  }
  buildAdminTabs();
  openAdminTab('dashboard');
}
function logoutAdmin() {
  adminToken = '';
  clearTimeout(idleTimer);
  sessionStorage.removeItem('pjsa_admin_token');
  try { localStorage.removeItem(IDLE_KEY); } catch (e) {}
  $('adminPanel').hidden = true;
  $('adminLoginCard').hidden = false;
  $('adminPass').value = '';
}
$('logoutBtn').addEventListener('click', logoutAdmin);

$('adminLogin').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('adminErr').hidden = true;
  try {
    const r = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: $('adminPass').value }) });
    adminToken = r.token;
    sessionStorage.setItem('pjsa_admin_token', adminToken);
    showAdmin();
  } catch (err) {
    $('adminErr').textContent = err.message;
    $('adminErr').hidden = false;
  }
});

function buildAdminTabs() {
  $('adminTabs').innerHTML = ADMIN_TABS.map((t) => `<button type="button" data-tab="${t.id}">${t.label}</button>`).join('');
  $('adminPanes').innerHTML = ADMIN_TABS.map((t) => `<div class="apane" id="pane-${t.id}"></div>`).join('');
  $('adminTabs').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => openAdminTab(b.getAttribute('data-tab'))));
}

async function openAdminTab(id) {
  $('adminTabs').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.getAttribute('data-tab') === id));
  document.querySelectorAll('.apane').forEach((p) => p.classList.remove('on'));
  const pane = $('pane-' + id);
  pane.classList.add('on');
  pane.innerHTML = '<p class="muted">Loading…</p>';
  try {
    if (id === 'dashboard') pane.innerHTML = await dashboardHtml();
    else if (id === 'edit') pane.innerHTML = editWebsiteHtml();
    else if (id === 'gallery') pane.innerHTML = galleryHtml();
    else if (id === 'settings') pane.innerHTML = settingsHtml();
    else if (id === 'payments') pane.innerHTML = await paymentsHtml();
    else if (id === 'tournaments') pane.innerHTML = await tournamentsHtml();
    else if (id === 'classes') pane.innerHTML = await classesHtml();
    else if (id === 'shop') pane.innerHTML = await shopHtml();
    else pane.innerHTML = await tableHtml(id === 'admissions' ? 'admissions' : id);
    bindAdminPane(id, pane);
  } catch (err) {
    pane.innerHTML = '<p class="err">' + esc(err.message) + '</p>';
  }
}

async function dashboardHtml() {
  const d = await adminApi('/api/admin/dashboard');
  const s = d.stats;
  const cards = [
    ['Total Students', s.total_students], ['New Admissions Today', s.new_admissions_today],
    ['Fees This Month', '₹' + Number(s.fees_this_month).toLocaleString('en-IN')],
    ['Upcoming Tournaments', s.upcoming_tournaments], ['New Enquiries', s.new_enquiries],
    ['Pending Registrations', s.pending_registrations], ['New Shop Orders', s.new_orders],
    ['Gallery Photos', s.gallery_photos],
  ].map(([l, v]) => `<div class="statcard"><strong>${esc(v)}</strong><span>${l}</span></div>`).join('');
  const max = Math.max(1, ...d.chart.map((x) => x.admissions));
  const bars = d.chart.map((x) => `<tr><td>${esc(x.m)}</td><td>${x.admissions}</td><td><div class="bar"><i style="width:${Math.round((x.admissions / max) * 100)}%"></i></div></td><td>₹${Number(x.fees).toLocaleString('en-IN')}</td></tr>`).join('');
  const pays = d.recent_payments.map((p) => `<tr><td>${esc(p.student_name || ('Student #' + p.student_id))}</td><td>₹${Number(p.amount).toLocaleString('en-IN')}</td><td>${esc(p.method)}</td><td>${esc(p.created_at || '')}</td></tr>`).join('');
  return `<div class="statgrid">${cards}</div>
    <div class="box"><h3>Admissions &amp; Fees — last 6 months</h3>
      <table class="mini-table"><thead><tr><th>Month</th><th>Admissions</th><th></th><th>Fees</th></tr></thead><tbody>${bars || '<tr><td colspan="4">No data yet.</td></tr>'}</tbody></table></div>
    <div class="box"><h3>Recent Payments</h3>
      <table class="mini-table"><thead><tr><th>Student</th><th>Amount</th><th>Method</th><th>Date</th></tr></thead><tbody>${pays || '<tr><td colspan="4">No payments yet.</td></tr>'}</tbody></table></div>`;
}

function editWebsiteHtml() {
  const c = DATA.content;
  const fields = [
    ['academy_name', 'Academy Name'], ['tagline_en', 'Tagline (English)'], ['tagline_hi', 'Tagline (Hindi)'],
    ['motto', 'Motto'], ['hero_subtitle', 'Home Page Intro (Hero text)'], ['about_text', 'About Text'],
    ['mission_text', 'Mission Text'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp Number (country code, e.g. 917549666780)'],
    ['email', 'Email'], ['address', 'Address'], ['city', 'City'],
    ['hours', 'Academy Hours'], ['upi_id', 'UPI ID for fee payment'],
  ];
  return `<div class="box"><h3>Edit Website — every word goes live on Save</h3>
    <form id="editForm" class="form">${fields.map(([k, l]) => `
      <label><span>${l}</span>${k === 'hero_subtitle' || k === 'about_text' || k === 'mission_text'
        ? `<textarea name="${k}" rows="3">${esc(c[k] || '')}</textarea>`
        : `<input name="${k}" value="${esc(c[k] || '')}" />`}</label>`).join('')}
      <button class="btn btn-gold" type="submit">Save &amp; Go Live</button>
      <p class="ok" id="editOk" hidden>✓ Saved — the public website is updated.</p>
    </form></div>
    <p class="muted">Photos are changed in Coaches / Uniform Shop / Gallery Upload — paste an image URL there, or upload a photo in Gallery Upload.</p>`;
}

function galleryHtml() {
  return `<div class="box"><h3>Gallery Upload</h3>
    <p class="muted">Choose a photo (JPG/PNG, under 1 MB). It is saved in the database and appears in the public Photo Gallery at once. For Google Drive: keep the academy's photos in a Drive folder too — Drive does not auto-sync into this free setup, so upload here as well (see README).</p>
    <form id="galForm" class="form">
      <label><span>Photo</span><input id="galFile" type="file" accept="image/*" required /></label>
      <label><span>Caption</span><input id="galCap" placeholder="Training Photo" /></label>
      <button class="btn btn-gold" type="submit">Upload Photo</button>
      <p class="ok" id="galOk" hidden>✓ Photo added to the gallery.</p>
    </form></div>
    <div class="box"><h3>Current Gallery</h3><div id="galAdminList"></div></div>`;
}

function settingsHtml() {
  return `<div class="box"><h3>Settings</h3>
    <p>Academy: <strong>${esc(DATA.content.academy_name)}</strong><br />Email: ${esc(DATA.content.email)}<br />WhatsApp: ${esc(DATA.content.phone)}</p>
    <form id="pwForm" class="form">
      <h3>Change Admin Password</h3>
      <label><span>Current Password</span><input name="current" type="password" required /></label>
      <label><span>New Password (min 6 characters)</span><input name="next" type="password" required /></label>
      <button class="btn btn-maroon" type="submit">Change Password</button>
      <p class="ok" id="pwOk" hidden>✓ Password changed. Use the new password next time you log in.</p>
    </form></div>`;
}

async function tableHtml(table) {
  const d = await adminApi('/api/admin/list?table=' + table);
  const fields = TABLE_FIELDS[table] || [];
  const rows = d.rows || [];
  const head = ['ID', ...fields.map((f) => f[1]), 'Actions'].map((h) => `<th>${esc(h)}</th>`).join('');
  const body = rows.map((r) => `<tr><td>${r.id}</td>${fields.map((f) => `<td>${esc(f[0] === 'image_url' && r[f[0]] ? '🖼️ ' + String(r[f[0]]).slice(0, 40) : r[f[0]] ?? '')}</td>`).join('')}
    <td><div class="rowbtns">
      <button type="button" data-edit='${esc(JSON.stringify(r))}'>Edit</button>
      <button type="button" class="danger" data-del="${r.id}">Delete</button>
      ${table === 'admissions' ? `<button type="button" class="go" data-enroll="${r.id}">Enroll as Student</button>` : ''}
      ${table === 'students' ? `<button type="button" data-remind="${esc(r.phone || '')}">Remind on WhatsApp</button>` : ''}
    </div></td></tr>`).join('');
  return `<div class="box"><h3>${TABLE_TITLES[table] || table}</h3>
    <form class="form" data-addform="${table}">${fields.map((f) => `
      <label><span>${f[1]}</span>${f[2] === 'select'
        ? `<select name="${f[0]}">${f[3].map((o) => `<option>${o}</option>`).join('')}</select>`
        : `<input name="${f[0]}" type="${f[2] === 'number' ? 'number' : 'text'}" />`}</label>`).join('')}
      <button class="btn btn-gold" type="submit">Add New</button>
    </form></div>
    <div class="box"><div class="table-wrap"><table class="mini-table"><thead><tr>${head}</tr></thead>
    <tbody>${body || `<tr><td colspan="${fields.length + 2}">No records yet.</td></tr>`}</tbody></table></div></div>
    <div class="box" id="editBox" hidden><h3>Edit Record</h3><form class="form" id="editRowForm"></form></div>`;
}

async function paymentsHtml() {
  const [list, students] = await Promise.all([
    adminApi('/api/admin/list?table=payments'),
    adminApi('/api/admin/list?table=students'),
  ]);
  const rows = (list.rows || []).map((p) => `<tr><td>${p.id}</td><td>${esc(p.student_id || '')}</td><td>₹${Number(p.amount).toLocaleString('en-IN')}</td><td>${esc(p.method)}</td><td>${esc(p.note || '')}</td><td>${esc(p.created_at || '')}</td></tr>`).join('');
  return `<div class="box"><h3>Record a Fee Payment</h3>
    <form id="payForm" class="form">
      <label><span>Student</span><select name="student_id">${students.rows.map((s) => `<option value="${s.id}">${esc(s.name)} (${esc(s.login_code || '')})</option>`).join('')}</select></label>
      <label><span>Amount (₹)</span><input name="amount" type="number" required /></label>
      <label><span>Method</span><select name="method"><option>UPI</option><option>Cash</option><option>Bank</option></select></label>
      <label><span>Note</span><input name="note" /></label>
      <label><span><input type="checkbox" name="mark_paid" checked /> Mark student as Paid</span></label>
      <button class="btn btn-gold" type="submit">Record Payment</button>
      <p class="ok" id="payOk" hidden>✓ Payment recorded.</p>
    </form></div>
    <div class="box"><h3>All Payments</h3><div class="table-wrap"><table class="mini-table">
    <thead><tr><th>ID</th><th>Student ID</th><th>Amount</th><th>Method</th><th>Note</th><th>Date</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="6">No payments yet.</td></tr>'}</tbody></table></div></div>`;
}

async function tournamentsHtml() {
  const [t, regs, evs] = await Promise.all([
    adminApi('/api/admin/list?table=tournaments'),
    adminApi('/api/admin/list?table=tournament_registrations'),
    adminApi('/api/admin/list?table=events'),
  ]);
  const regRows = (regs.rows || []).map((r) => `<tr><td>${r.id}</td><td>${esc(r.tournament_id)}</td><td>${esc(r.name)}</td><td>${esc(r.phone)}</td><td>${esc(r.status)}</td>
    <td><div class="rowbtns"><button type="button" data-regok="${r.id}">Approve</button><button type="button" class="danger" data-regno="${r.id}">Reject</button></div></td></tr>`).join('');
  const evRows = (evs.rows || []).map((e) => `<tr><td>${e.id}</td><td>${esc(e.title)}</td><td>${esc(e.event_date || '')}</td><td><div class="rowbtns"><button type="button" class="danger" data-evdel="${e.id}">Delete</button></div></td></tr>`).join('');
  return `<div id="tournamentTable">${await tableHtml('tournaments')}</div>
    <div class="box"><h3>Tournament Registrations</h3><div class="table-wrap"><table class="mini-table">
    <thead><tr><th>ID</th><th>Tournament</th><th>Name</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>${regRows || '<tr><td colspan="6">No registrations yet.</td></tr>'}</tbody></table></div></div>
    <div class="box"><h3>Events Calendar</h3>
      <form id="evForm" class="form"><label><span>Event Title</span><input name="title" required /></label>
      <label><span>Date</span><input name="event_date" placeholder="e.g. 20 Dec 2026" /></label>
      <label><span>Description</span><input name="description" /></label>
      <button class="btn btn-gold" type="submit">Add Event</button></form>
      <div class="table-wrap"><table class="mini-table"><thead><tr><th>ID</th><th>Title</th><th>Date</th><th>Actions</th></tr></thead>
      <tbody>${evRows || '<tr><td colspan="4">No events yet.</td></tr>'}</tbody></table></div></div>`;
}

async function classesHtml() {
  const [cls, progs, plans] = await Promise.all([
    adminApi('/api/admin/list?table=classes'),
    adminApi('/api/admin/list?table=programs'),
    adminApi('/api/admin/list?table=fee_plans'),
  ]);
  const mini = (title, rows, cols) => `<div class="box"><h3>${title}</h3><div class="table-wrap"><table class="mini-table">
    <thead><tr>${cols.map((c) => `<th>${c[1]}</th>`).join('')}<th>Actions</th></tr></thead><tbody>
    ${rows.map((r) => `<tr>${cols.map((c) => `<td>${esc(r[c[0]] ?? '')}</td>`).join('')}<td><div class="rowbtns"><button type="button" class="danger" data-deltable="${r._t}" data-del="${r.id}">Delete</button></div></td></tr>`).join('') || `<tr><td colspan="${cols.length + 1}">No records yet.</td></tr>`}
    </tbody></table></div></div>`;
  const addForm = (table, fields, label) => `<div class="box"><h3>Add ${label}</h3><form class="form" data-addform="${table}">
    ${fields.map((f) => `<label><span>${f[1]}</span><input name="${f[0]}" type="${f[2] === 'number' ? 'number' : 'text'}" /></label>`).join('')}
    <button class="btn btn-gold" type="submit">Add ${label}</button></form></div>`;
  return mini('Classes & Timing', cls.rows.map((r) => Object.assign({ _t: 'classes' }, r)), [['batch', 'Batch'], ['days', 'Days'], ['time', 'Time'], ['covers', 'Covers']])
    + addForm('classes', TABLE_FIELDS.classes, 'Class')
    + mini('Sports Programs', progs.rows.map((r) => Object.assign({ _t: 'programs' }, r)), [['name', 'Name'], ['tag', 'Tag'], ['description', 'Description']])
    + addForm('programs', TABLE_FIELDS.programs, 'Program')
    + mini('Fee Plans', plans.rows.map((r) => Object.assign({ _t: 'fee_plans' }, r)), [['name', 'Name'], ['price', 'Price'], ['badge', 'Badge']])
    + addForm('fee_plans', TABLE_FIELDS.fee_plans, 'Fee Plan');
}

async function shopHtml() {
  const [prods, orders] = await Promise.all([
    adminApi('/api/admin/list?table=products'),
    adminApi('/api/admin/list?table=orders'),
  ]);
  const ordRows = (orders.rows || []).map((o) => `<tr><td>${o.id}</td><td>${esc(o.product_name)}</td><td>${esc(o.buyer_name || '')}</td><td>${esc(o.buyer_phone || '')}</td><td>${esc(o.status)}</td><td>${esc(o.created_at || '')}</td></tr>`).join('');
  return `<div id="shopTable">${await tableHtml('products')}</div>
    <div class="box"><h3>Shop Orders</h3><div class="table-wrap"><table class="mini-table">
    <thead><tr><th>ID</th><th>Product</th><th>Buyer</th><th>Phone</th><th>Status</th><th>Date</th></tr></thead>
    <tbody>${ordRows || '<tr><td colspan="6">No orders yet.</td></tr>'}</tbody></table></div></div>`;
}

function bindAdminPane(id, pane) {
  // generic add forms
  pane.querySelectorAll('form[data-addform]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const row = Object.fromEntries(new FormData(form).entries());
      for (const k of Object.keys(row)) if (row[k] === '') delete row[k];
      try {
        await adminApi('/api/admin/save', { method: 'POST', body: JSON.stringify({ table: form.getAttribute('data-addform'), row }) });
        await reloadContent();
        openAdminTab(id);
      } catch (err) { alert(err.message); }
    });
  });
  // generic edit / delete / special buttons
  pane.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
    const row = JSON.parse(b.getAttribute('data-edit'));
    const table = pane.querySelector('form[data-addform]').getAttribute('data-addform');
    const box = $('editBox');
    box.hidden = false;
    $('editRowForm').innerHTML = `<input type="hidden" name="id" value="${row.id}" />` + TABLE_FIELDS[table].map((f) => `
      <label><span>${f[1]}</span>${f[2] === 'select'
        ? `<select name="${f[0]}">${f[3].map((o) => `<option ${String(row[f[0]]) === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`
        : `<input name="${f[0]}" type="${f[2] === 'number' ? 'number' : 'text'}" value="${esc(row[f[0]] ?? '')}" />`}</label>`).join('')
      + '<button class="btn btn-gold" type="submit">Save Changes</button>';
    $('editRowForm').onsubmit = async (e) => {
      e.preventDefault();
      const r2 = Object.fromEntries(new FormData($('editRowForm')).entries());
      r2.id = Number(r2.id);
      try {
        await adminApi('/api/admin/save', { method: 'POST', body: JSON.stringify({ table, row: r2 }) });
        await reloadContent();
        openAdminTab(id);
      } catch (err) { alert(err.message); }
    };
    box.scrollIntoView({ behavior: 'smooth' });
  }));
  pane.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Delete this record?')) return;
    const table = b.getAttribute('data-deltable') || pane.querySelector('form[data-addform]')?.getAttribute('data-addform') || 'tournaments';
    try {
      await adminApi('/api/admin/delete', { method: 'POST', body: JSON.stringify({ table, id: Number(b.getAttribute('data-del')) }) });
      await reloadContent();
      openAdminTab(id);
    } catch (err) { alert(err.message); }
  }));
  pane.querySelectorAll('[data-enroll]').forEach((b) => b.addEventListener('click', async () => {
    try {
      const r = await adminApi('/api/admin/enroll', { method: 'POST', body: JSON.stringify({ admission_id: Number(b.getAttribute('data-enroll')) }) });
      alert('Enrolled as student. Login code: ' + r.login_code + ' — share this code with the student.');
      openAdminTab(id);
    } catch (err) { alert(err.message); }
  }));
  pane.querySelectorAll('[data-remind]').forEach((b) => b.addEventListener('click', () => {
    window.open(waLink('Namaste! This is a reminder from Pankaj Jyoti Sports Academy — your monthly fee is pending. Please pay soon.'), '_blank');
  }));
  pane.querySelectorAll('[data-regok]').forEach((b) => b.addEventListener('click', async () => {
    await adminApi('/api/admin/save', { method: 'POST', body: JSON.stringify({ table: 'tournament_registrations', row: { id: Number(b.getAttribute('data-regok')), status: 'Approved' } }) });
    openAdminTab(id);
  }));
  pane.querySelectorAll('[data-regno]').forEach((b) => b.addEventListener('click', async () => {
    await adminApi('/api/admin/save', { method: 'POST', body: JSON.stringify({ table: 'tournament_registrations', row: { id: Number(b.getAttribute('data-regno')), status: 'Rejected' } }) });
    openAdminTab(id);
  }));
  pane.querySelectorAll('[data-evdel]').forEach((b) => b.addEventListener('click', async () => {
    await adminApi('/api/admin/delete', { method: 'POST', body: JSON.stringify({ table: 'events', id: Number(b.getAttribute('data-evdel')) }) });
    await reloadContent();
    openAdminTab(id);
  }));

  const editForm = $('editForm');
  if (editForm) editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = Object.fromEntries(new FormData(editForm).entries());
    try {
      await adminApi('/api/admin/content', { method: 'POST', body: JSON.stringify({ content }) });
      await reloadContent();
      $('editOk').hidden = false;
    } catch (err) { alert(err.message); }
  });

  const galForm = $('galForm');
  if (galForm) {
    galForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = $('galFile').files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          await adminApi('/api/admin/gallery', { method: 'POST', body: JSON.stringify({ caption: $('galCap').value || 'Training Photo', image_data: reader.result }) });
          await reloadContent();
          $('galOk').hidden = false;
          openAdminTab('gallery');
        } catch (err) { alert(err.message); }
      };
      reader.readAsDataURL(file);
    });
    adminApi('/api/admin/list?table=gallery_photos').then((d) => {
      $('galAdminList').innerHTML = (d.rows || []).map((g) => `<p>🖼️ ${esc(g.caption)} <button type="button" class="danger" data-galdel="${g.id}">Delete</button></p>`).join('');
      $('galAdminList').querySelectorAll('[data-galdel]').forEach((b) => b.addEventListener('click', async () => {
        await adminApi('/api/admin/delete', { method: 'POST', body: JSON.stringify({ table: 'gallery_photos', id: Number(b.getAttribute('data-galdel')) }) });
        await reloadContent();
        openAdminTab('gallery');
      }));
    }).catch(() => {});
  }

  const pwForm = $('pwForm');
  if (pwForm) pwForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(pwForm).entries());
    try {
      await adminApi('/api/admin/change-password', { method: 'POST', body: JSON.stringify({ current: fd.current, next: fd.next }) });
      $('pwOk').hidden = false;
    } catch (err) { alert(err.message); }
  });

  const payForm = $('payForm');
  if (payForm) payForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(payForm).entries());
    try {
      await adminApi('/api/admin/payment', { method: 'POST', body: JSON.stringify({ student_id: Number(fd.student_id), amount: Number(fd.amount), method: fd.method, note: fd.note || '', mark_paid: !!fd.mark_paid }) });
      $('payOk').hidden = false;
      openAdminTab('payments');
    } catch (err) { alert(err.message); }
  });

  const evForm = $('evForm');
  if (evForm) evForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(evForm).entries());
    try {
      await adminApi('/api/admin/save', { method: 'POST', body: JSON.stringify({ table: 'events', row: fd }) });
      await reloadContent();
      openAdminTab('tournaments');
    } catch (err) { alert(err.message); }
  });
}

async function reloadContent() {
  // Admin runs on the backend only: refresh the public content cache, then
  // re-open the current tab so the admin sees fresh data.
  try {
    const r = await api('/api/content');
    if (r.ok) DATA = r;
  } catch (e) { /* keep current data */ }
  const on = document.querySelector('#adminTabs button.on');
  if (on) openAdminTab(on.getAttribute('data-tab'));
}


/* --------------------------------- init ---------------------------------- */
(async function init() {
  try {
    const r = await api('/api/content');
    if (r.ok) DATA = r;
  } catch (e) { /* admin still works without content */ }
  const name = DATA.content.academy_name || 'Pankaj Jyoti Sports Academy';
  document.title = name + ' — Admin Panel';
  const brand = document.getElementById('adminBrand');
  if (brand) brand.textContent = name;
  if (adminToken && idleStale()) {
    idleExpire();
  } else if (adminToken) {
    try { await adminApi('/api/admin/dashboard'); showAdmin(); } catch (e) { logoutAdmin(); }
  }
})();
