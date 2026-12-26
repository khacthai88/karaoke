/* Gom tiếng micro thành từng khối 4096 mẫu rồi gửi ra trang */
registerProcessor('thu', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(4096); this.n = 0; }
  process([vao]) {
    const c = vao[0]; if (!c) return true;
    for (let i = 0; i < c.length; i++) {
      this.b[this.n++] = vao[1] ? (c[i] + vao[1][i]) / 2 : c[i];
      if (this.n === 4096) { this.port.postMessage(this.b, [this.b.buffer]); this.b = new Float32Array(4096); this.n = 0; }
    }
    return true;
  }
});
