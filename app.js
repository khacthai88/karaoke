'use strict';
const $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
const doc = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const ghi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const fold = s => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const clock = s => { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
const laId = s => typeof s === 'string' && /^[\w-]{11}$/.test(s);
function tuLink(s) {
  if (!/(^|[\/.\s])(youtube\.com|youtu\.be)\//i.test(s)) return null;
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})(?![\w-])/);
  return m ? m[1] : null;
}
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

/* ---------- Thông báo ---------- */
let baoHen;
function bao(t, link, lau) {
  clearTimeout(baoHen); $('bao').hidden = !t; $('bao').textContent = t || '';
  if (link) { const a = el('a', '', link.chu); a.href = link.url; a.target = '_blank'; a.rel = 'noopener'; $('bao').append(' ', a); }
  if (t && !lau) baoHen = setTimeout(() => { $('bao').hidden = true; }, link ? 12000 : 6000);
}

/* Phím tắt trên máy tính: cách để phát/dừng, R để thu/dừng thu */
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('hoi').open || e.target.closest?.('input:not([type=range]):not([type=checkbox]),textarea,select')) return;
  if (e.code === 'KeyR' && !tv) { e.preventDefault(); $('rec').click(); }
  else if (e.code === 'Space' && !e.target.closest?.('button,a,input')) {
    e.preventDefault(); if (dangThu()) return;
    if (tv) $('dk-choi').click(); else if (ct && !$('p-thu').hidden) $('pp').click(); else if (sanSang) try { tt === 1 ? player.pauseVideo() : player.playVideo(); } catch {}
  }
});

/* ---------- Chuyển mục ---------- */
/* Trên điện thoại, vào Cài đặt lúc không phát nhạc thì cất khung video cho rộng chỗ */
function anSan() { document.body.classList.toggle('an', !$('p-dat').hidden && tt !== 1 && tt !== 3 && !dangThu()); }
function mo(p) {
  for (const k of ['bai', 'cho', 'thu', 'dat']) $('p-' + k).hidden = k !== p;
  for (const b of $$('#thanh [data-p]')) b.dataset.p === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  doiChinh(p); anSan(); document.querySelector('main').scrollTop = 0;
}
for (const b of $$('#thanh [data-p]')) b.onclick = () => { if (b.dataset.p === 'thu' && !$('p-thu').hidden) dongCt(); mo(b.dataset.p); };

/* ---------- Sổ bài ---------- */
let them = doc('them', []); them = Array.isArray(them) ? them.filter(x => x && laId(x.id) && typeof x.t === 'string') : [];
/* Mỗi bài có vài bản karaoke. Bản đã chọn được nhớ theo tên bài. */
let chon = doc('chon', {}); if (!chon || typeof chon !== 'object' || Array.isArray(chon)) chon = {};
const SO = BAI.map(([t, a, v]) => ({ t, a, v, k: t + '|' + a, f: fold(t + ' ' + a), get id() { return laId(chon[this.k]) ? chon[this.k] : v[0][0]; } }));
const cuaBan = id => SO.find(x => chon[x.k] === id || x.v.some(v => v[0] === id)), goc = x => ({ id: x.id, t: x.t, a: x.a, ...(x.moi && { moi: true }) });
let xemBan = null;
let cho = [], bai = null, chiHuy = false;
const tatCa = () => [...them, ...SO];
let tv = null;
const hangCho = () => tv ? (tv.tt ? tv.tt.hang : []) : cho, dangHat = () => tv ? tv.tt && tv.tt.bai : bai;
function dong(x, nut, chu, viec) {
  const li = el('li', dangHat() && dangHat().id === x.id ? 'dang' : ''), b = el('button', 'bai'), i = el('img');
  i.src = 'https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg'; i.alt = ''; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; i.onerror = () => i.removeAttribute('src'); b.append(i);
  b.append(el('b', '', x.t), el('small', '', x.a || 'Bạn thêm')); b.onclick = () => bam(x);
  li.append(b);
  for (const [n, l, f] of nut) { const p = el('button', 'phu', n); p.setAttribute('aria-label', l + ' ' + x.t); p.onclick = f; li.append(p); }
  return li;
}
/* Bấm bài: đã chọn bản thì hát luôn, chưa thì cho xem các bản karaoke */
function bam(x) {
  if (!x.v || x.v.length < 2 || chon[x.k]) return hat(x);
  xemBan = x; ve(); document.querySelector('main').scrollTop = 0; if (matchMedia('(pointer:coarse)').matches) $('q').blur();
}
function xepCho(x) { if (tv) return tvHat(x); cho.push(goc(x)); veCho(); bao('Đã thêm "' + x.t + '" vào hàng chờ.'); }
function dongBan(x, [id, tua, kenh, dai]) {
  const li = el('li', dangHat() && dangHat().id === id ? 'dang' : ''), b = el('button', 'kq'), o = el('span', 'khung'), i = el('img'), y = { id, t: x.t, a: x.a };
  i.src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg'; i.alt = ''; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; i.onerror = () => i.removeAttribute('src');
  o.append(i); if (dai) o.append(el('span', 'dai', dai));
  b.append(o, el('span', 'tua', tua), el('small', '', kenh)); b.title = tua;
  b.onclick = () => { if (dangThu()) return bao('Đang thu. Bấm nút tròn để dừng trước khi đổi bài.'); if (x.k) { chon[x.k] = id; ghi('chon', chon); } else if (!tatCa().some(z => z.id === id)) { them.unshift(y); them = them.slice(0, 300); ghi('them', them); } hat(y); if (tv) ve(); };
  const p = el('button', 'phu', '+'); p.setAttribute('aria-label', 'Thêm vào hàng chờ ' + tua); p.onclick = () => xepCho(y); li.append(b, p); return li;
}
/* ---------- Tìm trực tiếp trên YouTube ----------
   Mỗi khoá có 100 lượt tìm một ngày, nên chỉ tự tìm khi kho không có bài, còn lại chờ bấm nút hoặc Enter; kết quả được nhớ 7 ngày. */
