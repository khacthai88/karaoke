'use strict';
/* Tạo mã QR cỡ 5, mức sửa lỗi L, tối đa 106 ký tự. Trả về lưới 37x37. */
function taoQr(s) {
  var N = 37, dl = new TextEncoder().encode(s), bit = [], i, j;
  if (dl.length > 106) return null;
  function them(v, n) { for (var k = n - 1; k >= 0; k--) bit.push(v >> k & 1); }
  them(4, 4); them(dl.length, 8); for (i = 0; i < dl.length; i++) them(dl[i], 8);
  them(0, Math.min(4, 864 - bit.length)); while (bit.length % 8) bit.push(0);
  for (i = 0; bit.length < 864; i++) them(i % 2 ? 0x11 : 0xec, 8);
  var ma = []; for (i = 0; i < 864; i += 8) ma.push(parseInt(bit.slice(i, i + 8).join(''), 2));
  function nhan(x, y) { var z = 0; for (var k = 7; k >= 0; k--) { z = z << 1 ^ (z >> 7) * 0x11d; z ^= (y >> k & 1) * x; } return z; }
  var g = []; for (i = 0; i < 25; i++) g.push(0); g.push(1);
  var goc = 1; for (i = 0; i < 26; i++) { for (j = 0; j < 26; j++) { g[j] = nhan(g[j], goc); if (j + 1 < 26) g[j] ^= g[j + 1]; } goc = nhan(goc, 2); }
  var du = []; for (i = 0; i < 26; i++) du.push(0);
  ma.forEach(function (b) { var f = b ^ du.shift(); du.push(0); for (var k = 0; k < 26; k++) du[k] ^= nhan(g[k], f); });
  ma = ma.concat(du);
  var o = [], co = []; for (i = 0; i < N; i++) { o.push([]); co.push([]); for (j = 0; j < N; j++) { o[i].push(0); co[i].push(0); } }
  function dat(x, y, v) { if (x >= 0 && y >= 0 && x < N && y < N) { o[y][x] = v ? 1 : 0; co[y][x] = 1; } }
  for (i = 0; i < N; i++) { dat(6, i, i % 2 === 0); dat(i, 6, i % 2 === 0); }
  [[3, 3], [N - 4, 3], [3, N - 4]].forEach(function (c) { for (var y = -4; y <= 4; y++) for (var x = -4; x <= 4; x++) { var d = Math.max(Math.abs(x), Math.abs(y)); dat(c[0] + x, c[1] + y, d !== 2 && d !== 4); } });
  for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++) dat(30 + j, 30 + i, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  var F = 0x77c4, b = function (k) { return F >> k & 1; };
  for (i = 0; i < 6; i++) dat(8, i, b(i)); dat(8, 7, b(6)); dat(8, 8, b(7)); dat(7, 8, b(8)); for (i = 9; i < 15; i++) dat(14 - i, 8, b(i));
  for (i = 0; i < 8; i++) dat(N - 1 - i, 8, b(i)); for (i = 8; i < 15; i++) dat(8, N - 15 + i, b(i)); dat(8, N - 8, 1);
  var p = 0;
  for (var phai = N - 1; phai >= 1; phai -= 2) { if (phai === 6) phai = 5;
    for (var v = 0; v < N; v++) for (j = 0; j < 2; j++) { var x = phai - j, y = (phai + 1 & 2) === 0 ? N - 1 - v : v;
      if (!co[y][x]) { var m = p < ma.length * 8 ? ma[p >> 3] >> 7 - (p & 7) & 1 : 0; p++; o[y][x] = m ^ ((x + y) % 2 === 0 ? 1 : 0); } } }
  return o;
}
