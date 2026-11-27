// Dựng HTML thiệp mời từ dữ liệu dự án + mẫu.
const { TEMPLATES, getTemplate } = require('./templates');

const ASSET_V = Date.now().toString(36);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl2br = (s) => esc(s).replace(/\n/g, '<br>');
const safeUrl = (u) => {
  const s = String(u || '').trim();
  if (!s) return '';
  if (/^(https?:)?\/\//i.test(s) || s.startsWith('/')) return s;
  return '';
};

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const pad = (n) => String(n).padStart(2, '0');

function parseDate(s) {
  if (!s) return null;
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3], h: m[4] ? +m[4] : null, mi: m[5] ? +m[5] : null };
}
function weekday(p) { return WEEKDAYS[new Date(p.y, p.mo - 1, p.d).getDay()]; }
function fmtDate(p, sep = '.') { return `${pad(p.d)}${sep}${pad(p.mo)}${sep}${p.y}`; }

function initials(data) {
  const last = (n) => (String(n || '').trim().split(/\s+/).pop() || '?')[0].toUpperCase();
  return [last(data.groom.name), last(data.bride.name)];
}

function gcalLink(ev, names) {
  const p = parseDate(ev.date);
  if (!p) return '';
  const [h, mi] = String(ev.time || '10:00').split(':').map((x) => parseInt(x, 10) || 0);
  const start = `${p.y}${pad(p.mo)}${pad(p.d)}T${pad(h)}${pad(mi)}00`;
  const endH = Math.min(23, h + 3);
  const end = `${p.y}${pad(p.mo)}${pad(p.d)}T${pad(endH)}${pad(mi)}00`;
  const q = new URLSearchParams({
    action: 'TEMPLATE', text: `${ev.title || 'Đám cưới'} – ${names}`, dates: `${start}/${end}`,
    details: ev.note || '', location: [ev.venue, ev.address].filter(Boolean).join(', '), ctz: 'Asia/Ho_Chi_Minh',
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

function mapLink(ev) {
  if (safeUrl(ev.mapUrl)) return safeUrl(ev.mapUrl);
  const q = [ev.venue, ev.address].filter(Boolean).join(', ');
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : '';
}

function youtubeId(u) {
  const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : '';
}

// --------------------------------------------------------------- ornaments
const ORN = `<svg class="orn" viewBox="0 0 220 24" aria-hidden="true"><path d="M2 12h78M140 12h78" stroke="currentColor" stroke-width="1"/><path d="M110 3c-6 0-9 5-9 9s3 9 9 9 9-5 9-9-3-9-9-9zm0 4c2.8 0 5 2.2 5 5s-2.2 5-5 5-5-2.2-5-5 2.2-5 5-5z" fill="currentColor" opacity=".8"/><path d="M84 12c6-6 12-6 17 0-5 6-11 6-17 0zM136 12c-6-6-12-6-17 0 5 6 11 6 17 0z" fill="currentColor" opacity=".55"/></svg>`;
const HY = `<div class="song-hy" aria-hidden="true">囍</div>`;
const LEAF = `<svg class="leaf-deco" viewBox="0 0 120 60" aria-hidden="true"><path d="M5 55C30 50 55 30 115 5" stroke="currentColor" fill="none" stroke-width="1.5"/>${[20, 38, 56, 74, 92].map((x, i) => `<ellipse cx="${x}" cy="${50 - i * 10}" rx="9" ry="4" transform="rotate(${-35 + (i % 2) * 70} ${x} ${50 - i * 10})" fill="currentColor" opacity=".7"/>`).join('')}</svg>`;

function secHead(kicker, title) {
  return `<div class="sec-head" data-reveal>${kicker ? `<div class="kicker">${esc(kicker)}</div>` : ''}<h2 class="sec-title">${esc(title)}</h2>${ORN}</div>`;
}

function photoOrMonogram(src, data, cls = 'hero-photo') {
  const s = safeUrl(src);
  if (s) return `<div class="${cls}"><img src="${esc(s)}" alt="" loading="eager"></div>`;
  const [a, b] = initials(data);
  return `<div class="${cls} monogram"><span>${esc(a)}</span><i>&amp;</i><span>${esc(b)}</span></div>`;
}

// --------------------------------------------------------------- sections
function renderCover(ctx) {
  const { data, t, tpl, guestName } = ctx;
  const img = safeUrl(data.coverImage || data.heroImage);
  const [a, b] = initials(data);
  const guestLine = guestName ? `<div class="cover-guest"><small>${esc(t.coverGuestPrefix)}</small><strong>${esc(guestName)}</strong></div>` : '';
  const inner = `
    <div class="cover-kicker">${esc(t.coverTitle)}</div>
    <div class="cover-names">${esc(data.groom.name)} <i>&amp;</i> ${esc(data.bride.name)}</div>
    ${ctx.dateP ? `<div class="cover-date">${fmtDate(ctx.dateP)}</div>` : ''}
    ${guestLine}
    <button class="cover-open" type="button"><span class="seal">${esc(a)}${esc(b)}</span><em>${esc(t.coverHint)}</em></button>`;
  return `<div id="cover" class="cover cover-${tpl.cover}" ${img ? `style="--cover-img:url('${esc(img)}')"` : ''}>
    <div class="cover-bg"></div>
    ${tpl.cover === 'curtain' ? '<div class="curtain l"></div><div class="curtain r"></div>' : ''}
    ${tpl.cover === 'envelope' ? '<div class="env-flap"></div>' : ''}
    <div class="cover-inner">${inner}</div>
  </div>`;
}

function renderHero(ctx) {
  const { data, t, tpl, dateP } = ctx;
  const date = dateP ? `<div class="hero-date">${dateP.h !== null ? `<span>${pad(dateP.h)}:${pad(dateP.mi)}</span>` : ''}<b>${fmtDate(dateP)}</b><span>${weekday(dateP)}</span></div>` : '';
  const lunar = data.lunarDate ? `<div class="hero-lunar">${esc(data.lunarDate)}</div>` : '';
  const names = `<h1 class="names"><span>${esc(data.groom.name)}</span><i class="amp">&amp;</i><span>${esc(data.bride.name)}</span></h1>`;
  const kicker = `<div class="kicker">${esc(t.heroKicker)}</div>`;
  const sub = t.heroSubtitle ? `<p class="hero-sub">${esc(t.heroSubtitle)}</p>` : '';
  const photo = photoOrMonogram(data.heroImage, data);
  const bgImg = safeUrl(data.heroImage);

  switch (tpl.hero) {
    case 'full':
      return `<section class="s-hero hero-full" ${bgImg ? `style="--hero-img:url('${esc(bgImg)}')"` : ''}>
        <div class="hero-shade"></div>
        <div class="hero-content" data-reveal>${kicker}${names}${sub}${date}${lunar}</div>
        <div class="scroll-hint">⌄</div></section>`;
    case 'split':
      return `<section class="s-hero hero-split"><div class="wrap split-grid">
        <div class="split-photo" data-reveal>${photo}</div>
        <div class="split-text" data-reveal>${kicker}${names}${sub}${ORN}${date}${lunar}</div></div></section>`;
    case 'traditional':
      return `<section class="s-hero hero-traditional"><div class="wrap" data-reveal>
        ${HY}${kicker}${names}${date}${lunar}${photoOrMonogram(data.heroImage, data, 'hero-photo round')}${sub}</div></section>`;
    case 'letter':
      return `<section class="s-hero hero-letter"><div class="wrap">
        <div class="letter-paper" data-reveal><div class="stamp"><span>${fmtDate(dateP || { d: 1, mo: 1, y: new Date().getFullYear() })}</span></div>
        ${kicker}<div class="polaroid">${photo}<div class="polaroid-cap">${esc(data.groom.name)} &amp; ${esc(data.bride.name)}</div></div>
        ${names}${sub}${date}${lunar}</div></div></section>`;
    case 'frame':
      return `<section class="s-hero hero-frame"><div class="wrap" data-reveal>
        ${kicker}<div class="frame-box">${photo}<span class="c tl"></span><span class="c tr"></span><span class="c bl"></span><span class="c br"></span></div>
        ${names}${sub}${date}${lunar}</div></section>`;
    case 'arch':
    default:
      return `<section class="s-hero hero-arch"><div class="wrap" data-reveal>
        ${kicker}${photo}${names}${sub}${date}${lunar}</div></section>`;
  }
}

function renderQuote(ctx) {
  if (!ctx.t.quote) return '';
  return `<section class="s-quote"><div class="wrap"><blockquote data-reveal>“${nl2br(ctx.t.quote)}”</blockquote></div></section>`;
}

function familyBlock(person, label, t) {
  if (!person.father && !person.mother && !person.address) return '';
  return `<div class="family" data-reveal><div class="family-label">${esc(label)}</div>
    ${person.father ? `<div>${esc(t.fatherPrefix)} <b>${esc(person.father)}</b></div>` : ''}
    ${person.mother ? `<div>${esc(t.motherPrefix)} <b>${esc(person.mother)}</b></div>` : ''}
    ${person.address ? `<div class="muted small">${nl2br(person.address)}</div>` : ''}</div>`;
}

function renderInvite(ctx) {
  const { t, data, guest, events } = ctx;
  const name = ctx.guestName || t.inviteGeneralName;
  const body = guest && guest.greeting ? guest.greeting : t.inviteBody;
  const fams = familyBlock(data.groom, t.groomFamilyLabel, t) + familyBlock(data.bride, t.brideFamilyLabel, t);
  const main = events[0];
  const mainP = main ? parseDate(main.date) : ctx.dateP;
  return `<section class="s-invite"><div class="wrap">
    ${fams ? `<div class="families">${fams}</div>` : ''}
    <div class="invite-card" data-reveal>
      <div class="kicker">${esc(t.inviteKicker)}</div>
      <div class="guest-name">${esc(name)}</div>
      <p class="invite-body">${nl2br(body)}</p>
      ${main ? `<div class="invite-event"><div class="ie-title">${esc(main.title)}</div>
        ${mainP ? `<div class="ie-date"><span>${esc(main.time || (mainP.h !== null ? `${pad(mainP.h)}:${pad(mainP.mi)}` : ''))}</span><b>${pad(mainP.d)}</b><span>${weekday(mainP)}<br>Tháng ${mainP.mo}/${mainP.y}</span></div>` : ''}
        ${main.lunar ? `<div class="muted small">${esc(main.lunar)}</div>` : ''}
        <div class="ie-venue">${esc(main.venue)}</div><div class="muted small">${esc(main.address)}</div></div>` : ''}
    </div></div></section>`;
}

function personCard(p, label) {
  return `<div class="person" data-reveal>
    ${safeUrl(p.photo) ? `<div class="person-photo"><img src="${esc(safeUrl(p.photo))}" alt="" loading="lazy"></div>` : ''}
    <div class="person-label">${esc(label)}</div>
    <div class="person-name">${esc(p.fullName || p.name)}</div>
    ${p.bio ? `<p class="person-bio">${nl2br(p.bio)}</p>` : ''}</div>`;
}

function renderCouple(ctx) {
  const { data, t } = ctx;
  return `<section class="s-couple"><div class="wrap">${secHead('', t.coupleTitle)}
    <div class="couple-grid">${personCard(data.groom, t.groomLabel)}<div class="couple-amp" aria-hidden="true">&amp;</div>${personCard(data.bride, t.brideLabel)}</div>
  </div></section>`;
}

function renderCountdown(ctx) {
  const { t } = ctx;
  if (!ctx.dateP) return '';
  const box = (k, label) => `<div class="cd-box"><b data-cd="${k}">00</b><span>${esc(label)}</span></div>`;
  return `<section class="s-countdown"><div class="wrap">${secHead('', t.countdownTitle)}
    <div class="countdown" data-reveal data-done="${esc(t.countdownDone)}">${box('d', t.countdownDays)}${box('h', t.countdownHours)}${box('m', t.countdownMinutes)}${box('s', t.countdownSeconds)}</div>
  </div></section>`;
}

function renderCalendar(ctx) {
  const p = ctx.dateP;
  if (!p) return '';
  const first = new Date(p.y, p.mo - 1, 1).getDay();
  const offset = (first + 6) % 7; // tuần bắt đầu thứ 2
  const days = new Date(p.y, p.mo, 0).getDate();
  const heads = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => `<div class="cal-h">${d}</div>`).join('');
  let cells = '';
  for (let i = 0; i < offset; i++) cells += '<div></div>';
  for (let d = 1; d <= days; d++) cells += `<div class="cal-day${d === p.d ? ' is-wed' : ''}"><span>${d}</span></div>`;
  return `<section class="s-calendar"><div class="wrap">${secHead('', ctx.t.calendarTitle)}
    <div class="calendar" data-reveal><div class="cal-month">Tháng ${p.mo} · ${p.y}</div><div class="cal-grid">${heads}${cells}</div></div>
  </div></section>`;
}

function renderEvents(ctx) {
  const { events, t, data } = ctx;
  if (!events.length) return '';
  const names = `${data.groom.name} & ${data.bride.name}`;
  const cards = events.map((ev) => {
    const p = parseDate(ev.date);
    const map = mapLink(ev);
    const embedQ = [ev.venue, ev.address].filter(Boolean).join(', ');
    return `<article class="event-card" data-reveal>
      ${safeUrl(ev.image) ? `<div class="event-img"><img src="${esc(safeUrl(ev.image))}" alt="" loading="lazy"></div>` : ''}
      <h3 class="event-title">${esc(ev.title)}</h3>
      ${ev.side ? `<div class="event-side">${esc(ev.side)}</div>` : ''}
      <div class="event-row"><span class="muted">${esc(t.eventTimeLabel)}</span>
        <div><b>${esc(ev.time || '')}</b>${p ? ` · ${weekday(p)}, ${fmtDate(p)}` : ''}${ev.lunar ? `<div class="muted small">${esc(ev.lunar)}</div>` : ''}</div></div>
      <div class="event-row"><span class="muted">${esc(t.eventPlaceLabel)}</span>
        <div><b>${esc(ev.venue || '')}</b>${ev.address ? `<div class="muted small">${nl2br(ev.address)}</div>` : ''}</div></div>
      ${ev.schedule ? `<ul class="event-schedule">${String(ev.schedule).split('\n').filter((l) => l.trim()).map((l) => {
        const m = l.match(/^\s*(\d{1,2}[:h]\d{2})\s*[-–:]?\s*(.*)$/);
        return m ? `<li><b>${esc(m[1])}</b><span>${esc(m[2])}</span></li>` : `<li><span>${esc(l)}</span></li>`;
      }).join('')}</ul>` : ''}
      ${ev.note ? `<p class="event-note">${nl2br(ev.note)}</p>` : ''}
      ${ev.showMap && embedQ ? `<div class="event-map"><iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(embedQ)}&z=15&output=embed"></iframe></div>` : ''}
      <div class="event-actions">
        ${map ? `<a class="btn btn-sm" href="${esc(map)}" target="_blank" rel="noopener">📍 ${esc(t.mapButton)}</a>` : ''}
        ${p ? `<a class="btn btn-sm btn-ghost" href="${esc(gcalLink(ev, names))}" target="_blank" rel="noopener">🗓 ${esc(t.calendarButton)}</a>` : ''}
      </div></article>`;
  }).join('');
  return `<section class="s-events"><div class="wrap">${secHead(t.eventsSubtitle, t.eventsTitle)}<div class="events-grid n${events.length}">${cards}</div></div></section>`;
}

function renderStory(ctx) {
  const items = (ctx.data.story || []).filter((s) => s.title || s.text);
  if (!items.length) return '';
  return `<section class="s-story"><div class="wrap">${secHead('', ctx.t.storyTitle)}<div class="timeline">
    ${items.map((s) => `<div class="tl-item" data-reveal>
      ${safeUrl(s.image) ? `<div class="tl-img"><img src="${esc(safeUrl(s.image))}" alt="" loading="lazy"></div>` : ''}
      <div class="tl-body">${s.date ? `<div class="tl-date">${esc(s.date)}</div>` : ''}<h3>${esc(s.title)}</h3><p>${nl2br(s.text)}</p></div></div>`).join('')}
  </div></div></section>`;
}

function renderAlbum(ctx) {
  const imgs = (ctx.data.album || []).map(safeUrl).filter(Boolean);
  if (!imgs.length) return '';
  return `<section class="s-album"><div class="wrap">${secHead('', ctx.t.albumTitle)}
    <div class="album-grid">${imgs.map((u, i) => `<a href="${esc(u)}" data-lb="${i}" data-reveal><img src="${esc(u)}" alt="" loading="lazy"></a>`).join('')}</div>
  </div></section>`;
}

function renderVideo(ctx) {
  const id = youtubeId(ctx.data.video);
  if (!id) return '';
  return `<section class="s-video"><div class="wrap">${secHead('', ctx.t.videoTitle)}
    <div class="video-box" data-reveal><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="video" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>
  </div></section>`;
}

function renderRsvp(ctx) {
  const { t, data, guest, previous } = ctx;
  if (!data.rsvp.enabled) return '';
  const maxP = guest && guest.max_people ? guest.max_people : Math.max(1, Number(data.rsvp.maxPeople) || 5);
  const prev = previous || {};
  const opts = Array.from({ length: maxP }, (_, i) => `<option value="${i + 1}" ${Number(prev.people) === i + 1 ? 'selected' : ''}>${i + 1} người</option>`).join('');
  const radio = (v, label) => `<label class="radio"><input type="radio" name="attending" value="${v}" ${prev.attending === v ? 'checked' : ''}><span>${esc(label)}</span></label>`;
  const dl = parseDate(data.rsvp.deadline);
  return `<section class="s-rsvp" id="rsvp"><div class="wrap">${secHead(t.rsvpSubtitle, t.rsvpTitle)}
    <form class="rsvp-form" data-reveal novalidate>
      ${guest ? `<input type="hidden" name="name" value="${esc(ctx.guestName)}"><div class="rsvp-guest">${esc(ctx.guestName)}</div>`
        : `<label class="field"><span>${esc(t.rsvpName)}</span><input name="name" required maxlength="120" autocomplete="name"></label>`}
      ${data.rsvp.askPhone ? `<label class="field"><span>${esc(t.rsvpPhone)}</span><input name="phone" inputmode="tel" maxlength="30" value="${esc(prev.phone || '')}"></label>` : ''}
      ${!guest && data.rsvp.askSide ? `<div class="field"><span>${esc(t.rsvpSide)}</span><div class="seg">
        <label><input type="radio" name="side" value="Nhà trai"><span>${esc(t.groomFamilyLabel)}</span></label>
        <label><input type="radio" name="side" value="Nhà gái"><span>${esc(t.brideFamilyLabel)}</span></label></div></div>` : ''}
      <div class="field"><span>${esc(t.rsvpAttending)}</span><div class="radios">${radio('yes', t.rsvpYes)}${radio('no', t.rsvpNo)}${radio('maybe', t.rsvpMaybe)}</div></div>
      <label class="field people-field"><span>${esc(t.rsvpPeople)}</span><select name="people">${opts}</select></label>
      <label class="field"><span>${esc(t.rsvpMessage)}</span><textarea name="message" rows="3" maxlength="1000">${esc(prev.message || '')}</textarea></label>
      <button class="btn btn-block" type="submit">${esc(previous ? t.rsvpUpdate : t.rsvpSubmit)}</button>
      ${dl ? `<p class="muted small center">${esc(t.rsvpDeadline)} ${fmtDate(dl)}</p>` : ''}
      <p class="rsvp-msg" role="status"></p>
    </form></div></section>`;
}

function renderWishes(ctx) {
  if (!ctx.data.wishes.enabled) return '';
  return `<section class="s-wishes"><div class="wrap">${secHead('', ctx.t.wishesTitle)}
    <div class="wishes" data-reveal data-empty="${esc(ctx.t.wishesEmpty)}"><div class="wish-list"></div></div></div></section>`;
}

function vietqr(a) {
  if (!a.bankBin || !a.accountNumber) return '';
  const q = new URLSearchParams({ accountName: a.accountName || '' });
  if (a.memo) q.set('addInfo', a.memo);
  return `https://img.vietqr.io/image/${encodeURIComponent(a.bankBin)}-${encodeURIComponent(a.accountNumber)}-compact2.png?${q}`;
}

function renderGift(ctx) {
  const { data, t, banks } = ctx;
  if (!data.gift.enabled) return '';
  const accs = (data.gift.accounts || []).filter((a) => a.accountNumber || a.qrImage);
  if (!accs.length) return '';
  return `<section class="s-gift" id="gift"><div class="wrap">${secHead(t.giftSubtitle, t.giftTitle)}
    <div class="gift-grid">${accs.map((a) => {
      const qr = safeUrl(a.qrImage) || vietqr(a);
      const bank = a.bankName || banks[a.bankBin] || '';
      return `<div class="gift-card" data-reveal>
        ${a.label ? `<div class="gift-label">${esc(a.label)}</div>` : ''}
        ${qr ? `<img class="gift-qr" src="${esc(qr)}" alt="QR" loading="lazy">` : ''}
        ${bank ? `<div class="muted">${esc(bank)}</div>` : ''}
        ${a.accountName ? `<div class="gift-name">${esc(a.accountName)}</div>` : ''}
        ${a.accountNumber ? `<div class="gift-acc"><code>${esc(a.accountNumber)}</code><button type="button" class="btn btn-sm btn-ghost" data-copy="${esc(a.accountNumber)}" data-done="${esc(t.giftCopied)}">${esc(t.giftCopy)}</button></div>` : ''}
      </div>`;
    }).join('')}</div></div></section>`;
}

function renderThanks(ctx) {
  const { t, data } = ctx;
  return `<section class="s-thanks"><div class="wrap" data-reveal>
    <h2 class="sec-title big">${esc(t.thanksTitle)}</h2>${ORN}
    <p class="muted">${nl2br(t.thanksBody)}</p>
    <div class="thanks-names">${esc(data.groom.name)} &amp; ${esc(data.bride.name)}</div>
    ${t.footer ? `<p class="small muted">${esc(t.footer)}</p>` : ''}</div></section>`;
}

// --------------------------------------------------------------- page
function fontsLink(tpl, theme) {
  const fams = [...tpl.fonts];
  if (theme.fontScript) fams.push(theme.fontScript);
  if (theme.fontSerif) fams.push(theme.fontSerif);
  const q = fams.map((f) => 'family=' + encodeURIComponent(f.includes(':') ? f : f).replace(/%20/g, '+').replace(/%3A/g, ':').replace(/%2C/g, ',').replace(/%3B/g, ';').replace(/%40/g, '@')).join('&');
  return `https://fonts.googleapis.com/css2?${q}&display=swap&subset=vietnamese`;
}

function renderInvitation({ project, data, templateId, guest = null, previous = null, preview = false, baseUrl = '', pageUrl = '' }) {
  const tpl = getTemplate(templateId) || getTemplate(data.theme.generalTemplate) || TEMPLATES[0];
  const t = data.texts;
  const guestName = guest ? `${guest.title || ''} ${guest.name}`.trim() : '';
  let events = (data.events || []).filter((e) => e && (e.title || e.venue));
  if (guest && guest.event_ids && guest.event_ids.length) {
    const only = events.filter((e) => guest.event_ids.includes(e.id));
    if (only.length) events = only;
  }
  const dateP = parseDate(data.weddingDate) || (events[0] && parseDate(`${events[0].date}T${events[0].time || '00:00'}`));
  const banks = Object.fromEntries(require('./defaults').BANKS);
  const ctx = { project, data, t, tpl, guest, guestName, previous, events, dateP, banks };
  const s = data.sections;
  const falling = data.effects.falling === 'auto' ? tpl.falling : data.effects.falling;

  const vars = { ...tpl.vars };
  if (data.theme.primary) vars['--primary'] = data.theme.primary;
  if (data.theme.accent) vars['--accent'] = data.theme.accent;
  if (data.theme.fontScript) vars['--font-script'] = `'${data.theme.fontScript.split(':')[0]}', cursive`;
  if (data.theme.fontSerif) vars['--font-serif'] = `'${data.theme.fontSerif.split(':')[0]}', serif`;
  const varCss = Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');

  const title = data.meta.title || `Thiệp cưới ${data.groom.name} & ${data.bride.name}`;
  const desc = data.meta.description || (guestName ? `Trân trọng kính mời ${guestName} tới dự lễ cưới của chúng tôi` : t.heroSubtitle);
  const ogImg = safeUrl(data.meta.image || data.heroImage);
  const ogAbs = ogImg && ogImg.startsWith('/') ? baseUrl + ogImg : ogImg;
  const bgImg = safeUrl(data.heroImage);

  const body = [
    s.cover && !preview ? '' : '',
    renderHero(ctx),
    s.quote ? renderQuote(ctx) : '',
    s.invite ? renderInvite(ctx) : '',
    s.couple ? renderCouple(ctx) : '',
    s.countdown ? renderCountdown(ctx) : '',
    s.calendar ? renderCalendar(ctx) : '',
    s.events ? renderEvents(ctx) : '',
    s.story ? renderStory(ctx) : '',
    s.album ? renderAlbum(ctx) : '',
    s.video ? renderVideo(ctx) : '',
    s.rsvp ? renderRsvp(ctx) : '',
    s.wishes ? renderWishes(ctx) : '',
    s.gift ? renderGift(ctx) : '',
    s.thanks ? renderThanks(ctx) : '',
  ].join('\n');

  const music = data.music.enabled && safeUrl(data.music.url) ? safeUrl(data.music.url) : '';
  const cfg = {
    slug: project.slug, code: guest ? guest.code : '', preview, falling, reveal: data.effects.reveal !== false,
    date: dateP ? `${dateP.y}-${pad(dateP.mo)}-${pad(dateP.d)}T${pad(dateP.h ?? 0)}:${pad(dateP.mi ?? 0)}:00+07:00` : '',
    music, hasCover: !!s.cover,
    texts: { rsvpThanks: t.rsvpThanks, wishesEmpty: t.wishesEmpty, yes: t.rsvpYes, no: t.rsvpNo, maybe: t.rsvpMaybe },
  };

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${ogAbs ? `<meta property="og:image" content="${esc(ogAbs)}">` : ''}
<meta name="theme-color" content="${esc(vars['--bg'])}">
${preview ? '' : '<meta name="robots" content="noindex">'}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fontsLink(tpl, data.theme)}">
<link rel="stylesheet" href="/invite/base.css?v=${ASSET_V}">
<style>:root{${varCss}}${tpl.css}</style>
</head>
<body class="tpl-${tpl.id} layout-${tpl.layout} ${s.cover ? 'has-cover locked' : ''}">
${tpl.layout === 'card' ? `<div class="page-bg" ${bgImg ? `style="--bg-img:url('${esc(bgImg)}')"` : ''}></div>` : ''}
${s.cover ? renderCover(ctx) : ''}
<main class="inv">
${body}
</main>
${music ? `<audio id="bgm" src="${esc(music)}" loop preload="none"></audio><button id="musicBtn" class="fab fab-music" type="button" aria-label="Bật/tắt nhạc"><span>♫</span></button>` : ''}
${s.gift && data.gift.enabled && (data.gift.accounts || []).some((a) => a.accountNumber || a.qrImage) ? `<a class="fab fab-gift" href="#gift" aria-label="${esc(t.giftButton)}">🎁</a>` : ''}
<div id="lightbox" class="lightbox" hidden><button class="lb-close" aria-label="Đóng">×</button><button class="lb-prev" aria-label="Trước">‹</button><img alt=""><button class="lb-next" aria-label="Sau">›</button></div>
${falling !== 'none' ? '<canvas id="falling" aria-hidden="true"></canvas>' : ''}
${data.effects.wishBubbles !== false && data.wishes.enabled ? '<div id="bubbles" aria-hidden="true"></div>' : ''}
<script>window.__INV__=${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script>
<script src="/invite/invite.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}

module.exports = { renderInvitation };
