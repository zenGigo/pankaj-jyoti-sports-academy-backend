// PANKAJ JYOTI SPORTS ACADEMY — API (Cloudflare Worker + D1)
// Entry point: src/index.js — handles every /api/* call, serves the Admin
// Panel UI from ./public, and redirects / to /admin.
// No password is stored in this file. The admin password comes only from the
// Cloudflare secret ADMIN_PASSWORD (wrangler pages secret put ADMIN_PASSWORD).
// Changing the password stores only its SHA-256 hash in D1 site_content.

const TABLES = {
  programs: ['name', 'tag', 'description', 'is_main', 'sort_order'],
  classes: ['batch', 'days', 'time', 'covers', 'sort_order'],
  fee_plans: ['name', 'price', 'badge', 'features', 'sort_order'],
  coaches: ['name', 'role', 'bio', 'photo_url', 'sort_order'],
  tournaments: ['name', 'category', 'description', 'event_date', 'status', 'sort_order'],
  events: ['title', 'event_date', 'description', 'sort_order'],
  products: ['name', 'category', 'description', 'price', 'photo_url', 'sort_order'],
  gallery_photos: ['caption', 'image_url'],
  students: ['name', 'age', 'phone', 'whatsapp', 'program', 'batch', 'fee_plan', 'belt', 'fee_status', 'attendance', 'certificate_ready', 'login_code'],
  admissions: ['name', 'age', 'phone', 'batch', 'program', 'fee_plan', 'tournament_id', 'message', 'status'],
  payments: ['student_id', 'amount', 'method', 'note'],
  tournament_registrations: ['tournament_id', 'name', 'age', 'phone', 'status'],
  orders: ['product_id', 'product_name', 'buyer_name', 'buyer_phone', 'status'],
};

const LIST_TABLES = Object.keys(TABLES);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(key, text) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function b64urlEncode(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  return atob(str.replace(/-/g, '+').replace(/_/g, '/'));
}

// Admin token: <base64url(expiryMs)>.<hmac(secret, expiryMs)>, valid 12 hours.
async function makeToken(env) {
  const exp = String(Date.now() + 12 * 60 * 60 * 1000);
  const sig = await hmacHex(env.ADMIN_PASSWORD || '', exp);
  return `${b64urlEncode(exp)}.${sig}`;
}

async function checkToken(env, req) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || !env.ADMIN_PASSWORD) return false;
  const [expB64, sig] = token.split('.');
  if (!expB64 || !sig) return false;
  let exp;
  try { exp = b64urlDecode(expB64); } catch { return false; }
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expect = await hmacHex(env.ADMIN_PASSWORD, exp);
  return sig.length === expect.length &&
    [...sig].every((c, i) => c === expect[i]);
}

async function getStoredHash(env) {
  const row = await env.DB.prepare(
    "SELECT value FROM site_content WHERE key = 'admin_password_hash'"
  ).first();
  return row ? row.value : '';
}

async function verifyAdminPassword(env, password) {
  if (!password) return false;
  const stored = await getStoredHash(env);
  if (stored) return (await sha256Hex(password)) === stored;
  if (!env.ADMIN_PASSWORD) return false; // no secret configured -> login disabled
  return password === env.ADMIN_PASSWORD;
}

async function readJson(req) {
  try { return await req.json(); } catch { return {}; }
}

