const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');

const { db, DATA_DIR, SECRET, hashPassword, verifyPassword, randomCode } = require('./src/db');
const { defaultData, mergeDefaults, BANKS } = require('./src/defaults');
const { TEMPLATES, getTemplate } = require('./src/templates');
const { renderInvitation } = require('./src/render');
const { listMusic } = require('./src/music');

const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '2mb' }));

// ---------------------------------------------------------------- cookies & auth
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function sign(value) {
  const mac = crypto.createHmac('sha256', SECRET).update(value).digest('base64url');
  return `${value}.${mac}`;
}
function unsign(signed) {
  if (!signed) return null;
  const i = signed.lastIndexOf('.');
  if (i < 0) return null;
  const value = signed.slice(0, i);
  const expected = sign(value);
  const a = Buffer.from(expected), b = Buffer.from(signed);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const [, exp] = value.split('|');
  if (Number(exp) < Date.now()) return null;
  return value;
}
function setAuthCookie(res, name, subject, days = 30) {
  const exp = Date.now() + days * 864e5;
  const token = sign(`${subject}|${exp}`);
  res.setHeader('Set-Cookie', `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${days * 86400}`);
}
function clearCookie(res, name) {
  res.setHeader('Set-Cookie', `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}
function isAdmin(req) {
  const v = unsign(parseCookies(req).wa_admin);
  return !!v && v.startsWith('admin|');
}
function projectCookieName(id) { return `wp_${id}`; }
function canManage(req, project) {
  if (isAdmin(req)) return true;
  const v = unsign(parseCookies(req)[projectCookieName(project.id)]);
  // subject chứa id + 8 ký tự đầu hash mật khẩu → đổi mật khẩu sẽ huỷ phiên cũ
  return !!v && v.startsWith(`p${project.id}:${project.password_hash.slice(-8)}|`);
}

// Chống dò mật khẩu đơn giản (theo IP)
const attempts = new Map();
function tooMany(key) {
  const now = Date.now();
  const rec = attempts.get(key) || { n: 0, t: now };
  if (now - rec.t > 10 * 60e3) { rec.n = 0; rec.t = now; }
  rec.n++;
  attempts.set(key, rec);
  return rec.n > 20;
}

// ---------------------------------------------------------------- helpers
const getProjectBySlug = (slug) => db.prepare('SELECT * FROM projects WHERE slug = ?').get(String(slug || ''));
const getProjectById = (id) => db.prepare('SELECT * FROM projects WHERE id = ?').get(Number(id));
function projectData(p) {
  let saved = {};
  try { saved = JSON.parse(p.data || '{}'); } catch { /* ignore */ }
  return mergeDefaults(defaultData(), saved);
}
function slugify(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}
function clip(v, n = 500) { return String(v ?? '').trim().slice(0, n); }
const asyncWrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function guestRow(g) {
  return { ...g, event_ids: g.event_ids ? g.event_ids.split(',').filter(Boolean) : [] };
}

// ---------------------------------------------------------------- static
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets'), { maxAge: '7d' }));
app.use('/invite', express.static(path.join(__dirname, 'public', 'invite'), { maxAge: '1h' }));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d' }));
app.use('/static/admin', express.static(path.join(__dirname, 'public', 'admin')));
app.use('/static/manage', express.static(path.join(__dirname, 'public', 'manage')));

app.get('/', (req, res) => res.redirect('/admin'));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html')));
app.get('/manage/:slug', (req, res) => {
  if (!getProjectBySlug(req.params.slug)) return res.status(404).send(notFoundPage('Không tìm thấy dự án'));
  res.sendFile(path.join(__dirname, 'public', 'manage', 'index.html'));
});

// ---------------------------------------------------------------- super admin API
app.post('/api/admin/login', (req, res) => {
  if (tooMany('admin:' + req.ip)) return res.status(429).json({ error: 'Thử lại sau ít phút' });
  if (String(req.body.password || '') !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Sai mật khẩu' });
  setAuthCookie(res, 'wa_admin', 'admin', 7);
  res.json({ ok: true });
});
app.post('/api/admin/logout', (req, res) => { clearCookie(res, 'wa_admin'); res.json({ ok: true }); });
app.get('/api/admin/me', (req, res) => res.json({ admin: isAdmin(req) }));

function requireAdmin(req, res, next) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Chưa đăng nhập' });
  next();
}

app.get('/api/admin/projects', requireAdmin, (req, res) => {
  const rows = db.prepare(`
    SELECT p.id, p.slug, p.name, p.note, p.created_at, p.updated_at,
      (SELECT COUNT(*) FROM guests g WHERE g.project_id = p.id) AS guests,
      (SELECT COUNT(*) FROM responses r WHERE r.project_id = p.id) AS responses
    FROM projects p ORDER BY p.id DESC`).all();
  res.json(rows);
});

app.post('/api/admin/projects', requireAdmin, (req, res) => {
  const name = clip(req.body.name, 120);
  const password = String(req.body.password || '');
  let slug = slugify(req.body.slug || name);
  if (!name) return res.status(400).json({ error: 'Nhập tên dự án' });
  if (password.length < 4) return res.status(400).json({ error: 'Mật khẩu tối thiểu 4 ký tự' });
  if (!slug) slug = randomCode(6);
  if (getProjectBySlug(slug)) slug = `${slug}-${randomCode(4)}`;
  const data = defaultData({ groom: clip(req.body.groom, 60) || undefined, bride: clip(req.body.bride, 60) || undefined });
  const info = db.prepare('INSERT INTO projects(slug,name,password_hash,data,note) VALUES(?,?,?,?,?)')
    .run(slug, name, hashPassword(password), JSON.stringify(data), clip(req.body.note, 500));
  res.json({ id: Number(info.lastInsertRowid), slug });
});

app.put('/api/admin/projects/:id', requireAdmin, (req, res) => {
  const p = getProjectById(req.params.id);
  if (!p) return res.status(404).json({ error: 'Không tìm thấy' });
  const name = req.body.name !== undefined ? clip(req.body.name, 120) : p.name;
  let slug = req.body.slug !== undefined ? slugify(req.body.slug) : p.slug;
  if (!slug) return res.status(400).json({ error: 'Slug không hợp lệ' });
  const other = getProjectBySlug(slug);
  if (other && other.id !== p.id) return res.status(400).json({ error: 'Slug đã tồn tại' });
  let hash = p.password_hash;
  if (req.body.password) {
    if (String(req.body.password).length < 4) return res.status(400).json({ error: 'Mật khẩu tối thiểu 4 ký tự' });
    hash = hashPassword(req.body.password);
  }
  const note = req.body.note !== undefined ? clip(req.body.note, 500) : p.note;
  db.prepare("UPDATE projects SET name=?, slug=?, password_hash=?, note=?, updated_at=datetime('now') WHERE id=?")
    .run(name, slug, hash, note, p.id);
  res.json({ ok: true, slug });
});

app.post('/api/admin/projects/:id/duplicate', requireAdmin, (req, res) => {
  const p = getProjectById(req.params.id);
  if (!p) return res.status(404).json({ error: 'Không tìm thấy' });
  const slug = `${p.slug}-copy-${randomCode(3)}`;
  const info = db.prepare('INSERT INTO projects(slug,name,password_hash,data,note) VALUES(?,?,?,?,?)')
    .run(slug, p.name + ' (bản sao)', p.password_hash, p.data, p.note);
  res.json({ id: Number(info.lastInsertRowid), slug });
});

app.delete('/api/admin/projects/:id', requireAdmin, (req, res) => {
  const p = getProjectById(req.params.id);
  if (!p) return res.status(404).json({ error: 'Không tìm thấy' });
  db.prepare('DELETE FROM projects WHERE id = ?').run(p.id);
  fs.rmSync(path.join(UPLOAD_DIR, String(p.id)), { recursive: true, force: true });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- project manage API
const pm = express.Router({ mergeParams: true });

pm.use((req, res, next) => {
  const p = getProjectBySlug(req.params.slug);
  if (!p) return res.status(404).json({ error: 'Không tìm thấy dự án' });
  req.project = p;
  next();
});

pm.post('/login', (req, res) => {
  if (tooMany('p:' + req.ip)) return res.status(429).json({ error: 'Thử lại sau ít phút' });
  if (!verifyPassword(req.body.password || '', req.project.password_hash)) return res.status(401).json({ error: 'Sai mật khẩu' });
  setAuthCookie(res, projectCookieName(req.project.id), `p${req.project.id}:${req.project.password_hash.slice(-8)}`, 30);
  res.json({ ok: true });
});
pm.post('/logout', (req, res) => { clearCookie(res, projectCookieName(req.project.id)); res.json({ ok: true }); });

pm.use((req, res, next) => {
  if (!canManage(req, req.project)) return res.status(401).json({ error: 'Chưa đăng nhập', needLogin: true, name: req.project.name });
  next();
});

pm.get('/', (req, res) => {
  const p = req.project;
  res.json({
    id: p.id, slug: p.slug, name: p.name, data: projectData(p), updated_at: p.updated_at,
    templates: TEMPLATES.map(({ id, name, description, layout, swatch, falling }) => ({ id, name, description, layout, swatch, falling })),
    banks: BANKS, music: listMusic(), isAdmin: isAdmin(req),
  });
});

pm.put('/data', (req, res) => {
  const data = req.body && req.body.data;
  if (!data || typeof data !== 'object') return res.status(400).json({ error: 'Dữ liệu không hợp lệ' });
  const json = JSON.stringify(mergeDefaults(defaultData(), data));
  if (json.length > 1_500_000) return res.status(400).json({ error: 'Dữ liệu quá lớn' });
  db.prepare("UPDATE projects SET data=?, updated_at=datetime('now') WHERE id=?").run(json, req.project.id);
  res.json({ ok: true });
});

// Xem trước dữ liệu chưa lưu
pm.post('/preview', (req, res) => {
  const data = mergeDefaults(defaultData(), req.body.data || {});
  if (req.body.skipCover) data.sections.cover = false;
  const tpl = req.body.template || data.theme.generalTemplate;
  let guest = null;
  if (req.body.guestId) {
    const g = db.prepare('SELECT * FROM guests WHERE id=? AND project_id=?').get(Number(req.body.guestId), req.project.id);
    if (g) guest = guestRow(g);
  }
  res.type('html').send(renderInvitation({ project: req.project, data, templateId: guest?.template || tpl, guest, preview: true }));
});

pm.get('/stats', (req, res) => {
  const pid = req.project.id;
  const g = db.prepare(`SELECT COUNT(*) total, SUM(views>0) viewed FROM guests WHERE project_id=?`).get(pid);
  const r = db.prepare(`SELECT
      SUM(attending='yes') yes, SUM(attending='no') no, SUM(attending='maybe') maybe,
      SUM(CASE WHEN attending='yes' THEN people ELSE 0 END) people,
      SUM(message<>'') wishes, COUNT(*) total
    FROM responses WHERE project_id=?`).get(pid);
  res.json({ guests: g.total || 0, viewed: g.viewed || 0, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v || 0])) });
});

// --- khách mời
pm.get('/guests', (req, res) => {
  const rows = db.prepare(`
    SELECT g.*, r.attending, r.people, r.message, r.updated_at AS responded_at
    FROM guests g
    LEFT JOIN responses r ON r.id = (SELECT id FROM responses WHERE guest_id = g.id ORDER BY updated_at DESC LIMIT 1)
    WHERE g.project_id = ? ORDER BY g.id DESC`).all(req.project.id);
  res.json(rows.map(guestRow));
});

function guestFields(body) {
  return {
    title: clip(body.title, 40), name: clip(body.name, 120), side: clip(body.side, 20),
    group_name: clip(body.group_name, 60), phone: clip(body.phone, 30), greeting: clip(body.greeting, 1000),
    template: TEMPLATES.some((t) => t.id === body.template) ? body.template : '',
    event_ids: Array.isArray(body.event_ids) ? body.event_ids.map((x) => clip(x, 40)).join(',') : '',
    max_people: Math.max(0, Math.min(50, Number(body.max_people) || 0)), note: clip(body.note, 500),
  };
}
function uniqueGuestCode() {
  let code;
  do { code = randomCode(7); } while (db.prepare('SELECT 1 FROM guests WHERE code=?').get(code));
  return code;
}

pm.post('/guests', (req, res) => {
  const f = guestFields(req.body);
  if (!f.name) return res.status(400).json({ error: 'Nhập tên khách' });
  const code = uniqueGuestCode();
  const info = db.prepare(`INSERT INTO guests(project_id,code,title,name,side,group_name,phone,greeting,template,event_ids,max_people,note)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(req.project.id, code, f.title, f.name, f.side, f.group_name, f.phone, f.greeting, f.template, f.event_ids, f.max_people, f.note);
  res.json({ id: Number(info.lastInsertRowid), code });
});

