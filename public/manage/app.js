/* Trang quản lý dự án thiệp cưới – dành cho cô dâu chú rể */
(() => {
'use strict';
const SLUG = decodeURIComponent(location.pathname.split('/')[2] || '');
const API = `/api/p/${encodeURIComponent(SLUG)}`;
const ORIGIN = location.origin;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);

function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'show' + (err ? ' err' : ''); clearTimeout(t._t); t._t = setTimeout(() => (t.className = ''), 2400); }
async function api(path, opts = {}) {
  const r = await fetch(API + path, { headers: { 'Content-Type': 'application/json' }, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Lỗi'), { status: r.status, data: j });
  return j;
}
function copy(text, msg = 'Đã sao chép') { navigator.clipboard.writeText(text).then(() => toast(msg), () => prompt('Sao chép:', text)); }
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setPath = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] ??= {}), o); t[last] = v; };

// ------------------------------------------------------------------ state
let P = null;            // thông tin dự án
let S = null;            // dữ liệu thiệp (đang sửa)
let dirty = false;
let tab = (location.hash || '#overview').slice(1);
let guests = [];
let previewTimer = null;

function setDirty(v = true) {
  dirty = v;
  document.body.classList.toggle('is-dirty', v);
  const b = $('#saveBtn'); if (b) b.disabled = !v;
  if (v) schedulePreview();
}
window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); save(); } });

async function save() {
  if (!dirty) return;
  try { await api('/data', { method: 'PUT', body: { data: S } }); setDirty(false); toast('Đã lưu thay đổi'); }
  catch (e) { toast(e.message, true); }
}

// ------------------------------------------------------------------ boot / login
async function boot() {
  try {
    const d = await api('');
    P = d; S = d.data; render();
  } catch (e) {
    if (e.status === 401) return login(e.data.name);
    $('#app').innerHTML = `<div class="login"><div class="card"><h2>Không tải được dự án</h2><p class="muted">${esc(e.message)}</p></div></div>`;
  }
}

function login(name) {
  $('#app').innerHTML = `<div class="login"><form class="card grid" id="lf">
    <h1>Thiệp Cưới</h1>
    <p class="muted" style="text-align:center;margin:-6px 0 4px">${esc(name || 'Quản lý thiệp cưới')}</p>
    <label class="f"><span>Mật khẩu dự án</span><input type="password" name="password" autofocus required autocomplete="current-password"></label>
    <div class="err-msg"></div><button class="btn primary" style="justify-content:center">Vào trang quản lý</button>
    <p class="small muted" style="text-align:center;margin:0">Mật khẩu do quản trị viên cung cấp.</p></form></div>`;
  $('#lf').onsubmit = async (e) => {
    e.preventDefault();
    try { await api('/login', { method: 'POST', body: { password: e.target.password.value } }); boot(); }
    catch (err) { $('.err-msg').textContent = err.message; }
  };
}

// ------------------------------------------------------------------ layout
const TABS = [
  ['overview', '🏠', 'Tổng quan'],
  ['info', '💑', 'Thông tin cưới'],
  ['events', '📍', 'Sự kiện'],
  ['media', '🖼', 'Ảnh & câu chuyện'],
  ['design', '🎨', 'Mẫu & giao diện'],
  ['texts', '✏️', 'Nội dung chữ'],
  ['gift', '🎁', 'Mừng cưới & RSVP'],
  ['guests', '👥', 'Khách mời'],
  ['responses', '💌', 'Lời chúc & phản hồi'],
];

function render() {
  $('#app').innerHTML = `<div class="shell">
    <nav class="side">
      <div class="brand"><b>Thiệp Cưới</b><span>${esc(P.name)}</span></div>
      ${TABS.map(([id, ic, label]) => `<button class="nav ${tab === id ? 'on' : ''}" data-tab="${id}"><i>${ic}</i>${label}</button>`).join('')}
      <div class="foot">
        <a class="btn" href="/w/${esc(P.slug)}" target="_blank">💌 Xem thiệp</a>
        <button class="btn ghost" id="logout">Đăng xuất</button>
      </div>
    </nav>
    <div class="main">
      <div class="topbar"><h1 id="tabTitle"></h1><span class="dirty-dot" title="Có thay đổi chưa lưu"></span><span class="spacer"></span>
        <a class="btn" href="/w/${esc(P.slug)}" target="_blank">Xem thiệp ↗</a>
        <button class="btn primary" id="saveBtn" disabled>Lưu thay đổi</button></div>
      <div class="content" id="content"></div>
    </div></div>`;
  $$('[data-tab]').forEach((b) => (b.onclick = () => go(b.dataset.tab)));
  $('#saveBtn').onclick = save;
  $('#logout').onclick = async () => { if (dirty && !confirm('Có thay đổi chưa lưu. Vẫn đăng xuất?')) return; await api('/logout', { method: 'POST' }); location.reload(); };
  setDirty(dirty);
  go(tab);
}

function go(t) {
  if (!TABS.some((x) => x[0] === t)) t = 'overview';
  tab = t; history.replaceState(null, '', '#' + t);
  $$('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  $('#tabTitle').textContent = TABS.find((x) => x[0] === t)[2];
  const c = $('#content');
  c.className = 'content' + (t === 'design' ? ' wide' : '');
  ({ overview, info, events, media, design, texts, gift, guestsTab, responses })[t === 'guests' ? 'guestsTab' : t](c);
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------------ form helpers
function field(path, label, opts = {}) {
  const v = getPath(S, path) ?? '';
  const type = opts.type || 'text';
  if (type === 'textarea') return `<label class="f ${opts.cls || ''}"><span>${label}</span><textarea data-k="${path}" rows="${opts.rows || 3}" placeholder="${esc(opts.ph || '')}">${esc(v)}</textarea>${opts.hint ? `<small class="hint">${opts.hint}</small>` : ''}</label>`;
  if (type === 'select') return `<label class="f ${opts.cls || ''}"><span>${label}</span><select data-k="${path}">${opts.options.map(([val, l]) => `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  if (type === 'checkbox') return `<label class="tg"><input type="checkbox" data-k="${path}" ${v ? 'checked' : ''}> ${label}</label>`;
  return `<label class="f ${opts.cls || ''}"><span>${label}</span><input type="${type}" data-k="${path}" value="${esc(v)}" placeholder="${esc(opts.ph || '')}">${opts.hint ? `<small class="hint">${opts.hint}</small>` : ''}</label>`;
}
function bind(root) {
  $$('[data-k]', root).forEach((el) => {
    const ev = el.type === 'checkbox' || el.tagName === 'SELECT' || el.type === 'color' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.type === 'number') v = el.value === '' ? '' : Number(el.value);
      setPath(S, el.dataset.k, v);
      setDirty();
      if (el.dataset.rerender) go(tab);
    });
  });
  $$('[data-img]', root).forEach(initImg);
}

