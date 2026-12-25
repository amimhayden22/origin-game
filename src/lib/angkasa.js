import { bantu } from './tempo.js';
import { buatBunyi } from './bunyi.js';

// Tembak Angkasa: pesawat kecil menembak ke kanan (otomatis). Tiap gelombang ditutup bos.
export function buatAngkasa(canvas, ui = {}) {
  const ctx = canvas?.getContext('2d');
  const W = 256, H = 176, HUD = 14;
  const bunyi = buatBunyi();
  const s = { screen: 'MENU', skor: 0, rekor: 0, nyawa: 3, gelombang: 1, sisa: 0, tick: 0, kebal: 0, ganda: 0, kapal: { x: 24, y: 90 }, peluru: [], musuh: [], tembakan: [], kotak: [], bos: null, ledak: [], bintang: [], toast: '', toastT: 0 };
  const input = { up: false, down: false, left: false, right: false };
  const KUNCI = 'rekorAngkasa';
  try { s.rekor = +localStorage.getItem(KUNCI) || 0; } catch {}
  for (let i = 0; i < 40; i++) s.bintang.push({ x: Math.random() * W, y: HUD + Math.random() * (H - HUD), z: 1 + ((Math.random() * 3) | 0) });

  const kena = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const kotakKapal = () => ({ x: s.kapal.x - 8, y: s.kapal.y - 5, w: 16, h: 10 });
  function siapkan() {
    Object.assign(s, { skor: 0, nyawa: 3, gelombang: 1, sisa: 10, tick: 0, kebal: 0, ganda: 0, peluru: [], musuh: [], tembakan: [], kotak: [], bos: null, ledak: [] });
    s.kapal.x = 24; s.kapal.y = 90; info('Gelombang 1');
  }
  function info(t) { s.toast = t; s.toastT = 100; }
  function ledakan(x, y, n = 8, w = '#ffd166') { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 0.6 + Math.random() * 2; s.ledak.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 18 + ((Math.random() * 10) | 0), w }); } }
  function mati() {
    if (s.kebal > 0) return;
    s.nyawa--; ledakan(s.kapal.x, s.kapal.y, 16, '#ff8a8a'); bunyi.nada(160, 0.25, 0, 0.1, 'sawtooth');
    if (s.nyawa <= 0) {
      if (s.skor > s.rekor) { s.rekor = s.skor; try { localStorage.setItem(KUNCI, String(s.skor)); } catch {} }
      s.screen = 'GAMEOVER';
    } else s.kebal = 120;
  }
  function jatuhkan(x, y) {
    if (Math.random() < 0.12) s.kotak.push({ x, y, tipe: Math.random() < 0.8 ? 'G' : 'N' });
  }
  function langkah() {
    s.tick++; if (s.kebal > 0) s.kebal--; if (s.ganda > 0) s.ganda--; if (s.toastT > 0) s.toastT--;
    const k = s.kapal;
    k.x = Math.max(10, Math.min(W * 0.55, k.x + (input.right - input.left) * 2.3));
    k.y = Math.max(HUD + 8, Math.min(H - 8, k.y + (input.down - input.up) * 2.3));
    if (s.tick % (s.ganda ? 9 : 14) === 0) {
      bunyi.nada(1100, 0.03, 0, 0.025);
      if (s.ganda) { s.peluru.push({ x: k.x + 8, y: k.y - 4, w: 6, h: 2 }, { x: k.x + 8, y: k.y + 3, w: 6, h: 2 }); } else s.peluru.push({ x: k.x + 8, y: k.y - 1, w: 6, h: 2 });
    }
    for (const p of s.peluru) p.x += 5;
    s.peluru = s.peluru.filter((p) => p.x < W);
    // munculkan musuh
    if (!s.bos && s.sisa > 0 && s.tick % Math.max(22, 62 - s.gelombang * 4) === 0) {
      const r = Math.random(), y = HUD + 12 + Math.random() * (H - HUD - 24);
      const tipe = r < 0.6 ? 'kecil' : r < 0.85 || s.gelombang < 2 ? 'zigzag' : 'kuat';
      s.musuh.push({ x: W + 8, y, y0: y, t: 0, tipe, hp: tipe === 'kuat' ? 3 : 1, w: 14, h: 12 }); s.sisa--;
    }
    if (!s.bos && s.sisa === 0 && s.musuh.length === 0) { s.bos = { x: W + 30, y: H / 2, t: 0, hp: 28 + s.gelombang * 12, max: 28 + s.gelombang * 12, w: 30, h: 28 }; info('Awas, bos!'); bunyi.nada(120, 0.4, 0, 0.09, 'sawtooth'); }
    for (const m of s.musuh) {
      m.t++; m.x -= m.tipe === 'kuat' ? 0.7 : 1.1 + s.gelombang * 0.08;
      if (m.tipe === 'zigzag') m.y = m.y0 + Math.sin(m.t * 0.07) * 28;
      if (m.tipe === 'kuat' && m.t % 90 === 45) s.tembakan.push({ x: m.x, y: m.y, vx: -2.4, vy: 0, w: 4, h: 4 });
    }
    s.musuh = s.musuh.filter((m) => m.x > -20);
    if (s.bos) {
      const b = s.bos; b.t++;
      if (b.x > W - 52) b.x -= 0.8; b.y = H / 2 + Math.sin(b.t * 0.03) * (H / 2 - 36);
      if (b.t % 70 === 0 && b.x <= W - 52) for (const vy of [-1.2, 0, 1.2]) s.tembakan.push({ x: b.x - 14, y: b.y, vx: -2.2, vy, w: 4, h: 4 });
    }
    for (const t of s.tembakan) { t.x += t.vx; t.y += t.vy; }
    s.tembakan = s.tembakan.filter((t) => t.x > -6 && t.y > HUD && t.y < H);
    // peluru kena musuh
    for (const p of s.peluru) {
      for (const m of s.musuh) {
        if (m.hp > 0 && kena(p, { x: m.x - 7, y: m.y - 6, w: m.w, h: m.h })) {
          p.x = 999; m.hp--;
          if (m.hp <= 0) { s.skor += m.tipe === 'kuat' ? 25 : 10; ledakan(m.x, m.y); jatuhkan(m.x, m.y); bunyi.nada(520, 0.06, 0, 0.05); }
        }
      }
      if (s.bos && p.x < 999 && kena(p, { x: s.bos.x - 15, y: s.bos.y - 14, w: s.bos.w, h: s.bos.h })) {
        p.x = 999; s.bos.hp--; bunyi.nada(300, 0.03, 0, 0.03);
        if (s.bos.hp <= 0) { s.skor += 200 + s.gelombang * 50; ledakan(s.bos.x, s.bos.y, 40, '#ffb347'); bunyi.nada(300, 0.5, 0, 0.1, 'sawtooth'); s.bos = null; s.gelombang++; s.sisa = 10 + s.gelombang * 3; info('Gelombang ' + s.gelombang); }
      }
    }
    s.musuh = s.musuh.filter((m) => m.hp > 0);
    const kk = kotakKapal();
    for (const m of s.musuh) if (kena(kk, { x: m.x - 7, y: m.y - 6, w: m.w, h: m.h })) { m.hp = 0; ledakan(m.x, m.y); mati(); }
    if (s.bos && kena(kk, { x: s.bos.x - 15, y: s.bos.y - 14, w: s.bos.w, h: s.bos.h })) mati();
    for (const t of s.tembakan) if (kena(kk, { x: t.x - 2, y: t.y - 2, w: 4, h: 4 })) { t.x = -99; mati(); }
    s.musuh = s.musuh.filter((m) => m.hp > 0);
    for (const o of s.kotak) {
      o.x -= 0.8;
      if (kena(kk, { x: o.x - 6, y: o.y - 6, w: 12, h: 12 })) {
        o.x = -99; bunyi.nada(880, 0.06); bunyi.nada(1320, 0.1, 0.06);
        if (o.tipe === 'G') { s.ganda = 600; info('Tembakan ganda!'); } else { s.nyawa = Math.min(5, s.nyawa + 1); info('Nyawa +1'); }
      }
    }
    s.kotak = s.kotak.filter((o) => o.x > -10);
    for (const e of s.ledak) { e.x += e.vx; e.y += e.vy; e.t--; }
    s.ledak = s.ledak.filter((e) => e.t > 0);
    for (const b of s.bintang) { b.x -= b.z * 0.35; if (b.x < 0) { b.x = W; b.y = HUD + Math.random() * (H - HUD); } }
  }

  function lukis() {
    ctx.fillStyle = '#0a0e22'; ctx.fillRect(0, 0, W, H);
    for (const b of s.bintang) { ctx.fillStyle = b.z === 3 ? '#fff' : b.z === 2 ? '#9fb0d8' : '#56648f'; ctx.fillRect(b.x | 0, b.y | 0, b.z > 2 ? 2 : 1, 1); }
    for (const o of s.kotak) { ctx.fillStyle = o.tipe === 'G' ? '#ffd166' : '#ef476f'; ctx.fillRect(o.x - 6, o.y - 6, 12, 12); ctx.fillStyle = '#0a0e22'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.tipe === 'G' ? '2x' : '+', o.x, o.y + 1); }
    for (const m of s.musuh) {
      ctx.fillStyle = m.tipe === 'kecil' ? '#f2a23a' : m.tipe === 'zigzag' ? '#5bd1a5' : '#c94b6b';
      ctx.fillRect(m.x - 7, m.y - 5, 14, 10); ctx.fillRect(m.x - 3, m.y - 6, 8, 12); ctx.fillRect(m.x + 6, m.y - 2, 3, 4);
      ctx.fillStyle = '#0a0e22'; ctx.fillRect(m.x - 4, m.y - 3, 2, 2); ctx.fillRect(m.x - 4, m.y + 1, 2, 2);
    }
    if (s.bos) {
      const b = s.bos; ctx.fillStyle = '#8e6bd9'; ctx.fillRect(b.x - 15, b.y - 10, 30, 20); ctx.fillRect(b.x - 9, b.y - 14, 18, 28); ctx.fillRect(b.x - 19, b.y - 4, 6, 8);
      ctx.fillStyle = '#ffd166'; ctx.fillRect(b.x - 10, b.y - 6, 4, 4); ctx.fillRect(b.x - 10, b.y + 2, 4, 4);
      ctx.fillStyle = '#2a3158'; ctx.fillRect(W / 2 - 40, H - 6, 80, 4); ctx.fillStyle = '#ef476f'; ctx.fillRect(W / 2 - 40, H - 6, 80 * Math.max(0, b.hp / b.max), 4);
    }
    ctx.fillStyle = '#ffd166'; for (const p of s.peluru) ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#ff7b7b'; for (const t of s.tembakan) ctx.fillRect(t.x - 2, t.y - 2, 4, 4);
    for (const e of s.ledak) { ctx.fillStyle = e.w; ctx.fillRect(e.x, e.y, 2, 2); }
    const k = s.kapal;
    if (s.screen !== 'GAMEOVER' && !(s.kebal > 0 && s.kebal % 10 < 5)) {
      ctx.fillStyle = '#dbe7ff'; ctx.fillRect(k.x - 8, k.y - 3, 14, 6); ctx.fillRect(k.x + 2, k.y - 1, 8, 2);
      ctx.fillStyle = '#6fa8ff'; ctx.fillRect(k.x - 4, k.y - 7, 6, 4); ctx.fillRect(k.x - 4, k.y + 3, 6, 4);
      ctx.fillStyle = '#ef476f'; ctx.fillRect(k.x - 10, k.y - 2, 3, 4);
      if (s.tick % 6 < 3) { ctx.fillStyle = '#ffb347'; ctx.fillRect(k.x - 13, k.y - 1, 3, 2); }
    }
    ctx.fillStyle = '#151b3a'; ctx.fillRect(0, 0, W, HUD);
    ctx.font = 'bold 10px monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(String(s.skor).padStart(5, '0'), 5, 7);
    ctx.textAlign = 'center'; ctx.fillStyle = '#9fb0d8'; ctx.fillText('G' + s.gelombang, W / 2, 7);
    for (let i = 0; i < s.nyawa; i++) { ctx.fillStyle = '#ef476f'; ctx.fillRect(W - 10 - i * 9, 4, 6, 6); }
    if (s.toastT > 0 && s.screen === 'PLAYING') { ctx.fillStyle = '#ffd166'; ctx.textAlign = 'center'; ctx.font = 'bold 11px monospace'; ctx.fillText(s.toast, W / 2, 30); }
  }

  let raf = 0, lalu = 0, sisaW = 0, terakhir = '';
  function kabari() {
    if (s.screen === terakhir) return;
    terakhir = s.screen; input.up = input.down = input.left = input.right = false;
    ui.layar?.({ layar: s.screen, skor: s.skor, rekor: s.rekor, gelombang: s.gelombang });
  }
  function putar(t) {
    sisaW += Math.min(100, t - (lalu || t)) * bantu.tempo; lalu = t;
    for (; sisaW >= 1000 / 60; sisaW -= 1000 / 60) if (s.screen === 'PLAYING') langkah();
    lukis(); kabari(); raf = requestAnimationFrame(putar);
  }
  siapkan();
  if (ctx) { s.musuh.push({ x: 180, y: 70, y0: 70, t: 0, tipe: 'kecil', hp: 1, w: 14, h: 12 }, { x: 215, y: 120, y0: 120, t: 0, tipe: 'zigzag', hp: 1, w: 14, h: 12 }); s.toastT = 0; lukis(); raf = requestAnimationFrame(putar); }
  return {
    state: s, input, langkah,
    mulai() { bunyi.nada(880, 0.05); siapkan(); s.screen = 'PLAYING'; kabari(); },
    jeda() { if (s.screen === 'PLAYING') s.screen = 'PAUSED'; else if (s.screen === 'PAUSED') s.screen = 'PLAYING'; kabari(); },
    menu() { siapkan(); s.screen = 'MENU'; kabari(); },
    suara(v) { bunyi.aktif = v; },
    hancur() { cancelAnimationFrame(raf); bunyi.tutup(); },
  };
}
