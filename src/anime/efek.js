// Efek khas anime dan komik untuk V2: garis kecepatan, tulisan efek, balon ucapan, cut-in wajah, hujan, dan percikan.
import { TAU, TINTA, acak, dadu, gelap, jepit, mulus, pantul, poligon, terang } from './kanvas.js';
import { TOKOH, busur } from './orang.js';

const HURUF = '"League Spartan", "Plus Jakarta Sans", sans-serif', ISI = '"Plus Jakarta Sans", system-ui, sans-serif';

// tulisan komik: miring, bergaris tinta tebal, dan berlapis putih di luarnya
export function komik(ctx, teks, x, y, px, { warna = '#ffd94f', putar = -0.08, besar = 1, alfa = 1, luar = true, muat } = {}) {
  if (alfa <= 0.01 || besar <= 0.01) return; ctx.save(); ctx.globalAlpha *= alfa; ctx.translate(x, y); ctx.rotate(putar); ctx.transform(besar, 0, -0.16 * besar, besar, 0, 0);
  ctx.font = `700 ${px}px ${HURUF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (muat) { const l = ctx.measureText(teks).width; if (l > muat) ctx.scale(muat / l, muat / l); }
  if (luar) { ctx.strokeStyle = '#fff'; ctx.lineWidth = px * 0.4; ctx.strokeText(teks, 0, 0); }
  ctx.strokeStyle = TINTA; ctx.lineWidth = px * 0.24; ctx.strokeText(teks, 0, px * 0.03); ctx.fillStyle = warna; ctx.fillText(teks, 0, 0); ctx.restore();
}
// garis yang memusat ke satu titik, dari tepi layar
export function garisFokus(ctx, w, h, cx, cy, kuat, langkah, warna = '#ffffff', dalam = 0.62) {
  if (kuat < 0.02) return; const R = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.05; ctx.save(); ctx.globalAlpha = kuat; ctx.fillStyle = warna; ctx.beginPath();
  for (let i = 0; i < 46; i++) { const a = ((i + dadu(i, langkah) * 0.9) / 46) * TAU, d = 0.006 + dadu(i, langkah + 7) * 0.017, r = R * (dalam + dadu(i, langkah + 3) * 0.3); ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a - d) * R, cy + Math.sin(a - d) * R); ctx.lineTo(cx + Math.cos(a + d) * R, cy + Math.sin(a + d) * R); }
  ctx.fill(); ctx.restore();
}
export function ledakan(ctx, x, y, r, warna, benih = 1, n = 11) { // bintang benturan
  const p = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, q = i % 2 ? r * 0.55 : r * (0.85 + dadu(i, benih) * 0.4); p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  poligon(ctx, p); ctx.fillStyle = warna; ctx.strokeStyle = TINTA; ctx.lineWidth = Math.max(2, r * 0.07); ctx.lineJoin = 'round'; ctx.stroke(); ctx.fill();
}
export function kilau(ctx, x, y, r, warna = '#fff') { ctx.fillStyle = warna; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y); ctx.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r); ctx.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y); ctx.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r); ctx.fill(); }

// ===== balon ucapan =====
const GAYA = { biasa: ['#ffffff', TINTA, TINTA], marah: ['#ffffff', TINTA, TINTA], baik: ['#fff0f5', '#b8386c', '#8c1f50'], awas: ['#ffd94f', TINTA, TINTA], asasin: ['#4a3580', '#fff', TINTA], pejabat: ['#22306a', '#fff', TINTA] };
export function ukurBalon(ctx, teks, px, maks) {
  ctx.font = `700 ${px}px ${ISI}`; const baris = ['']; for (const kata of teks.split(' ')) { const c = baris.at(-1) ? baris.at(-1) + ' ' + kata : kata; if (ctx.measureText(c).width > maks && baris.at(-1)) baris.push(kata); else baris[baris.length - 1] = c; }
  return { baris, l: Math.max(...baris.map((b) => ctx.measureText(b).width)) + px * 1.9, h: baris.length * px * 1.28 + px * 1.15, px };
}
export function lukisBalon(ctx, u, x, y, tx, ty, jenis, { besar = 1, alfa = 1 } = {}) { // (x, y) kiri atas, (tx, ty) mulut yang bicara
  const [dasar, tulis, garis] = GAYA[jenis] ?? GAYA.biasa, { l, h, px } = u, cx = x + l / 2, cy = y + h / 2; ctx.save(); ctx.globalAlpha = alfa; ctx.translate(cx, cy); ctx.scale(besar, besar); ctx.translate(-cx, -cy); ctx.lineJoin = 'round';
  const ax = jepit(tx, x + px * 1.3, x + l - px * 1.3), atas = ty < y, ay = atas ? y + 3 : y + h - 3, uj = atas ? Math.max(ty, y - px * 1.6) : Math.min(ty, y + h + px * 1.6), d = new Path2D();
  if (jenis === 'marah' || jenis === 'awas') { // tepinya bergerigi
    const n = Math.max(14, Math.round((l + h) / 17)); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, k = i % 2 ? 1 : 1.13 + dadu(i, u.baris[0].length) * 0.09, c = Math.cos(a), s = Math.sin(a), q = 0.42, X = cx + Math.sign(c) * Math.abs(c) ** q * (l / 2) * k, Y = cy + Math.sign(s) * Math.abs(s) ** q * (h / 2) * (i % 2 ? 1 : 1.2); i ? d.lineTo(X, Y) : d.moveTo(X, Y); } d.closePath();
  } else d.roundRect(x, y, l, h, Math.min(h / 2, px * 1.25));
  const ekor = new Path2D(); ekor.moveTo(ax - px * 0.55, ay); ekor.lineTo(ax + (tx - ax) * 0.4, uj); ekor.lineTo(ax + px * 0.55, ay); ekor.closePath();
  ctx.strokeStyle = garis; ctx.lineWidth = px * 0.36; ctx.stroke(ekor); ctx.stroke(d); ctx.fillStyle = dasar; ctx.fill(ekor); ctx.fill(d);
  ctx.fillStyle = tulis; ctx.font = `700 ${px}px ${ISI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; u.baris.forEach((b, i) => ctx.fillText(b, cx, cy + (i - (u.baris.length - 1) / 2) * px * 1.28 + px * 0.05)); ctx.restore();
}

// ===== cut-in: wajah tokoh melintas di pita miring =====
export const CUTIN = {
  dada: { siapa: 'pejabat', ekspresi: 'ramah', teks: 'DADA DADA!', warna: '#ff8fb4', lama: 1.25, lambai: true }, bosan: { siapa: 'pejabat', ekspresi: 'tawa', teks: 'DADA LAGI!', warna: '#ffb04a', lama: 1, lambai: true },
  asasin: { siapa: 'asasin', ekspresi: 'jahil', teks: 'NUNDUK, PAK!', warna: '#5a2f8c', lama: 0.95, kanan: true }, cegat: { siapa: 'mas', ekspresi: 'marah', teks: 'BERHENTI!', warna: '#e8403f', lama: 1.3, kanan: true },
  telur: { siapa: 'pejabat', ekspresi: 'panik', teks: 'KENA TELUR!', warna: '#f0a62c', lama: 1.3, noda: 'telur' }, tomat: { siapa: 'pejabat', ekspresi: 'panik', teks: 'KENA TOMAT!', warna: '#e8403f', lama: 1.3, noda: 'tomat' },
  sandal: { siapa: 'pejabat', ekspresi: 'panik', teks: 'KENA SANDAL!', warna: '#3a86cc', lama: 1.3, noda: 'sandal' }, air: { siapa: 'pejabat', ekspresi: 'panik', teks: 'BASAH KUYUP!', warna: '#34a9dc', lama: 1.3, noda: 'air' },
  balai: { siapa: 'pejabat', ekspresi: 'lega', teks: 'BALAI WARGA!', warna: '#38b48c', lama: 1.5 },
};
export function lukisCutIn(ctx, w, y, h, jenis, t, wk, tenang) { // t = detik sejak muncul
  const c = CUTIN[jenis], buka = tenang ? mulus(t / 0.15) : pantul(t / 0.2), tutup = mulus((t - c.lama + 0.18) / 0.18), H = h * jepit(Math.min(buka, 1.12), 0, 1.12) * (1 - tutup), m = h * 0.16; if (H < 2) return;
  const cy = y + h / 2, a = cy - H / 2, b = cy + H / 2, pita = [-20, a + m, w + 20, a - m, w + 20, b - m, -20, b + m]; ctx.save(); poligon(ctx, pita); ctx.save(); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, w, 0), arah = c.kanan ? -1 : 1; g.addColorStop(c.kanan ? 1 : 0, terang(c.warna, 0.35)); g.addColorStop(c.kanan ? 0 : 1, gelap(c.warna, 0.45)); ctx.fillStyle = g; ctx.fillRect(-20, a - m, w + 40, H + m * 2);
  ctx.fillStyle = 'rgba(255,255,255,.34)'; ctx.beginPath(); for (let i = 0; i < 24; i++) { const L = w * (0.25 + dadu(i, 5) * 0.5), x = ((((dadu(i, 6) * w * 1.8 - (tenang ? 0 : wk * w * 2.2 * (0.7 + dadu(i, 8)) * arah)) % (w * 1.8)) + w * 1.8) % (w * 1.8)) - w * 0.4, yy = a - m + dadu(i, 7) * (H + m * 2), q = 1 + dadu(i, 9) * 2.6; ctx.moveTo(x, yy); ctx.lineTo(x + L, yy - (L / w) * m * 2 - q); ctx.lineTo(x + L, yy - (L / w) * m * 2 + q); } ctx.fill();
  const k = h / 215, geser = (1 - mulus(t / 0.28)) * w * 0.3 + (tenang ? 0 : t * 10), jauh = Math.min(w * (c.lambai ? 0.3 : 0.24), c.lambai ? 230 : 190), px = c.kanan ? w - jauh + geser : jauh - geser; ctx.translate(px, cy + h * 0.12); ctx.scale(k * 1.05, k * 1.05); busur(ctx, TOKOH[c.siapa], c.ekspresi, { toleh: c.kanan ? -0.6 : 0.6, noda: c.noda ?? '', lambai: c.lambai ? Math.sin(wk * (tenang ? 4 : 11)) : null }); ctx.restore();
  ctx.lineJoin = 'miter'; for (const [q, l] of [[TINTA, 9], ['#fff', 4]]) { ctx.strokeStyle = q; ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(-20, a + m); ctx.lineTo(w + 20, a - m); ctx.moveTo(-20, b + m); ctx.lineTo(w + 20, b - m); ctx.stroke(); } ctx.restore();
  const maks = w - Math.min(w * 0.46, 380) - 30; komik(ctx, c.teks, c.kanan ? 8 + maks / 2 : w - 8 - maks / 2, cy, Math.min(h * 0.44, 62), { putar: -Math.atan2(m * 2, w) - 0.02, besar: pantul((t - 0.08) / 0.2) * (1 - tutup), muat: maks, warna: c.kanan ? '#fff' : '#ffe45e' });
}