// Nhập nhiều khách: mỗi dòng "Danh xưng | Tên | Nhóm | Bên | SĐT"
pm.post('/guests/import', (req, res) => {
  const lines = String(req.body.text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 2000);
  const defaults = guestFields(req.body.defaults || {});
  const stmt = db.prepare(`INSERT INTO guests(project_id,code,title,name,side,group_name,phone,greeting,template,event_ids,max_people,note)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`);
  let n = 0;
  db.exec('BEGIN');
  try {
    for (const line of lines) {
      const parts = line.split(/[|\t;]/).map((s) => s.trim());
      let title = '', name, group = defaults.group_name, side = defaults.side, phone = '';
      if (parts.length === 1) name = parts[0];
      else [title, name, group = group, side = side, phone = ''] = parts;
      if (!name) continue;
      stmt.run(req.project.id, uniqueGuestCode(), clip(title, 40), clip(name, 120), clip(side, 20), clip(group, 60), clip(phone, 30),
        defaults.greeting, defaults.template, defaults.event_ids, defaults.max_people, '');
      n++;
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  res.json({ ok: true, count: n });
});

pm.put('/guests/:id', (req, res) => {
  const g = db.prepare('SELECT * FROM guests WHERE id=? AND project_id=?').get(Number(req.params.id), req.project.id);
  if (!g) return res.status(404).json({ error: 'Không tìm thấy khách' });
  const f = guestFields({ ...guestRow(g), ...req.body });
  if (!f.name) return res.status(400).json({ error: 'Nhập tên khách' });
  db.prepare(`UPDATE guests SET title=?,name=?,side=?,group_name=?,phone=?,greeting=?,template=?,event_ids=?,max_people=?,note=? WHERE id=?`)
    .run(f.title, f.name, f.side, f.group_name, f.phone, f.greeting, f.template, f.event_ids, f.max_people, f.note, g.id);
  res.json({ ok: true });
});

pm.post('/guests/bulk', (req, res) => {
  const ids = (req.body.ids || []).map(Number).filter(Boolean);
  if (!ids.length) return res.json({ ok: true, count: 0 });
  const ph = ids.map(() => '?').join(',');
  if (req.body.action === 'delete') {
    db.prepare(`DELETE FROM guests WHERE project_id=? AND id IN (${ph})`).run(req.project.id, ...ids);
  } else if (req.body.action === 'template') {
    const t = TEMPLATES.some((x) => x.id === req.body.template) ? req.body.template : '';
    db.prepare(`UPDATE guests SET template=? WHERE project_id=? AND id IN (${ph})`).run(t, req.project.id, ...ids);
  }
  res.json({ ok: true, count: ids.length });
});

pm.delete('/guests/:id', (req, res) => {
  db.prepare('DELETE FROM guests WHERE id=? AND project_id=?').run(Number(req.params.id), req.project.id);
  res.json({ ok: true });
});

// --- phản hồi / lời chúc
pm.get('/responses', (req, res) => {
  const rows = db.prepare(`SELECT r.*, g.code AS guest_code, g.title AS guest_title, g.name AS guest_name
    FROM responses r LEFT JOIN guests g ON g.id = r.guest_id WHERE r.project_id=? ORDER BY r.updated_at DESC`).all(req.project.id);
  res.json(rows);
});
pm.put('/responses/:id', (req, res) => {
  db.prepare('UPDATE responses SET hidden=? WHERE id=? AND project_id=?').run(req.body.hidden ? 1 : 0, Number(req.params.id), req.project.id);
  res.json({ ok: true });
});
pm.delete('/responses/:id', (req, res) => {
  db.prepare('DELETE FROM responses WHERE id=? AND project_id=?').run(Number(req.params.id), req.project.id);
  res.json({ ok: true });
});
pm.get('/export.csv', (req, res) => {
  const rows = db.prepare(`SELECT g.title, g.name, g.group_name, g.side, g.phone, g.code, g.views,
      r.attending, r.people, r.message, r.updated_at
    FROM guests g LEFT JOIN responses r ON r.id = (SELECT id FROM responses WHERE guest_id=g.id ORDER BY updated_at DESC LIMIT 1)
    WHERE g.project_id=?
    UNION ALL
    SELECT '', r.name, 'Link chung', r.side, r.phone, '', '', r.attending, r.people, r.message, r.updated_at
    FROM responses r WHERE r.project_id=? AND r.guest_id IS NULL`).all(req.project.id, req.project.id);
  const base = `${req.protocol}://${req.get('host')}/i/${req.project.slug}/`;
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['Danh xưng', 'Tên', 'Nhóm', 'Bên', 'SĐT', 'Link thiệp', 'Lượt xem', 'Tham dự', 'Số người', 'Lời chúc', 'Thời gian'];
  const body = rows.map((r) => [r.title, r.name, r.group_name, r.side, r.phone, r.code ? base + r.code : '', r.views,
    { yes: 'Có', no: 'Không', maybe: 'Chưa chắc' }[r.attending] || '', r.people || '', r.message, r.updated_at].map(esc).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="khach-moi-${req.project.slug}.csv"`);
  res.send('﻿' + [head.map(esc).join(','), ...body].join('\n'));
});

// --- tải file (đuôi file lấy theo loại MIME, không tin tên file gốc; không nhận SVG/HTML)
const MIME_EXT = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif',
  'audio/mpeg': '.mp3', 'audio/mp3': '.mp3', 'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a', 'audio/m4a': '.m4a',
  'audio/aac': '.aac', 'audio/ogg': '.ogg', 'audio/wav': '.wav', 'audio/x-wav': '.wav',
};
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(UPLOAD_DIR, String(req.project.id));
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => cb(null, `${Date.now().toString(36)}-${randomCode(6)}${MIME_EXT[file.mimetype]}`),
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = Object.prototype.hasOwnProperty.call(MIME_EXT, file.mimetype);
    cb(ok ? null : new Error('Định dạng file không hỗ trợ'), ok);
  },
});
pm.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Không có file' });
  res.json({ url: `/uploads/${req.project.id}/${req.file.filename}` });
});

app.use('/api/p/:slug', pm);

// --- thư viện nhạc dùng chung (admin)
const LIB_DIR = path.join(UPLOAD_DIR, 'library');
app.get('/api/admin/music', requireAdmin, (req, res) => res.json(listMusic()));
app.post('/api/admin/music', requireAdmin, (req, res, next) => {
  req.project = { id: 'library' };
  upload.single('file')(req, res, (err) => {
    if (err) return next(err);
    if (req.file && !req.file.mimetype.startsWith('audio/')) {
      fs.rmSync(req.file.path, { force: true });
      return res.status(400).json({ error: 'Chỉ nhận file nhạc (mp3, m4a…)' });
    }
    const title = clip(req.body.title, 120) || (req.file && clip(path.parse(req.file.originalname).name, 120));
    let url = req.file ? `/uploads/library/${req.file.filename}` : String(req.body.url || '').trim();
    if (!req.file && !/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'Chọn file nhạc hoặc nhập link https://' });
    const info = db.prepare('INSERT INTO music(title,artist,url) VALUES(?,?,?)').run(title || 'Bài hát', clip(req.body.artist, 120), url.slice(0, 500));
    res.json({ id: Number(info.lastInsertRowid), url });
  });
});
app.put('/api/admin/music/:id', requireAdmin, (req, res) => {
  db.prepare('UPDATE music SET title=?, artist=? WHERE id=?').run(clip(req.body.title, 120) || 'Bài hát', clip(req.body.artist, 120), Number(req.params.id));
  res.json({ ok: true });
});
app.delete('/api/admin/music/:id', requireAdmin, (req, res) => {
  const m = db.prepare('SELECT * FROM music WHERE id=?').get(Number(req.params.id));
  if (!m) return res.status(404).json({ error: 'Không tìm thấy' });
  db.prepare('DELETE FROM music WHERE id=?').run(m.id);
  if (m.url.startsWith('/uploads/library/')) fs.rmSync(path.join(LIB_DIR, path.basename(m.url)), { force: true });
  res.json({ ok: true });
});


// ---------------------------------------------------------------- public API
app.post('/api/public/:slug/rsvp', (req, res) => {
  const p = getProjectBySlug(req.params.slug);
  if (!p) return res.status(404).json({ error: 'Không tìm thấy' });
  if (tooMany('rsvp:' + req.ip)) return res.status(429).json({ error: 'Bạn gửi quá nhanh, thử lại sau nhé' });
  const data = projectData(p);
  let guest = null;
  if (req.body.code) guest = db.prepare('SELECT * FROM guests WHERE code=? AND project_id=?').get(String(req.body.code), p.id);
  const name = clip(req.body.name, 120) || (guest ? `${guest.title} ${guest.name}`.trim() : '');
  if (!name) return res.status(400).json({ error: 'Vui lòng nhập tên' });
  const attending = ['yes', 'no', 'maybe'].includes(req.body.attending) ? req.body.attending : '';
  const maxP = guest && guest.max_people ? guest.max_people : Number(data.rsvp.maxPeople) || 10;
  const people = attending === 'yes' ? Math.max(1, Math.min(maxP, Number(req.body.people) || 1)) : 0;
  const message = clip(req.body.message, 1000);
  const phone = clip(req.body.phone, 30);
  const side = clip(req.body.side, 20) || (guest ? guest.side : '');
  if (!attending && !message) return res.status(400).json({ error: 'Hãy chọn tham dự hoặc viết lời chúc' });

  if (guest) {
    const existing = db.prepare('SELECT id FROM responses WHERE guest_id=? ORDER BY id DESC LIMIT 1').get(guest.id);
    if (existing) {
      db.prepare("UPDATE responses SET name=?, attending=?, people=?, message=?, phone=?, side=?, updated_at=datetime('now') WHERE id=?")
        .run(name, attending, people, message, phone, side, existing.id);
      return res.json({ ok: true, updated: true });
    }
  }
  db.prepare('INSERT INTO responses(project_id,guest_id,name,attending,people,message,phone,side) VALUES(?,?,?,?,?,?,?,?)')
    .run(p.id, guest ? guest.id : null, name, attending, people, message, phone, side);
  res.json({ ok: true });
});

app.get('/api/public/:slug/wishes', (req, res) => {
  const p = getProjectBySlug(req.params.slug);
  if (!p) return res.status(404).json({ error: 'Không tìm thấy' });
  const rows = db.prepare(`SELECT name, message, attending, updated_at FROM responses
    WHERE project_id=? AND hidden=0 AND message<>'' ORDER BY updated_at DESC LIMIT 300`).all(p.id);
  res.json(rows);
});

// ---------------------------------------------------------------- public pages
app.get('/w/:slug', (req, res) => {
  const p = getProjectBySlug(req.params.slug);
  if (!p) return res.status(404).send(notFoundPage('Không tìm thấy thiệp cưới'));
  const data = projectData(p);
  const tpl = getTemplate(req.query.t) ? req.query.t : data.theme.generalTemplate;
  res.type('html').send(renderInvitation({ project: p, data, templateId: tpl, guest: null, baseUrl: `${req.protocol}://${req.get("host")}`, pageUrl: `${req.protocol}://${req.get("host")}${req.originalUrl}` }));
});

app.get('/i/:slug/:code', (req, res) => {
  const p = getProjectBySlug(req.params.slug);
  if (!p) return res.status(404).send(notFoundPage('Không tìm thấy thiệp cưới'));
  const g = db.prepare('SELECT * FROM guests WHERE code=? AND project_id=?').get(req.params.code, p.id);
  if (!g) return res.redirect(`/w/${p.slug}`);
  if (!isAdmin(req) && !canManage(req, p)) {
    db.prepare(`UPDATE guests SET views=views+1, last_viewed_at=datetime('now'),
      first_viewed_at=COALESCE(first_viewed_at, datetime('now')) WHERE id=?`).run(g.id);
  }
  const data = projectData(p);
  const prev = db.prepare('SELECT attending, people, message, phone FROM responses WHERE guest_id=? ORDER BY updated_at DESC LIMIT 1').get(g.id);
  const tpl = getTemplate(req.query.t) ? req.query.t : (g.template || data.theme.generalTemplate);
  res.type('html').send(renderInvitation({ project: p, data, templateId: tpl, guest: guestRow(g), previous: prev, baseUrl: `${req.protocol}://${req.get("host")}`, pageUrl: `${req.protocol}://${req.get("host")}${req.originalUrl}` }));
});

function notFoundPage(msg) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${msg}</title>
  <body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#faf7f2;color:#5b4a3f">
  <div style="text-align:center"><div style="font-size:48px">💌</div><h2>${msg}</h2><p>Vui lòng kiểm tra lại đường link.</p></div></body>`;
}

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(err.status || 400).json({ error: err.message || 'Lỗi máy chủ' });
});

app.listen(PORT, () => {
  console.log(`\n💍  Thiệp cưới online đang chạy: http://localhost:${PORT}`);
  console.log(`    Trang admin: http://localhost:${PORT}/admin  (mật khẩu: ${process.env.ADMIN_PASSWORD ? '[ADMIN_PASSWORD]' : ADMIN_PASSWORD})\n`);
});
