// Bunyi bip ala HP jadul, sorakan warga, dan benturan lemparan (tanpa file suara eksternal).
export function buatBunyi() {
  let ctx = null;
  const siapkan = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx ||= new AC();
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  };
  const b = {
    aktif: true,
    nada(f, d, o = 0, v = 0.06, tipe = 'square') {
      if (!b.aktif) return;
      try {
        const c = siapkan(); if (!c) return;
        const n = c.currentTime + o, os = c.createOscillator(), g = c.createGain();
        os.type = tipe; os.frequency.setValueAtTime(f, n);
        g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + d);
        os.connect(g); g.connect(c.destination); os.start(n); os.stop(n + d + 0.01);
      } catch {}
    },
    // Sorakan warga ("Huuuu! Wooo!") + klakson kaget saat pejabat menerobos lampu merah
    sorakan() {
      if (!b.aktif) return;
      try {
        const c = siapkan(); if (!c) return;
        const t0 = c.currentTime;
        // Lapisan suara kerumunan (noise tersaring formant vokal "huuu / wooo")
        const dur = 2.3, len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        const noise = c.createBufferSource(); noise.buffer = buf;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.6;
        bp.frequency.setValueAtTime(760, t0); bp.frequency.exponentialRampToValueAtTime(420, t0 + 2.0);
        const gn = c.createGain(); gn.gain.setValueAtTime(0.001, t0); gn.gain.linearRampToValueAtTime(0.16, t0 + 0.18);
        gn.gain.setValueAtTime(0.14, t0 + 1.1); gn.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        noise.connect(bp); bp.connect(gn); gn.connect(c.destination); noise.start(t0); noise.stop(t0 + dur + 0.05);

        // Paduan suara beberapa warga menyoraki dengan nada menurun ("Woooo! Huuuu!")
        const suara = [[195, 0.02, 1.5], [238, 0.09, 1.75], [162, 0.16, 1.85], [278, 0.24, 1.4], [212, 0.36, 1.65], [148, 0.48, 1.6]];
        for (const [f0, jeda, lama] of suara) {
          const ts = t0 + jeda, os = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
          os.type = 'sawtooth'; os.frequency.setValueAtTime(f0, ts);
          os.frequency.linearRampToValueAtTime(f0 * 1.08, ts + 0.12);
          os.frequency.exponentialRampToValueAtTime(f0 * 0.68, ts + lama);
          f.type = 'bandpass'; f.Q.value = 3.8;
          f.frequency.setValueAtTime(640 + f0 * 0.5, ts); f.frequency.exponentialRampToValueAtTime(340, ts + lama);
          g.gain.setValueAtTime(0.001, ts); g.gain.linearRampToValueAtTime(0.055, ts + 0.1);
          g.gain.setValueAtTime(0.048, ts + lama * 0.55); g.gain.exponentialRampToValueAtTime(0.001, ts + lama);
          os.connect(f); f.connect(g); g.connect(c.destination); os.start(ts); os.stop(ts + lama + 0.03);
        }
        // Klakson kaget dari kendaraan di simpang
        b.nada(415, 0.18, 0.12, 0.05, 'sawtooth');
        b.nada(311, 0.32, 0.34, 0.05, 'sawtooth');
      } catch {}
    },
    // Bunyi benda mengenai bodi/kaca mobil
    kenaMobil() {
      if (!b.aktif) return;
      try {
        const c = siapkan(); if (!c) return;
        const t0 = c.currentTime;
        const os = c.createOscillator(), g = c.createGain();
        os.type = 'triangle'; os.frequency.setValueAtTime(145, t0); os.frequency.exponentialRampToValueAtTime(48, t0 + 0.14);
        g.gain.setValueAtTime(0.14, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
        os.connect(g); g.connect(c.destination); os.start(t0); os.stop(t0 + 0.17);

        const len = Math.floor(c.sampleRate * 0.11), buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const ns = c.createBufferSource(); ns.buffer = buf;
        const hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 1400; hp.Q.value = 1.4;
        const gn = c.createGain(); gn.gain.setValueAtTime(0.12, t0); gn.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
        ns.connect(hp); hp.connect(gn); gn.connect(c.destination); ns.start(t0);
      } catch {}
    },
    lampuHijau() { b.nada(587, 0.1, 0, 0.05, 'triangle'); b.nada(784, 0.16, 0.11, 0.055, 'triangle'); },
    tutup() { try { ctx?.close(); } catch {} },
  };
  return b;
}
