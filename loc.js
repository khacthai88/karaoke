/* Lọc giọng ở luồng nền: đoán tiếng ồn đều (quạt, máy lạnh) và tiếng "s" chói rồi trừ ra.
   A, B là độ mạnh từ 0 đến 1. Trả thẳng giọng đã lọc để đỡ tốn bộ nhớ điện thoại. */
function locGiong(x, sr, A, B) {
  const N = 2048, H = 512, K = N / 2 + 1, win = new Float32Array(N), len = x.length;
  for (let i = 0; i < N; i++) win[i] = Math.sin(Math.PI * i / N);
  const cs = new Float32Array(N / 2), sn = new Float32Array(N / 2), rev = new Uint16Array(N);
  for (let i = 0; i < N / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / N); sn[i] = Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 1, c = N >> 1; b < N; b <<= 1, c >>= 1) if (i & b) r |= c; rev[i] = r; }
  const re = new Float32Array(N), im = new Float32Array(N);
  const fft = inv => {
    for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let s = 2; s <= N; s <<= 1) {
      const h = s >> 1, st = N / s;
      for (let o = 0; o < N; o += s) {
        for (let k = 0, w = 0; k < h; k++, w += st) {
          const i = o + k, j = i + h, c = cs[w], d = inv ? sn[w] : -sn[w], a = re[j] * c - im[j] * d, b = re[j] * d + im[j] * c;
          re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b;
        }
      }
    }
  };
  const load = p => { for (let i = 0; i < N; i++) { const q = p + i; re[i] = q >= 0 && q < len ? x[q] / 32768 * win[i] : 0; im[i] = 0; } fft(false); };
  const frames = Math.ceil((len + N) / H), start = f => f * H - N + H;
  const hz = sr / N, b1 = Math.round(300 / hz), b2 = Math.round(4000 / hz), s1 = Math.round(5000 / hz), s2 = Math.min(K - 1, Math.round(11000 / hz));

  /* Lượt 1: lấy tối đa 900 khung rải đều để đoán nền ồn từng dải tần và độ chói thường gặp */
  const step = Math.max(1, Math.floor(frames / 900)), pow = [], tot = [];
  for (let f = 0; f < frames; f += step) {
    if (start(f) < 0 || start(f) + N > len) continue;
    load(start(f));
    const p = new Float32Array(K); let e = 0;
    for (let k = 0; k < K; k++) { p[k] = re[k] * re[k] + im[k] * im[k]; if (k >= b1) e += p[k]; }
    if (e > 1e-7) { pow.push(p); tot.push(e); }
  }
  const out = new Float32Array(len); for (let i = 0; i < len; i++) out[i] = x[i] / 32768;
  if (!A && !B) return out;
  if (pow.length < 20) return out;
  const pct = (a, q) => { const s = Float32Array.from(a).sort(); return s[Math.floor(q * (s.length - 1))]; };
  const loud = pct(tot, 0.9), n0 = new Float32Array(K), noise = new Float32Array(K), col = new Float32Array(pow.length);
  for (let k = 0; k < K; k++) { for (let i = 0; i < pow.length; i++) col[i] = pow[i][k]; n0[k] = pct(col, 0.15) / 0.1625; }
  let ne = 0;
  for (let k = 0; k < K; k++) { let s = 0, c = 0; for (let j = Math.max(0, k - 1); j <= Math.min(K - 1, k + 1); j++) { s += n0[j]; c++; } noise[k] = s / c; }
  /* Ồn quạt trải đều, còn giọng ngân tạo đỉnh nhọn: không cho đỉnh nhọn trên 150 Hz bị coi là ồn */
  const flat = noise.slice(); ne = 0;
  for (let k = 0; k < K; k++) { if (k * hz > 150) noise[k] = Math.min(flat[k], 2.5 * pct(flat.subarray(Math.max(0, k - 24), k + 25), 0.35)); if (k >= b1) ne += noise[k]; }
  /* Hát liền không nghỉ thì chỗ "lặng" vẫn là giọng: chặn mức ồn để không ăn vào giọng */
  const cap = Math.min(1, loud * 0.01 / (ne || 1)); for (let k = 0; k < K; k++) noise[k] = noise[k] * cap + 1e-12;
  const sib = p => { let h = 0, l = 0; for (let k = s1; k <= s2; k++) h += Math.max(0, p[k] - noise[k]); for (let k = b1; k <= b2; k++) l += Math.max(0, p[k] - noise[k]); return [h, l]; };
  const ratios = []; pow.forEach((p, i) => { if (tot[i] > loud * 0.03) { const [h, l] = sib(p); ratios.push(h / (l + 1e-9)); } });
  const med = ratios.length ? pct(ratios, 0.5) : 1, limit = Math.max(0.5, med * 4);

  /* Lượt 2: tính mặt nạ và dựng lại hai phần cần bỏ */
  const FL = 0.25, prev = new Float32Array(K).fill(1), g = new Float32Array(K), gs = new Float32Array(K), pp = new Float32Array(K);
  let ge = 1; const norm = 2 * H / N / N;
  for (let f = 0; f < frames; f++) {
    const p0 = start(f); load(p0);
    let h = 0, l = 0;
    for (let k = 0; k < K; k++) {
      const p = re[k] * re[k] + im[k] * im[k], post = p / noise[k];
      const xi = 0.94 * pp[k] + 0.06 * Math.max(0, post - 1), w = xi / (1 + xi);
      pp[k] = w * w * post + 1e-9;
      g[k] = Math.max(FL, w);
      if (k >= s1 && k <= s2) h += Math.max(0, p - noise[k]); else if (k >= b1 && k <= b2) l += Math.max(0, p - noise[k]);
    }
    for (let k = 0; k < K; k++) {
      const a = (g[Math.max(0, k - 1)] + 2 * g[k] + g[Math.min(K - 1, k + 1)]) / 4;
      gs[k] = prev[k] = a > prev[k] ? a * 0.8 + prev[k] * 0.2 : a * 0.35 + prev[k] * 0.65;
    }
    const r = h / (l + 1e-9), want = h > loud * 0.003 && r > limit ? Math.max(0.4, Math.pow(limit / r, 0.4)) : 1;
    ge = want < ge ? want : want * 0.4 + ge * 0.6;
    /* Phần ồn nằm ở phần thực, phần chói ở phần ảo: một lần biến đổi ngược ra cả hai */
    for (let k = 0; k < K; k++) {
      const edge = k < s1 ? Math.max(0, 1 - (s1 - k) * hz / 700) : 1, a = 1 - gs[k], b = (1 - ge) * edge * gs[k], R = re[k], I = im[k];
      if (k && k < N / 2) { const m = N - k; re[m] = a * R + b * I; im[m] = b * R - a * I; }
      re[k] = a * R - b * I; im[k] = a * I + b * R;
      if (!k || k === N / 2) { re[k] = a * R; im[k] = b * R; }
    }
    fft(true);
    for (let i = 0; i < N; i++) { const q = p0 + i; if (q >= 0 && q < len) out[q] -= (A * re[i] + B * im[i]) * win[i] * norm; }
  }
  return out;
}
/* Độ to trung bình của những đoạn có tiếng, tính bằng dB */
function doTo(x, sr) {
  const B = Math.floor(sr * 0.4), e = [];
  for (let p = 0; p + B <= x.length; p += B >> 1) { let s = 0; for (let i = p; i < p + B; i++) { s += x[i] * x[i]; } e.push(s / B); }
  const top = e.slice().sort((a, b) => a - b)[Math.floor(e.length * 0.95)] || 0, on = e.filter(v => v > 1e-7 && v > top * 0.03);
  return on.length ? 10 * Math.log10(on.reduce((a, b) => a + b) / on.length) : null;
}

onmessage = e => { const { am, sr, a, b } = e.data, x = locGiong(am, sr, a, b); postMessage({ x, v: doTo(x, sr) }, [x.buffer]); };
