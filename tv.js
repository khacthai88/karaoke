'use strict';
/* Màn hình TV: giữ hàng chờ và phát video. Điện thoại chỉ gửi lệnh.
   Cú pháp cũ có chủ ý, vì trình duyệt TV thường chậm cập nhật. */
var $ = function (id) { return document.getElementById(id); }, lop = document.body.classList;
var MA = null; try { MA = localStorage.getItem('tv-ma'); } catch (e) {}
var phien = Noi.maMoi(), hang = [], bai = null, moTieng = false, am = 100, loi = null, noi = null, tram = 0;
var player = null, sanSang = false, tt = -1, luot = 0, stt = 0, henTt = 0, henKet = 0, henDai = 0, henBao = 0, henXem = 0, maLoi = '', daChay = false;

function laId(s) { return typeof s === 'string' && /^[\w-]{11}$/.test(s); }
function sach(s) { return typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 100) : ''; }
function bao(t) { $('bao').textContent = t; $('bao').className = 'hien'; clearTimeout(henBao); henBao = setTimeout(function () { $('bao').className = ''; }, 5000); }
function ten(x) { return x.t || 'Video YouTube'; }
function dai(giu) { clearTimeout(henDai); if (!bai) return lop.remove('dai'); $('d-ten').textContent = ten(bai); $('d-ke').textContent = hang.length ? 'Tiếp theo: ' + ten(hang[0]) : ''; lop.add('dai'); if (!giu) henDai = setTimeout(function () { lop.remove('dai'); }, 7000); }
function chan() { $('chan').textContent = [tram ? 'Sẵn sàng nhận điện thoại' : 'Đang nối mạng…', sanSang ? 'YouTube sẵn sàng' : 'Đang tải YouTube…', maLoi].filter(Boolean).join('  ·  '); }

/* ---------- Mã nối ---------- */
function moKenh(ma) {
  MA = ma; try { localStorage.setItem('tv-ma', ma); } catch (e) {}
  if (noi) noi.dong();
  noi = Noi.mo(ma, 'tv', lenh, function (n) { tram = n; chan(); if (n) bcTt(); });
  var url = location.origin + location.pathname.replace(/[^\/]*$/, '') + '#tv=' + ma, o = taoQr(url), c = $('qr').getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, 45, 45); c.fillStyle = '#000';
  if (o) o.forEach(function (h, y) { h.forEach(function (v, x) { if (v) c.fillRect(x + 4, y + 4, 1, 1); }); });
}
$('doi').onclick = function () { tram = 0; moKenh(Noi.maMoi()); bao('Đã đổi mã. Điện thoại cũ phải quét lại.'); chan(); };

/* ---------- Trạng thái gửi về điện thoại ---------- */
function so(f) { try { return Math.max(0, Math.round(player[f]() || 0)); } catch (e) { return 0; } }
function guiTt() {
  clearTimeout(henTt); henTt = setTimeout(guiTt, 8000);
  noi.gui({ k: 'tt', p: phien, g: Date.now(), khoa: !moTieng, bai: bai, hang: hang, choi: tt === 1 || tt === 3, vt: bai ? so('getCurrentTime') : 0, dai: bai ? so('getDuration') : 0, am: am, loi: loi });
}
function bcTt() { clearTimeout(henTt); henTt = setTimeout(guiTt, 200); }

/* ---------- Lệnh từ điện thoại: chỉ nhận đúng danh sách này ---------- */
function viTri(u) { for (var i = 0; i < hang.length; i++) if (hang[i].u === u) return i; return -1; }
function lenh(m) {
  if (m.k === 'hoi') return bcTt();
  if (m.p !== phien) return;
  var i;
  if (m.k === 'them') {
    if (!laId(m.id)) return;
    if (hang.length >= 60) { loi = { s: ++stt, t: 'Hàng chờ trên TV đã đầy 60 bài.' }; return bcTt(); }
    var x = { u: ++stt, id: m.id, t: sach(m.t) }; hang.push(x);
    if (!bai) ke(); else bao('Đã thêm: ' + ten(x));
  } else if (m.k === 'bo') { i = viTri(m.u); if (i >= 0) hang.splice(i, 1); }
  else if (m.k === 'nhay') { i = viTri(m.u); if (i >= 0) { hang.unshift(hang.splice(i, 1)[0]); ke(); } }
  else if (m.k === 'tiep') { if (bai && m.u === bai.u) ke(); }
  else if (m.k === 'lai') { if (bai && sanSang) { player.seekTo(0, true); player.playVideo(); } }
  else if (m.k === 'choi') { if (bai && sanSang) { if (m.on === true) player.playVideo(); else if (m.on === false) player.pauseVideo(); } }
  else if (m.k === 'am') { if (typeof m.v === 'number' && m.v >= 0 && m.v <= 100) { am = Math.round(m.v); if (sanSang) { player.setVolume(am); if (am) player.unMute(); } } }
  else return;
  if (lop.contains('dai') && bai) dai(tt === 2);
  bcTt();
}

