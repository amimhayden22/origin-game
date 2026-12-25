// Bunyi bip ala HP jadul, dibuat dari osilator (tanpa file suara).
export function buatBunyi() {
  let ctx = null;
  const b = {
    aktif: true,
    nada(f, d, o = 0, v = 0.06, tipe = 'square') {
      if (!b.aktif) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx ||= new AC();
        if (ctx.state === 'suspended') ctx.resume();
        const n = ctx.currentTime + o, os = ctx.createOscillator(), g = ctx.createGain();
        os.type = tipe; os.frequency.setValueAtTime(f, n);
        g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + d);
        os.connect(g); g.connect(ctx.destination); os.start(n); os.stop(n + d + 0.01);
      } catch {}
    },
    tutup() { try { ctx?.close(); } catch {} },
  };
  return b;
}
