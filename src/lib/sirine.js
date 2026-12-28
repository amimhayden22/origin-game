// Sirine dari rekaman (satu putaran mulus), diputar berulang lewat Web Audio selama tombol ditahan.
// Di artefak audionya tertanam (data:), di web diunduh dari alamatnya
async function keBuffer(uri) {
  if (!uri.startsWith('data:')) { const r = await fetch(uri); if (!r.ok) throw new Error('audio ' + r.status); return r.arrayBuffer(); }
  const b = atob(uri.slice(uri.indexOf(',') + 1)), a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a.buffer;
}
export function buatSirine(uri, vol = 0.5) {
  let ctx = null, buf = null, src = null, gain = null, memuat = null;
  const s = {
    aktif: true,
    siap: false,
    async muat() {
      if (buf || memuat) return memuat;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx ||= new AC();
      memuat = keBuffer(uri).then((d) => new Promise((ok, gagal) => ctx.decodeAudioData(d, ok, gagal))).then((b) => { buf = b; s.siap = true; }).catch(() => { memuat = null; }); // gagal: dicoba lagi nanti
      return memuat;
    },
    sedang() { return !!src; },
    atur(v) { vol = v; if (gain) { try { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), ctx.currentTime); gain.gain.exponentialRampToValueAtTime(Math.max(v, 0.0001), ctx.currentTime + 0.25); } catch {} } },
    nyala() {
      if (!s.aktif || src) return !!src;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx ||= new AC();
        if (ctx.state !== 'running') ctx.resume();
        if (!buf) { s.muat(); return false; }
        gain = ctx.createGain(); gain.gain.setValueAtTime(0.0001, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.06);
        src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain); gain.connect(ctx.destination); src.start();
        return true;
      } catch { return false; }
    },
    // sepulang dari aplikasi lain, iPhone menahan suara sampai ada sentuhan
    bangun() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); },
    mati() {
      if (!src) return;
      const g = gain, sc = src; src = null; gain = null;
      try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12); sc.stop(ctx.currentTime + 0.14); } catch {}
    },
    tutup() { s.mati(); try { ctx?.close(); } catch {} },
  };
  return s;
}
