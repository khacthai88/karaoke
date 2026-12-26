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
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('hoi').open || e.target.closest('input:not([type=range]):not([type=checkbox]),textarea')) return;
  if (e.code === 'KeyR' && !tv) { e.preventDefault(); $('rec').click(); }
  else if (e.code === 'Space' && !e.target.closest('button,a,input')) {
    e.preventDefault(); if (dangThu()) return;
    if (tv) $('dk-choi').click(); else if (ct && !$('p-thu').hidden) $('pp').click(); else if (sanSang) try { tt === 1 ? player.pauseVideo() : player.playVideo(); } catch {}
  }
});

/* ---------- Chuyển mục ---------- */
function mo(p) {
  for (const k of ['bai', 'cho', 'thu', 'dat']) $('p-' + k).hidden = k !== p;
  for (const b of $$('#thanh [data-p]')) b.dataset.p === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  doiChinh(p); document.querySelector('main').scrollTop = 0;
}
for (const b of $$('#thanh [data-p]')) b.onclick = () => { if (b.dataset.p === 'thu' && !$('p-thu').hidden) dongCt(); mo(b.dataset.p); };

/* ---------- Sổ bài ---------- */
let them = doc('them', []); them = Array.isArray(them) ? them.filter(x => x && laId(x.id) && typeof x.t === 'string') : [];
const SO = BAI.map(([t, a, id]) => ({ t, a, id }));
let cho = [], bai = null, chiHuy = false;
const tatCa = () => [...them, ...SO];
let tv = null;
const hangCho = () => tv ? (tv.tt ? tv.tt.hang : []) : cho, dangHat = () => tv ? tv.tt && tv.tt.bai : bai;
function dong(x, nut, chu, viec) {
  const li = el('li', dangHat() && dangHat().id === x.id ? 'dang' : ''), b = el('button', 'bai'), i = el('img');
  i.src = 'https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg'; i.alt = ''; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; i.onerror = () => i.removeAttribute('src'); b.append(i);
  b.append(el('b', '', x.t), el('small', '', x.a || 'Bạn thêm')); b.onclick = () => hat(x);
  li.append(b);
  for (const [n, l, f] of nut) { const p = el('button', 'phu', n); p.setAttribute('aria-label', l + ' ' + x.t); p.onclick = f; li.append(p); }
  return li;
}
function ve() {
  const q = $('q').value.trim(), f = fold(q), tu = f.split(' ').filter(Boolean);
  const ds = tatCa().filter(x => { const s = fold(x.t + ' ' + (x.a || '')); return tu.every(w => s.includes(w)) && (!chiHuy || s.includes('ha an huy') || HUY.has(x.id)); });
  $('bai').replaceChildren(...ds.map(x => dong(x, [
    ...(them.includes(x) ? [['×', 'Xoá khỏi sổ', () => { them = them.filter(y => y !== x); ghi('them', them); ve(); }]] : []),
    ['+', 'Thêm vào hàng chờ', () => { if (tv) return tvHat(x); cho.push(x); veCho(); bao('Đã thêm "' + x.t + '" vào hàng chờ.'); }]])));
  $('yt').href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent((q || (chiHuy ? 'Hà An Huy' : '')) + ' karaoke');
  $('yt').textContent = q ? 'Tìm "' + (q.length > 24 ? q.slice(0, 24) + '…' : q) + '" trên YouTube' : 'Tìm bài khác trên YouTube';
  $('huy').setAttribute('aria-pressed', chiHuy);
}
function veCho() {
  const ds = hangCho();
  $('cho').replaceChildren(...ds.map((x, i) => {
    const li = dong(x, [['×', 'Bỏ khỏi hàng chờ', () => { if (tv) return tvGui({ k: 'bo', u: x.u }); cho.splice(i, 1); veCho(); }]]);
    li.firstChild.onclick = () => { if (tv) return tvGui({ k: 'nhay', u: x.u }); if (dangThu()) return; cho.splice(i, 1); veCho(); hat(x); }; return li;
  }));
  $('cho-trong').hidden = ds.length > 0; $('so').hidden = !ds.length; $('so').textContent = ds.length;
}
$('q').oninput = () => { const id = tuLink($('q').value); if (id) { $('q').value = ''; hatLink(id); } ve(); };
$('q').onkeydown = e => { if (e.key === 'Enter') $('q').blur(); };
$('huy').onclick = () => { chiHuy = !chiHuy; ve(); };
$('ngau').onclick = () => { const b = dangHat(), ds = tatCa().filter(x => !b || x.id !== b.id); hat(ds[Math.floor(Math.random() * ds.length)]); };
$('dan').onclick = async () => {
  let s = '';
  try { s = await navigator.clipboard.readText(); } catch { $('q').focus(); return bao('Trình duyệt chưa cho đọc. Giữ ngón tay trong ô tìm rồi chọn Dán.'); }
  const id = tuLink(s); if (id) hatLink(id); else bao('Chưa thấy link YouTube. Vào YouTube, bấm Chia sẻ, Sao chép đường liên kết rồi thử lại.');
};
function hatLink(id) { hat(tatCa().find(x => x.id === id) || { id, t: 'Video YouTube', a: '', moi: true }); }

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
  bai = x; $('ten').textContent = x.t; ve(); phatVideo(x.id, tu);
}
/* Mở bằng app YouTube. Khi app đó đang nối với TV thì bài phát trên TV. */
function moYt(x) { const a = el('a'); a.href = 'https://www.youtube.com/watch?v=' + x.id; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }
function datYt(v) { $('yt-app').checked = v; document.body.classList.toggle('yt', v); }
datYt(doc('ytapp', false) === true);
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
  tt = s;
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
  if (document.visibilityState === 'hidden') { if (thu) dungThu('App bị ẩn nên bản thu dừng ở đây.'); if (nghe) dung(); }
  else if (thu || tt === 1) giuSang();
});