function need(body, fields) {
  return fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.replace(/^\/api\//, '').split('/').filter(Boolean);
  const method = request.method;

  if (!env.DB) return json({ ok: false, error: 'Database not connected (D1 binding DB missing).' }, 500);

  try {
    // ------------------------------------------------------------ public GET
    if (method === 'GET' && parts[0] === 'content' && parts.length === 1) {
      const contentRows = await env.DB.prepare('SELECT key, value FROM site_content').all();
      const content = {};
      for (const r of contentRows.results || []) content[r.key] = r.value;
      const out = { ok: true, content };
      for (const t of ['programs', 'classes', 'fee_plans', 'coaches', 'tournaments', 'events', 'products', 'gallery_photos']) {
        const order = t === 'gallery_photos' ? 'id ASC' : 'sort_order ASC, id ASC';
        const rows = await env.DB.prepare(`SELECT * FROM ${t} ORDER BY ${order}`).all();
        out[t] = rows.results || [];
      }
      return json(out);
    }

    // ----------------------------------------------------------- public POST
    if (method === 'POST' && parts[0] === 'admissions' && parts.length === 1) {
      const b = await readJson(request);
      const missing = need(b, ['name', 'phone']);
      if (missing.length) return json({ ok: false, error: 'Missing: ' + missing.join(', ') }, 400);
      const r = await env.DB.prepare(
        'INSERT INTO admissions (name, age, phone, batch, program, fee_plan, tournament_id, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(b.name, b.age || null, b.phone, b.batch || '', b.program || '', b.fee_plan || '', b.tournament_id || null, b.message || '').run();
      return json({ ok: true, id: r.meta.last_row_id });
    }

    if (method === 'POST' && parts[0] === 'tournament-registrations' && parts.length === 1) {
      const b = await readJson(request);
      const missing = need(b, ['tournament_id', 'name', 'phone']);
      if (missing.length) return json({ ok: false, error: 'Missing: ' + missing.join(', ') }, 400);
      const t = await env.DB.prepare('SELECT id FROM tournaments WHERE id = ?').bind(b.tournament_id).first();
      if (!t) return json({ ok: false, error: 'Tournament not found.' }, 404);
      const r = await env.DB.prepare(
        'INSERT INTO tournament_registrations (tournament_id, name, age, phone) VALUES (?, ?, ?, ?)'
      ).bind(b.tournament_id, b.name, b.age || null, b.phone).run();
      return json({ ok: true, id: r.meta.last_row_id });
    }

    if (method === 'POST' && parts[0] === 'orders' && parts.length === 1) {
      const b = await readJson(request);
      const missing = need(b, ['product_name']);
      if (missing.length) return json({ ok: false, error: 'Missing: ' + missing.join(', ') }, 400);
      const r = await env.DB.prepare(
        'INSERT INTO orders (product_id, product_name, buyer_name, buyer_phone) VALUES (?, ?, ?, ?)'
      ).bind(b.product_id || null, b.product_name, b.buyer_name || '', b.buyer_phone || '').run();
      return json({ ok: true, id: r.meta.last_row_id });
    }

    if (method === 'POST' && parts[0] === 'student-login' && parts.length === 1) {
      const b = await readJson(request);
      const missing = need(b, ['phone', 'code']);
      if (missing.length) return json({ ok: false, error: 'Phone and login code are required.' }, 400);
      const s = await env.DB.prepare(
        'SELECT * FROM students WHERE phone = ? AND login_code = ?'
      ).bind(String(b.phone).replace(/\D/g, '').slice(-10), String(b.code).trim().toUpperCase()).first();
      if (!s) {
        // also try matching on the full stored phone string
        const s2 = await env.DB.prepare(
          'SELECT * FROM students WHERE phone = ? AND login_code = ?'
        ).bind(b.phone, String(b.code).trim().toUpperCase()).first();
        if (!s2) return json({ ok: false, error: 'Student not found. Check the WhatsApp number and login code from the Admin Panel.' }, 404);
        return json({ ok: true, student: s2 });
      }
      return json({ ok: true, student: s });
    }

    // ----------------------------------------------------------- admin login
    if (method === 'POST' && parts[0] === 'admin' && parts[1] === 'login') {
      const b = await readJson(request);
      if (!env.ADMIN_PASSWORD && !(await getStoredHash(env))) {
        return json({ ok: false, error: 'Admin password is not configured yet. Set the ADMIN_PASSWORD secret in Cloudflare (see README) and try again.' }, 503);
      }
      if (!(await verifyAdminPassword(env, b.password || ''))) {
        return json({ ok: false, error: 'Wrong password. Please try again.' }, 401);
      }
      return json({ ok: true, token: await makeToken(env) });
    }

    // ------------------------------------------------- everything below: admin
    if (parts[0] === 'admin') {
      if (!(await checkToken(env, request))) {
        return json({ ok: false, error: 'Admin login required.' }, 401);
      }

      if (method === 'POST' && parts[1] === 'change-password') {
        const b = await readJson(request);
        if (!b.current || !b.next || String(b.next).length < 6) {
          return json({ ok: false, error: 'New password must be at least 6 characters.' }, 400);
        }
        if (!(await verifyAdminPassword(env, b.current))) {
          return json({ ok: false, error: 'Current password is wrong.' }, 401);
        }
        await env.DB.prepare(
          "INSERT INTO site_content (key, value) VALUES ('admin_password_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
        ).bind(await sha256Hex(b.next)).run();
        return json({ ok: true });
      }

      if (method === 'GET' && parts[1] === 'dashboard') {
        const q = async (sql) => (await env.DB.prepare(sql).first()) || {};
        const students = await q('SELECT COUNT(*) AS n FROM students');
        const newAdm = await q("SELECT COUNT(*) AS n FROM admissions WHERE date(created_at) = date('now')");
        const fees = await q("SELECT COALESCE(SUM(amount),0) AS n FROM payments WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m','now')");
        const tour = await q("SELECT COUNT(*) AS n FROM tournaments WHERE status = 'Open'");
        const enq = await q("SELECT COUNT(*) AS n FROM admissions WHERE status = 'New'");
        const pendReg = await q("SELECT COUNT(*) AS n FROM tournament_registrations WHERE status = 'Pending'");
        const orders = await q("SELECT COUNT(*) AS n FROM orders WHERE status = 'New'");
        const photos = await q('SELECT COUNT(*) AS n FROM gallery_photos');
        const admByMonth = await env.DB.prepare(
          "SELECT strftime('%Y-%m', created_at) AS m, COUNT(*) AS admissions FROM admissions GROUP BY m ORDER BY m DESC LIMIT 6"
        ).all();
        const feesByMonth = await env.DB.prepare(
          "SELECT strftime('%Y-%m', created_at) AS m, COALESCE(SUM(amount),0) AS fees FROM payments GROUP BY m"
        ).all();
        const feesMap = {};
        for (const r of feesByMonth.results || []) feesMap[r.m] = r.fees;
        const chart = (admByMonth.results || []).reverse().map((r) => ({ m: r.m, admissions: r.admissions, fees: feesMap[r.m] || 0 }));
        const recent = await env.DB.prepare(
          'SELECT p.*, s.name AS student_name FROM payments p LEFT JOIN students s ON s.id = p.student_id ORDER BY p.id DESC LIMIT 8'
        ).all();
        return json({
          ok: true,
          stats: {
            total_students: students.n || 0,
            new_admissions_today: newAdm.n || 0,
            fees_this_month: fees.n || 0,
            upcoming_tournaments: tour.n || 0,
            new_enquiries: enq.n || 0,
            pending_registrations: pendReg.n || 0,
            new_orders: orders.n || 0,
            gallery_photos: photos.n || 0,
          },
          chart,
          recent_payments: recent.results || [],
        });
      }

      if (method === 'GET' && parts[1] === 'list') {
        const table = url.searchParams.get('table');
        if (!LIST_TABLES.includes(table)) return json({ ok: false, error: 'Unknown table.' }, 400);
        const hasSortOrder = ['programs', 'classes', 'fee_plans', 'coaches', 'tournaments', 'events', 'products'].includes(table);
        const order = hasSortOrder ? 'sort_order ASC, id ASC' : 'id DESC';
        const rows = await env.DB.prepare(`SELECT * FROM ${table} ORDER BY ${order} LIMIT 500`).all();
        return json({ ok: true, rows: rows.results || [] });
      }

      if (method === 'POST' && parts[1] === 'save') {
        const b = await readJson(request);
        const table = b.table;
        if (!LIST_TABLES.includes(table)) return json({ ok: false, error: 'Unknown table.' }, 400);
        const cols = TABLES[table].filter((c) => b.row && b.row[c] !== undefined);
        if (!cols.length) return json({ ok: false, error: 'Nothing to save.' }, 400);
        if (b.row.id) {
          const set = cols.map((c) => `${c} = ?`).join(', ');
          await env.DB.prepare(`UPDATE ${table} SET ${set} WHERE id = ?`).bind(...cols.map((c) => b.row[c]), b.row.id).run();
          return json({ ok: true, id: b.row.id });
        }
        const r = await env.DB.prepare(
          `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`
        ).bind(...cols.map((c) => b.row[c])).run();
        const id = r.meta.last_row_id;
        // Students get a login code on first save: PJ + zero-padded id.
        if (table === 'students' && !b.row.login_code) {
          const code = 'PJ' + String(id).padStart(4, '0');
          await env.DB.prepare('UPDATE students SET login_code = ? WHERE id = ?').bind(code, id).run();
          return json({ ok: true, id, login_code: code });
        }
        return json({ ok: true, id });
      }

      if (method === 'POST' && parts[1] === 'delete') {
        const b = await readJson(request);
        if (!LIST_TABLES.includes(b.table) || !b.id) return json({ ok: false, error: 'Unknown table or id.' }, 400);
        await env.DB.prepare(`DELETE FROM ${b.table} WHERE id = ?`).bind(b.id).run();
        return json({ ok: true });
      }

      if (method === 'POST' && parts[1] === 'content') {
        const b = await readJson(request);
        if (!b.content || typeof b.content !== 'object') return json({ ok: false, error: 'No content sent.' }, 400);
        const allowed = ['academy_name', 'tagline_en', 'tagline_hi', 'motto', 'hero_subtitle', 'about_text', 'mission_text', 'phone', 'whatsapp', 'email', 'address', 'city', 'hours', 'upi_id'];
        for (const [k, v] of Object.entries(b.content)) {
          if (!allowed.includes(k)) continue;
          await env.DB.prepare(
            'INSERT INTO site_content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
          ).bind(k, String(v ?? '')).run();
        }
        return json({ ok: true });
      }

      if (method === 'POST' && parts[1] === 'gallery') {
        const b = await readJson(request);
        if (!b.image_data || typeof b.image_data !== 'string' || !b.image_data.startsWith('data:image/')) {
          return json({ ok: false, error: 'Choose a photo first (JPG/PNG, under 1 MB).' }, 400);
        }
        if (b.image_data.length > 1400000) {
          return json({ ok: false, error: 'Photo is too large for the database. Use a photo under 1 MB.' }, 400);
        }
        const r = await env.DB.prepare(
          'INSERT INTO gallery_photos (caption, image_url) VALUES (?, ?)'
        ).bind(b.caption || 'Training Photo', b.image_data).run();
        return json({ ok: true, id: r.meta.last_row_id });
      }

      if (method === 'POST' && parts[1] === 'payment') {
        const b = await readJson(request);
        if (!b.student_id || !b.amount) return json({ ok: false, error: 'Student and amount are required.' }, 400);
        await env.DB.prepare(
          'INSERT INTO payments (student_id, amount, method, note) VALUES (?, ?, ?, ?)'
        ).bind(b.student_id, b.amount, b.method || 'UPI', b.note || '').run();
        if (b.mark_paid) {
          await env.DB.prepare("UPDATE students SET fee_status = 'Paid' WHERE id = ?").bind(b.student_id).run();
        }
        return json({ ok: true });
      }

      if (method === 'POST' && parts[1] === 'enroll') {
        const b = await readJson(request);
        if (!b.admission_id) return json({ ok: false, error: 'admission_id is required.' }, 400);
        const a = await env.DB.prepare('SELECT * FROM admissions WHERE id = ?').bind(b.admission_id).first();
        if (!a) return json({ ok: false, error: 'Admission not found.' }, 404);
        const r = await env.DB.prepare(
          "INSERT INTO students (name, age, phone, whatsapp, program, batch, fee_plan, belt, fee_status) VALUES (?, ?, ?, ?, ?, ?, ?, 'White', 'Pending')"
        ).bind(a.name, a.age, a.phone, a.phone, a.program, a.batch, a.fee_plan).run();
        const id = r.meta.last_row_id;
        const code = 'PJ' + String(id).padStart(4, '0');
        await env.DB.prepare('UPDATE students SET login_code = ? WHERE id = ?').bind(code, id).run();
        await env.DB.prepare("UPDATE admissions SET status = 'Enrolled' WHERE id = ?").bind(b.admission_id).run();
        return json({ ok: true, student_id: id, login_code: code });
      }

      return json({ ok: false, error: 'Unknown admin action.' }, 404);
    }

    return json({ ok: false, error: 'Unknown API route.' }, 404);
  } catch (err) {
    return json({ ok: false, error: err && err.message ? err.message : 'Server error.' }, 500);
  }
}

// ---------------------------------------------------------------------------
// Worker entrypoint: /api/* goes to the D1 API above, / goes to the admin
// panel, everything else is served from ./public (the admin UI) via ASSETS.
// ---------------------------------------------------------------------------
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // CORS: the frontend is a different origin (Cloudflare Pages), so the
    // backend must answer preflights and allow cross-origin API calls.
    // The allowed origin can be locked down with the FRONTEND_ORIGIN secret;
    // by default the request's own Origin is reflected.
    const origin = request.headers.get('origin') || '*';
    const cors = {
      'Access-Control-Allow-Origin': env.FRONTEND_ORIGIN || origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type, authorization',
      'Access-Control-Max-Age': '86400',
    };
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (url.pathname.startsWith('/api/')) {
      const res = await handleApi(request, env);
      const headers = new Headers(res.headers);
      for (const [k, v] of Object.entries(cors)) headers.set(k, v);
      return new Response(res.body, { status: res.status, headers });
    }
    if (url.pathname === '/') return Response.redirect(url.origin + '/admin', 302);
    return env.ASSETS.fetch(request);
  },
};
