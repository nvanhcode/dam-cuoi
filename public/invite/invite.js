(function () {
  'use strict';
  var C = window.__INV__ || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // ---------------- nhạc
  var audio = $('#bgm'), mBtn = $('#musicBtn');
  function play() {
    if (!audio) return;
    var p = audio.play();
    if (p && p.then) p.then(function () { mBtn.classList.add('playing'); }).catch(function () {});
    else mBtn.classList.add('playing');
  }
  if (mBtn) mBtn.addEventListener('click', function () {
    if (audio.paused) play(); else { audio.pause(); mBtn.classList.remove('playing'); }
  });

  // ---------------- bìa
  var cover = $('#cover');
  function openCover() {
    if (!cover || cover.classList.contains('opening')) return;
    cover.classList.add('opening');
    play();
    setTimeout(function () {
      cover.classList.add('open');
      document.body.classList.remove('locked');
      startReveal();
    }, 900);
    setTimeout(function () { cover && cover.remove(); }, 2000);
  }
  if (cover) {
    cover.addEventListener('click', openCover);
    if (C.preview && location.hash === '#nocover') openCover();
  } else {
    document.body.classList.remove('locked');
  }

  // ---------------- hiệu ứng xuất hiện
  var revealStarted = false;
  function startReveal() {
    if (revealStarted) return; revealStarted = true;
    if (!C.reveal) return;
    document.body.classList.add('reveal-on');
    // Kiểm tra theo sự kiện cuộn (ổn định hơn IntersectionObserver trên một số trình duyệt nhúng)
    var pending = $$('[data-reveal]'), ticking = false;
    var check = function () {
      ticking = false;
      var lim = innerHeight * 0.92;
      pending = pending.filter(function (el) {
        if (el.getBoundingClientRect().top < lim) { el.classList.add('in'); return false; }
        return true;
      });
    };
    var onScroll = function () { if (!ticking && pending.length) { ticking = true; requestAnimationFrame(check); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    check();
  }
  if (!cover) startReveal();
  else if (C.reveal) document.body.classList.add('reveal-on');

  // ---------------- đếm ngược
  var cd = $('.countdown');
  if (cd && C.date) {
    var target = new Date(C.date).getTime();
    var tick = function () {
      var diff = target - Date.now();
      if (diff <= 0) { cd.classList.add('done'); cd.textContent = cd.getAttribute('data-done'); return; }
      var d = Math.floor(diff / 864e5), h = Math.floor(diff / 36e5) % 24, m = Math.floor(diff / 6e4) % 60, s = Math.floor(diff / 1e3) % 60;
      var set = function (k, v) { var el = $('[data-cd="' + k + '"]', cd); if (el) el.textContent = String(v).padStart(2, '0'); };
      set('d', d); set('h', h); set('m', m); set('s', s);
      setTimeout(tick, 1000);
    };
    tick();
  }

  // ---------------- sao chép số tài khoản
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var txt = b.getAttribute('data-copy'), old = b.textContent;
      var done = function () { b.textContent = b.getAttribute('data-done'); setTimeout(function () { b.textContent = old; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done);
      else { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); done(); }
    });
  });

  // ---------------- lời chúc
  var wishes = [];
  var list = $('.wish-list');
  function timeAgo(s) {
    var d = new Date(String(s).replace(' ', 'T') + 'Z'), diff = (Date.now() - d) / 1000;
    if (diff < 60) return 'vừa xong';
    if (diff < 3600) return Math.floor(diff / 60) + ' phút trước';
    if (diff < 86400) return Math.floor(diff / 3600) + ' giờ trước';
    return d.toLocaleDateString('vi-VN');
  }
  function renderWishes() {
    if (!list) return;
    if (!wishes.length) { list.innerHTML = '<p class="wish-empty">' + esc(list.parentNode.getAttribute('data-empty')) + '</p>'; return; }
    list.innerHTML = wishes.map(function (w) {
      return '<div class="wish"><b>' + esc(w.name) + '</b> <small>' + timeAgo(w.updated_at) + '</small><p>' + esc(w.message) + '</p></div>';
    }).join('');
  }
  function loadWishes() {
    return fetch('/api/public/' + encodeURIComponent(C.slug) + '/wishes').then(function (r) { return r.json(); })
      .then(function (rows) { wishes = Array.isArray(rows) ? rows : []; renderWishes(); }).catch(function () {});
  }
  loadWishes().then(startBubbles);

  // lời chúc bay lên góc trái
  function startBubbles() {
    var box = $('#bubbles');
    if (!box || !wishes.length) return;
    var i = 0;
    setInterval(function () {
      if (document.body.classList.contains('locked')) return;
      var w = wishes[i++ % wishes.length];
      var el = document.createElement('div');
      el.className = 'bubble';
      var msg = w.message.length > 90 ? w.message.slice(0, 88) + '…' : w.message;
      el.innerHTML = '<b>' + esc(w.name) + ':</b> 💖 ' + esc(msg);
      box.appendChild(el);
      while (box.children.length > 2) box.removeChild(box.firstChild);
      setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 500); }, 6500);
    }, 3200);
  }

  // ---------------- RSVP
  var form = $('.rsvp-form');
  if (form) {
    var pf = $('.people-field', form);
    var sync = function () {
      var a = form.querySelector('input[name="attending"]:checked');
      if (pf) pf.classList.toggle('off', !!a && a.value !== 'yes');
    };
    form.addEventListener('change', sync); sync();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('.rsvp-msg', form), btn = $('button[type="submit"]', form);
      var fd = new FormData(form), body = { code: C.code };
      fd.forEach(function (v, k) { body[k] = v; });
      msg.className = 'rsvp-msg';
      if (!body.name || !String(body.name).trim()) { msg.textContent = 'Vui lòng nhập tên của bạn'; msg.classList.add('err'); return; }
      if (!body.attending && !String(body.message || '').trim()) { msg.textContent = 'Hãy chọn tham dự hoặc viết lời chúc nhé'; msg.classList.add('err'); return; }
      if (C.preview) { msg.textContent = '(Xem trước) Form hoạt động — dữ liệu không được lưu.'; return; }
      btn.disabled = true;
      fetch('/api/public/' + encodeURIComponent(C.slug) + '/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Lỗi'); return j; }); })
        .then(function () {
          msg.textContent = C.texts.rsvpThanks;
          if (!C.code) { var m = form.querySelector('textarea'); if (m) m.value = ''; }
          loadWishes();
        })
        .catch(function (err) { msg.textContent = err.message; msg.classList.add('err'); })
        .then(function () { btn.disabled = false; });
    });
  }

  // ---------------- lightbox
  var lb = $('#lightbox'), links = $$('[data-lb]'), idx = 0;
  function show(i) { idx = (i + links.length) % links.length; $('img', lb).src = links[idx].getAttribute('href'); lb.hidden = false; }
  links.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); show(i); }); });
  if (lb) {
    $('.lb-close', lb).onclick = function () { lb.hidden = true; };
    $('.lb-prev', lb).onclick = function (e) { e.stopPropagation(); show(idx - 1); };
    $('.lb-next', lb).onclick = function (e) { e.stopPropagation(); show(idx + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.hidden = true; });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') lb.hidden = true;
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    var sx = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); });
  }

  // ---------------- hiệu ứng rơi
  var cv = $('#falling');
  if (cv && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var ctx = cv.getContext('2d'), W, H, dpr = Math.min(2, devicePixelRatio || 1), parts = [];
    var styles = getComputedStyle(document.documentElement);
    var primary = styles.getPropertyValue('--primary').trim() || '#d98a94';
    var accent = styles.getPropertyValue('--accent').trim() || '#e8b4ba';
    var kind = C.falling;
    var N = innerWidth < 600 ? 18 : 30;
    var resize = function () { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; };
    resize(); addEventListener('resize', resize);
    var mk = function (top) {
      return { x: Math.random() * W, y: top ? -20 * dpr : Math.random() * H, s: (kind === 'snow' || kind === 'sparkle' ? 2 + Math.random() * 3 : 7 + Math.random() * 8) * dpr,
        vy: (0.4 + Math.random() * 0.8) * dpr, vx: (Math.random() - 0.5) * 0.5 * dpr, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.03,
        c: Math.random() < 0.6 ? accent : primary, ph: Math.random() * 6.28, o: 0.5 + Math.random() * 0.45 };
    };
    for (var i = 0; i < N; i++) parts.push(mk(false));
    var drawHeart = function (s) {
      ctx.beginPath(); ctx.moveTo(0, s * 0.3);
      ctx.bezierCurveTo(0, 0, -s * 0.5, 0, -s * 0.5, s * 0.3); ctx.bezierCurveTo(-s * 0.5, s * 0.6, 0, s * 0.8, 0, s);
      ctx.bezierCurveTo(0, s * 0.8, s * 0.5, s * 0.6, s * 0.5, s * 0.3); ctx.bezierCurveTo(s * 0.5, 0, 0, 0, 0, s * 0.3); ctx.fill();
    };
    var frame = function (t) {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy; p.x += p.vx + Math.sin(t / 1500 + p.ph) * 0.3 * dpr; p.r += p.vr;
        if (p.y > H + 30) parts[i] = mk(true);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        if (kind === 'petals') { ctx.globalAlpha = p.o; ctx.beginPath(); ctx.ellipse(0, 0, p.s * 0.55, p.s * 0.3, 0, 0, 6.28); ctx.fill(); }
        else if (kind === 'hearts') { ctx.globalAlpha = p.o * 0.8; drawHeart(p.s); }
        else if (kind === 'leaves') { ctx.globalAlpha = p.o; ctx.beginPath(); ctx.moveTo(0, -p.s * 0.6); ctx.quadraticCurveTo(p.s * 0.45, 0, 0, p.s * 0.6); ctx.quadraticCurveTo(-p.s * 0.45, 0, 0, -p.s * 0.6); ctx.fill(); }
        else if (kind === 'sparkle') { ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t / 500 + p.ph)); ctx.fillStyle = accent; ctx.beginPath();
          for (var k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.lineTo(0, p.s * 1.6); ctx.lineTo(p.s * 0.35, p.s * 0.35); } ctx.fill(); }
        else { ctx.globalAlpha = p.o * 0.8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, p.s * 0.6, 0, 6.28); ctx.fill(); }
        ctx.restore();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
})();
