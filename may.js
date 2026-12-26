'use strict';
/* Chỉ chạy trong app Android: nói chuyện với phần máy để tìm YouTube, lưu file, gửi file. Mở bằng trình duyệt thì cả file này không làm gì. */
const laApp = / UngDungKaraoke\/\d/.test(navigator.userAgent);
const May = (() => {
  let cong = null, so = 0, xong; const cho = new Map(), ngheTin = {}, san = new Promise(ok => { xong = ok; });
  /* Kênh do phần Android giao không có nguồn gửi; tin từ khung YouTube luôn có nguồn nên bị bỏ qua */
  if (laApp) addEventListener('message', e => {
    if (e.data !== 'ung-dung' || e.source || !e.ports[0]) return;
    cong = e.ports[0];
    cong.onmessage = t => { let j; try { j = JSON.parse(t.data); } catch { return; } if (j.i) { const f = cho.get(j.i); cho.delete(j.i); if (f) f(j); } else if (ngheTin[j.k]) ngheTin[j.k](j); };
    cong.postMessage('{"k":"san-sang"}'); xong();
  });
  const bao = t => { if (cong) cong.postMessage(JSON.stringify(t)); };
  const goi = async t => { if (!cong) await Promise.race([san, new Promise((ok, no) => setTimeout(() => no({ loi: 'cau' }), 10000))]); const i = ++so; return new Promise(ok => { cho.set(i, ok); if (t.k === 'tai') setTimeout(() => { if (cho.delete(i)) ok({ ma: 0 }); }, 25000); cong.postMessage(JSON.stringify({ ...t, i })); }); };
  const chu = n => n ? n.simpleText || (n.runs || []).map(r => r.text || '').join('') : '';
  function* video(n) { if (Array.isArray(n)) for (const v of n) yield* video(v); else if (n && typeof n === 'object') { if (n.videoRenderer) yield n.videoRenderer; for (const v of Object.values(n)) yield* video(v); } }
  function docTim(s) {
    const kq = new Map();
    for (const v of video(JSON.parse(s.trim().replace(/;$/, '')))) { const dai = chu(v.lengthText); if (dai && /^[\w-]{11}$/.test(v.videoId) && !kq.has(v.videoId)) kq.set(v.videoId, [v.videoId, chu(v.title).slice(0, 120), chu(v.ownerText).slice(0, 60), dai]); }
    return [...kq.values()].slice(0, 16);
  }
  /* Tìm bài rồi bỏ những video không cho phát ngoài YouTube */
  async function tim(q) {
    const r = await goi({ k: 'tai', u: 'https://www.youtube.com/results?hl=vi&gl=VN&search_query=' + encodeURIComponent(q) });
    if (r.ma !== 200) throw { loi: 'mang' };
    const ds = docTim(r.b), ma = await Promise.all(ds.map(v => goi({ k: 'tai', u: 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + v[0]) })));
    return ds.filter((v, i) => ![401, 403, 404].includes(ma[i].ma));
  }
  async function luu(ten, tep) {
    const can = async t => { const r = await goi(t); if (!r.ok) throw new Error('luu'); return r; };
    await can({ k: 'ghi-dau', ten });
    for (let p = 0; p < tep.size; p += 393216) {
      const b = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = no; f.readAsDataURL(tep.slice(p, p + 393216)); });
      await can({ k: 'ghi', b });
    }
    return (await can({ k: 'ghi-cuoi' })).uri;
  }
  return { bao, tim, luu, docTim, nghe: ngheTin };
})();
if (laApp) document.documentElement.classList.add('app');