// ===== hujan: garis miring dua lapis =====
const TETES = Array.from({ length: 150 }, (_, i) => [dadu(i, 1), dadu(i, 2), 0.6 + dadu(i, 3) * 0.8]);
export function lukisHujan(ctx, w, h, hy, kuat, wk, laju, tenang) {
  const n = tenang ? 50 : 150; ctx.save(); ctx.lineCap = 'round';
  for (const lapis of [0, 1]) { ctx.strokeStyle = lapis ? 'rgba(240,247,255,.85)' : 'rgba(200,220,250,.5)'; ctx.lineWidth = lapis ? 1.9 : 1.1; ctx.globalAlpha = kuat; ctx.beginPath(); for (let i = lapis; i < n; i += 2) { const [a, b, c] = TETES[i], L = h * (lapis ? 0.075 : 0.045) * c, y = ((b + wk * (lapis ? 2.1 : 1.5) * c) % 1.1) * h * 1.1 - h * 0.08, x = a * w * 1.2 - w * 0.1, arah = ((x - w / 2) / w) * laju * 0.9 - 0.12; ctx.moveTo(x, y); ctx.lineTo(x + arah * L, y + L); } ctx.stroke(); }
  ctx.strokeStyle = 'rgba(240,247,255,.8)'; ctx.lineWidth = 1.3; ctx.beginPath(); for (let i = 0; i < 26; i++) { const f = (wk * 2.4 + dadu(i, 41)) % 1, q = Math.floor(wk * 2.4 + dadu(i, 41)), y = hy + (h - hy) * (0.12 + dadu(i + q * 31, 42) * 0.88), x = dadu(i + q * 31, 43) * w, r = ((y - hy) / h) * 22 * f; ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r * 0.3, 0, 0, TAU); } ctx.globalAlpha = kuat * 0.55; ctx.stroke(); ctx.restore();
}

