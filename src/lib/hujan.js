// Suara hujan dibuat langsung dari derau, tanpa file audio.
export function buatSuaraHujan(vol = 0.11) {
  let ctx = null, buf = null, src = null, g = null;
  const h = {
    aktif: true,
    nyala() {
      if (!h.aktif || src) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ctx ||= new AC(); if (ctx.state !== 'running') ctx.resume();
        if (!buf) { const n = ctx.sampleRate * 3; buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0); let a = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = a * 0.86 + w * 0.14; d[i] = w * 0.45 + a * 1.4 + (Math.random() > 0.9994 ? w * 1.6 : 0); } const m = ctx.sampleRate * 0.1; for (let i = 0; i < m; i++) d[i] = d[i] * (i / m) + d[n - m + i] * (1 - i / m); }
        src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopEnd = 2.9; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 0.4;
        g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.9); src.connect(f); f.connect(g); g.connect(ctx.destination); src.start();
      } catch { src = null; }
    },
    bangun() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); },
    mati() { if (!src) return; const s = src, k = g; src = g = null; try { k.gain.cancelScheduledValues(ctx.currentTime); k.gain.setValueAtTime(Math.max(k.gain.value, 0.0001), ctx.currentTime); k.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2); s.stop(ctx.currentTime + 1.3); } catch { /* tidak apa-apa */ } },
    tutup() { h.mati(); try { ctx?.close(); } catch { /* tidak apa-apa */ } },
  };
  return h;
}