function imgField(path, label, hint = '') {
  return `<div class="f"><span class="lbl">${label}</span><div class="imgf" data-img="${path}">
    <div class="thumb">＋</div>
    <div class="grid" style="gap:6px"><div class="row" style="gap:6px"><button type="button" class="btn sm up">Tải ảnh lên</button><button type="button" class="btn sm ghost danger rm">Xoá</button></div>
    <input class="url" placeholder="hoặc dán link ảnh https://…" style="font-size:12.5px">${hint ? `<small class="hint">${hint}</small>` : ''}</div></div></div>`;
}
function initImg(box) {
  const path = box.dataset.img;
  const thumb = $('.thumb', box), url = $('.url', box);
  const paint = () => {
    const v = getPath(S, path) || '';
    url.value = v;
    thumb.style.backgroundImage = v ? `url("${v.replace(/"/g, '%22')}")` : '';
    thumb.classList.toggle('has', !!v);
  };
  paint();
  url.addEventListener('change', () => { setPath(S, path, url.value.trim()); paint(); setDirty(); });
  $('.rm', box).onclick = () => { setPath(S, path, ''); paint(); setDirty(); };
  $('.up', box).onclick = () => pickFiles('image/*', false, async ([f]) => {
    const u = await uploadImage(f); setPath(S, path, u); paint(); setDirty();
  });
}