const KHOA_CHUNG = typeof KHOA === 'string' ? KHOA : '';
const HAN = 7 * 864e5, coKhoa = () => { if (laApp) return 'app'; const k = doc('khoa', ''); return (typeof k === 'string' && k) || KHOA_CHUNG; };
let nhoTim = doc('tim', {}), yt = null, hen = 0; if (!nhoTim || typeof nhoTim !== 'object' || Array.isArray(nhoTim)) nhoTim = {};
const cauTim = q => { const s = q.trim().replace(/\s+/g, ' ').slice(0, 90); return /karaoke|beat|instrumental/i.test(s) ? s : s + ' karaoke'; };
const chuThuong = s => new DOMParser().parseFromString(String(s), 'text/html').documentElement.textContent;
const doDai = s => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s || ''); if (!m) return ''; const h = +m[1] || 0, p = +m[2] || 0, g = String(+m[3] || 0).padStart(2, '0'); return h ? h + ':' + String(p).padStart(2, '0') + ':' + g : p + ':' + g; };
const CHUA_NOI = 'Phần tìm và lưu của app chưa kết nối. Đóng hẳn app rồi mở lại.';
async function goiYt(duong, t) {
  const r = await fetch('https://www.googleapis.com/youtube/v3/' + duong + '?' + new URLSearchParams({ ...t, key: coKhoa() }), { credentials: 'omit' });
  const j = await r.json(); if (r.ok) return j;
  const e = j.error || {}; throw { loi: [e.message, ...(e.errors || []).map(x => x.reason), ...(e.details || []).map(x => x.reason)].join(' ') };
}
async function timYt(q) {
  const cau = cauTim(q), f = fold(cau); if (!coKhoa() || (yt && yt.f === f && !yt.loi)) return;
  clearTimeout(hen); const x = yt = { f, ds: null, loi: '' }, cu = nhoTim[f];
  if (cu && Date.now() - cu.n < HAN && Array.isArray(cu.r)) { x.ds = cu.r; return ve(); }
  ve();
  try {
    const j = laApp ? null : await goiYt('search', { part: 'snippet', type: 'video', videoEmbeddable: 'true', videoSyndicated: 'true', maxResults: 16, regionCode: 'VN', q: cau });
    const ds = laApp ? await May.tim(cau) : (j.items || []).filter(i => i.id && laId(i.id.videoId)).map(i => [i.id.videoId, chuThuong(i.snippet.title).slice(0, 120), chuThuong(i.snippet.channelTitle).slice(0, 60), '']);
    if (ds.length && !laApp) try { const d = await goiYt('videos', { part: 'contentDetails', id: ds.map(v => v[0]).join() }); for (const i of d.items || []) { const v = ds.find(v => v[0] === i.id); if (v) v[3] = doDai(i.contentDetails.duration); } } catch {}
    x.ds = ds; nhoTim[f] = { n: Date.now(), r: ds };
    nhoTim = Object.fromEntries(Object.entries(nhoTim).filter(([, v]) => v && Date.now() - v.n < HAN).sort((a, b) => b[1].n - a[1].n).slice(0, 80)); ghi('tim', nhoTim);
  } catch (e) {
    const l = e && e.loi || '';
    x.loi = l === 'cau' ? CHUA_NOI : /quota|rateLimit/i.test(l) ? 'Hôm nay đã hết 100 lượt tìm YouTube. Khoảng 15 giờ sẽ có lại, trong lúc chờ dùng bài có sẵn hoặc Dán link.' : /referer|referrer/i.test(l) ? 'Khoá này chưa cho phép trang ' + location.host + '.' : /API key|keyInvalid|API_KEY/i.test(l) ? 'Khoá YouTube không đúng. Kiểm tra lại trong Cài đặt.' : /not been used|disabled|accessNotConfigured/i.test(l) ? 'Chưa bật YouTube Data API v3 cho khoá này.' : 'Không tìm được trên YouTube. Kiểm tra mạng rồi thử lại.';
  }
  if (yt === x) ve();
}
function henTim() {
  clearTimeout(hen); const q = $('q').value.trim(), tu = fold(q).split(' ').filter(Boolean);
  if (!coKhoa() || q.length < 3) return;
  const f = fold(cauTim(q)); if (nhoTim[f] && Date.now() - nhoTim[f].n < HAN) return void timYt(q);
  if (!laApp && SO.some(x => tu.every(w => x.f.includes(w)))) return;
  hen = setTimeout(() => { if (!xemBan && $('q').value.trim() === q) timYt(q); }, laApp ? 500 : 900);
}
const cauNay = () => xemBan ? xemBan.t + ' ' + (xemBan.a || '') : $('q').value;
function dongYt(x) {
  if (!yt || !cauNay().trim() || yt.f !== fold(cauTim(cauNay()))) return [];
  if (yt.loi) return [el('li', 'muc', yt.loi)]; if (!yt.ds) return [el('li', 'muc', 'Đang tìm trên YouTube…')];
  const co = new Set(x ? x.v.map(v => v[0]) : []), ds = yt.ds.filter(v => !co.has(v[0]));
  return ds.length ? [el('li', 'muc', 'Từ YouTube'), ...ds.map(v => dongBan(x || { t: v[1], a: v[2] }, v))] : [el('li', 'muc', 'YouTube không có thêm bản nào.')];
}
function nutYt(q) {
  const b = $('tim-yt'), co = coKhoa() && q.trim() && !(yt && !yt.loi && yt.f === fold(cauTim(q)));
  b.hidden = !co; b.textContent = xemBan ? 'Tìm thêm bản khác trên YouTube' : 'Tìm "' + (q.length > 24 ? q.slice(0, 24) + '…' : q) + '" trên YouTube'; b.onclick = () => timYt(q);
  if (coKhoa()) $('yt').textContent = laApp ? 'Mở app YouTube' : 'Mở YouTube ở tab khác';
}
$('khoa').value = doc('khoa', '') || '';
const veKhoa = () => { $('khoa-y').textContent = doc('khoa', '') ? 'Đang dùng khoá của bạn, 100 lượt tìm mỗi ngày.' : KHOA_CHUNG ? 'Đang dùng khoá chung của trang.' : 'Chưa có khoá, app chỉ tìm trong ' + SO.length + ' bài có sẵn.'; }; veKhoa();
$('khoa').onchange = () => { const k = $('khoa').value.trim(); if (k && !/^[\w-]{20,80}$/.test(k)) return void ($('khoa-y').textContent = 'Khoá này không đúng dạng. Sao chép lại nguyên khoá rồi dán.'); ghi('khoa', k); yt = null; veKhoa(); ve(); };
function ve() {
  const q = $('q').value.trim(), f = fold(q), tu = f.split(' ').filter(Boolean), huy = x => fold(x.t + ' ' + (x.a || '')).includes('ha an huy') || HUY.has(x.id) || (x.v && x.v.some(v => HUY.has(v[0])));
  const s = bai && cuaBan(bai.id); $('doi-ban').hidden = !s || s.v.length < 2;
  $('huy').setAttribute('aria-pressed', chiHuy);
  const ten = xemBan ? xemBan.t : q;
  $('yt').href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent((ten || (chiHuy ? 'Hà An Huy' : '')) + ' karaoke');
  $('yt').textContent = ten ? 'Tìm "' + (ten.length > 24 ? ten.slice(0, 24) + '…' : ten) + '" trên YouTube' : 'Tìm bài khác trên YouTube';
  if (xemBan) {
    const x = xemBan, li = el('li', 'dau'), b = el('button', 'chu', 'Về sổ bài hát'); b.onclick = () => { xemBan = null; ve(); }; li.append(b, el('b', '', x.t), el('small', '', x.a));
    $('goi').textContent = 'Chọn một bản để hát. Lần sau bấm tên bài là hát luôn bản này.';
    nutYt(x.t + ' ' + (x.a || '')); return $('bai').replaceChildren(li, ...x.v.map(v => dongBan(x, v)), ...dongYt(x));
  }
  const ds = tatCa().filter(x => { const g = x.f || fold(x.t + ' ' + (x.a || '')); return tu.every(w => g.includes(w)) && (!chiHuy || huy(x)); });
  if (f) { const hang = x => { const t = fold(x.t); return t.startsWith(f) ? 0 : (' ' + t).includes(' ' + f) ? 1 : 2; }; ds.sort((a, b) => hang(a) - hang(b)); }
  const hien = ds.map(x => dong(x, [
    ...(them.includes(x) ? [['×', 'Xoá khỏi sổ', () => { them = them.filter(y => y !== x); ghi('them', them); ve(); }]] : []),
    ['+', 'Thêm vào hàng chờ', () => xepCho(x)]]));
  const cac = q.length > 1 ? ds.filter(x => x.v).slice(0, 6).flatMap(x => x.v.map(v => dongBan(x, v))).slice(0, 24) : [];
  nutYt(q);
  if (cac.length) hien.push(el('li', 'muc', 'Các bản karaoke'), ...cac);
  const tuYt = dongYt(null); hien.push(...tuYt);
  $('goi').textContent = q && !ds.length ? (tuYt.length ? '' : coKhoa() ? 'Kho chưa có bài này.' : 'Kho chưa có bài này. Bấm nút dưới để tìm trên YouTube.') : q || chiHuy ? '' : 'Có sẵn ' + SO.length + ' bài. Gõ tới đâu hiện tới đó, không cần dấu.';
  $('bai').replaceChildren(...hien);
}
function veCho() {
  const ds = hangCho();
  $('cho').replaceChildren(...ds.map((x, i) => {
    const li = dong(x, [['×', 'Bỏ khỏi hàng chờ', () => { if (tv) return tvGui({ k: 'bo', u: x.u }); cho.splice(i, 1); veCho(); }]]);
    li.firstChild.onclick = () => { if (tv) return tvGui({ k: 'nhay', u: x.u }); if (dangThu()) return; cho.splice(i, 1); veCho(); hat(x); }; return li;
  }));
  $('cho-trong').hidden = ds.length > 0; $('so').hidden = !ds.length; $('so').textContent = ds.length;
}
$('q').oninput = () => { const id = tuLink($('q').value); xemBan = null; if (id) { $('q').value = ''; hatLink(id); } ve(); henTim(); };
$('q').onkeydown = e => { if (e.key === 'Enter') { if (coKhoa() && $('q').value.trim()) timYt($('q').value); $('q').blur(); } };
$('huy').onclick = () => { chiHuy = !chiHuy; xemBan = null; ve(); };
$('doi-ban').onclick = () => { xemBan = bai && cuaBan(bai.id); if (!xemBan) return; $('q').value = ''; mo('bai'); ve(); };
$('ngau').onclick = () => { const b = dangHat(), ds = tatCa().filter(x => !b || x.id !== b.id); hat(ds[Math.floor(Math.random() * ds.length)]); };
$('dan').onclick = async () => {
  if (laApp) { $('q').focus(); return bao('Giữ ngón tay trong ô tìm rồi chọn Dán. Nhanh hơn: trong app YouTube bấm Chia sẻ rồi chọn Ung Dung Karaoke.', null, true); }
  let s = '';
  try { s = await navigator.clipboard.readText(); } catch { $('q').focus(); return bao('Trình duyệt chưa cho đọc. Giữ ngón tay trong ô tìm rồi chọn Dán.'); }
  const id = tuLink(s); if (id) hatLink(id); else bao('Chưa thấy link YouTube. Vào YouTube, bấm Chia sẻ, Sao chép đường liên kết rồi thử lại.');
};
function hatLink(id) { const s = cuaBan(id); hat(s ? { id, t: s.t, a: s.a } : tatCa().find(x => x.id === id) || { id, t: 'Video YouTube', a: '', moi: true }); }