// ===== kelopak bunga yang beterbangan =====
export function buatKelopak(n = 30) {
  const d = Array.from({ length: n }, () => ({ x: acak(-13, 13), y: acak(0.2, 8), z: acak(-60, 10), f: acak(0, TAU), k: Math.random() }));
  return (ctx, kam, dt, geser, wk, alfa) => {
    if (alfa < 0.02) return; ctx.save(); ctx.lineWidth = 1; for (const p of d) {
      p.z += geser + dt * 1.2; p.x += Math.sin(wk * 1.3 + p.f) * dt * 1.1 + dt * 0.5; p.y -= dt * 0.55; if (p.z > kam.z - 2.5 || p.y < 0) { p.z = acak(-70, -20); p.y = acak(2, 9); p.x = acak(-13, 13); }
      const s = kam.skala(p.z), r = jepit(s * 0.11, 1.4, 7.5), x = kam.sx(p.x, p.z), y = kam.sy(p.y, p.z), a = wk * 2.4 + p.f; ctx.globalAlpha = alfa; ctx.fillStyle = p.k < 0.75 ? '#ffb3d1' : '#ffe07a'; ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.35 + 0.3 * Math.abs(Math.sin(a))), a, 0, TAU); ctx.fill();
    } ctx.restore();
  };
}
// ===== percikan di layar: noda, bintang, dan kilau =====
export function buatPercik() {
  let d = [];
  return {
    sebar(x, y, n, { warna, laju = 260, jenis = 'bulat', r = 7, lama = 0.8, naik = 160 }) { for (let i = 0; i < n; i++) { const a = acak(0, TAU), v = laju * acak(0.35, 1); d.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - naik, r: r * acak(0.5, 1.2), warna: Array.isArray(warna) ? warna[i % warna.length] : warna, jenis, t: 0, lama: lama * acak(0.7, 1.2), p: acak(0, TAU) }); } if (d.length > 160) d = d.slice(-160); },
    lukis(ctx, dt) {
      if (!d.length) return; ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = TINTA; for (const p of d) {
        p.t += dt; p.vy += (p.jenis === 'kilau' ? 60 : 620) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.p += dt * 5; const k = 1 - p.t / p.lama; if (k <= 0) continue; ctx.globalAlpha = Math.min(1, k * 2.4);
        if (p.jenis === 'kilau') kilau(ctx, p.x, p.y, p.r * (0.5 + k), p.warna); else if (p.jenis === 'kertas') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.p); ctx.fillStyle = p.warna; ctx.fillRect(-p.r / 2, (-p.r / 2) * Math.abs(Math.sin(p.p * 1.7)), p.r, p.r * Math.abs(Math.sin(p.p * 1.7)) + 1); ctx.restore(); } else { ctx.fillStyle = p.warna; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * Math.min(1, k * 1.6), 0, TAU); ctx.stroke(); ctx.fill(); }
      } ctx.restore(); d = d.filter((p) => p.t < p.lama);
    },
    kosong() { d = []; },
  };
}
export { HURUF, ISI };