function pickFiles(accept, multiple, cb) {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = accept; i.multiple = multiple;
  i.onchange = async () => { if (i.files.length) { try { await cb([...i.files]); } catch (e) { toast(e.message, true); } } };
  i.click();
}
// Thu nhỏ ảnh trên trình duyệt trước khi tải lên (tối đa 1920px)
async function resizeImage(file, max = 1920) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  if (scale === 1 && file.size < 900e3) return file;
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const keepPng = file.type === 'image/png' && file.size < 400e3;
  const blob = await new Promise((r) => c.toBlob(r, keepPng ? 'image/png' : 'image/jpeg', 0.85));
  return new File([blob], file.name.replace(/\.\w+$/, keepPng ? '.png' : '.jpg'), { type: blob.type });
}
async function uploadFile(file) {
  const fd = new FormData(); fd.append('file', file);
  toast('Đang tải lên…');
  const r = await fetch(API + '/upload', { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Tải lên thất bại');
  toast('Đã tải lên');
  return j.url;
}
const uploadImage = async (f) => uploadFile(await resizeImage(f));

function card(title, body, extra = '') {
  return `<div class="card section"><div class="card-h"><h3>${title}</h3>${extra}</div><div class="card-b">${body}</div></div>`;
}

// ------------------------------------------------------------------ TAB: tổng quan
async function overview(c) {
  const link = `${ORIGIN}/w/${P.slug}`;
  c.innerHTML = `<div class="stats" id="stats">${'<div class="card stat"><b>…</b><span>&nbsp;</span></div>'.repeat(5)}</div><br>
    ${card('Link mời chung', `
      <p class="hint" style="margin-bottom:10px">Gửi link này lên mạng xã hội, nhóm chat… Ai mở cũng xem được và tự nhập tên khi xác nhận tham dự.</p>
      <div class="linkbox"><input readonly value="${esc(link)}" id="glink"><button class="btn" id="cpG">Sao chép</button><a class="btn" target="_blank" href="${esc(link)}">Mở</a></div>
      <div class="grid g2" style="margin-top:14px">
        <label class="f"><span>Mẫu thiệp cho link chung</span><select id="gtpl">${P.templates.map((t) => `<option value="${t.id}" ${S.theme.generalTemplate === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
        <div class="f"><span class="lbl">Link chung theo một mẫu khác (không đổi mẫu mặc định)</span>
          <div class="linkbox"><select id="altTpl">${P.templates.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select><button class="btn" id="cpAlt">Sao chép</button></div></div>
      </div>`)}
    ${card('Bắt đầu thế nào?', `<ol style="margin:0;padding-left:20px;line-height:2">
      <li>Điền <a href="#info" data-go="info">thông tin cô dâu chú rể</a> và <a href="#events" data-go="events">các sự kiện cưới</a>.</li>
      <li>Thêm <a href="#media" data-go="media">ảnh, album, câu chuyện tình yêu</a>.</li>
      <li>Chọn <a href="#design" data-go="design">mẫu thiệp</a> và xem trước trên điện thoại / máy tính.</li>
      <li>Bật/tắt <a href="#gift" data-go="gift">hộp mừng cưới (QR)</a> và form xác nhận tham dự.</li>
      <li>Tạo <a href="#guests" data-go="guests">thiệp riêng cho từng khách</a> – mỗi khách 1 link, có thể chọn mẫu riêng.</li>
      <li>Theo dõi <a href="#responses" data-go="responses">lời chúc & số người tham dự</a>.</li></ol>
      <p class="hint" style="margin-top:8px">Nhớ bấm <b>Lưu thay đổi</b> (hoặc Ctrl/⌘ + S) sau khi chỉnh sửa.</p>`)}`;
  $('#cpG').onclick = () => copy(link);
  $('#cpAlt').onclick = () => copy(`${link}?t=${$('#altTpl').value}`);
  $('#gtpl').onchange = (e) => { S.theme.generalTemplate = e.target.value; setDirty(); };
  $$('[data-go]', c).forEach((a) => (a.onclick = (e) => { e.preventDefault(); go(a.dataset.go); }));
  try {
    const s = await api('/stats');
    $('#stats').innerHTML = [
      [s.guests, 'Khách mời riêng'], [`${s.viewed}/${s.guests}`, 'Khách đã mở thiệp'],
      [s.yes, 'Phản hồi sẽ tham dự'], [s.people, 'Tổng số người tham dự'], [s.wishes, 'Lời chúc'],
    ].map(([b, l]) => `<div class="card stat"><b>${b}</b><span>${l}</span></div>`).join('');
  } catch (e) { /* bỏ qua */ }
}

// ------------------------------------------------------------------ TAB: thông tin
function info(c) {
  const person = (k, label) => card(label, `<div class="grid g2">
      ${field(`${k}.name`, 'Tên hiển thị (ngắn)', { ph: k === 'groom' ? 'Minh Anh' : 'Thu Trang' })}
      ${field(`${k}.fullName`, 'Họ và tên đầy đủ')}
      ${field(`${k}.father`, 'Tên bố', { ph: 'Nguyễn Văn A' })}
      ${field(`${k}.mother`, 'Tên mẹ', { ph: 'Trần Thị B' })}
      ${field(`${k}.address`, 'Địa chỉ gia đình', { cls: 'span2' })}
      ${field(`${k}.bio`, 'Giới thiệu ngắn', { type: 'textarea', rows: 2 })}
      ${imgField(`${k}.photo`, 'Ảnh chân dung')}
    </div>`);
  c.innerHTML = `
    ${card('Ngày cưới', `<div class="grid g2">
      ${field('weddingDate', 'Ngày giờ cưới chính (dùng cho đếm ngược, lịch)', { type: 'datetime-local' })}
      ${field('lunarDate', 'Ngày âm lịch (tuỳ chọn)', { ph: '(Tức ngày 11 tháng 11 năm Bính Ngọ)' })}
    </div>`)}
    ${person('groom', '🤵 Chú rể / Nhà trai')}
    ${person('bride', '👰 Cô dâu / Nhà gái')}
    ${card('Ảnh bìa', `<div class="grid g2">
      ${imgField('heroImage', 'Ảnh chính (hero)', 'Ảnh dọc đẹp nhất của hai bạn. Dùng cho đầu thiệp & nền máy tính.')}
      ${imgField('coverImage', 'Ảnh nền màn hình mở thiệp', 'Để trống sẽ dùng ảnh chính.')}
    </div>`)}
    ${card('Nhạc nền', musicPicker(), field('music.enabled', 'Bật nhạc nền', { type: 'checkbox' }))}
    ${card('Chia sẻ (ảnh & tiêu đề khi gửi link qua Zalo / Facebook)', `<div class="grid g2">
      ${field('meta.title', 'Tiêu đề', { ph: `Thiệp cưới ${S.groom.name} & ${S.bride.name}` })}
      ${field('meta.description', 'Mô tả')}
      ${imgField('meta.image', 'Ảnh chia sẻ', 'Để trống sẽ dùng ảnh chính.')}
    </div>`)}`;
  bind(c);
  bindMusicPicker(c);
}

// Chọn nhạc: từ thư viện có sẵn, tải file lên, hoặc dán link
function musicPicker() {
  const cur = S.music.url || '';
  const inLib = P.music.find((m) => m.url === cur);
  const row = (m) => `<label class="mrow ${m.url === cur ? 'on' : ''}">
      <input type="radio" name="mpick" value="${esc(m.url)}" ${m.url === cur ? 'checked' : ''}>
      <button type="button" class="mplay" data-play="${esc(m.url)}" aria-label="Nghe thử">▶</button>
      <span class="mt"><b>${esc(m.title)}</b><small>${esc(m.artist || '')}</small></span></label>`;
  return `<p class="hint" style="margin-bottom:10px">Nhạc phát khi khách bấm mở thiệp. Chọn một bài có sẵn, hoặc dùng nhạc riêng của bạn.</p>
    <div class="mlist">${P.music.map(row).join('')}
      <label class="mrow ${cur && !inLib ? 'on' : ''}"><input type="radio" name="mpick" value="__custom" ${cur && !inLib ? 'checked' : ''}>
        <span class="mplay" style="visibility:hidden">▶</span><span class="mt"><b>Nhạc riêng</b><small>${cur && !inLib ? esc(cur.split('/').pop()) : 'Tải file lên hoặc dán link'}</small></span></label>
      <label class="mrow ${!cur ? 'on' : ''}"><input type="radio" name="mpick" value="" ${!cur ? 'checked' : ''}>
        <span class="mplay" style="visibility:hidden">▶</span><span class="mt"><b>Không dùng nhạc</b><small>&nbsp;</small></span></label></div>
    <div class="row" style="margin-top:12px;flex-wrap:nowrap"><button type="button" class="btn" id="upMusic">Tải nhạc riêng lên</button>
      <input id="musicUrl" placeholder="hoặc dán link nhạc mp3 / m4a https://…" value="${cur && !inLib ? esc(cur) : ''}"></div>
    <audio id="mPreview" preload="none"></audio>`;
}
function bindMusicPicker(c) {
  const audio = $('#mPreview', c);
  const setUrl = (u) => { S.music.url = u; setDirty(); go(tab); };
  $$('input[name="mpick"]', c).forEach((r) => (r.onchange = () => {
    if (r.value === '__custom') { const u = $('#musicUrl', c).value.trim(); if (u) setUrl(u); else $('#musicUrl', c).focus(); return; }
    setUrl(r.value);
  }));
  $$('[data-play]', c).forEach((b) => (b.onclick = (e) => {
    e.preventDefault();
    const playing = b.classList.contains('playing');
    $$('[data-play]', c).forEach((x) => { x.classList.remove('playing'); x.textContent = '▶'; });
    if (playing) { audio.pause(); return; }
    audio.src = b.dataset.play; audio.play().catch(() => toast('Không phát được file này', true));
    b.classList.add('playing'); b.textContent = '❚❚';
  }));
  audio.onended = () => $$('[data-play]', c).forEach((x) => { x.classList.remove('playing'); x.textContent = '▶'; });
  $('#upMusic', c).onclick = () => pickFiles('audio/*', false, async ([f]) => setUrl(await uploadFile(f)));
  $('#musicUrl', c).onchange = (e) => { const u = e.target.value.trim(); if (/^https?:\/\//i.test(u) || u.startsWith('/')) setUrl(u); else if (u) toast('Link phải bắt đầu bằng https://', true); };
}

// ------------------------------------------------------------------ TAB: sự kiện
function events(c) {
  const list = S.events;
  c.innerHTML = card('Các sự kiện cưới', `
    <p class="hint" style="margin-bottom:12px">VD: Lễ ăn hỏi, Lễ vu quy (nhà gái), Lễ thành hôn (nhà trai), Tiệc cưới… Khi tạo thiệp riêng có thể chọn khách được mời dự sự kiện nào.</p>
    <div id="evList">${list.map((ev, i) => `<div class="item">
      <div class="item-h"><b>${esc(ev.title || 'Sự kiện ' + (i + 1))}</b>
        <button class="btn sm ghost" data-up="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="btn sm ghost" data-down="${i}" ${i === list.length - 1 ? 'disabled' : ''}>↓</button>
        <button class="btn sm ghost danger" data-del="${i}">Xoá</button></div>
      <div class="grid g3">
        ${field(`events.${i}.title`, 'Tên sự kiện', { ph: 'Lễ Thành Hôn' })}
        ${field(`events.${i}.side`, 'Bên tổ chức', { ph: 'Nhà trai' })}
        ${field(`events.${i}.date`, 'Ngày', { type: 'date' })}
        ${field(`events.${i}.time`, 'Giờ', { type: 'time' })}
        ${field(`events.${i}.lunar`, 'Âm lịch', { ph: 'Tức ngày 11/11 năm Bính Ngọ' })}
        ${field(`events.${i}.venue`, 'Địa điểm', { ph: 'Trung tâm tiệc cưới…' })}
      </div><div class="grid g2" style="margin-top:14px">
        ${field(`events.${i}.address`, 'Địa chỉ', { type: 'textarea', rows: 2 })}
        ${field(`events.${i}.schedule`, 'Lịch trình (mỗi dòng: giờ - nội dung)', { type: 'textarea', rows: 2, ph: '10:30 - Đón khách\n11:00 - Làm lễ' })}
        ${field(`events.${i}.mapUrl`, 'Link Google Maps (tuỳ chọn)', { ph: 'https://maps.app.goo.gl/…', hint: 'Để trống sẽ tự tìm theo địa chỉ.' })}
        ${field(`events.${i}.note`, 'Ghi chú', { ph: 'Rất hân hạnh được đón tiếp' })}
        ${imgField(`events.${i}.image`, 'Ảnh địa điểm (tuỳ chọn)')}
        <div>${field(`events.${i}.showMap`, 'Hiện bản đồ nhúng trong thiệp', { type: 'checkbox' })}</div>
      </div></div>`).join('') || '<p class="muted">Chưa có sự kiện nào.</p>'}</div>
    <button class="btn" id="addEv" style="margin-top:12px">+ Thêm sự kiện</button>`);
  bind(c);
  $('#addEv').onclick = () => { list.push({ id: uid(), title: '', side: '', date: '', time: '', lunar: '', venue: '', address: '', mapUrl: '', note: '', schedule: '', showMap: false, image: '' }); setDirty(); go('events'); };
  $$('[data-del]', c).forEach((b) => (b.onclick = () => { if (confirm('Xoá sự kiện này?')) { list.splice(+b.dataset.del, 1); setDirty(); go('events'); } }));
  $$('[data-up]', c).forEach((b) => (b.onclick = () => { const i = +b.dataset.up; [list[i - 1], list[i]] = [list[i], list[i - 1]]; setDirty(); go('events'); }));
  $$('[data-down]', c).forEach((b) => (b.onclick = () => { const i = +b.dataset.down; [list[i + 1], list[i]] = [list[i], list[i + 1]]; setDirty(); go('events'); }));
}

// ------------------------------------------------------------------ TAB: ảnh & câu chuyện
function media(c) {
  c.innerHTML = `
    ${card('Album ảnh', `<p class="hint" style="margin-bottom:10px">Chọn nhiều ảnh cùng lúc. Ảnh được tự thu nhỏ để thiệp tải nhanh.</p>
      <div class="album" id="album">${S.album.map((u, i) => `<div class="ph" style="background-image:url('${esc(u)}')">
        <button data-rm="${i}" title="Xoá">×</button><div class="mv"><button data-l="${i}">‹</button><button data-r="${i}">›</button></div></div>`).join('')}
        <div class="add" id="addPh">＋ Thêm ảnh</div></div>
      <div class="row" style="margin-top:10px"><input id="phUrl" placeholder="hoặc dán link ảnh rồi Enter"></div>`)}
    ${card('Câu chuyện tình yêu', `<div id="story">${S.story.map((s, i) => `<div class="item">
      <div class="item-h"><b>${esc(s.title || 'Cột mốc ' + (i + 1))}</b><button class="btn sm ghost danger" data-sdel="${i}">Xoá</button></div>
      <div class="grid g2">${field(`story.${i}.date`, 'Thời gian', { ph: 'Mùa thu 2021' })}${field(`story.${i}.title`, 'Tiêu đề', { ph: 'Lần đầu gặp gỡ' })}
      ${field(`story.${i}.text`, 'Nội dung', { type: 'textarea', rows: 3 })}${imgField(`story.${i}.image`, 'Ảnh')}</div></div>`).join('') || '<p class="muted">Chưa có cột mốc nào.</p>'}</div>
      <button class="btn" id="addStory" style="margin-top:12px">+ Thêm cột mốc</button>`)}
    ${card('Video', field('video', 'Link YouTube', { ph: 'https://youtu.be/…' }))}`;
  bind(c);
  $('#addPh').onclick = () => pickFiles('image/*', true, async (files) => {
    for (const f of files) S.album.push(await uploadImage(f));
    setDirty(); go('media');
  });
  $('#phUrl').onkeydown = (e) => { if (e.key === 'Enter' && e.target.value.trim()) { S.album.push(e.target.value.trim()); setDirty(); go('media'); } };
  $$('[data-rm]', c).forEach((b) => (b.onclick = () => { S.album.splice(+b.dataset.rm, 1); setDirty(); go('media'); }));
  $$('[data-l]', c).forEach((b) => (b.onclick = () => { const i = +b.dataset.l; if (i > 0) { [S.album[i - 1], S.album[i]] = [S.album[i], S.album[i - 1]]; setDirty(); go('media'); } }));
  $$('[data-r]', c).forEach((b) => (b.onclick = () => { const i = +b.dataset.r; if (i < S.album.length - 1) { [S.album[i + 1], S.album[i]] = [S.album[i], S.album[i + 1]]; setDirty(); go('media'); } }));
  $('#addStory').onclick = () => { S.story.push({ date: '', title: '', text: '', image: '' }); setDirty(); go('media'); };
  $$('[data-sdel]', c).forEach((b) => (b.onclick = () => { S.story.splice(+b.dataset.sdel, 1); setDirty(); go('media'); }));
}

// ------------------------------------------------------------------ TAB: mẫu & giao diện (có xem trước)
let previewTpl = null, previewDevice = 'mobile', previewSkip = true;
const SECTION_LABELS = {
  cover: 'Màn hình mở thiệp', quote: 'Câu trích dẫn', invite: 'Lời mời & gia đình', couple: 'Cô dâu & chú rể', countdown: 'Đếm ngược',
  calendar: 'Lịch tháng', events: 'Sự kiện', story: 'Chuyện tình yêu', album: 'Album ảnh', video: 'Video', rsvp: 'Xác nhận tham dự',
  wishes: 'Sổ lưu bút', gift: 'Hộp mừng cưới', thanks: 'Lời cảm ơn',
};
const FONT_SCRIPT = ['', 'Great Vibes', 'Dancing Script:wght@500;700', 'Playball', 'Pacifico', 'Charm:wght@400;700', 'Lobster', 'Allura', 'Meow Script'];
const FONT_SERIF = ['', 'Playfair Display:ital,wght@0,400;0,600;1,400', 'Cormorant Garamond:ital,wght@0,500;0,700;1,500', 'Lora:ital,wght@0,400;0,600;1,400', 'Noto Serif:ital,wght@0,400;0,700;1,400', 'Prata', 'Bodoni Moda:ital,wght@0,400;0,600;1,400'];

function design(c) {
  previewTpl = previewTpl || S.theme.generalTemplate;
  const tplCard = (t) => `<button type="button" class="tpl ${S.theme.generalTemplate === t.id ? 'on' : ''}" data-tpl="${t.id}">
    <div class="sw">${t.swatch.map((x) => `<span style="background:${x}"></span>`).join('')}</div>
    <div class="tb"><b>${esc(t.name)}</b><small>${esc(t.description)}</small>
    <small style="margin-top:6px">${t.layout === 'wide' ? '🖥 Bố cục rộng trên máy tính' : '📱 Khung điện thoại trên máy tính'}</small></div></button>`;
  c.innerHTML = `<div class="design"><div>
    ${card('Chọn mẫu thiệp (mặc định cho link chung)', `<div class="tpls">${P.templates.map(tplCard).join('')}</div>
      <p class="hint" style="margin-top:10px">Mỗi khách mời có thể dùng mẫu riêng – chọn trong tab Khách mời.</p>`)}
    ${card('Hiển thị các mục', `<div class="toggles">${Object.keys(SECTION_LABELS).map((k) => field(`sections.${k}`, SECTION_LABELS[k], { type: 'checkbox' })).join('')}</div>`)}
    ${card('Hiệu ứng', `<div class="grid g3">
      ${field('effects.falling', 'Hiệu ứng rơi', { type: 'select', options: [['auto', 'Theo mẫu'], ['petals', 'Cánh hoa'], ['hearts', 'Trái tim'], ['leaves', 'Lá rơi'], ['sparkle', 'Lấp lánh'], ['snow', 'Tuyết'], ['none', 'Không']] })}
      <div class="grid" style="gap:8px;align-content:end">${field('effects.reveal', 'Hiện dần khi cuộn', { type: 'checkbox' })}${field('effects.wishBubbles', 'Lời chúc bay ở góc màn hình', { type: 'checkbox' })}</div>
    </div>`)}
    ${card('Màu sắc & phông chữ (tuỳ chỉnh thêm)', `<div class="grid g2">
      <div class="f"><span class="lbl">Màu chủ đạo</span><div class="row"><input type="color" id="cPrimary" value="${esc(S.theme.primary || '#b4566a')}"><label class="tg"><input type="checkbox" id="usePrimary" ${S.theme.primary ? 'checked' : ''}> Dùng màu riêng</label></div></div>
      <div class="f"><span class="lbl">Màu nhấn</span><div class="row"><input type="color" id="cAccent" value="${esc(S.theme.accent || '#e8b4ba')}"><label class="tg"><input type="checkbox" id="useAccent" ${S.theme.accent ? 'checked' : ''}> Dùng màu riêng</label></div></div>
      ${field('theme.fontScript', 'Phông chữ tên (chữ viết tay)', { type: 'select', options: FONT_SCRIPT.map((f) => [f, f ? f.split(':')[0] : 'Theo mẫu']) })}
      ${field('theme.fontSerif', 'Phông chữ tiêu đề', { type: 'select', options: FONT_SERIF.map((f) => [f, f ? f.split(':')[0] : 'Theo mẫu']) })}
    </div>`)}
  </div>
  <div class="preview">
    <div class="pbar"><select id="pvTpl" style="flex:1">${P.templates.map((t) => `<option value="${t.id}" ${previewTpl === t.id ? 'selected' : ''}>Xem: ${esc(t.name)}</option>`).join('')}</select>
      <div class="chips"><button class="chip ${previewDevice === 'mobile' ? 'on' : ''}" data-dev="mobile">📱</button><button class="chip ${previewDevice === 'desktop' ? 'on' : ''}" data-dev="desktop">🖥</button></div>
      <button class="btn sm" id="pvReload" title="Tải lại">↻</button></div>
    <label class="tg" style="margin-bottom:8px;border:0;padding:0;background:none"><input type="checkbox" id="pvSkip" ${previewSkip ? 'checked' : ''}> Bỏ qua màn hình mở thiệp khi xem trước</label>
    <div class="frame" id="pvFrame"><iframe id="pv" title="Xem trước"></iframe></div>
    <p class="hint" style="margin-top:6px">Xem trước dữ liệu chưa lưu. Bấm vào thiệp để mở bìa.</p>
  </div></div>`;
  bind(c);
  $$('[data-tpl]', c).forEach((b) => (b.onclick = () => {
    S.theme.generalTemplate = previewTpl = b.dataset.tpl;
    $$('[data-tpl]', c).forEach((x) => x.classList.toggle('on', x === b));
    $('#pvTpl').value = previewTpl; setDirty(); refreshPreview();
  }));
  const colorSync = () => {
    S.theme.primary = $('#usePrimary').checked ? $('#cPrimary').value : '';
    S.theme.accent = $('#useAccent').checked ? $('#cAccent').value : '';
    setDirty();
  };
  ['#cPrimary', '#cAccent'].forEach((s) => $(s).addEventListener('input', () => { $(s === '#cPrimary' ? '#usePrimary' : '#useAccent').checked = true; colorSync(); }));
  ['#usePrimary', '#useAccent'].forEach((s) => $(s).addEventListener('change', colorSync));
  $('#pvTpl').onchange = (e) => { previewTpl = e.target.value; refreshPreview(); };
  $$('[data-dev]', c).forEach((b) => (b.onclick = () => { previewDevice = b.dataset.dev; $$('[data-dev]', c).forEach((x) => x.classList.toggle('on', x === b)); sizePreview(); }));
  $('#pvReload').onclick = () => refreshPreview();
  $('#pvSkip').onchange = (e) => { previewSkip = e.target.checked; refreshPreview(); };
  window.addEventListener('resize', sizePreview);
  refreshPreview();
}
function sizePreview() {
  const fr = $('#pvFrame'), ifr = $('#pv');
  if (!fr || !ifr) return;
  const w = previewDevice === 'mobile' ? 390 : 1366;
  const scale = Math.min(1, (fr.clientWidth - (previewDevice === 'mobile' ? 20 : 0)) / w);
  ifr.style.width = w + 'px';
  ifr.style.height = fr.clientHeight / scale + 'px';
  ifr.style.transform = `scale(${scale})`;
  ifr.style.marginTop = previewDevice === 'mobile' ? '10px' : '0';
}
function schedulePreview() {
  if (tab !== 'design') return;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(refreshPreview, 700);
}
async function refreshPreview(opts = {}) {
  const ifr = $('#pv'); if (!ifr) return;
  sizePreview();
  try {
    const r = await fetch(API + '/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: S, template: previewTpl, skipCover: previewSkip, ...opts }) });
    const html = await r.text();
    const y = ifr.contentWindow ? ifr.contentWindow.scrollY : 0;
    ifr.srcdoc = html;
    ifr.onload = () => { try { ifr.contentWindow.scrollTo(0, y); } catch (e) { /* */ } };
  } catch (e) { /* */ }
}

// ------------------------------------------------------------------ TAB: nội dung chữ
const TEXT_GROUPS = [
  ['Màn hình mở thiệp', { coverTitle: 'Tiêu đề', coverHint: 'Gợi ý bấm mở', coverGuestPrefix: 'Chữ trước tên khách' }],
  ['Đầu thiệp', { heroKicker: 'Dòng nhỏ trên tên', heroSubtitle: 'Dòng phụ dưới tên', quote: 'Câu trích dẫn' }],
  ['Lời mời', { inviteKicker: 'Tiêu đề lời mời', inviteGeneralName: 'Tên khách (link chung)', inviteBody: 'Nội dung lời mời', groomFamilyLabel: 'Nhãn nhà trai', brideFamilyLabel: 'Nhãn nhà gái', fatherPrefix: 'Danh xưng bố', motherPrefix: 'Danh xưng mẹ' }],
  ['Cô dâu chú rể', { coupleTitle: 'Tiêu đề mục', groomLabel: 'Nhãn chú rể', brideLabel: 'Nhãn cô dâu' }],
  ['Đếm ngược & lịch', { countdownTitle: 'Tiêu đề đếm ngược', countdownDays: 'Ngày', countdownHours: 'Giờ', countdownMinutes: 'Phút', countdownSeconds: 'Giây', countdownDone: 'Khi đã tới ngày', calendarTitle: 'Tiêu đề lịch' }],
  ['Sự kiện', { eventsTitle: 'Tiêu đề', eventsSubtitle: 'Dòng phụ', eventTimeLabel: 'Nhãn thời gian', eventPlaceLabel: 'Nhãn địa điểm', mapButton: 'Nút bản đồ', calendarButton: 'Nút thêm vào lịch' }],
  ['Câu chuyện / Album / Video', { storyTitle: 'Tiêu đề chuyện tình', albumTitle: 'Tiêu đề album', videoTitle: 'Tiêu đề video' }],
  ['Xác nhận tham dự', { rsvpTitle: 'Tiêu đề', rsvpSubtitle: 'Dòng phụ', rsvpName: 'Nhãn tên', rsvpPhone: 'Nhãn SĐT', rsvpSide: 'Nhãn khách của bên', rsvpAttending: 'Câu hỏi tham dự', rsvpYes: 'Lựa chọn có', rsvpNo: 'Lựa chọn không', rsvpMaybe: 'Lựa chọn chưa chắc', rsvpPeople: 'Nhãn số người', rsvpMessage: 'Nhãn lời chúc', rsvpSubmit: 'Nút gửi', rsvpUpdate: 'Nút cập nhật', rsvpThanks: 'Thông báo cảm ơn', rsvpDeadline: 'Chữ hạn phản hồi' }],
  ['Sổ lưu bút', { wishesTitle: 'Tiêu đề', wishesEmpty: 'Khi chưa có lời chúc' }],
  ['Mừng cưới', { giftTitle: 'Tiêu đề', giftSubtitle: 'Dòng phụ', giftButton: 'Tên nút nổi', giftCopy: 'Nút sao chép', giftCopied: 'Khi đã sao chép' }],
  ['Lời cảm ơn', { thanksTitle: 'Tiêu đề', thanksBody: 'Nội dung', footer: 'Dòng cuối' }],
];
function texts(c) {
  const long = new Set(['quote', 'inviteBody', 'thanksBody', 'rsvpThanks']);
  c.innerHTML = `<p class="hint" style="margin-bottom:14px">Mọi chữ trên thiệp đều chỉnh được ở đây. Áp dụng cho tất cả các mẫu.</p>
    <div class="texts">${TEXT_GROUPS.map(([g, keys], gi) => `<details ${gi < 3 ? 'open' : ''}><summary>${g}</summary><div class="grid g2">
      ${Object.entries(keys).map(([k, l]) => field(`texts.${k}`, l, long.has(k) ? { type: 'textarea', rows: 3 } : {})).join('')}</div></details>`).join('')}</div>`;
  bind(c);
}

// ------------------------------------------------------------------ TAB: mừng cưới & RSVP
function gift(c) {
  const bankOpts = [['', '— Chọn ngân hàng —'], ...P.banks];
  const qrSrc = (a) => a.qrImage || (a.bankBin && a.accountNumber ? `https://img.vietqr.io/image/${a.bankBin}-${encodeURIComponent(a.accountNumber)}-compact2.png?accountName=${encodeURIComponent(a.accountName || '')}` : '');
  c.innerHTML = `
    ${card('Hộp mừng cưới (QR chuyển khoản)', `
      <div style="margin-bottom:14px">${field('gift.enabled', '<b>Hiển thị hộp mừng cưới trên thiệp</b>', { type: 'checkbox' })}</div>
      <div id="accs">${S.gift.accounts.map((a, i) => `<div class="item"><div class="item-h"><b>${esc(a.label || 'Tài khoản ' + (i + 1))}</b><button class="btn sm ghost danger" data-adel="${i}">Xoá</button></div>
        <div class="grid" style="grid-template-columns:1fr 120px;gap:16px"><div class="grid g2">
          ${field(`gift.accounts.${i}.label`, 'Tiêu đề', { ph: 'Mừng cưới chú rể' })}
          ${field(`gift.accounts.${i}.bankBin`, 'Ngân hàng', { type: 'select', options: bankOpts })}
          ${field(`gift.accounts.${i}.accountNumber`, 'Số tài khoản')}
          ${field(`gift.accounts.${i}.accountName`, 'Tên chủ tài khoản', { ph: 'NGUYEN VAN A' })}
          ${field(`gift.accounts.${i}.memo`, 'Nội dung chuyển khoản gợi ý')}
          ${imgField(`gift.accounts.${i}.qrImage`, 'Ảnh QR riêng (tuỳ chọn)', 'Để trống sẽ tự tạo mã VietQR.')}
        </div><div class="f"><span class="lbl">Mã QR</span>${qrSrc(a) ? `<img class="qr-prev" src="${esc(qrSrc(a))}" alt="">` : '<div class="qr-prev" style="display:grid;place-items:center" class="muted">—</div>'}</div></div></div>`).join('') || '<p class="muted">Chưa có tài khoản nào.</p>'}</div>
      <button class="btn" id="addAcc" style="margin-top:12px">+ Thêm tài khoản</button>`)}
    ${card('Xác nhận tham dự (RSVP)', `<div class="grid g2">
      <div class="grid" style="gap:8px">${field('rsvp.enabled', 'Hiện form xác nhận tham dự', { type: 'checkbox' })}
        ${field('rsvp.askSide', 'Hỏi khách của nhà trai / nhà gái (link chung)', { type: 'checkbox' })}
        ${field('rsvp.askPhone', 'Hỏi số điện thoại', { type: 'checkbox' })}
        ${field('wishes.enabled', 'Hiện sổ lưu bút (lời chúc công khai)', { type: 'checkbox' })}</div>
      <div class="grid">${field('rsvp.maxPeople', 'Số người tối đa mỗi phản hồi', { type: 'number' })}
        ${field('rsvp.deadline', 'Hạn phản hồi', { type: 'date' })}</div></div>`)}`;
  bind(c);
  $$('select[data-k$=".bankBin"], input[data-k$=".accountNumber"], input[data-k$=".accountName"]', c).forEach((el) => el.addEventListener('change', () => go('gift')));
  $('#addAcc').onclick = () => { S.gift.accounts.push({ label: '', bankBin: '', bankName: '', accountNumber: '', accountName: '', memo: '', qrImage: '' }); setDirty(); go('gift'); };
  $$('[data-adel]', c).forEach((b) => (b.onclick = () => { S.gift.accounts.splice(+b.dataset.adel, 1); setDirty(); go('gift'); }));
}

// ------------------------------------------------------------------ TAB: khách mời
const TITLES = ['Anh', 'Chị', 'Em', 'Bạn', 'Cô', 'Chú', 'Bác', 'Dì', 'Ông', 'Bà', 'Gia đình', 'Anh chị', 'Vợ chồng', 'Thầy', 'Cô giáo'];
let gFilter = { q: '', side: '', status: '' };
const ATT = { yes: ['Tham dự', 'ok'], no: ['Không đến', 'err'], maybe: ['Chưa chắc', 'warn'] };
const guestLink = (g) => `${ORIGIN}/i/${P.slug}/${g.code}`;
const tplName = (id) => (P.templates.find((t) => t.id === id) || {}).name;
function shareText(g) {
  return `💌 Trân trọng kính mời ${`${g.title} ${g.name}`.trim()} tới dự lễ cưới của ${S.groom.name} & ${S.bride.name}.\nThiệp mời: ${guestLink(g)}`;
}

async function guestsTab(c) {
  c.innerHTML = '<p class="muted">Đang tải…</p>';
  guests = await api('/guests');
  const groups = [...new Set(guests.map((g) => g.group_name).filter(Boolean))];
  const q = gFilter.q.toLowerCase();
  const rows = guests.filter((g) => (!q || `${g.title} ${g.name} ${g.group_name} ${g.phone}`.toLowerCase().includes(q))
    && (!gFilter.side || g.side === gFilter.side)
    && (!gFilter.status || (gFilter.status === 'none' ? !g.attending : gFilter.status === 'unseen' ? !g.views : g.attending === gFilter.status)));
  const totalPeople = guests.reduce((s, g) => s + (g.attending === 'yes' ? g.people : 0), 0);
  c.innerHTML = `<div class="card">
    <div class="card-h" style="flex-wrap:wrap">
      <input id="gq" placeholder="Tìm khách…" value="${esc(gFilter.q)}" style="max-width:220px">
      <select id="gside" style="max-width:140px"><option value="">Tất cả bên</option><option ${gFilter.side === 'Nhà trai' ? 'selected' : ''}>Nhà trai</option><option ${gFilter.side === 'Nhà gái' ? 'selected' : ''}>Nhà gái</option></select>
      <select id="gst" style="max-width:160px">${[['', 'Mọi trạng thái'], ['yes', 'Sẽ tham dự'], ['no', 'Không đến'], ['maybe', 'Chưa chắc'], ['none', 'Chưa phản hồi'], ['unseen', 'Chưa mở thiệp']].map(([v, l]) => `<option value="${v}" ${gFilter.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span class="spacer"></span>
      <span class="muted small">${guests.length} khách · ${totalPeople} người tham dự</span>
      <button class="btn" id="gImport">Nhập danh sách</button>
      <a class="btn" href="${API}/export.csv">Xuất Excel (CSV)</a>
      <button class="btn primary" id="gAdd">+ Thêm khách</button>
    </div>
    <div class="card-h" id="bulkBar" style="display:none;background:#fcf6f7">
      <b id="bulkN"></b><select id="bulkTpl" style="max-width:220px"><option value="">Mẫu: theo mẫu chung</option>${P.templates.map((t) => `<option value="${t.id}">Mẫu: ${esc(t.name)}</option>`).join('')}</select>
      <button class="btn sm" id="bulkApply">Áp dụng mẫu</button><button class="btn sm" id="bulkCopy">Sao chép lời mời</button><button class="btn sm danger" id="bulkDel">Xoá</button></div>
    <div class="table-wrap"><table>
      <thead><tr><th style="width:30px"><input type="checkbox" id="gAll"></th><th>Khách mời</th><th>Nhóm</th><th>Mẫu thiệp</th><th>Đã xem</th><th>Phản hồi</th><th></th></tr></thead>
      <tbody>${rows.map((g) => `<tr data-id="${g.id}">
        <td><input type="checkbox" class="gsel" value="${g.id}"></td>
        <td><span class="guest-name">${esc(`${g.title} ${g.name}`.trim())}</span><div class="muted small">${esc(g.side)}${g.phone ? ' · ' + esc(g.phone) : ''}${g.event_ids.length ? ' · ' + g.event_ids.length + ' sự kiện' : ''}</div></td>
        <td>${esc(g.group_name)}</td>
        <td>${g.template ? `<span class="badge brand">${esc(tplName(g.template) || g.template)}</span>` : '<span class="muted small">Theo mẫu chung</span>'}</td>
        <td>${g.views ? `<span class="badge ok">👁 ${g.views}</span>` : '<span class="badge">Chưa</span>'}</td>
        <td>${g.attending ? `<span class="badge ${ATT[g.attending][1]}">${ATT[g.attending][0]}${g.attending === 'yes' ? ' · ' + g.people + ' người' : ''}</span>` : '<span class="muted small">—</span>'}
          ${g.message ? `<div class="small muted" title="${esc(g.message)}" style="max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">💬 ${esc(g.message)}</div>` : ''}</td>
        <td class="right nowrap"><button class="btn sm" data-gcopy="${g.id}" title="Sao chép lời mời + link">Sao chép link</button>
          <a class="btn sm ghost" href="${esc(guestLink(g))}" target="_blank" title="Mở thiệp">↗</a>
          <button class="btn sm ghost" data-gedit="${g.id}">Sửa</button></td></tr>`).join('') ||
        `<tr><td colspan="7" class="muted" style="text-align:center;padding:40px">${guests.length ? 'Không có khách phù hợp bộ lọc.' : 'Chưa có khách mời. Bấm “Thêm khách” hoặc “Nhập danh sách”.'}</td></tr>`}</tbody>
    </table></div></div>`;
  const rerender = () => guestsTab(c);
  $('#gq').oninput = (e) => { gFilter.q = e.target.value; clearTimeout(c._t); c._t = setTimeout(() => { rerender().then(() => { const i = $('#gq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 250); };
  $('#gside').onchange = (e) => { gFilter.side = e.target.value; rerender(); };
  $('#gst').onchange = (e) => { gFilter.status = e.target.value; rerender(); };
  $('#gAdd').onclick = () => guestModal(null, groups, rerender);
  $('#gImport').onclick = () => importModal(groups, rerender);
  $$('[data-gedit]', c).forEach((b) => (b.onclick = () => guestModal(guests.find((g) => g.id == b.dataset.gedit), groups, rerender)));
  $$('[data-gcopy]', c).forEach((b) => (b.onclick = () => copy(shareText(guests.find((g) => g.id == b.dataset.gcopy)), 'Đã sao chép lời mời – dán vào Zalo/Messenger để gửi')));
  const sel = () => $$('.gsel:checked', c).map((x) => +x.value);
  const syncBulk = () => { const n = sel().length; $('#bulkBar').style.display = n ? 'flex' : 'none'; $('#bulkN').textContent = `Đã chọn ${n}`; };
  $$('.gsel', c).forEach((x) => (x.onchange = syncBulk));
  $('#gAll').onchange = (e) => { $$('.gsel', c).forEach((x) => (x.checked = e.target.checked)); syncBulk(); };
  $('#bulkApply').onclick = async () => { await api('/guests/bulk', { method: 'POST', body: { ids: sel(), action: 'template', template: $('#bulkTpl').value } }); toast('Đã áp dụng mẫu'); rerender(); };
  $('#bulkCopy').onclick = () => copy(guests.filter((g) => sel().includes(g.id)).map(shareText).join('\n\n'), 'Đã sao chép lời mời của các khách đã chọn');
  $('#bulkDel').onclick = async () => { const ids = sel(); if (!confirm(`Xoá ${ids.length} khách đã chọn? Link thiệp của họ sẽ không còn dùng được.`)) return; await api('/guests/bulk', { method: 'POST', body: { ids, action: 'delete' } }); toast('Đã xoá'); rerender(); };
}

function modal(title, body, onSubmit, submitLabel = 'Lưu', extraFoot = '') {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<form class="modal"><div class="card-h"><h2 style="flex:1">${title}</h2><button type="button" class="btn ghost" data-close>✕</button></div>
    <div class="card-b grid">${body}<div class="err-msg"></div></div>
    <div class="modal-f">${extraFoot}<span class="spacer"></span><button type="button" class="btn" data-close>Huỷ</button><button class="btn primary">${submitLabel}</button></div></form>`;
  document.body.appendChild(bg);
  const f = $('form', bg);
  bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) bg.remove(); });
  f.onsubmit = async (e) => {
    e.preventDefault();
    try { await onSubmit(f); bg.remove(); } catch (err) { $('.err-msg', bg).textContent = err.message; }
  };
  return bg;
}

