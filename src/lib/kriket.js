import { buatBunyi } from './bunyi.js';

// Kriket: pelempar melempar bola ke arahmu. Geser pemukul ke arah datangnya bola, lalu pukul pas bola dekat.
// Bola bisa lurus, belok mendadak, atau lambat. Habis 18 bola atau 3 kali out, permainan selesai.
export function buatKriket(canvas, ui = {}) {
  const ctx = canvas?.getContext('2d');
  const W = 240, H = 320, TENGAH = W / 2, YBOLA0 = 62, YBOLA1 = 266, YPEMUKUL = 270, HUD = 16;
  const JUMLAH_BOLA = 18, NYAWA = 3;
  const bunyi = buatBunyi();
  const input = { left: false, right: false };
  const KUNCI = 'rekorKriket';
  const s = { screen: 'MENU', skor: 0, rekor: 0, bola: 0, out: 0, tick: 0, x: TENGAH, ayun: 0, ayunSudah: false, lempar: null, terbang: null, jeda: 40, pesan: '', pesanT: 0, hasil: [], bekas: [] };
  try { s.rekor = +localStorage.getItem(KUNCI) || 0; } catch {}

  function siapkan() {
    Object.assign(s, { skor: 0, bola: 0, out: 0, tick: 0, x: TENGAH, ayun: 0, ayunSudah: false, lempar: null, terbang: null, jeda: 50, pesan: '', pesanT: 0, hasil: [], bekas: [] });
  }
  function kabar(t, lama = 70) { s.pesan = t; s.pesanT = lama; }

  function lemparBaru() {
    const ke = s.bola + 1; // bola ke-
    const r = Math.random();
    // jenis: lurus, belok (berbelok mendadak di dekat pemukul), lambat (melayang)
    const jenis = ke < 3 ? 'lurus' : r < 0.45 ? 'lurus' : r < 0.8 ? 'belok' : 'lambat';
    const ujung = TENGAH + (Math.random() * 2 - 1) * 62;
    const awal = TENGAH + (Math.random() * 2 - 1) * 8;
    const lama = Math.round(Math.max(34, 78 - ke * 2.2) * (jenis === 'lambat' ? 1.4 : 1)); // jumlah frame sampai di pemukul
    const belok = jenis === 'belok' ? (Math.random() < 0.5 ? -1 : 1) * (22 + Math.random() * 22) : 0;
    s.lempar = { t: 0, awal, ujung, lama, belok, jenis, x: awal, y: YBOLA0, r: 2, mantul: 0.62, sudahMantul: false };
    s.ayunSudah = false;
  }

  function pukul() {
    if (s.screen !== 'PLAYING' || s.ayun > 0) return;
    s.ayun = 14; bunyi.nada(300, 0.04, 0, 0.04, 'triangle');
    const b = s.lempar;
    if (!b || s.ayunSudah) return;
    s.ayunSudah = true;
    // jendela waktu pukul: bola sudah dekat (t mendekati 1)
    if (b.t < 0.78 || b.t > 1.06) return;
    const dx = b.x - s.x;
    if (Math.abs(dx) > 24) return; // ayunan kena angin
    const sal = Math.abs(b.t - 0.95); // selisih waktu dari titik terbaik
    let run, nama, kuat;
    if (sal < 0.03) { run = 6; nama = 'SIX!'; kuat = 1; }
    else if (sal < 0.06) { run = 4; nama = 'FOUR!'; kuat = 0.8; }
    else if (sal < 0.1) { run = 2; nama = '2 run'; kuat = 0.55; }
    else { run = 1; nama = '1 run'; kuat = 0.35; }
    // kena ujung pemukul = kurang mantap
    if (Math.abs(dx) > 16 && run > 2) { run = 2; nama = '2 run'; kuat = 0.55; }
    s.skor += run; s.hasil.push(run);
    kabar(nama, 60); bunyi.nada(run >= 4 ? 880 : 620, 0.1, 0, 0.07);
    if (run === 6) bunyi.nada(1180, 0.12, 0.08, 0.06);
    s.terbang = { x: b.x, y: YPEMUKUL, vx: dx * 0.25 + (Math.random() * 2 - 1) * 1.2, vy: -(2 + kuat * 5), g: 0.05, t: 0, run };
    s.lempar = null; s.jeda = 70;
  }

  function selesaiBola(hasil) {
    s.bola++;
    if (hasil === 'out') { s.out++; s.hasil.push('W'); kabar('OUT!', 70); bunyi.nada(130, 0.3, 0, 0.09, 'sawtooth'); }
    else if (hasil === 'lolos') { s.hasil.push(0); kabar('Lolos, ga kena', 50); }
    else if (hasil === 'lebar') { s.hasil.push(0); kabar('Bola lebar', 50); }
    if (s.out >= NYAWA || s.bola >= JUMLAH_BOLA) { akhir(); return; }
    s.jeda = 55;
  }
  function akhir() {
    if (s.skor > s.rekor) { s.rekor = s.skor; try { localStorage.setItem(KUNCI, String(s.skor)); } catch {} }
    s.screen = 'GAMEOVER';
  }

  function langkah() {
    s.tick++;
    if (s.pesanT > 0) s.pesanT--;
    if (s.ayun > 0) s.ayun--;
    s.x = Math.max(24, Math.min(W - 24, s.x + (input.right - input.left) * 3.2));
    for (const e of s.bekas) e.t--; s.bekas = s.bekas.filter((e) => e.t > 0);
    if (s.terbang) {
      const f = s.terbang; f.t++; f.x += f.vx; f.y += f.vy; f.vy += f.g;
      if (f.t % 2 === 0) s.bekas.push({ x: f.x, y: f.y, t: 8 });
      if (f.t > 62 || f.y < -10 || f.x < -10 || f.x > W + 10) { s.terbang = null; s.bola++; if (s.out >= NYAWA || s.bola >= JUMLAH_BOLA) akhir(); else s.jeda = 45; }
      return;
    }
    if (!s.lempar) { if (--s.jeda <= 0) lemparBaru(); return; }
    const b = s.lempar; b.t += 1 / b.lama;
    const e = b.t;
    // jalur: lurus dari tangan pelempar ke titik ujung, ditambah belokan mendadak di akhir
    const lurus = b.awal + (b.ujung - b.awal) * e;
    const tikung = b.jenis === 'belok' ? b.belok * Math.max(0, (e - 0.55) / 0.45) ** 1.6 : 0;
    b.x = lurus + tikung;
    // tinggi: mantul di tanah sekitar t = 0.62
    b.y = YBOLA0 + (YBOLA1 - YBOLA0) * e;
    b.r = 2 + 5 * e;
    if (!b.sudahMantul && e >= b.mantul) { b.sudahMantul = true; bunyi.nada(220, 0.04, 0, 0.04, 'triangle'); }
    if (e > 1.08) {
      const lurusKeGawang = Math.abs(b.x - TENGAH) < 17;
      s.lempar = null;
      selesaiBola(lurusKeGawang ? 'out' : Math.abs(b.x - TENGAH) > 55 ? 'lebar' : 'lolos');
    }
  }

  function lukis() {
    // rumput bergaris
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#3f8f4e' : '#46995a'; ctx.fillRect(0, i * 40, W, 40); }
    // lintasan (makin lebar ke arah pemukul)
    ctx.fillStyle = '#d9b97b'; ctx.beginPath(); ctx.moveTo(TENGAH - 12, 44); ctx.lineTo(TENGAH + 12, 44); ctx.lineTo(TENGAH + 74, H - 6); ctx.lineTo(TENGAH - 74, H - 6); ctx.fill();
    ctx.fillStyle = '#c9a766'; ctx.fillRect(TENGAH - 28, YPEMUKUL + 12, 56, 2); ctx.fillRect(TENGAH - 8, 54, 16, 1);
    // gawang
    ctx.fillStyle = '#f2ecd8'; for (const dx of [-8, 0, 8]) ctx.fillRect(TENGAH + dx - 1, YPEMUKUL + 4, 3, 22);
    ctx.fillStyle = '#b5373f'; ctx.fillRect(TENGAH - 9, YPEMUKUL + 3, 19, 2);
    // pelempar
    ctx.fillStyle = '#f2ecd8'; ctx.fillRect(TENGAH - 3, 36, 6, 10); ctx.fillStyle = '#3274ae'; ctx.fillRect(TENGAH - 3, 30, 6, 6);
    // bola (bayangan dulu)
    const b = s.lempar;
    if (b) {
      if (b.t > b.mantul - 0.05) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(b.x - b.r, YBOLA0 + (YBOLA1 - YBOLA0) * b.t + b.r + 2, b.r * 2, 2); }
      ctx.fillStyle = '#d6303c'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(b.x - b.r * 0.7, b.y - 0.5, b.r * 1.4, 1);
    }
    for (const e of s.bekas) { ctx.fillStyle = `rgba(255,255,255,${e.t / 10})`; ctx.fillRect(e.x - 1, e.y - 1, 2, 2); }
    if (s.terbang) { const f = s.terbang, r = Math.max(2, 5 - f.t * 0.05); ctx.fillStyle = '#d6303c'; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 6.3); ctx.fill(); }
    // pemukul + badan
    const x = s.x, sudut = s.ayun > 0 ? -1.4 + (14 - s.ayun) * 0.22 : -0.15;
    ctx.fillStyle = '#2d4a8a'; ctx.fillRect(x - 6, YPEMUKUL + 6, 12, 14); ctx.fillStyle = '#e8b890'; ctx.fillRect(x - 4, YPEMUKUL - 2, 8, 8);
    ctx.fillStyle = '#e8e8f0'; ctx.fillRect(x - 5, YPEMUKUL - 6, 10, 5);
    ctx.save(); ctx.translate(x + 8, YPEMUKUL + 6); ctx.rotate(sudut);
    ctx.fillStyle = '#c98f4a'; ctx.fillRect(-3, -30, 6, 28); ctx.fillStyle = '#7a4e22'; ctx.fillRect(-2, -3, 4, 6);
    ctx.restore();
    // penanda posisi pukul (garis tipis di lintasan)
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x, YPEMUKUL - 40); ctx.lineTo(x, YPEMUKUL - 8); ctx.stroke(); ctx.setLineDash([]);
    // HUD
    ctx.fillStyle = '#151b3a'; ctx.fillRect(0, 0, W, HUD);
    ctx.font = 'bold 10px monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText('RUN ' + s.skor, 5, 8);
    ctx.textAlign = 'center'; ctx.fillStyle = '#9fb0d8'; ctx.fillText('BOLA ' + Math.min(s.bola + (s.lempar ? 1 : 0), JUMLAH_BOLA) + '/' + JUMLAH_BOLA, TENGAH, 8);
    for (let i = 0; i < NYAWA; i++) { ctx.fillStyle = i < NYAWA - s.out ? '#f2ecd8' : '#4a516f'; ctx.fillRect(W - 8 - i * 7, 4, 3, 9); }
    // enam bola terakhir
    const akh = s.hasil.slice(-6);
    akh.forEach((h, i) => { ctx.fillStyle = h === 'W' ? '#ef476f' : h >= 4 ? '#ffd166' : h > 0 ? '#9fe0b0' : '#7d8799'; ctx.fillRect(6 + i * 11, HUD + 5, 9, 9); ctx.fillStyle = '#0a0e22'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.fillText(h === 'W' ? 'W' : String(h), 6 + i * 11 + 4.5, HUD + 10); });
    if (s.pesanT > 0 && s.screen === 'PLAYING') { ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = s.pesan === 'OUT!' ? '#ff8a8a' : '#ffd166'; ctx.strokeStyle = '#0a0e22'; ctx.lineWidth = 3; ctx.strokeText(s.pesan, TENGAH, 140); ctx.fillText(s.pesan, TENGAH, 140); }
  }

  let raf = 0, lalu = 0, sisaW = 0, terakhir = '';
  function kabari() {
    if (s.screen === terakhir) return;
    terakhir = s.screen; input.left = input.right = false;
    ui.layar?.({ layar: s.screen, skor: s.skor, rekor: s.rekor, out: s.out, bola: s.bola });
  }
  function putar(t) {
    sisaW += Math.min(100, t - (lalu || t)); lalu = t;
    for (; sisaW >= 1000 / 60; sisaW -= 1000 / 60) if (s.screen === 'PLAYING') langkah();
    lukis(); kabari(); raf = requestAnimationFrame(putar);
  }
  siapkan();
  if (ctx) { lukis(); raf = requestAnimationFrame(putar); }
  return {
    state: s, input, langkah, pukul,
    mulai() { bunyi.nada(880, 0.05); siapkan(); s.screen = 'PLAYING'; kabari(); },
    jeda() { if (s.screen === 'PLAYING') s.screen = 'PAUSED'; else if (s.screen === 'PAUSED') s.screen = 'PLAYING'; kabari(); },
    menu() { siapkan(); s.screen = 'MENU'; kabari(); },
    suara(v) { bunyi.aktif = v; },
    hancur() { cancelAnimationFrame(raf); bunyi.tutup(); },
  };
}