/* ---------- Video YouTube ---------- */
let player = null, sanSang = false, henPhat, tt = -1, daChay = false;
const ytCho = new Promise(ok => { window.onYouTubeIframeAPIReady = ok; });
function napYt() { const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { s.remove(); bao('Không vào được YouTube. Kiểm tra mạng rồi mở lại app.'); }; document.head.append(s); }
napYt();
const vt = () => { try { return player.getCurrentTime() || 0; } catch { return 0; } };
function hat(x, tu = 0) {
  if (tv) return tvHat(x);
  if ($('yt-app').checked) return moYt(x);
  if (dangThu()) return bao('Đang thu. Bấm nút tròn để dừng trước khi đổi bài.');
  if (nghe) dung();
  bai = goc(x); $('ten').textContent = x.t; ve(); phatVideo(x.id, tu);
}
/* Mở bằng app YouTube. Khi app đó đang nối với TV thì bài phát trên TV. */
function moYt(x) { const a = el('a'); a.href = 'https://www.youtube.com/watch?v=' + x.id; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }
function datYt(v) { $('yt-app').checked = v; document.body.classList.toggle('yt', v); }
/* Công tắc này không còn trong Cài đặt: ai từng bật thì tắt giúp, để bấm bài là hát ngay trong app */
datYt(false); if (doc('ytapp', false)) ghi('ytapp', false);
$('yt-app').onchange = () => { const v = $('yt-app').checked; ghi('ytapp', v); datYt(v); if (v && sanSang && !dangThu()) try { player.pauseVideo(); } catch {} };
async function phatVideo(id, tu) {
  clearTimeout(henPhat); bao(''); tt = -1; daChay = false;
  henPhat = setTimeout(() => { if (tt !== 1 && tt !== 3) bao('Bấm vào video để phát.', null, true); }, 4500);
  if (sanSang) amNhac();
  if (sanSang) return player.loadVideoById({ videoId: id, startSeconds: tu });
  if (player) { player.cho = [id, tu]; return; }
  player = { cho: [id, tu] };
  await ytCho;
  const o = el('div'); $('trong').hidden = true; $('man').append(o); const [i, s] = player.cho;
  const p = new YT.Player(o, { width: '100%', height: '100%', videoId: i,
    playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: Math.floor(s), origin: location.origin },
    events: {
      onReady: () => { const c = player.cho; player = p; sanSang = true; amNhac(); if (c[0] !== i) p.loadVideoById({ videoId: c[0], startSeconds: c[1] }); else p.playVideo(); },
      onStateChange: e => doiTt(e.data), onError: e => loiVideo(e.data) } });
}
/* Nghe lại thì theo thanh Nhạc nền, hát thì mở hết */
function amNhac() { try { player.setVolume(nghe && nghe.kem ? so('nhac') : 100); } catch {} }
function loiVideo(ma) {
  clearTimeout(henPhat); if (thu) dungThu();
  bao(ma === 100 ? 'Video này đã bị xoá hoặc để riêng tư.' : 'Video này không cho phát ngoài YouTube. Chọn bản khác nhé.', bai && { chu: 'Mở trên YouTube', url: 'https://www.youtube.com/watch?v=' + bai.id });
}
function doiTt(s) {
  /* YouTube có thể báo 'hết' lần nữa của bài cũ ngay khi mở bài mới */
  if (s === 0 && !daChay) return;
  tt = s; anSan();
  if (s === 1) {
    daChay = true;
    clearTimeout(henPhat); if ($('bao').textContent.startsWith('Bấm vào video')) bao(''); giuSang();
    if (bai && bai.moi) { let t = ''; try { t = player.getVideoData().title; } catch {} if (t) { bai = { id: bai.id, t: t.slice(0, 120), a: '' }; them.unshift(bai); them = them.slice(0, 300); ghi('them', them); $('ten').textContent = bai.t; if (thu) thu.ten = bai.t; ve(); } }
  }
  if (thu && thu.nhac) thu.on = s === 1;
  if (nghe && nghe.kem) { if (s === 1) tiengTheoVideo(); else if (s === 2 && nghe.src) dung(); else if (s !== 1) ngatTieng(); }
  if (s === 0) { if (thu) dungThu(); else if (nghe) dung(); else if (cho.length) { const x = cho.shift(); veCho(); hat(x); } }
}
setInterval(() => {
  let p = 0; if (sanSang && bai) try { const d = player.getDuration(); if (d) p = vt() / d * 100; } catch {}
  $('ten').style.setProperty('--p', p.toFixed(1) + '%');
}, 400);

/* ---------- Giữ màn hình sáng ---------- */
let khoa = null;
async function giuSang() { try { if (!khoa && navigator.wakeLock && document.visibilityState === 'visible') { khoa = await navigator.wakeLock.request('screen'); khoa.onrelease = () => { khoa = null; }; } } catch {} }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (thu) dungThu('App bị ẩn nên bản thu dừng ở đây.'); if (nghe) dung(); tatTho(); }
  else if (thu || tt === 1) giuSang();
});