function guestModal(g, groups, done) {
  const isNew = !g;
  g = g || { title: '', name: '', side: '', group_name: '', phone: '', greeting: '', template: '', event_ids: [], max_people: 0, note: '' };
  const evs = S.events.filter((e) => e.title || e.venue);
  const bg = modal(isNew ? 'Thêm khách mời' : 'Sửa khách mời', `
    <div class="grid" style="grid-template-columns:140px 1fr;gap:12px">
      <label class="f"><span>Danh xưng</span><input name="title" list="titles" value="${esc(g.title)}" placeholder="Anh / Chị…"><datalist id="titles">${TITLES.map((t) => `<option value="${t}">`).join('')}</datalist></label>
      <label class="f"><span>Tên khách *</span><input name="name" required value="${esc(g.name)}" placeholder="Hoàng Nam"></label></div>
    <div class="grid g3">
      <label class="f"><span>Khách của</span><select name="side"><option value="">—</option>${['Nhà trai', 'Nhà gái'].map((s) => `<option ${g.side === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label class="f"><span>Nhóm</span><input name="group_name" list="groups" value="${esc(g.group_name)}" placeholder="Bạn đại học"><datalist id="groups">${groups.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>
      <label class="f"><span>Điện thoại</span><input name="phone" value="${esc(g.phone)}"></label></div>
    <div class="f"><span class="lbl">Mẫu thiệp cho khách này</span>
      <select name="template"><option value="">Theo mẫu chung (${esc(tplName(S.theme.generalTemplate) || '')})</option>${P.templates.map((t) => `<option value="${t.id}" ${g.template === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
    ${evs.length > 1 ? `<div class="f"><span class="lbl">Mời dự sự kiện (bỏ trống = tất cả)</span><div class="toggles">${evs.map((e) => `<label class="tg"><input type="checkbox" name="ev" value="${esc(e.id)}" ${g.event_ids.includes(e.id) ? 'checked' : ''}> ${esc(e.title || e.venue)}</label>`).join('')}</div></div>` : ''}
    <label class="f"><span>Lời mời riêng (để trống sẽ dùng lời mời chung)</span><textarea name="greeting" rows="3" placeholder="${esc(S.texts.inviteBody)}">${esc(g.greeting)}</textarea></label>
    <div class="grid g2"><label class="f"><span>Số người tối đa được đăng ký (0 = theo mặc định)</span><input type="number" min="0" max="50" name="max_people" value="${g.max_people || 0}"></label>
      <label class="f"><span>Ghi chú nội bộ</span><input name="note" value="${esc(g.note)}"></label></div>
    ${!isNew ? `<div class="f"><span class="lbl">Link thiệp riêng</span><div class="linkbox"><input readonly value="${esc(guestLink(g))}"><button type="button" class="btn" id="mCopy">Sao chép</button></div></div>` : ''}`,
  async (f) => {
    const body = Object.fromEntries(new FormData(f));
    body.event_ids = $$('input[name="ev"]:checked', f).map((x) => x.value);
    delete body.ev;
    if (isNew) {
      const r = await api('/guests', { method: 'POST', body });
      copy(shareText({ ...body, code: r.code }), 'Đã thêm khách & sao chép lời mời');
    } else { await api(`/guests/${g.id}`, { method: 'PUT', body }); toast('Đã lưu'); }
    done();
  }, isNew ? 'Thêm & sao chép link' : 'Lưu', !isNew ? '<button type="button" class="btn danger" id="mDel">Xoá khách</button>' : '');
  const mc = $('#mCopy', bg); if (mc) mc.onclick = () => copy(shareText(g));
  const md = $('#mDel', bg); if (md) md.onclick = async () => { if (!confirm(`Xoá khách "${g.name}"?`)) return; await api(`/guests/${g.id}`, { method: 'DELETE' }); bg.remove(); toast('Đã xoá'); done(); };
}

function importModal(groups, done) {
  modal('Nhập danh sách khách', `
    <p class="hint">Mỗi dòng một khách. Có thể chỉ ghi tên, hoặc theo dạng:<br><code>Danh xưng | Tên | Nhóm | Bên | SĐT</code> (dán trực tiếp từ Excel cũng được).</p>
    <textarea name="text" rows="9" placeholder="Anh | Hoàng Nam | Đồng nghiệp | Nhà trai&#10;Chị | Mai Hương | Bạn thân | Nhà gái&#10;Quốc Bảo"></textarea>
    <div class="grid g3">
      <label class="f"><span>Nhóm mặc định</span><input name="group_name" list="groups2"><datalist id="groups2">${groups.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>
      <label class="f"><span>Bên mặc định</span><select name="side"><option value="">—</option><option>Nhà trai</option><option>Nhà gái</option></select></label>
      <label class="f"><span>Mẫu thiệp</span><select name="template"><option value="">Theo mẫu chung</option>${P.templates.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label></div>`,
  async (f) => {
    const d = Object.fromEntries(new FormData(f));
    const r = await api('/guests/import', { method: 'POST', body: { text: d.text, defaults: { group_name: d.group_name, side: d.side, template: d.template } } });
    toast(`Đã thêm ${r.count} khách`); done();
  }, 'Nhập');
}

// ------------------------------------------------------------------ TAB: lời chúc & phản hồi
async function responses(c) {
  c.innerHTML = '<p class="muted">Đang tải…</p>';
  const rows = await api('/responses');
  const yes = rows.filter((r) => r.attending === 'yes');
  c.innerHTML = `<div class="stats">
      <div class="card stat"><b>${rows.length}</b><span>Phản hồi</span></div>
      <div class="card stat"><b>${yes.length}</b><span>Sẽ tham dự</span></div>
      <div class="card stat"><b>${yes.reduce((s, r) => s + r.people, 0)}</b><span>Tổng số người</span></div>
      <div class="card stat"><b>${rows.filter((r) => r.attending === 'no').length}</b><span>Không đến</span></div>
      <div class="card stat"><b>${rows.filter((r) => r.message).length}</b><span>Lời chúc</span></div></div><br>
    <div class="card"><div class="card-h"><h3 style="flex:1">Tất cả phản hồi</h3><a class="btn" href="${API}/export.csv">Xuất Excel (CSV)</a></div>
    <div class="table-wrap"><table><thead><tr><th>Người gửi</th><th>Tham dự</th><th>Lời chúc</th><th>Thời gian</th><th></th></tr></thead><tbody>
    ${rows.map((r) => `<tr class="wish-row ${r.hidden ? 'hidden-row' : ''}">
      <td><b>${esc(r.name)}</b><div class="small muted">${r.guest_code ? '🔗 Thiệp riêng' : 'Link chung'}${r.side ? ' · ' + esc(r.side) : ''}${r.phone ? ' · ' + esc(r.phone) : ''}</div></td>
      <td>${r.attending ? `<span class="badge ${ATT[r.attending][1]}">${ATT[r.attending][0]}${r.attending === 'yes' ? ' · ' + r.people : ''}</span>` : '—'}</td>
      <td>${esc(r.message) || '<span class="muted">—</span>'}</td>
      <td class="small muted nowrap">${esc(r.updated_at)}</td>
      <td class="right nowrap">${r.message ? `<button class="btn sm" data-hide="${r.id}" data-v="${r.hidden ? 0 : 1}">${r.hidden ? 'Hiện' : 'Ẩn'} lời chúc</button>` : ''}
        <button class="btn sm ghost danger" data-rdel="${r.id}">Xoá</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:40px">Chưa có phản hồi nào.</td></tr>'}
    </tbody></table></div></div>`;
  $$('[data-hide]', c).forEach((b) => (b.onclick = async () => { await api(`/responses/${b.dataset.hide}`, { method: 'PUT', body: { hidden: b.dataset.v === '1' } }); responses(c); }));
  $$('[data-rdel]', c).forEach((b) => (b.onclick = async () => { if (!confirm('Xoá phản hồi này?')) return; await api(`/responses/${b.dataset.rdel}`, { method: 'DELETE' }); responses(c); }));
}

window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (P && t && t !== tab) go(t); });
boot();
})();
