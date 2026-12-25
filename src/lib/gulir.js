import { bantu } from './tempo.js';
import { buatBunyi } from './bunyi.js';

// Bola Turun: bola jatuh di antara lantai yang naik terus. Jangan kena duri atau atap!
export function buatGulir(canvas, ui = {}) {
  const ctx = canvas?.getContext('2d');
  const W = 240, H = 320, R = 7, PW = 58, JARAK = 62, ATAP = 14;
  const bunyi = buatBunyi();
  const s = { screen: 'MENU', skor: 0, rekor: 0, nyawa: 3, bola: { x: 120, y: 60, vx: 0, vy: 0, di: null }, papan: [], tick: 0, kebal: 0, jarak: 0 };
  const input = { left: false, right: false };
  const KUNCI = 'rekorGulir';
  try { s.rekor = +localStorage.getItem(KUNCI) || 0; } catch {}

  const kecepatan = () => 0.7 + Math.min(1.7, s.skor / 350);
  function buatPapan(y, sebelum) {
    const r = Math.random();
    let tipe = 'biasa';
    if (s.skor > 10 && sebelum !== 'duri' && r < Math.min(0.3, 0.1 + s.skor / 1500)) tipe = 'duri';
    else if (r > 0.78) tipe = 'gerak';
    return { x: 6 + Math.random() * (W - PW - 12), y, tipe, vx: tipe === 'gerak' ? (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.5) : 0 };
  }
  function siapkan() {
    s.skor = 0; s.jarak = 0; s.nyawa = 3; s.kebal = 0; s.tick = 0;
    s.papan = [110, 172, 234, 296].map((y, i) => ({ x: i === 0 ? W / 2 - PW / 2 : 6 + Math.random() * (W - PW - 12), y, tipe: 'biasa', vx: 0 }));
    const b = s.bola; b.x = W / 2; b.y = 110 - R; b.vx = b.vy = 0; b.di = s.papan[0];
  }
  function bangkit() {
    let p = s.papan.filter((q) => q.tipe === 'biasa' && q.y > 70 && q.y < 240).sort((a, c) => Math.abs(a.y - 130) - Math.abs(c.y - 130))[0];
    if (!p) { p = { x: W / 2 - PW / 2, y: 150, tipe: 'biasa', vx: 0 }; s.papan.push(p); }
    const b = s.bola; b.x = p.x + PW / 2; b.y = p.y - R; b.vx = b.vy = 0; b.di = p; s.kebal = 120;
  }
  function luka(sebab) {
    if (sebab === 'duri' && s.kebal > 0) return;
    s.nyawa--;
    bunyi.nada(200, 0.12, 0, 0.08, 'sawtooth'); bunyi.nada(110, 0.2, 0.1, 0.08, 'sawtooth');
    if (s.nyawa <= 0) {
      if (s.skor > s.rekor) { s.rekor = s.skor; try { localStorage.setItem(KUNCI, String(s.skor)); } catch {} }
      s.screen = 'GAMEOVER';
    } else bangkit();
  }
  function langkah() {
    s.tick++; if (s.kebal > 0) s.kebal--;
    const sp = kecepatan(); s.jarak += sp; s.skor = (s.jarak / 8) | 0;
    for (const p of s.papan) { p.y -= sp; if (p.tipe === 'gerak') { p.x += p.vx; if (p.x < 2 || p.x > W - PW - 2) p.vx = -p.vx; } }
    s.papan = s.papan.filter((p) => p.y > -12);
    let bawah = Math.max(...s.papan.map((p) => p.y));
    while (bawah < H - JARAK + 8) { bawah += JARAK; s.papan.push(buatPapan(bawah, s.papan.at(-1)?.tipe)); }
    const b = s.bola;
    b.vx = Math.max(-4.2, Math.min(4.2, (b.vx + (input.right - input.left) * 0.5) * 0.88));
    if (b.di) {
      b.x += b.vx + (b.di.tipe === 'gerak' ? b.di.vx : 0);
      if (b.x < b.di.x - R * 0.4 || b.x > b.di.x + PW + R * 0.4) { b.di = null; b.vy = 0; } else b.y = b.di.y - R;
    }
    if (!b.di) {
      b.vy = Math.min(b.vy + 0.32, 5.5); b.x += b.vx; b.y += b.vy;
      for (const p of s.papan) {
        if (b.vy >= 0 && b.x > p.x - R * 0.5 && b.x < p.x + PW + R * 0.5 && b.y + R >= p.y && b.y + R <= p.y + b.vy + sp + 2) {
          b.y = p.y - R; b.vy = 0; b.di = p; bunyi.nada(330, 0.05, 0, 0.05, 'triangle');
          if (p.tipe === 'duri') { luka('duri'); return; }
          break;
        }
      }
    }
    b.x = Math.max(R, Math.min(W - R, b.x));
    if (b.y - R < ATAP) { luka('atap'); return; }
    if (b.y - R > H) luka('jatuh');
  }

  function lukis() {
    ctx.fillStyle = '#10152f'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    const g = s.jarak % 32;
    for (let y = -g; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (const p of s.papan) {
      if (p.tipe === 'duri') {
        ctx.fillStyle = '#e5e9f0';
        for (let x = 0; x < PW; x += 8) { ctx.beginPath(); ctx.moveTo(p.x + x, p.y); ctx.lineTo(p.x + x + 4, p.y - 7); ctx.lineTo(p.x + x + 8, p.y); ctx.fill(); }
        ctx.fillStyle = '#7d8799'; ctx.fillRect(p.x, p.y, PW, 8);
      } else {
        ctx.fillStyle = p.tipe === 'gerak' ? '#e8a33d' : '#8fb4e8'; ctx.fillRect(p.x, p.y, PW, 8);
        ctx.fillStyle = p.tipe === 'gerak' ? '#a8701c' : '#4d6fa8'; ctx.fillRect(p.x, p.y + 5, PW, 3);
        if (p.tipe === 'gerak') { ctx.fillStyle = '#10152f'; ctx.fillRect(p.x + 8, p.y + 3, 6, 2); ctx.fillRect(p.x + PW - 14, p.y + 3, 6, 2); }
      }
    }
    ctx.fillStyle = '#2a3158'; ctx.fillRect(0, 0, W, ATAP);
    ctx.fillStyle = '#c9d2e3';
    for (let x = 0; x < W; x += 12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 6, ATAP); ctx.lineTo(x + 12, 0); ctx.fill(); }
    const b = s.bola;
    if (!(s.kebal > 0 && s.kebal % 10 < 5)) {
      const gr = ctx.createRadialGradient(b.x - 2.5, b.y - 2.5, 1, b.x, b.y, R);
      gr.addColorStop(0, '#FF7B7B'); gr.addColorStop(0.4, '#E61E1E'); gr.addColorStop(1, '#8C0B0B');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(b.x - 2.2, b.y - 2.2, 1.8, 0, 7); ctx.fill();
    }
    ctx.font = 'bold 12px monospace'; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
    ctx.fillText(String(s.skor).padStart(4, '0'), 6, ATAP + 4);
    for (let i = 0; i < s.nyawa; i++) { ctx.fillStyle = '#E61E1E'; ctx.beginPath(); ctx.arc(W - 12 - i * 16, ATAP + 11, 5, 0, 7); ctx.fill(); }
  }

  let raf = 0, lalu = 0, sisa = 0, terakhir = '';
  function kabari() {
    if (s.screen === terakhir) return;
    terakhir = s.screen; input.left = input.right = false;
    ui.layar?.({ layar: s.screen, skor: s.skor, rekor: s.rekor });
  }
  function putar(t) {
    sisa += Math.min(100, t - (lalu || t)) * bantu.tempo; lalu = t;
    for (; sisa >= 1000 / 60; sisa -= 1000 / 60) if (s.screen === 'PLAYING') langkah();
    lukis(); kabari(); raf = requestAnimationFrame(putar);
  }
  siapkan();
  if (ctx) { lukis(); raf = requestAnimationFrame(putar); }
  return {
    state: s, input, langkah,
    mulai() { bunyi.nada(880, 0.05); siapkan(); s.screen = 'PLAYING'; kabari(); },
    jeda() { if (s.screen === 'PLAYING') s.screen = 'PAUSED'; else if (s.screen === 'PAUSED') s.screen = 'PLAYING'; kabari(); },
    menu() { siapkan(); s.screen = 'MENU'; kabari(); },
    suara(v) { bunyi.aktif = v; },
    hancur() { cancelAnimationFrame(raf); bunyi.tutup(); },
  };
}