/* ---------- Phát video ---------- */
function ke() {
  luot++; clearTimeout(henKet); lop.remove('ket'); bai = hang.shift() || null; tt = -1;
  if (!bai) { lop.remove('hat'); lop.remove('dai'); lop.add('cho'); if (sanSang) player.stopVideo(); if (!moTieng) $('ok').focus(); }
  else phat();
  bcTt();
}
function phat(tu) {
  if (!bai) return;
  if (!moTieng) { bao('Bấm OK trên điều khiển để bật tiếng và hát.'); $('ok').focus(); return; }
  if (!sanSang) return;
  var l = luot; lop.remove('cho'); lop.remove('xem'); lop.add('hat'); if (document.activeElement) document.activeElement.blur(); dai();
  daChay = false; player.setVolume(am); player.loadVideoById({ videoId: bai.id, startSeconds: tu || 0 });
  clearTimeout(henKet); henKet = setTimeout(function () { if (l === luot && tt !== 1 && tt !== 3 && tt !== 2) { lop.add('ket'); bao('Nếu video chưa chạy, bấm vào giữa màn hình.'); } }, 8000);
}
window.onYouTubeIframeAPIReady = function () {
  var o = document.createElement('div'); $('man').appendChild(o);
  player = new YT.Player(o, { width: '100%', height: '100%', playerVars: { autoplay: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, playsinline: 1, origin: location.origin },
    events: { onReady: function () { sanSang = true; chan(); if (bai) phat(); }, onStateChange: function (e) { doi(e.data); }, onError: function (e) { hong(e.data); } } });
};
function napYt() { var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = function () { s.parentNode.removeChild(s); maLoi = 'Chưa vào được YouTube, đang thử lại'; chan(); setTimeout(napYt, 5000); }; s.onload = function () { maLoi = ''; chan(); }; document.head.appendChild(s); }
function doi(s) {
  if (!bai) return;
  /* YouTube có thể báo 'hết' lần nữa của bài cũ ngay khi mở bài mới */
  if (s === 0 && !daChay) return;
  tt = s;
  if (s === 1) {
    daChay = true; clearTimeout(henKet); lop.remove('ket'); dai(); maLoi = ''; chan();
    if (!bai.t) try { bai.t = sach(player.getVideoData().title); dai(); } catch (e) {}
  } else if (s === 2) dai(true);
  else if (s === 0) return ke();
  bcTt();
}
function hong(ma) {
  if (!bai) return;
  if (ma === 5 && !bai.thu) { bai.thu = 1; maLoi = 'YouTube lỗi 5, đang thử lại'; chan(); return phat(so('getCurrentTime')); }
  var l = ++luot, t = ten(bai); clearTimeout(henKet);
  maLoi = 'Lỗi YouTube ' + ma; chan(); loi = { s: ++stt, t: '"' + t + '" không phát được trên TV, đã bỏ qua.' };
  bao('Video này không phát được, chuyển bài khác.'); bcTt();
  setTimeout(function () { if (l === luot) ke(); }, 2500);
}

/* ---------- Điều khiển TV ---------- */
$('ok').onclick = function () { moTieng = true; lop.add('mo'); $('ok').blur(); if (bai) phat(); else bao('Đã bật tiếng. Quét mã để chọn bài.'); bcTt(); };
function xem() { if (!bai || !lop.contains('hat')) return; dai(tt === 2); lop.add('xem'); clearTimeout(henXem); henXem = setTimeout(function () { lop.remove('xem'); if (document.activeElement) document.activeElement.blur(); }, 12000); }
document.addEventListener('keydown', function (e) {
  if (!lop.contains('hat')) return;
  if (!lop.contains('xem')) { e.preventDefault(); xem(); } else xem();
});
document.addEventListener('click', function (e) { if (e.target.id !== 'ok' && e.target.id !== 'doi') xem(); });
document.addEventListener('visibilitychange', function () { if (!document.hidden) { noi.lai(); bcTt(); } });

moKenh(Noi.laMa(MA) ? MA : Noi.maMoi()); chan(); napYt(); $('ok').focus();
if (navigator.wakeLock) document.addEventListener('visibilitychange', giu); function giu() { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').catch(function () {}); } giu();