/* ---------- Thu giọng ---------- */
const camMic = laApp ? 'Chưa được phép dùng micro. Vào Cài đặt của điện thoại, Ứng dụng, Ung Dung Karaoke, Quyền, cho phép Micrô rồi thử lại.' : 'Chưa được phép dùng micro. Vào phần quyền của trang trong trình duyệt, cho phép Micrô rồi thử lại.';
let ctx = null, thu = null, ban = false, loa = doc('loa', null);
const dangThu = () => !!thu || ban;
const phien = k => { try { if (navigator.audioSession) navigator.audioSession.type = k; } catch {} };
function mayTieng() {
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.onstatechange = () => { if (ctx.state === 'interrupted' && thu) dungThu('Có cuộc gọi hoặc app khác chen vào nên bản thu dừng ở đây.'); }; }
  return Promise.race([ctx.resume().catch(() => {}), new Promise(ok => setTimeout(ok, 1000))]);
}
$('rec').onclick = () => { if (tv) return; if (thu) return dungThu(); if (ban) return; if (loa === null) return $('hoi').showModal(); batThu(); };
for (const b of $$('[data-hoi]')) b.onclick = () => { $('hoi').close(); if (b.dataset.hoi) { datLoa(b.dataset.hoi === '1'); batThu(); } };
async function batThu() {
  if (!navigator.mediaDevices || !window.AudioWorkletNode) return bao('Trình duyệt này không thu được. Mở bằng Chrome hoặc Safari bản mới.');
  ban = true; tatTho(); if (nghe) dung(); $('gio').textContent = '';
  let s;
  try {
    phien('play-and-record');
    const chay = mayTieng();
    s = await navigator.mediaDevices.getUserMedia({ audio: kieuMic() });
    await chay; await mayTieng();
    if (!ctx.coThu) { await ctx.audioWorklet.addModule('thu.js'); ctx.coThu = true; }
    const src = ctx.createMediaStreamSource(s), w = new AudioWorkletNode(ctx, 'thu', { numberOfOutputs: 1 }), cam = ctx.createGain();
    cam.gain.value = 0; src.connect(w); w.connect(cam); cam.connect(ctx.destination);
    const x = { s, src, w, cam, mon: null, sr: ctx.sampleRate, khoi: [], n: 0, dinh: 0, lech: [], on: !bai, nhac: !!bai, vid: bai ? bai.id : null, ten: bai ? bai.t : 'Hát không nhạc', loa: !!loa };
    w.port.onmessage = e => {
      const d = e.data; let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); x.dinh = m;
      if (thu !== x || !x.on) return;
      const i16 = new Int16Array(d.length); for (let i = 0; i < d.length; i++) i16[i] = Math.max(-1, Math.min(1, d[i])) * 32767;
      x.khoi.push(i16); x.n += i16.length;
      if (x.n > x.sr * 600) dungThu('Bản thu tối đa 10 phút nên dừng ở đây.');
    };
    s.getAudioTracks()[0].onended = () => { if (thu === x) dungThu('Micro bị ngắt nên bản thu dừng ở đây.'); };
    noiMon(x); dsMic(s); thu = x; ban = false; veVach(); $('rec').setAttribute('aria-pressed', 'true'); $('rec').setAttribute('aria-label', 'Dừng thu'); giuSang(); document.body.classList.add('thu'); document.querySelector('main').scrollTop = 0; veThu();
    if (bai) phatVideo(bai.id, 0);
  } catch (e) {
    ban = false; phien('auto'); if (s) s.getTracks().forEach(t => t.stop());
    bao(e.name === 'NotAllowedError' ? camMic : e.name === 'NotFoundError' ? 'Không tìm thấy micro.' : 'Không mở được micro. Đóng app khác đang dùng micro rồi thử lại.');
  }
}
/* ---------- Chọn, thử và nghe micro ---------- */
let tho = null, moTho = false;
const kieuMic = () => { const id = doc('mic', ''); return { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(typeof id === 'string' && id && { deviceId: { ideal: id } }) }; };
async function dsMic(s) {
  let ds = []; try { ds = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.label); } catch {}
  if (!ds.length) return;
  const dang = s && s.getAudioTracks()[0] ? s.getAudioTracks()[0].getSettings().deviceId : doc('mic', '');
  $('mics').replaceChildren(...ds.map(d => { const o = el('option', '', d.label); o.value = d.deviceId; return o; }));
  $('mics').value = ds.some(d => d.deviceId === dang) ? dang : ds[0].deviceId;
}
/* Nghe giọng mình qua đúng các thanh Giọng hát, Echo, Độ vang */
function noiMon(x) {
  const can = $('mon').checked && !loa;
  if (can && !x.mon) { x.mon = ctx.createGain(); x.mon.gain.value = 0.8; x.dat = chuoi(ctx, x.src, x.mon, true); x.mon.connect(ctx.destination); }
  else if (!can && x.mon) { x.mon.disconnect(); x.mon = x.dat = null; }
}
async function batTho() {
  if (tho || moTho || dangThu()) return;
  if (!navigator.mediaDevices) return bao('Trình duyệt này không dùng được micro.');
  moTho = true; let s;
  try {
    phien('play-and-record'); const chay = mayTieng();
    s = await navigator.mediaDevices.getUserMedia({ audio: kieuMic() }); await chay; await mayTieng();
    if (dangThu()) return s.getTracks().forEach(t => t.stop());
    const src = ctx.createMediaStreamSource(s), an = ctx.createAnalyser(); an.fftSize = 2048; src.connect(an);
    tho = { s, src, an, mau: new Float32Array(2048), dinh: 0, mon: null }; s.getAudioTracks()[0].onended = tatTho;
    noiMon(tho); $('thu-mic').textContent = 'Tắt micro'; dsMic(s); veVach();
  } catch (e) {
    phien('auto'); if (s) s.getTracks().forEach(t => t.stop());
    bao(e.name === 'NotAllowedError' ? camMic : e.name === 'NotFoundError' ? 'Không tìm thấy micro.' : 'Không mở được micro. Đóng app khác đang dùng micro rồi thử lại.');
  } finally { moTho = false; }
}
function tatTho() {
  const x = tho; if (!x) return; tho = null; x.s.getTracks().forEach(t => { t.onended = null; t.stop(); }); x.src.disconnect(); if (x.mon) x.mon.disconnect();
  $('thu-mic').textContent = 'Thử micro'; if (!dangThu()) phien('auto');
}
$('thu-mic').onclick = () => tho ? tatTho() : batTho();
$('mics').onchange = () => { ghi('mic', $('mics').value); if (dangThu()) return bao('Micro mới sẽ dùng từ lần thu sau.'); if (tho) { tatTho(); batTho(); } };
let dangVe = false;
function veVach() { if (!dangVe) { dangVe = true; requestAnimationFrame(vach); } }
function vach() {
  const x = thu || tho;
  if (x && x.an) { x.an.getFloatTimeDomainData(x.mau); let m = 0; for (const v of x.mau) m = Math.max(m, Math.abs(v)); x.dinh = Math.max(m, x.dinh * 0.9); }
  const d = x ? Math.min(1, x.dinh) : 0;
  $('vach-am').style.transform = 'scaleX(' + (d ? Math.max(0, 1 + 20 * Math.log10(Math.max(d, 1e-4)) / 50) : 0).toFixed(3) + ')'; $('vach-am').classList.toggle('to', d > 0.9);
  if (x) requestAnimationFrame(vach); else dangVe = false;
}
let vtCu = 0;
function veThu() {
  const x = thu; if (!x) return;
  $('rec').style.setProperty('--to', Math.min(1, x.dinh * 1.4).toFixed(2)); x.dinh *= 0.9;
  $('gio').textContent = $('hat-gio').textContent = x.on || x.n ? clock(x.n / x.sr) : 'Chờ video';
  $('hat-vach').firstChild.style.transform = $('vach-am').style.transform; $('hat-vach').firstChild.className = $('vach-am').className;
  if (x.on && x.nhac && performance.now() - vtCu > 250) { vtCu = performance.now(); x.lech.push(vt() - x.n / x.sr); }
  requestAnimationFrame(veThu);
}
/* Hát hỏng thì thu lại từ đầu. Đã thu hơn 10 giây thì hỏi lại một lần. */
let boTimer = 0;
function henBo(v) { clearTimeout(boTimer); $('hat-lai').classList.toggle('hoi', !!v); $('hat-lai').textContent = v ? 'Bấm lần nữa để bỏ bản này' : 'Hát lại từ đầu'; if (v) boTimer = setTimeout(henBo, 4000); }
$('hat-lai').onclick = () => { if (!thu) return; if (thu.n > thu.sr * 10 && !$('hat-lai').classList.contains('hoi')) return henBo(true); dungThu('', true); batThu(); };
const giua = a => a.length ? a.slice().sort((p, q) => p - q)[a.length >> 1] : 0;
async function dungThu(lyDo, bo) {
  const x = thu; if (!x) return; thu = null; ban = true; document.body.classList.remove('thu'); henBo();
  x.s.getTracks().forEach(t => { t.onended = null; t.stop(); }); x.src.disconnect(); x.w.disconnect(); x.cam.disconnect(); if (x.mon) x.mon.disconnect(); x.w.port.onmessage = null; phien('auto');
  $('rec').removeAttribute('aria-pressed'); $('rec').setAttribute('aria-label', 'Thu giọng'); $('rec').style.removeProperty('--to'); $('gio').textContent = '';
  clearTimeout(henPhat); if (x.nhac && sanSang) try { player.pauseVideo(); } catch {}
  if (bo) { ban = false; return; }
  if (x.n < x.sr) { ban = false; return bao('Bản thu ngắn quá nên không lưu.'); }
  const am = new Int16Array(x.n); let p = 0; for (const k of x.khoi) { am.set(k, p); p += k.length; } x.khoi = null;
  const tin = { ten: x.ten, vid: x.vid, ngay: Date.now(), sr: x.sr, dai: x.n / x.sr, lech: giua(x.lech), loa: x.loa };
  let giu = true;
  try { tin.id = await luuBan(tin, am.buffer); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch { giu = false; }
  ban = false; mo('thu'); await moCt(tin, am);
  bao(!giu ? 'Máy không lưu được bản thu này. Tạo file để lưu ngay kẻo mất.' : lyDo || 'Đã lưu bản thu trong app.', null, !giu);
}
addEventListener('beforeunload', e => { if (thu || ban) e.preventDefault(); });

/* ---------- Kho bản thu trong máy ---------- */
let khoMo;
const kho = () => khoMo ||= new Promise((ok, no) => {
  const r = indexedDB.open('karaoke', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('tin', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('am'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => { khoMo = null; no(r.error); };
});
async function lam(che, f) {
  const t = (await kho()).transaction(['tin', 'am'], che);
  return new Promise((ok, no) => { let kq; t.oncomplete = () => ok(kq); t.onerror = t.onabort = () => no(t.error); f(t.objectStore('tin'), t.objectStore('am'), v => { kq = v; }); });
}
const luuBan = (tin, am) => lam('readwrite', (T, A, ra) => { T.add(tin).onsuccess = e => { ra(e.target.result); A.put(am, e.target.result); }; });
const suaTin = tin => tin.id && lam('readwrite', T => T.put(tin)).catch(() => {});
async function veThuDs() {
  let ds = []; try { ds = await lam('readonly', (T, A, ra) => { T.getAll().onsuccess = e => ra(e.target.result); }); } catch {}
  $('thu').replaceChildren(...ds.reverse().map(x => {
    const li = el('li'), b = el('button', 'bai');
    b.append(el('b', '', x.ten), el('small', '', new Date(x.ngay).toLocaleString('vi-VN', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + ', dài ' + clock(x.dai))); b.onclick = () => moCt(x);
    li.append(b); return li;
  }));
  $('thu-trong').hidden = ds.length > 0;
}

/* ---------- Một bản thu: lọc, nghe lại, xuất file ---------- */
let ct = null, nghe = null, file = null;
const nutTao = laApp ? 'Lưu vào điện thoại' : 'Tạo file để lưu';
const KEO = ['voice', 'nhac', 'echo', 'verb', 'sync', 'loc', 'choi'], so = id => +$(id).value;
const GOC = l => l ? { voice: 100, nhac: 70, echo: 0, verb: 0, sync: 0, loc: 0, choi: 0, can: true } : { voice: 120, nhac: 70, echo: 30, verb: 25, sync: 100, loc: 50, choi: 50, can: true };
async function moCt(tin, am) {
  dung(); ct = { tin, am: tin.id ? null : am, buf: null, lv: 1, luot: 0 }; $('kho').hidden = true; $('ct').hidden = false; $('ct-ten').value = tin.ten;
  doiChinh(); $('kem').checked = !tin.loa && !!tin.vid;
  $('pos').max = tin.dai; $('pos').value = 0; veKeo(mucCua(tin)); viTri(); document.querySelector('main').scrollTop = 0;
  $('ghi-chu').textContent = tin.loa ? 'File có cả giọng và nhạc phát ra loa.' : 'File chỉ có giọng hát, vì trình duyệt không cho thu nhạc từ video.';
  await locLai(am);
}
function dongCt() { dung(); boFile(); ct = null; doiChinh(); $('ct').hidden = true; $('kho').hidden = false; veThuDs(); }
$('ve').onclick = dongCt;
$('ct-ten').onchange = () => { const t = $('ct-ten').value.trim(); if (t) { ct.tin.ten = t; suaTin(ct.tin); boFile(); } else $('ct-ten').value = ct.tin.ten; };
const mucCua = t => t.chinh || doc('chinh' + +!!t.loa, null) || GOC(t.loa);
function anHang() { $('kem-o').hidden = $('sync-o').hidden = ct.tin.loa || !ct.tin.vid; $('nhac-o').hidden = $('kem-o').hidden || laIos; }
/* Cùng một bảng chỉnh, dùng cho bản thu đang mở hoặc cho mức mặc định trong Cài đặt */
const rong = matchMedia('(min-width:900px) and (min-height:561px)'); let oDat = false, muc = 'bai';
function doiChinh(p) {
  const to = rong.matches; if (p) muc = p;
  if (!to && p === 'dat') dung();
  $(to ? 'ban-mic' : 'dat-mic').append($('mic-o')); $(to ? 'ban-chinh' : muc === 'dat' ? 'dat-chinh' : 'ct-chinh').append($('chinh'));
  $('dat-am').hidden = to; $('mon-o').hidden = !!loa; oDat = !ct || (!to && muc === 'dat');
  $('ban-y').textContent = ct ? 'Đang chỉnh bản thu "' + ct.tin.ten + '"' : 'Dùng cho các bản thu sau, thu xong vẫn chỉnh được';
  if (oDat) { $('sync-o').hidden = !!loa; $('nhac-o').hidden = !!loa || laIos; veKeo(mucCua({ loa })); } else { anHang(); veKeo(mucCua(ct.tin)); }
}
rong.onchange = () => doiChinh();
function anBan(v) { document.body.classList.toggle('gon', v); $('an-ban').setAttribute('aria-expanded', !v); }
$('an-ban').onclick = () => { const v = !document.body.classList.contains('gon'); anBan(v); ghi('gon', v); };
anBan(doc('gon', false) === true);
function veKeo(c) {
  c = { ...c }; if (c.choi === undefined) c.loc = c.choi = Math.round((c.loc ?? 0.5) * 100);
  for (const k of KEO) { const r = $(k); r.value = c[k] ?? r.defaultValue; mucKeo(r); }
  $('can').checked = c.can !== false;
}
function mucKeo(r) { r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%'); const o = r.parentElement.querySelector('output'); if (o) o.textContent = r.value + (r.id === 'sync' ? ' ms' : '%'); }
function nhoChinh() {
  const c = { can: $('can').checked }; for (const k of KEO) c[k] = so(k);
  if (oDat) return ghi('chinh' + +!!loa, c);
  ct.tin.chinh = c; ghi('chinh' + +ct.tin.loa, c); suaTin(ct.tin);
}
const nhanChinh = () => { for (const x of [thu, tho]) if (x && x.dat) x.dat(); if (oDat) return; boFile(); if (nghe && nghe.dat) nghe.dat(); if (nghe) amNhac(); };
for (const k of KEO) {
  $(k).oninput = () => { mucKeo($(k)); if (k !== 'loc' && k !== 'choi') nhanChinh(); };
  $(k).onchange = () => { nhoChinh(); if (oDat) return; if (k === 'loc' || k === 'choi') { dung(); locLai(ct.am); } else if (k === 'sync' && nghe && nghe.src && nghe.kem) tiengTheoVideo(); };
}
$('can').onchange = () => { nhoChinh(); nhanChinh(); };
$('macdinh').onclick = () => {
  const cu = so('loc') + '/' + so('choi'); veKeo(GOC(oDat ? loa : ct.tin.loa)); nhoChinh(); nhanChinh();
  if (!oDat && cu !== so('loc') + '/' + so('choi')) { dung(); locLai(ct.am); }
};
$('mon').checked = doc('mon', false) === true; $('mon').onchange = () => { ghi('mon', $('mon').checked); for (const x of [thu, tho]) if (x) noiMon(x); };
async function locLai(am) {
  const c = ct, luot = ++c.luot; boFile(); c.buf = null; $('pp').disabled = $('tao').disabled = true; $('pp').textContent = 'Đang xử lý';
  try {
    if (!am) am = await lam('readonly', (T, A, ra) => { A.get(c.tin.id).onsuccess = e => ra(e.target.result); });
    const vao = new Int16Array(am.buffer || am).slice(), m = mucCua(c.tin), a = (m.choi === undefined ? (m.loc ?? 0.5) * 100 : m.loc) / 100, b = m.choi === undefined ? a : m.choi / 100;
    const r = await new Promise((ok, no) => {
      const w = new Worker('loc.js'), het = f => v => { w.terminate(); f(v); };
      w.onmessage = het(e => ok(e.data)); w.onerror = het(no); w.postMessage({ am: vao, sr: c.tin.sr, a, b }, [vao.buffer]);
    });
    if (ct !== c || c.luot !== luot) return;
    mayTieng(); const d = ctx.createBuffer(1, r.x.length, c.tin.sr); d.copyToChannel(r.x, 0); c.buf = d;
    c.lv = r.v == null ? 1 : Math.pow(10, Math.min(18, Math.max(-12, -22 - r.v)) / 20);
    $('pp').disabled = $('tao').disabled = false; $('pp').textContent = 'Nghe lại';
  } catch { if (ct === c && c.luot === luot) { $('pp').textContent = 'Lỗi'; bao('Không mở được bản thu này. Thử đóng bớt app khác rồi mở lại.'); } }
}
function vangDem(c) { const n = Math.floor(c.sampleRate * 1.2), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); return b; }
function chuoi(c, src, ra, song) {
  const l = !song && ct.tin.loa, vao = c.createGain(), hp = c.createBiquadFilter(), nen = c.createDynamicsCompressor(), g = c.createGain(), dl = c.createDelay(1), fb = c.createGain(), eg = c.createGain(), cv = c.createConvolver(), vg = c.createGain();
  hp.type = 'highpass'; hp.frequency.value = l ? 40 : 90; nen.threshold.value = -22; nen.ratio.value = l ? 1.5 : 3; dl.delayTime.value = 0.26; fb.gain.value = 0.35; cv.buffer = vangDem(c);
  src.connect(vao); vao.connect(hp); hp.connect(nen); nen.connect(g); g.connect(ra); g.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(eg); eg.connect(ra); g.connect(cv); cv.connect(vg); vg.connect(ra);
  if (c !== ctx && !so('verb')) g.disconnect(cv);
  const dat = () => { vao.gain.value = !song && $('can').checked ? ct.lv : 1; g.gain.value = so('voice') / 100; eg.gain.value = so('echo') / 100 * 0.8; vg.gain.value = so('verb') / 100; };
  dat(); return dat;
}
function ngatTieng() { if (nghe && nghe.src) { try { nghe.src.stop(); } catch {} nghe.ra.disconnect(); nghe.src = null; } }
function dung() { if (!nghe) return; const k = nghe.kem; ngatTieng(); clearTimeout(nghe.hen); clearInterval(nghe.dem); nghe = null; if (ct && ct.buf) $('pp').textContent = 'Nghe lại'; if (k && sanSang) try { player.pauseVideo(); } catch {} }
function phatTieng(t) {
  ngatTieng(); const src = ctx.createBufferSource(), ra = ctx.createGain(), t0 = ctx.currentTime + 0.04, vao = t + (nghe.kem ? so('sync') / 1000 : 0);
  src.buffer = ct.buf; ra.gain.value = 0.8; ra.connect(ctx.destination); nghe.dat = chuoi(ctx, src, ra);
  src.start(t0 + Math.max(0, -vao), Math.max(0, vao)); Object.assign(nghe, { src, ra, t0, t });
}
/* Video chạy trước, giọng bám theo mốc giờ của video; đo thêm một giây rồi chỉnh lại nếu lệch */
function tiengTheoVideo() {
  const n = nghe, moc = () => vt() - ct.tin.lech; phatTieng(moc() + 0.04); clearTimeout(n.hen); clearInterval(n.dem);
  const do_ = []; n.dem = setInterval(() => { if (nghe === n && n.src) do_.push(moc() - (n.t + ctx.currentTime - n.t0)); }, 150);
  n.hen = setTimeout(() => { clearInterval(n.dem); const l = giua(do_); if (nghe === n && n.src && Math.abs(l) > 0.05) phatTieng(n.t + ctx.currentTime - n.t0 + 0.04 + l); }, 1300);
}
$('pp').onclick = async () => {
  if (nghe) return dung(); if (dangThu()) return bao('Đang thu. Dừng thu trước đã.');
  phien('playback'); await mayTieng(); let t = +$('pos').value; if (t >= ct.tin.dai - 0.3) t = 0;
  nghe = { kem: $('kem').checked && !$('kem-o').hidden && !tv }; $('pp').textContent = 'Tạm dừng';
  if (nghe.kem) { bai = tatCa().find(x => x.id === ct.tin.vid) || { id: ct.tin.vid, t: ct.tin.ten }; $('ten').textContent = bai.t; phatVideo(ct.tin.vid, Math.max(0, t + ct.tin.lech)); } else phatTieng(t);
};
$('kem').onchange = dung;
const viTri = () => { mucKeo($('pos')); $('pt').textContent = clock(+$('pos').value) + ' / ' + clock(ct ? ct.tin.dai : 0); };
$('pos').oninput = () => { if (nghe) nghe.keo = true; viTri(); };
$('pos').onchange = () => { if (!nghe) return; nghe.keo = false; const t = +$('pos').value; if (nghe.kem) { ngatTieng(); try { player.seekTo(t + ct.tin.lech, true); player.playVideo(); } catch {} clearTimeout(nghe.hen); nghe.hen = setTimeout(() => { if (nghe && !nghe.src && tt === 1) tiengTheoVideo(); }, 700); } else phatTieng(t); };
setInterval(() => { if (!nghe || !nghe.src || nghe.keo) return; const t = nghe.t + Math.max(0, ctx.currentTime - nghe.t0); $('pos').value = Math.min(t, ct.tin.dai); viTri(); if (t >= ct.tin.dai) { dung(); $('pos').value = 0; viTri(); } }, 200);

function boFile() { if (file) URL.revokeObjectURL(file.url); file = null; $('tao').hidden = false; $('tao').textContent = nutTao; $('gui').hidden = $('tai').hidden = true; }
function wav(b) {
  const x = b.getChannelData(0), n = x.length, v = new DataView(new ArrayBuffer(44 + n * 2)); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(x[i]));
  const k = p > 0.98 ? 0.98 / p : 1, s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, x[i] * k * 32767, true);
  return v.buffer;
}
$('tao').onclick = async () => {
  const c = ct; dung(); $('tao').disabled = true; $('tao').textContent = c.tin.dai > 90 ? 'Đang tạo file, chờ một lát…' : 'Đang tạo file…';
  try {
    const sr = c.tin.sr, o = new OfflineAudioContext(1, Math.ceil((c.tin.dai + 1.5) * sr), sr), src = o.createBufferSource(); src.buffer = c.buf; chuoi(o, src, o.destination); src.start(0);
    const kq = wav(await o.startRendering()); if (ct !== c) return;
    const d = new Date(c.tin.ngay), hai = n => String(n).padStart(2, '0'), ten = (c.tin.ten.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Ban thu') + ` ${d.getFullYear()}-${hai(d.getMonth() + 1)}-${hai(d.getDate())} ${hai(d.getHours())}${hai(d.getMinutes())}.wav`;
    if (laApp) {
      $('tao').textContent = 'Đang lưu…'; const uri = await May.luu(ten, new Blob([kq])); if (ct !== c) return;
      file = { uri, url: '' }; $('tao').hidden = true; $('gui').hidden = false; bao('Đã lưu vào thư mục Music/Ung Dung Karaoke trên điện thoại.'); $('tao').disabled = false; return;
    }
    const f = new File([kq], ten, { type: 'audio/wav' }); file = { f, url: URL.createObjectURL(f) };
    $('tai').href = file.url; $('tai').download = ten; $('tai').hidden = false; $('tao').hidden = true; $('gui').hidden = !(navigator.canShare && navigator.canShare({ files: [f] }));
  } catch (e) { bao(e && e.loi === 'cau' ? CHUA_NOI : laApp ? 'Không lưu được file. Kiểm tra bộ nhớ điện thoại rồi thử lại.' : 'Không tạo được file. Đóng bớt app khác rồi thử lại.'); $('tao').textContent = nutTao; }
  $('tao').disabled = false;
};
$('gui').onclick = async () => { if (laApp) return May.bao({ k: 'gui', uri: file.uri }); try { await navigator.share({ files: [file.f] }); } catch (e) { if (e.name !== 'AbortError') bao('Không mở được bảng chia sẻ. Dùng nút Tải về máy.'); } };
$('xoa').onclick = async () => { if (!confirm('Xoá hẳn bản thu "' + ct.tin.ten + '"?')) return; const id = ct.tin.id; if (id) await lam('readwrite', (T, A) => { T.delete(id); A.delete(id); }).catch(() => {}); dongCt(); };

/* ---------- Nối với TV: TV giữ hàng chờ và phát, máy này chỉ gửi lệnh ---------- */
const TV_DC = location.origin + location.pathname.replace(/[^/]*$/, '') + 'tv';
$('tv-dc').textContent = TV_DC.replace(/^https?:\/\//, '');
$('noi-tv').onclick = () => { mo('dat'); $('h-tv').scrollIntoView(); };
function noiTv(ma) {
  if (dangThu()) return bao('Đang thu. Dừng thu rồi quét lại mã TV.');
  if (tv && tv.ma === ma) return tv.noi.lai();
  if (tv) tv.noi.dong(); if (nghe) dung(); clearTimeout(henPhat); if (sanSang) try { player.pauseVideo(); } catch {}
  const x = { ma, tt: null, luc: 0, tu: Date.now(), moi: new Set(), loi: null, tram: 0 };
  x.noi = Noi.mo(ma, 'dt', m => { if (tv === x) tvNhan(m); }, n => { x.tram = n; if (tv !== x) return; if (n) x.noi.gui({ k: 'hoi' }); veTv(); });
  tv = x; document.body.classList.add('tv'); $('dk').hidden = false; $('man').hidden = $('bang').hidden = true; bao(''); mo('bai'); ve(); veCho(); veTv();
}
function ngatTv() {
  if (!tv) return; tv.noi.dong(); tv = null; document.body.classList.remove('tv'); $('dk').hidden = true; $('man').hidden = $('bang').hidden = false;
  const c = doc('tv', null); if (c) { c.tuNoi = 0; ghi('tv', c); } veTvCu(); ve(); veCho(); bao('Đã ngắt. TV vẫn hát tiếp hàng chờ.');
}
const tvMat = () => !tv.tt || Date.now() - tv.luc > 26000;
function tvGui(m) { if (tvMat()) return bao('TV chưa trả lời. Xem trang trên TV còn mở không.'); m.p = tv.tt.p; tv.noi.gui(m); }
function tvHat(x) {
  if (tvMat()) return tvGui({});
  if (x.moi) tv.moi.add(x.id);
  tvGui({ k: 'them', id: x.id, t: x.moi ? '' : (x.t + (x.a ? ' - ' + x.a : '')).slice(0, 100) });
  bao(tv.tt.bai ? 'Đã xếp hàng trên TV: ' + x.t : 'Đang mở trên TV: ' + x.t);
}
const soDung = v => typeof v === 'number' && isFinite(v) && v >= 0 ? v : 0;
function docBai(x) { return x && laId(x.id) && Number.isInteger(x.u) ? { u: x.u, id: x.id, t: String(x.t || '').slice(0, 100) || 'Video YouTube', a: ' ' } : null; }
function tvNhan(m) {
  if (m.k !== 'tt' || typeof m.p !== 'string' || !Array.isArray(m.hang) || typeof m.g !== 'number' || (tv.tt && m.g <= tv.tt.g)) return;
  const dau = !tv.tt, cu = tv.tt;
  tv.tt = { p: m.p, g: m.g, khoa: m.khoa === true, bai: docBai(m.bai), hang: m.hang.slice(0, 60).map(docBai).filter(Boolean), choi: m.choi === true, vt: soDung(m.vt), dai: soDung(m.dai), am: Math.min(100, soDung(m.am)) };
  tv.luc = Date.now(); ghi('tv', { ma: tv.ma, tuNoi: tv.luc });
  const b = tv.tt.bai;
  if (b && tv.moi.has(b.id) && m.bai.t) { tv.moi.delete(b.id); if (!tatCa().some(x => x.id === b.id)) { them.unshift({ id: b.id, t: b.t, a: '' }); them = them.slice(0, 300); ghi('them', them); } }
  if (m.loi && Number.isInteger(m.loi.s)) { if (!dau && m.loi.s !== tv.loi) bao(String(m.loi.t).slice(0, 200)); tv.loi = m.loi.s; }
  if (dau) bao('Đã nối TV. Chọn bài để hát.');
  const k = t => t && JSON.stringify([t.bai, t.hang]); if (k(cu) !== k(tv.tt)) { ve(); veCho(); }
  veTv();
}
function veTv() {
  const t = tv.tt, mat = tvMat(), b = t && t.bai;
  $('dk-tt').textContent = !t ? (Date.now() - tv.tu < 12000 ? 'Đang tìm TV…' : tv.tram ? 'TV chưa trả lời. Mở lại trang trên TV.' : 'Chưa có mạng.') : mat ? 'Mất liên lạc với TV, đang nối lại…' : t.khoa ? 'Bấm OK trên điều khiển TV để bật tiếng' : b ? (t.choi ? 'Đang hát trên TV' : 'Đang dừng') : 'Đã nối TV';
  $('dk-ten').textContent = b ? b.t : 'Chọn một bài để hát';
  $('dk-ke').textContent = t && t.hang.length ? 'Tiếp theo: ' + t.hang[0].t : '';
  $('dk-choi').textContent = b && !t.choi ? 'Phát' : 'Dừng';
  for (const n of ['dk-lai', 'dk-choi', 'dk-tiep', 'dk-am']) $(n).disabled = mat || (n !== 'dk-am' && !b);
  const vt = b ? Math.min(t.dai, t.vt + (t.choi && !mat ? (Date.now() - tv.luc) / 1000 : 0)) : 0;
  $('dk-ten').style.setProperty('--p', (b && t.dai ? vt / t.dai * 100 : 0).toFixed(1) + '%');
  if (t && !tv.keoAm) { $('dk-am').value = t.am; mucKeo($('dk-am')); }
}
setInterval(() => { if (tv) veTv(); }, 1000);
$('ngat').onclick = ngatTv;
$('dk-lai').onclick = () => tvGui({ k: 'lai' });
$('dk-choi').onclick = () => { const on = !tv.tt.choi; tvGui({ k: 'choi', on }); };
$('dk-tiep').onclick = () => { if (tv.tt.bai) tvGui({ k: 'tiep', u: tv.tt.bai.u }); };
$('dk-am').oninput = () => { tv.keoAm = true; mucKeo($('dk-am')); };
$('dk-am').onchange = () => { tvGui({ k: 'am', v: so('dk-am') }); const x = tv; setTimeout(() => { x.keoAm = false; }, 1500); };
document.addEventListener('visibilitychange', () => { if (tv && document.visibilityState === 'visible') { tv.noi.lai(); tv.noi.gui({ k: 'hoi' }); } });
addEventListener('online', () => { if (tv) tv.noi.lai(); });
function veTvCu() { const c = doc('tv', null); $('tv-cu').hidden = !(c && Noi.laMa(c.ma)); }
$('tv-cu').onclick = () => { const c = doc('tv', null); if (c && Noi.laMa(c.ma)) noiTv(c.ma); };
function tvTuLink() { const m = location.hash.match(/^#tv=([\w-]{22})$/); if (!m) return false; history.replaceState(null, '', location.pathname); noiTv(m[1]); return true; }
addEventListener('hashchange', tvTuLink);

/* ---------- Cài đặt ---------- */
function datMau(m) { document.documentElement.dataset.mau = m; document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--phong').trim(); for (const b of $$('.mau button')) b.setAttribute('aria-pressed', b.dataset.mau === m); }
for (const b of $$('.mau button')) b.onclick = () => { ghi('mau', b.dataset.mau); datMau(b.dataset.mau); };
function datLoa(v) { loa = v; if (v !== null) ghi('loa', v); for (const b of $$('[data-loa]')) b.setAttribute('aria-checked', v !== null && (b.dataset.loa === '1') === v); $('loa-y').textContent = v ? 'Micro thu cả giọng lẫn nhạc từ loa. Nên mở loa vừa phải, hát gần máy.' : 'Giọng thu sạch, nghe lại kèm video được. Nên dùng tai nghe có dây, tai nghe Bluetooth hay bị trễ tiếng.'; }
for (const b of $$('[data-loa]')) b.onclick = () => { datLoa(b.dataset.loa === '1'); doiChinh(); for (const x of [thu, tho]) if (x) noiMon(x); };
function datAnh(d) { const ok = typeof d === 'string' && d.startsWith('data:image/jpeg;base64,'); $('trong').classList.toggle('anh', ok); $('trong').style.backgroundImage = ok ? `linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.45)),url("${d}")` : ''; $('bo-anh').hidden = !ok; }
$('anh').onclick = () => $('tep').click(); $('bo-anh').onclick = () => { localStorage.removeItem('anh'); datAnh(null); };
$('tep').onchange = async () => {
  const f = $('tep').files[0]; $('tep').value = ''; if (!f) return; const url = URL.createObjectURL(f);
  try { const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 1000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', 0.82); ghi('anh', d); datAnh(d); bao('Đã đổi ảnh nền. Ảnh hiện khi chưa mở video.'); } catch { bao('Không mở được ảnh này.'); }
  URL.revokeObjectURL(url);
};
let moiCai = null; const daCai = laApp || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, laIos = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/* Trình duyệt nhúng trong Threads, Messenger, Zalo… hay chặn micro và dễ mất bản thu */
const nhung = !daCai && (/FBAN|FBAV|FB_IAB|Instagram|Barcelona|Zalo|musical_ly|Bytedance|; wv\)/i.test(navigator.userAgent) || (laIos && !/Safari\//.test(navigator.userAgent)));
$('nhung').hidden = !nhung; $('nhung').textContent = 'Muốn thu giọng thì mở trang này bằng ' + (laIos ? 'Safari' : 'Chrome') + ': bấm dấu ba chấm rồi chọn mở bằng trình duyệt.';
$('cai-y').textContent = daCai ? 'Đã cài rồi.' : laIos ? 'Mở bằng Safari, bấm nút Chia sẻ rồi chọn Thêm vào MH chính. Nên làm vậy vì Safari có thể xoá bản thu nếu lâu không mở trang.' : 'Mở bằng Chrome, bấm dấu ba chấm rồi chọn Thêm vào màn hình chính. Đang dùng Samsung Internet thì nên chuyển sang Chrome. Cài xong, bạn chia sẻ thẳng video từ YouTube sang app được.';
addEventListener('beforeinstallprompt', e => { e.preventDefault(); moiCai = e; $('cai').hidden = false; });
addEventListener('appinstalled', () => { $('cai').hidden = true; $('cai-y').textContent = 'Đã cài rồi.'; });
$('cai').onclick = () => { if (moiCai) { moiCai.prompt(); moiCai = null; $('cai').hidden = true; } };

datMau(['1', '2', '3'].includes(doc('mau', '1')) ? doc('mau', '1') : '1'); datLoa(typeof loa === 'boolean' ? loa : null); datAnh(doc('anh', null)); ve(); veCho(); veThuDs(); mo('bai');
{ const q = new URLSearchParams(location.search), id = tuLink([q.get('url'), q.get('text'), q.get('title')].filter(Boolean).join(' ')); if (location.search) history.replaceState(null, '', location.pathname + location.hash);
  const c = doc('tv', null); veTvCu(); if (!tvTuLink() && !id && c && Noi.laMa(c.ma) && Date.now() - c.tuNoi < 6 * 3600e3) noiTv(c.ma);
  if (id) hatLink(id); }
/* Trong app Android */
if (laApp) {
  $('cai-h').hidden = $('cai-y').hidden = true; $('gui').textContent = 'Gửi cho bạn bè';
  $('ngoai-y').textContent = 'Thấy video ưng ý trong app YouTube thì bấm Chia sẻ rồi chọn Ung Dung Karaoke, bài sẽ mở ở đây.';
  May.nghe.link = t => { const id = tuLink(String(t.s)); if (!id) return bao('Chưa thấy link YouTube trong nội dung vừa chia sẻ.'); mo('bai'); hatLink(id); };
  May.nghe.lui = () => { if (dangThu()) return bao('Đang thu. Bấm nút đỏ để dừng trước.'); if ($('hoi').open) return $('hoi').close(); if (ct && !$('p-thu').hidden) return dongCt(); if ($('p-bai').hidden) return mo('bai'); if (xemBan) { xemBan = null; return ve(); } May.bao({ k: 'thoat' }); };
  let sang = null; setInterval(() => { const v = dangThu() || tt === 1 || !!nghe; if (v !== sang) May.bao({ k: 'sang', v: sang = v }); }, 1000);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- Ảnh chạy trong khung lúc chưa chọn bài, mỗi ảnh 5 giây ---------- */
{
  const SO_ANH = 10, vong = $('vong'), o = []; let i = 0, ban = false;
  setInterval(async () => {
    if (ban || document.hidden || !$('trong').offsetWidth || bai || tv || $('trong').classList.contains('anh')) return;
    const k = (i + 1) % (SO_ANH + 1); ban = true;
    try {
      if (k && !o[k]) { const a = new Image(); a.alt = ''; a.src = 'h' + k + '.jpg'; await a.decode(); vong.append(a); a.offsetWidth; o[k] = a; }
      i = k; o.forEach((a, n) => a && a.classList.toggle('hien', n === k));
    } catch { i = k; } finally { ban = false; }
  }, 5000);
}