/* ---------- Thu giọng ---------- */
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
  ban = true; if (nghe) dung(); $('gio').textContent = '';
  let s;
  try {
    phien('play-and-record');
    const chay = mayTieng();
    s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    await chay; await mayTieng();
    if (!ctx.coThu) { await ctx.audioWorklet.addModule('thu.js'); ctx.coThu = true; }
    const src = ctx.createMediaStreamSource(s), w = new AudioWorkletNode(ctx, 'thu', { numberOfOutputs: 1 }), cam = ctx.createGain();
    cam.gain.value = 0; src.connect(w); w.connect(cam); cam.connect(ctx.destination);
    let mon = null; if ($('mon').checked && !loa) { mon = ctx.createGain(); mon.gain.value = 0.8; src.connect(mon); mon.connect(ctx.destination); }
    const x = { s, src, w, cam, mon, sr: ctx.sampleRate, khoi: [], n: 0, dinh: 0, lech: [], on: !bai, nhac: !!bai, vid: bai ? bai.id : null, ten: bai ? bai.t : 'Hát không nhạc', loa: !!loa };
    w.port.onmessage = e => {
      const d = e.data; let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); x.dinh = m;
      if (thu !== x || !x.on) return;
      const i16 = new Int16Array(d.length); for (let i = 0; i < d.length; i++) i16[i] = Math.max(-1, Math.min(1, d[i])) * 32767;
      x.khoi.push(i16); x.n += i16.length;
      if (x.n > x.sr * 600) dungThu('Bản thu tối đa 10 phút nên dừng ở đây.');
    };
    s.getAudioTracks()[0].onended = () => { if (thu === x) dungThu('Micro bị ngắt nên bản thu dừng ở đây.'); };
    thu = x; ban = false; $('rec').setAttribute('aria-pressed', 'true'); $('rec').setAttribute('aria-label', 'Dừng thu'); giuSang(); veThu();
    if (bai) phatVideo(bai.id, 0);
  } catch (e) {
    ban = false; phien('auto'); if (s) s.getTracks().forEach(t => t.stop());
    bao(e.name === 'NotAllowedError' ? 'Chưa được phép dùng micro. Vào phần quyền của trang trong trình duyệt, cho phép Micrô rồi thử lại.' : e.name === 'NotFoundError' ? 'Không tìm thấy micro.' : 'Không mở được micro. Đóng app khác đang dùng micro rồi thử lại.');
  }
}
let vtCu = 0;
function veThu() {
  const x = thu; if (!x) return;
  $('rec').style.setProperty('--to', Math.min(1, x.dinh * 1.4).toFixed(2)); x.dinh *= 0.9;
  $('gio').textContent = x.on || x.n ? clock(x.n / x.sr) : 'Chờ video';
  if (x.on && x.nhac && performance.now() - vtCu > 250) { vtCu = performance.now(); x.lech.push(vt() - x.n / x.sr); }
  requestAnimationFrame(veThu);
}
const giua = a => a.length ? a.slice().sort((p, q) => p - q)[a.length >> 1] : 0;
async function dungThu(lyDo) {
  const x = thu; if (!x) return; thu = null; ban = true;
  x.s.getTracks().forEach(t => { t.onended = null; t.stop(); }); x.src.disconnect(); x.w.disconnect(); x.cam.disconnect(); if (x.mon) x.mon.disconnect(); x.w.port.onmessage = null; phien('auto');
  $('rec').removeAttribute('aria-pressed'); $('rec').setAttribute('aria-label', 'Thu giọng'); $('rec').style.removeProperty('--to'); $('gio').textContent = '';
  clearTimeout(henPhat); if (x.nhac && sanSang) try { player.pauseVideo(); } catch {}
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
const KEO = ['voice', 'nhac', 'echo', 'verb', 'sync', 'loc', 'choi'], so = id => +$(id).value;
const GOC = l => l ? { voice: 100, nhac: 70, echo: 0, verb: 0, sync: 0, loc: 0, choi: 0, can: true } : { voice: 120, nhac: 70, echo: 30, verb: 25, sync: 100, loc: 50, choi: 50, can: true };
async function moCt(tin, am) {
  oDat = false; $('ct-chinh').append($('chinh'));
  dung(); ct = { tin, am: tin.id ? null : am, buf: null, lv: 1, luot: 0 }; $('kho').hidden = true; $('ct').hidden = false; $('ct-ten').value = tin.ten;
  anHang(); $('kem').checked = !tin.loa && !!tin.vid;
  $('pos').max = tin.dai; $('pos').value = 0; veKeo(mucCua(tin)); viTri(); document.querySelector('main').scrollTop = 0;
  $('ghi-chu').textContent = tin.loa ? 'File có cả giọng và nhạc phát ra loa.' : 'File chỉ có giọng hát, vì trình duyệt không cho thu nhạc từ video.';
  await locLai(am);
}
function dongCt() { dung(); boFile(); ct = null; $('ct').hidden = true; $('kho').hidden = false; veThuDs(); }
$('ve').onclick = dongCt;
$('ct-ten').onchange = () => { const t = $('ct-ten').value.trim(); if (t) { ct.tin.ten = t; suaTin(ct.tin); boFile(); } else $('ct-ten').value = ct.tin.ten; };
const mucCua = t => t.chinh || doc('chinh' + +!!t.loa, null) || GOC(t.loa);
function anHang() { $('kem-o').hidden = $('sync-o').hidden = ct.tin.loa || !ct.tin.vid; $('nhac-o').hidden = $('kem-o').hidden || laIos; }
/* Cùng một bảng chỉnh, dùng cho bản thu đang mở hoặc cho mức mặc định trong Cài đặt */
let oDat = false;
function doiChinh(p) {
  if (p === 'dat') { dung(); oDat = true; $('dat-chinh').append($('chinh')); $('sync-o').hidden = !!loa; $('nhac-o').hidden = !!loa || laIos; $('mon-o').hidden = !!loa; veKeo(mucCua({ loa })); }
  else if (oDat) { oDat = false; $('ct-chinh').append($('chinh')); if (ct) { anHang(); veKeo(mucCua(ct.tin)); } }
}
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
const nhanChinh = () => { if (oDat) return; boFile(); if (nghe && nghe.dat) nghe.dat(); if (nghe) amNhac(); };
for (const k of KEO) {
  $(k).oninput = () => { mucKeo($(k)); if (k !== 'loc' && k !== 'choi') nhanChinh(); };
  $(k).onchange = () => { nhoChinh(); if (oDat) return; if (k === 'loc' || k === 'choi') { dung(); locLai(ct.am); } else if (k === 'sync' && nghe && nghe.src && nghe.kem) tiengTheoVideo(); };
}
$('can').onchange = () => { nhoChinh(); nhanChinh(); };
$('macdinh').onclick = () => {
  const cu = so('loc') + '/' + so('choi'); veKeo(GOC(oDat ? loa : ct.tin.loa)); nhoChinh(); nhanChinh();
  if (!oDat && cu !== so('loc') + '/' + so('choi')) { dung(); locLai(ct.am); }
};
$('mon').checked = doc('mon', false) === true; $('mon').onchange = () => ghi('mon', $('mon').checked);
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
function chuoi(c, src, ra) {
  const l = ct.tin.loa, vao = c.createGain(), hp = c.createBiquadFilter(), nen = c.createDynamicsCompressor(), g = c.createGain(), dl = c.createDelay(1), fb = c.createGain(), eg = c.createGain(), cv = c.createConvolver(), vg = c.createGain();
  hp.type = 'highpass'; hp.frequency.value = l ? 40 : 90; nen.threshold.value = -22; nen.ratio.value = l ? 1.5 : 3; dl.delayTime.value = 0.26; fb.gain.value = 0.35; cv.buffer = vangDem(c);
  src.connect(vao); vao.connect(hp); hp.connect(nen); nen.connect(g); g.connect(ra); g.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(eg); eg.connect(ra); g.connect(cv); cv.connect(vg); vg.connect(ra);
  if (c !== ctx && !so('verb')) g.disconnect(cv);
  const dat = () => { vao.gain.value = $('can').checked ? ct.lv : 1; g.gain.value = so('voice') / 100; eg.gain.value = so('echo') / 100 * 0.8; vg.gain.value = so('verb') / 100; };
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

function boFile() { if (file) URL.revokeObjectURL(file.url); file = null; $('tao').hidden = false; $('tao').textContent = 'Tạo file để lưu'; $('gui').hidden = $('tai').hidden = true; }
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
    const f = new File([kq], ten, { type: 'audio/wav' }); file = { f, url: URL.createObjectURL(f) };
    $('tai').href = file.url; $('tai').download = ten; $('tai').hidden = false; $('tao').hidden = true; $('gui').hidden = !(navigator.canShare && navigator.canShare({ files: [f] }));
  } catch { bao('Không tạo được file. Đóng bớt app khác rồi thử lại.'); $('tao').textContent = 'Tạo file để lưu'; }
  $('tao').disabled = false;
};
$('gui').onclick = async () => { try { await navigator.share({ files: [file.f] }); } catch (e) { if (e.name !== 'AbortError') bao('Không mở được bảng chia sẻ. Dùng nút Tải về máy.'); } };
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
for (const b of $$('[data-loa]')) b.onclick = () => { datLoa(b.dataset.loa === '1'); doiChinh('dat'); };
function datAnh(d) { const ok = typeof d === 'string' && d.startsWith('data:image/jpeg;base64,'); $('trong').classList.toggle('anh', ok); $('trong').style.backgroundImage = ok ? `linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.45)),url("${d}")` : ''; $('bo-anh').hidden = !ok; }
$('anh').onclick = () => $('tep').click(); $('bo-anh').onclick = () => { localStorage.removeItem('anh'); datAnh(null); };
$('tep').onchange = async () => {
  const f = $('tep').files[0]; $('tep').value = ''; if (!f) return; const url = URL.createObjectURL(f);
  try { const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 1000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', 0.82); ghi('anh', d); datAnh(d); bao('Đã đổi ảnh nền. Ảnh hiện khi chưa mở video.'); } catch { bao('Không mở được ảnh này.'); }
  URL.revokeObjectURL(url);
};
let moiCai = null; const daCai = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, laIos = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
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
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
