'use strict';
/* Nối điện thoại với TV qua hai trạm MQTT công cộng.
   Mã bí mật chỉ nằm trong mã QR. Trạm chỉ thấy dữ liệu đã mã hoá AES-GCM.
   Viết bằng cú pháp cũ để trình duyệt TV đời trước chạy được. */
var Noi = (function () {
  var TRAM = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  var TOI_DA = 32000, enc = new TextEncoder(), dec = new TextDecoder();
  function ngau(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function chu(b) { return btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function hex(b) { return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function laMa(s) { return typeof s === 'string' && /^[\w-]{22}$/.test(s); }
  function bam(s) { return crypto.subtle.digest('SHA-256', enc.encode(s)).then(function (b) { return new Uint8Array(b); }); }
  function ghep() { var n = 0, i, p = 0; for (i = 0; i < arguments.length; i++) n += arguments[i].length; var r = new Uint8Array(n); for (i = 0; i < arguments.length; i++) { r.set(arguments[i], p); p += arguments[i].length; } return r; }
  function chuoi(s) { var b = enc.encode(s); return ghep([b.length >> 8, b.length & 255], b); }
  function goi(dau, than) { var n = than.length, d = [dau]; do { var x = n % 128; n = Math.floor(n / 128); d.push(n ? x | 128 : x); } while (n); return ghep(d, than); }

  /* Một đường tới một trạm, tự nối lại khi rớt */
  function duong(url, nghe, noi, nhan, doi) {
    var ws = null, ok = false, tat = false, lan = 0, hen = 0, nhip = 0, nghi = 0, dem = new Uint8Array(0);
    function rot() {
      clearInterval(nhip); clearTimeout(nghi); if (ok) { ok = false; doi(); }
      if (ws) { ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch (e) {} ws = null; }
      if (!tat) { clearTimeout(hen); hen = setTimeout(mo, Math.min(20000, 1000 * Math.pow(2, lan++)) + Math.random() * 500); }
    }
    function hanChot() { clearTimeout(nghi); nghi = setTimeout(rot, 50000); }
    function mo() {
      clearTimeout(hen); if (tat || ws) return; dem = new Uint8Array(0);
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { return rot(); }
      ws.binaryType = 'arraybuffer'; clearTimeout(nghi); nghi = setTimeout(rot, 12000);
      ws.onopen = function () { ws.send(goi(0x10, ghep(chuoi('MQTT'), [4, 2, 0, 60], chuoi('k' + hex(ngau(9)))))); };
      ws.onclose = ws.onerror = rot;
      ws.onmessage = function (e) { hanChot(); dem = ghep(dem, new Uint8Array(e.data)); if (dem.length > 4 * TOI_DA) return rot(); tach(); };
    }
    function tach() {
      while (dem.length > 1) {
        var n = 0, he = 1, i = 1, b;
        do { if (i >= dem.length) return; if (i > 4) return rot(); b = dem[i++]; n += (b & 127) * he; he *= 128; } while (b & 128);
        if (n > 2 * TOI_DA) return rot();
        if (dem.length < i + n) return;
        var loai = dem[0] >> 4, than = dem.slice(i, i + n); dem = dem.slice(i + n);
        if (loai === 2) { if (than[1] !== 0) return rot(); ws.send(goi(0x82, ghep([0, 1], chuoi(nghe), [0]))); }
        else if (loai === 9) { ok = true; lan = 0; nhip = setInterval(function () { try { ws.send(new Uint8Array([0xc0, 0])); } catch (e) {} }, 25000); doi(); }
        else if (loai === 3) nhan(than.slice(2 + (than[0] << 8 | than[1])));
      }
    }
    mo();
    return {
      song: function () { return ok; },
      gui: function (d) { if (ok) try { ws.send(goi(0x30, ghep(chuoi(noi), d))); } catch (e) {} },
      lai: function () { if (!ok) { lan = 0; if (ws) return; mo(); } },
      dong: function () { tat = true; clearTimeout(hen); rot(); }
    };
  }

  /* vai: 'tv' hoặc 'dt'. nhan(tin) chỉ nhận tin giải mã đúng, mỗi tin một lần. */
  function mo(ma, vai, nhan, doi) {
    var kia = vai === 'tv' ? 'dt' : 'tv', khoa = null, ds = [], daCo = {}, thuTu = [], dong = false;
    var xong = Promise.all([bam(ma + '|kenh'), bam(ma + '|khoa')]).then(function (r) {
      return crypto.subtle.importKey('raw', r[1], 'AES-GCM', false, ['encrypt', 'decrypt']).then(function (k) {
        if (dong) return; khoa = k; var kenh = 'kvn/' + hex(r[0].slice(0, 16)) + '/';
        ds = TRAM.map(function (u) { return duong(u, kenh + vai, kenh + kia, giai, function () { doi(so()); }); });
      });
    });
    function so() { return ds.filter(function (d) { return d.song(); }).length; }
    function giai(b) {
      if (b.length < 29 || b.length > TOI_DA) return;
      crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: enc.encode(kia) }, khoa, b.slice(12)).then(function (r) {
        var t = JSON.parse(dec.decode(r));
        if (dong || !t || typeof t !== 'object' || typeof t.i !== 'string' || t.i.length > 24 || daCo['_' + t.i]) return;
        daCo['_' + t.i] = 1; thuTu.push('_' + t.i); if (thuTu.length > 2000) delete daCo[thuTu.shift()];
        nhan(t);
      }).catch(function () {});
    }
    return {
      so: so,
      gui: function (t) {
        t.i = chu(ngau(12));
        return xong.then(function () {
          var iv = ngau(12);
          return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode(vai) }, khoa, enc.encode(JSON.stringify(t))).then(function (c) { var d = ghep(iv, new Uint8Array(c)); ds.forEach(function (x) { x.gui(d); }); });
        }).catch(function () {});
      },
      lai: function () { ds.forEach(function (d) { d.lai(); }); },
      dong: function () { dong = true; ds.forEach(function (d) { d.dong(); }); }
    };
  }
  return { mo: mo, laMa: laMa, maMoi: function () { return chu(ngau(16)); } };
})();
