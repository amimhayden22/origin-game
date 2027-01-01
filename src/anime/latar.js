// Latar V2 (anime 2D): langit, awan, gunung, kota, jalan, pohon, dan Balai Warga.
// Harinya berjalan dari siang (0), ke senja (1), lalu malam (2). Benda digambar dengan warna siang, lalu diberi warna cahaya lewat `rona`.
import { PI, TAU, TINTA, antara, campur, campurRgb, cap, css, dadu, gelap, hampar, jepit, kertas, kotak, lukisBenda, mulus, pijar, poligon, tempelCap, terang } from './kanvas.js';
import { WARGA, chibi } from './orang.js';

// ===== warna hari =====
const HARI = {
  siang: { atas: '#1f6fe0', tengah: '#58b4f7', bawah: '#d6f3ff', kabut: '#c4e8fb', rona: '#ffffff', awan: '#ffffff', teduh: '#a9c8f2', gunung: '#8fb8e6', kota: '#9cc4ea', kota2: '#7ba9dc', rumput: '#7ccf6a', rumput2: '#6cc05e', aspal: '#737894', trotoar: '#d9d6e0' },
  senja: { atas: '#4b3fa8', tengah: '#f0719c', bawah: '#ffd98f', kabut: '#ffb59a', rona: '#ffcbb4', awan: '#ffe3c0', teduh: '#c46a9c', gunung: '#9a5fa6', kota: '#b8659f', kota2: '#8d4f98', rumput: '#7ccf6a', rumput2: '#6cc05e', aspal: '#737894', trotoar: '#d9d6e0' },
  malam: { atas: '#0c1246', tengah: '#263a8c', bawah: '#6a6cc4', kabut: '#4a55a4', rona: '#7f8add', awan: '#7f8bd0', teduh: '#333f88', gunung: '#2c367c', kota: '#2f3a80', kota2: '#232c68', rumput: '#7ccf6a', rumput2: '#6cc05e', aspal: '#737894', trotoar: '#d9d6e0' },
  hujan: { atas: '#5b6c96', tengah: '#8c9dbf', bawah: '#c3cfe0', kabut: '#a9b7ce', rona: '#c3cce6', awan: '#c2cbe0', teduh: '#7f8cae', gunung: '#8493b6', kota: '#8a99bb', kota2: '#7080a6' },
};
const P = {}; let kunciP = '';
export function aturHari(hari, mendung) {
  const kunci = `${(hari * 200) | 0}|${(mendung * 60) | 0}`; if (kunci === kunciP) return P; kunciP = kunci;
  const [a, b, t] = hari < 1 ? [HARI.siang, HARI.senja, mulus(hari)] : [HARI.senja, HARI.malam, mulus(hari - 1)], gelapH = mulus(hari - 1);
  for (const n in a) { let w = campurRgb(a[n], b[n], t); if (HARI.hujan[n]) w = campurRgb(w, campurRgb(HARI.hujan[n], HARI.malam[n], gelapH * 0.72), mendung * 0.82); P[n] = css(w); }
  P.malam = gelapH; P.senja = hari < 1 ? mulus(hari) : 1 - gelapH; P.mendung = mendung; P.lampu = jepit(gelapH + mendung * 0.45 + P.senja * 0.25); P.kunci = kunci; return P;
}

// ===== awan: gumpalan bulat tiga lapis dengan tepi tegas =====
function buatAwan(benih, w, h, nada) {
  const c = kertas(w, h), x = c.getContext('2d'), b = [], n = 26;
  for (let i = 0; i < n; i++) { // makin ke tengah makin tinggi
    const u = (i + 0.5) / n, puncak = Math.pow(Math.sin(u * PI), 0.7) * (0.55 + 0.45 * dadu(i, benih)), r = h * (0.09 + 0.12 * dadu(i, benih + 1)) * (0.6 + 0.5 * Math.sin(u * PI));
    for (let y = 0; y < puncak * 0.8; y += 0.17) b.push([w * (0.1 + 0.8 * u) + (dadu(i, benih + 9 + y * 10) - 0.5) * w * 0.04, h * (0.86 - y) , r * (1 - y * 0.3)]);
  }
  const lapis = (warna, dx, dy, k) => { x.fillStyle = warna; x.beginPath(); for (const [px, py, r] of b) { x.moveTo(px + dx * r + r * k, py + dy * r); x.arc(px + dx * r, py + dy * r, r * k, 0, TAU); } x.fill(); };
  lapis(nada[2], 0, 0, 1); x.globalCompositeOperation = 'source-atop'; lapis(nada[1], -0.16, -0.2, 0.92); lapis(nada[0], -0.34, -0.42, 0.74);
  x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, h * 0.62, 0, h * 0.97); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, h * 0.6, w, h * 0.4); return c;
}
const NADA = { siang: ['#ffffff', '#e3f0ff', '#b4d0f5'], senja: ['#fff0c8', '#ffb9a0', '#c56a9e'], malam: ['#98a4e6', '#5f6cb8', '#36418c'] };
let awan = null;
const siapAwan = () => (awan ??= [[3, 620, 300], [17, 460, 230], [41, 700, 190]].map(([b, w, h]) => Object.fromEntries(Object.entries(NADA).map(([n, v]) => [n, buatAwan(b, w, h, v)]))));
const LETAK_AWAN = [[0, 0.16, 1.0, 1.02, 0.4], [1, 0.52, 0.62, 1.0, 0.7], [0, 0.86, 1.18, 1.04, 0.35], [2, 0.36, 0.55, 0.62, 1.2], [1, 1.24, 0.9, 1.01, 0.55], [2, 1.05, 0.6, 0.5, 1.5], [0, 1.5, 0.8, 1.02, 0.5]]; // jenis, x, besar, dasar, laju

const BINTANG = Array.from({ length: 90 }, (_, i) => [dadu(i, 1), dadu(i, 2) ** 1.4, 0.5 + dadu(i, 3) * 1.4, dadu(i, 4) * TAU]);
const GEDUNG_JAUH = Array.from({ length: 64 }, (_, i) => ({ x: i / 64, w: 0.012 + dadu(i, 11) * 0.014, h: 0.25 + dadu(i, 12) ** 2 * 0.75 * (0.5 + 0.5 * Math.sin((i / 64) * PI * 4 + 1) ** 2), jenis: dadu(i, 13), lapis: i % 2 }));

export function lukisLangit(ctx, w, hy, wk, putar, tenang) { // hy = garis cakrawala, putar = geseran waktu jalannya berbelok
  const g = ctx.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, P.atas); g.addColorStop(0.55, P.tengah); g.addColorStop(1, P.bawah); ctx.fillStyle = g; ctx.fillRect(0, 0, w, hy + 2);
  const s = Math.max(w * 0.5, hy * 2.2), terangL = 1 - P.mendung;
  if (P.malam > 0.05) {
    ctx.fillStyle = '#fff'; for (const [x, y, r, f] of BINTANG) { ctx.globalAlpha = P.malam * terangL * (tenang ? 0.7 : 0.55 + 0.45 * Math.sin(wk * 1.8 + f)) * (1 - y * 0.7); const px = (((x * 1.1 + putar * 0.0002) % 1.1) + 1.1) % 1.1; ctx.beginPath(); ctx.arc(px * w, y * hy * 0.85, r, 0, TAU); ctx.fill(); }
    const j = (wk * 0.13) % 1; if (!tenang && j < 0.09) { const q = j / 0.09, x0 = w * (0.2 + 0.6 * dadu(Math.floor(wk * 0.13), 5)), x1 = x0 - q * w * 0.18, y1 = hy * (0.1 + q * 0.34), gx = ctx.createLinearGradient(x1, y1, x1 + w * 0.08, y1 - hy * 0.15); gx.addColorStop(0, '#fff'); gx.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = P.malam * terangL * Math.sin(q * PI); ctx.strokeStyle = gx; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + w * 0.08, y1 - hy * 0.15); ctx.stroke(); }
    const bx = w * 0.7 + putar * 0.2, by = hy * 0.46, br = hy * 0.17; ctx.globalAlpha = P.malam * terangL * 0.55; ctx.drawImage(pijar('#cfd8ff'), bx - br * 3.6, by - br * 3.6, br * 7.2, br * 7.2); ctx.globalAlpha = P.malam * (0.3 + 0.7 * terangL);
    ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill(); ctx.fillStyle = '#ecd9b0'; for (const [a, b, r] of [[-0.35, -0.2, 0.2], [0.3, 0.25, 0.26], [0.2, -0.45, 0.12], [-0.3, 0.42, 0.13]]) { ctx.beginPath(); ctx.arc(bx + a * br, by + b * br, r * br, 0, TAU); ctx.fill(); }
  }
  if (P.senja > 0.03) { // matahari senja di ujung jalan
    const x = w * 0.5 + putar * 0.35, y = hy * antara(0.3, 0.6, P.senja), r = hy * 0.23; ctx.globalAlpha = P.senja * terangL; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(pijar('#ff9d5c'), x - r * 6, y - r * 6, r * 12, r * 12); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = P.senja * terangL * 0.2; ctx.fillStyle = '#fff1b8'; const pu = tenang ? 0 : wk * 0.02; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + pu, d = 0.07 + 0.05 * (i % 3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a - d) * s * 1.6, y + Math.sin(a - d) * s * 1.6); ctx.lineTo(x + Math.cos(a + d) * s * 1.6, y + Math.sin(a + d) * s * 1.6); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  // awan besar yang menjulang dari cakrawala
  const A = siapAwan(), siang = jepit(1 - P.senja - P.malam), lebar = 1.75;
  for (const [j, x, b, dasar, laju] of LETAK_AWAN) {
    const L = b * s * 0.72, T = (L * A[j].siang.height) / A[j].siang.width, px = ((((x + (tenang ? 0 : wk * 0.0022 * laju) + (putar * 0.0004 * laju) / (w / 900)) % lebar) + lebar) % lebar - 0.3) * w - L / 2, py = hy * dasar - T * 0.92;
    for (const [n, a] of [['siang', siang], ['senja', P.senja], ['malam', P.malam]]) if (a > 0.02) { ctx.globalAlpha = a > 0.98 ? 1 : a; ctx.drawImage(A[j][n], px, py, L, T); }
  }
  if (P.mendung > 0.02) { ctx.globalAlpha = P.mendung * 0.72; ctx.fillStyle = P.tengah; ctx.fillRect(0, 0, w, hy + 1); } ctx.globalAlpha = 1;
  // gunung berselimut awan, lalu siluet kota dua lapis
  const gx = w * 0.27 + putar * 0.5, gl = s * 0.62, gt = hy * 0.46; ctx.fillStyle = P.gunung; ctx.beginPath(); ctx.moveTo(gx - gl, hy); ctx.quadraticCurveTo(gx - gl * 0.28, hy - gt * 0.35, gx - gl * 0.07, hy - gt); ctx.lineTo(gx - gl * 0.02, hy - gt * 0.95); ctx.lineTo(gx + gl * 0.04, hy - gt * 1.02); ctx.quadraticCurveTo(gx + gl * 0.24, hy - gt * 0.34, gx + gl * 0.9, hy); ctx.fill();
  ctx.fillStyle = P.awan; ctx.globalAlpha = 0.55; ctx.beginPath(); for (const [a, b, r] of [[-0.3, 0.3, 0.05], [-0.22, 0.32, 0.075], [-0.12, 0.3, 0.06], [-0.03, 0.31, 0.07], [0.07, 0.3, 0.055]]) { ctx.moveTo(gx + a * gl + gl * r * 1.7, hy - b * gt); ctx.ellipse(gx + a * gl, hy - b * gt, gl * r * 1.7, gl * r * 0.32, 0, 0, TAU); } ctx.fill(); ctx.globalAlpha = 1;
  const bentang = Math.max(w * 1.6, 900), jendela = [];
  for (const lapis of [0, 1]) {
    ctx.fillStyle = lapis ? P.kota2 : P.kota; ctx.beginPath();
    for (const q of GEDUNG_JAUH) if (q.lapis === lapis) {
      const x = ((((q.x * bentang + putar * (0.75 + lapis * 0.25)) % bentang) + bentang) % bentang) - (bentang - w) / 2, L = q.w * bentang * (1.1 + lapis * 0.2), T = q.h * hy * (lapis ? 0.2 : 0.32) + 4; if (x > w + 40 || x + L < -40) continue;
      ctx.rect(x, hy - T, L, T + 2); if (q.jenis > 0.72) ctx.rect(x + L * 0.42, hy - T * 1.22, L * 0.12, T * 0.24); else if (q.jenis > 0.5) { ctx.moveTo(x, hy - T); ctx.lineTo(x + L / 2, hy - T - L * 0.4); ctx.lineTo(x + L, hy - T); }
      if (P.lampu > 0.3) for (let k = 0; k < 6; k++) if (dadu(k, q.x * 999) > 0.4) jendela.push(x + L * (0.18 + (k % 2) * 0.4), hy - T + 5 + ((k / 2) | 0) * 7);
    }
    ctx.fill();
  }
  if (jendela.length) { ctx.globalAlpha = jepit((P.lampu - 0.3) * 1.5) * 0.9; ctx.fillStyle = '#ffe08a'; ctx.beginPath(); for (let i = 0; i < jendela.length; i += 2) if (jendela[i + 1] < hy - 3) ctx.rect(jendela[i], jendela[i + 1], 3, 2.6); ctx.fill(); ctx.globalAlpha = 1; }
}

// ===== tanah dan jalan =====
const BAHU = 7.2, TEPI = 5.45, LAJUR = 1.806;
export function lukisTanah(ctx, kam, w, h, m, gerbang, basah) { // m = jarak tempuh dalam meter; gerbang = z gerbang Balai Warga, atau null
  const { hy } = kam, dekat = kam.z - Math.max(0.8, ((kam.f * kam.y) / (h - hy)) * 0.9), jauh = -420, isi = (warna, f) => { ctx.fillStyle = warna; ctx.beginPath(); f(); ctx.fill(); }, H = (a, b, z0, z1, y) => { z0 = Math.min(z0, dekat); if (z1 < z0) hampar(ctx, kam, a, b, z0, z1, y); };
  ctx.fillStyle = P.rumput; ctx.fillRect(0, hy, w, h - hy);
  const mulai = (jarak, sampai, f) => { for (let z = dekat + ((m - dekat) % jarak + jarak) % jarak; z > -sampai; z -= jarak) f(z, Math.round((m - z) / jarak)); };
  isi(P.rumput2, () => mulai(24, 200, (z) => { H(-60, -BAHU, z, z - 12); H(BAHU, 60, z, z - 12); }));
  if (gerbang !== null) isi('#e6dcc6', () => H(-31, 31, gerbang, gerbang - 84));
  const ujung = gerbang ?? jauh;
  isi(P.trotoar, () => { H(-BAHU - 3.4, -BAHU, dekat, ujung); H(BAHU, BAHU + 3.4, dekat, ujung); });
  isi(gelap('#d9d6e0', 0.2), () => mulai(3, 48, (z) => { if (gerbang !== null && z < gerbang) return; H(-BAHU - 3.4, -BAHU, z, z - 0.12); H(BAHU, BAHU + 3.4, z, z - 0.12); }));
  isi(P.aspal, () => H(-BAHU, BAHU, dekat, gerbang === null ? jauh : gerbang - 84));
  isi('rgba(48,44,92,.16)', () => { for (const l of [-2, 0, 2]) for (const s of [-0.72, 0.72]) H(l * LAJUR + s - 0.24, l * LAJUR + s + 0.24, dekat, ujung); mulai(37, 130, (z, n) => { const x = (dadu(n, 21) - 0.5) * 9; H(x - 1.1, x + 1.1, z, z - 3 - dadu(n, 22) * 5); }); });
  isi('#f6f4ff', () => { for (const s of [-1, 1]) H(s * TEPI - 0.08, s * TEPI + 0.08, dekat, ujung); });
  isi('#ffffff', () => mulai(10, 260, (z) => { if (gerbang !== null && z < gerbang) return; for (const s of [-1, 1]) H(s * LAJUR - 0.09, s * LAJUR + 0.09, z, z - 4.4); }));
  // kerb hitam putih
  const kerb = (warna, f) => isi(warna, () => { for (const s of [-1, 1]) f(s); }), y = 0.22;
  kerb('#f7f6ff', (s) => { H(s < 0 ? -BAHU - 0.3 : BAHU, s < 0 ? -BAHU : BAHU + 0.3, dekat, ujung, y); });
  const muka = (z, z2) => { for (const s of [-1, 1]) { z = Math.min(z, dekat); if (z2 >= z || (gerbang !== null && z2 < gerbang)) return; const a = kam.sx(s * BAHU, z), b = kam.sx(s * BAHU, z2); ctx.moveTo(a, kam.sy(0, z)); ctx.lineTo(a, kam.sy(y, z)); ctx.lineTo(b, kam.sy(y, z2)); ctx.lineTo(b, kam.sy(0, z2)); ctx.closePath(); } };
  isi('#d3cfe4', () => { for (let z = dekat; z > -120; z -= 12) muka(z, z - 12); });
  isi('#37325c', () => mulai(3, 90, (z) => { muka(z, z - 1.5); for (const s of [-1, 1]) H(s < 0 ? -BAHU - 0.3 : BAHU, s < 0 ? -BAHU : BAHU + 0.3, z, z - 1.5, y); }));
  if (basah > 0.02) { // aspal basah memantulkan langit
    ctx.save(); ctx.globalAlpha = basah * 0.5; const g = ctx.createLinearGradient(0, hy, 0, h); g.addColorStop(0, P.bawah); g.addColorStop(0.5, P.tengah); g.addColorStop(1, P.atas); ctx.fillStyle = g;
    ctx.beginPath(); mulai(9, 130, (z, n) => { for (let i = 0; i < 2; i++) { const x = (dadu(n, 31 + i) - 0.5) * 12, l = 0.7 + dadu(n, 33 + i) * 1.5, pz = z - dadu(n, 35 + i) * 5; if (pz > dekat - 1) continue; const sx = kam.sx(x, pz), sy = kam.sy(0, pz), k = kam.skala(pz); ctx.moveTo(sx + l * k, sy); ctx.ellipse(sx, sy, l * k, l * k * 0.3, 0, 0, TAU); } }); ctx.fill(); ctx.globalAlpha = basah * 0.18; ctx.beginPath(); hampar(ctx, kam, -BAHU, BAHU, dekat, -200); ctx.fill(); ctx.restore();
  }
  kabut(ctx, kam, w, 0.95, 0.16);
}
export function kabut(ctx, kam, w, kuat, lebar) { const g = ctx.createLinearGradient(0, kam.hy - 1, 0, kam.hy + kam.f * lebar); const c = P.kabut.slice(4, -1); g.addColorStop(0, `rgba(${c},${kuat})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(0, kam.hy - 1, w, kam.f * lebar + 2); }

// ===== pohon, tiang, dan warung: gambar sekali, dipakai berulang =====
function rimbun(c, n, x0, y0, rx, ry, r, nada, benih) { // gumpalan daun tiga nada dengan garis tinta di luarnya
  const b = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU * 2.4, k = Math.sqrt((i + 0.6) / n); return [x0 + Math.cos(a) * rx * k, y0 + Math.sin(a) * ry * k, r * (0.75 + 0.5 * dadu(i, benih))]; });
  const lapis = (w, dx, dy, k, t = 0) => { c.fillStyle = w; c.beginPath(); for (const [x, y, q] of b) { c.moveTo(x + dx * q + q * k + t, y + dy * q); c.arc(x + dx * q, y + dy * q, q * k + t, 0, TAU); } c.fill(); };
  lapis(TINTA, 0, 0, 1, 0.07); lapis(nada[2], 0, 0, 1); lapis(nada[1], -0.18, -0.24, 0.84);
  c.fillStyle = nada[0]; c.beginPath(); for (const [x, y, q] of b) if (y < y0 + ry * 0.35) { c.moveTo(x - 0.34 * q + q * 0.52, y - 0.44 * q); c.arc(x - 0.34 * q, y - 0.44 * q, q * 0.52, 0, TAU); } c.fill();
}
const batang = (c, d, w, k = '#8a5a44') => { for (const [t, q] of [[w + 0.13, TINTA], [w, k]]) { c.strokeStyle = q; c.lineWidth = t; c.stroke(new Path2D(d)); } };
const POHON = {
  tabebuya: () => cap(6.4, 7.4, (c) => { batang(c, 'M0,0 C-.1,-1.4 .1,-2.2 0,-3.4 M0,-2.4 L-1.2,-4 M0,-2.6 L1.3,-4.2', 0.3); rimbun(c, 17, 0, -4.9, 2.1, 1.35, 0.85, ['#ffe3ef', '#ffa9cb', '#e8709f'], 3); c.fillStyle = '#ffd0e2'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse((dadu(i, 61) - 0.5) * 4.4, -0.05 + dadu(i, 62) * 0.1, 0.12, 0.05, 0, 0, TAU); c.fill(); } }),
  kuning: () => cap(6, 7, (c) => { batang(c, 'M0,0 C.1,-1.4 -.1,-2.2 0,-3.2 M0,-2.4 L-1.1,-3.8 M0,-2.6 L1.2,-3.9', 0.3); rimbun(c, 15, 0, -4.6, 2, 1.25, 0.82, ['#fff6b8', '#ffd84d', '#eda22e'], 8); }),
  trembesi: () => cap(8.6, 7.6, (c) => { batang(c, 'M0,0 C.1,-1.6 0,-2 0,-3.4 M0,-2 L-2,-4.2 M0,-2.2 L2.1,-4.3', 0.46, '#7a5548'); rimbun(c, 20, 0, -5.2, 3.1, 1.05, 0.98, ['#c4f08a', '#63c465', '#2f8f62'], 12); }),
  palem: () => cap(5.6, 8.2, (c) => {
    batang(c, 'M0,0 C.25,-2 .1,-4.4 .3,-6.2', 0.27, '#b98a5e'); c.strokeStyle = 'rgba(90,50,60,.6)'; c.lineWidth = 0.05; for (let y = 0.5; y < 6; y += 0.45) { c.beginPath(); c.moveTo(-0.02 + y * 0.03, -y); c.lineTo(0.28 + y * 0.03, -y - 0.06); c.stroke(); }
    for (const [i, a] of [-3.05, -2.65, -0.5, -0.1, -2.2, -0.95].entries()) { const L = 2.35, x = 0.3 + Math.cos(a) * L, y = -6.2 + Math.sin(a) * L * 0.55 + 0.75, d = new Path2D(`M.3,-6.2 Q${0.3 + Math.cos(a) * L * 0.55},${-6.9 + Math.sin(a) * L * 0.6} ${x},${y} Q${0.3 + Math.cos(a) * L * 0.5},${-6.25 + Math.sin(a) * L * 0.42} .3,-6.2Z`); c.fillStyle = i % 2 ? '#7fdc74' : '#3fa866'; c.strokeStyle = TINTA; c.lineWidth = 0.12; c.stroke(d); c.fill(d); }
    c.fillStyle = '#ffb347'; c.strokeStyle = TINTA; c.lineWidth = 0.06; for (const [x, y] of [[0.1, -5.95], [0.45, -5.9], [0.28, -5.75]]) { c.beginPath(); c.arc(x, y, 0.17, 0, TAU); c.fill(); c.stroke(); }
  }),
  semak: () => cap(2.6, 1.3, (c) => { rimbun(c, 8, 0, -0.45, 0.8, 0.22, 0.38, ['#c4f08a', '#63c465', '#2f8f62'], 5); c.fillStyle = '#ff7fa6'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc((dadu(i, 71) - 0.5) * 1.8, -0.35 - dadu(i, 72) * 0.5, 0.08, 0, TAU); c.fill(); } }),
};
const huruf = (c, teks, x, y, t, w, muat) => { c.save(); c.translate(x, y); c.scale(t / 20, t / 20); c.font = '700 20px "League Spartan", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = w; c.fillText(teks, 0, 2, muat ? (muat / t) * 20 : undefined); c.restore(); };
const kotakT = (c, x, y, w, h, isi, t = 0.07) => { c.fillStyle = isi; c.fillRect(x, y, w, h); if (t) { c.strokeStyle = TINTA; c.lineWidth = t; c.strokeRect(x, y, w, h); } };
const WARUNG = [['WARUNG BU SRI', '#e8504a', 'KOPI - MIE - CURHAT'], ['ES TEH JUMBO', '#24a08c', 'SEGELAS SEMBAKO'], ['PECEL LELE', '#3a7fd0', 'BUKA SAMPAI HABIS'], ['BAKSO PAK MIN', '#f08a2c', 'URATNYA BANYAK']];
const warung = (n) => cap(5.4, 3.9, (c) => {
  const [nama, w, ket] = WARUNG[n]; kotakT(c, -2.3, -2.5, 4.6, 2.5, '#f7e3c0'); kotakT(c, -2.1, -2.3, 4.2, 1.1, '#6a4a5e', 0.05); for (let i = 0; i < 7; i++) { c.fillStyle = ['#ff8a5c', '#ffd45e', '#7fd4a0'][i % 3]; c.strokeStyle = TINTA; c.lineWidth = 0.04; c.beginPath(); c.roundRect(-1.85 + i * 0.56, -1.72, 0.3, 0.5, 0.06); c.fill(); c.stroke(); }
  kotakT(c, -2.4, -1.22, 4.8, 0.26, '#c98445'); kotakT(c, -2.2, -0.96, 4.4, 0.96, w, 0.06); huruf(c, ket, 0, -0.5, 0.36, '#fff', 4);
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#fff' : w; c.beginPath(); c.moveTo(-2.4 + i * 0.533, -2.95); c.lineTo(-1.867 + i * 0.533, -2.95); c.lineTo(-1.82 + i * 0.555, -2.2); c.arc(-2.23 + i * 0.557, -2.2, 0.27, 0, PI); c.closePath(); c.fill(); c.strokeStyle = TINTA; c.lineWidth = 0.045; c.stroke(); }
  kotakT(c, -2, -3.72, 4, 0.78, '#fffaf0'); huruf(c, nama, 0, -3.33, 0.52, w, 3.7);
});
const REKLAME = [['ANTRE ITU KEREN', '#ff6a86', 'mas'], ['PAJAK KITA, JALAN KITA', '#3a7fd0', 'ibu'], ['TOT TOT? NANTI DULU', '#7a5cc8', 'bapak'], ['SEN KANAN, BELOK KANAN', '#24a08c', 'mbak']];
const reklame = (n) => cap(6, 7.2, (c) => {
  const [t, w, id] = REKLAME[n]; for (const x of [-1.7, 1.7]) kotakT(c, x - 0.11, -4, 0.22, 4, '#8a93b4'); kotakT(c, -2.85, -7, 5.7, 3.2, w, 0.12); c.save(); c.beginPath(); c.rect(-2.8, -6.95, 5.6, 3.1); c.clip(); c.fillStyle = terang(w, 0.3); for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-1.5, -5); const a = (i / 9) * TAU; c.lineTo(-1.5 + Math.cos(a) * 7, -5 + Math.sin(a) * 7); c.lineTo(-1.5 + Math.cos(a + 0.35) * 7, -5 + Math.sin(a + 0.35) * 7); c.fill(); }
  c.translate(-1.55, -3.35); c.scale(0.0215, 0.0215); chibi(c, id, { pose: 'sorak', ekspresi: 'ramah', kaki: false }); c.restore(); const [a, b] = [t.split(' ').slice(0, Math.ceil(t.split(' ').length / 2)).join(' '), t.split(' ').slice(Math.ceil(t.split(' ').length / 2)).join(' ')]; huruf(c, a, 1.12, -5.75, 0.66, '#fff', 3); huruf(c, b, 1.12, -5.02, 0.66, '#fff3a8', 3);
});
const lampuJalan = () => cap(4.4, 7, (c) => { batang(c, 'M0,0 V-5.6 Q0,-6.6 1.5,-6.6', 0.13, '#8a93b4'); c.fillStyle = '#5a5f8a'; c.fillRect(-0.16, -0.7, 0.32, 0.7); c.fillStyle = '#fff3b8'; c.strokeStyle = TINTA; c.lineWidth = 0.08; c.beginPath(); c.roundRect(1.2, -6.75, 0.95, 0.24, 0.1); c.fill(); c.stroke(); });
const tiangListrik = () => cap(3, 9, (c) => { batang(c, 'M0,0 V-8.8', 0.2, '#a59db8'); batang(c, 'M-1.1,-8.1 H1.1 M-.85,-7.3 H.85', 0.12, '#8a7f9c'); c.fillStyle = '#5a5f8a'; c.strokeStyle = TINTA; c.lineWidth = 0.07; c.beginPath(); c.roundRect(-0.34, -6.5, 0.68, 0.85, 0.12); c.fill(); c.stroke(); c.fillStyle = '#f4f6ff'; for (const x of [-1, -0.5, 0.5, 1]) c.fillRect(x - 0.06, -8.32, 0.12, 0.2); });

const cGudang = new Map(), ambil = (n, buat) => { let v = cGudang.get(n); if (!v) cGudang.set(n, (v = buat())); return v; };
export function siapkanLatar() { siapAwan(); for (const n in POHON) ambil(n, POHON[n]); for (let i = 0; i < 4; i++) { ambil('w' + i, () => warung(i)); ambil('r' + i, () => reklame(i)); } ambil('lampu', lampuJalan); ambil('tiang', tiangListrik); for (const id of WARGA) for (const p of ['santai', 'sorak0', 'sorak1', 'foto', 'marah']) orang(id, p); }
const orang = (id, p) => ambil('o' + id + p, () => cap(1.7, 2.3, (c) => { c.scale(0.0122, 0.0122); chibi(c, id, p === 'santai' ? { pose: 'santai', ekspresi: 'senyum' } : p === 'foto' ? { pose: 'foto', ekspresi: 'senyum' } : p === 'marah' ? { pose: 'pinggang', ekspresi: 'marah' } : { pose: 'sorak', ekspresi: 'tawa', ayun: p === 'sorak1' ? 1 : -1 }); }));

// ===== gedung tepi jalan: kotak bersudut dengan deretan jendela =====
const TEMBOK = ['#f6e3c8', '#bfe0f2', '#f7c9c0', '#d9d2f0', '#cfe9cf', '#fbe39a', '#e9eef9'];
const gedungS = new Map();
function gedung(n, sisi) {
  const k = `${((n % 24) + 24) % 24}${sisi}`; let g = gedungS.get(k); if (g) return g; const a = +k.slice(0, -1 - (sisi < 0 ? 1 : 0)) || 0, d = (b) => dadu(a * 2 + (sisi > 0 ? 1 : 0), b);
  const L = 8 + d(41) * 5, T = 5 + d(42) ** 2.2 * 21, D = 11 + d(43) * 3, w = TEMBOK[(d(44) * TEMBOK.length) | 0], x0 = sisi > 0 ? 17 + d(45) * 5 : -17 - d(45) * 5 - L, x1 = x0 + L, lantai = Math.max(2, Math.round(T / 3)), kaca = campur('#4f7fc0', w, 0.12), hias = [], sx = sisi > 0 ? x0 - 0.01 : x1 + 0.01, ms = sisi > 0 ? 4 : 5;
  for (let i = 0; i < lantai; i++) { const y0 = ((i + 0.3) / lantai) * T, y1 = ((i + 0.78) / lantai) * T; hias.push({ m: 0, p: [x0 + 0.7, y0, D / 2 + 0.01, x0 + 0.7, y1, D / 2 + 0.01, x1 - 0.7, y1, D / 2 + 0.01, x1 - 0.7, y0, D / 2 + 0.01], w: kaca, lampu: 1 }, { m: ms, p: [sx, y0, D / 2 - 0.8, sx, y1, D / 2 - 0.8, sx, y1, -D / 2 + 0.8, sx, y0, -D / 2 + 0.8], w: gelap(kaca, 0.16), lampu: 1 }); }
  for (let q = 1; q < 4; q++) { const x = antara(x0 + 0.7, x1 - 0.7, q / 4), z = antara(D / 2 - 0.8, -D / 2 + 0.8, q / 4); hias.push({ m: 0, kecil: 6, p: [x - 0.18, 0.5, D / 2 + 0.02, x - 0.18, T - 0.5, D / 2 + 0.02, x + 0.18, T - 0.5, D / 2 + 0.02, x + 0.18, 0.5, D / 2 + 0.02], w }, { m: ms, kecil: 6, p: [sx, 0.5, z + 0.25, sx, T - 0.5, z + 0.25, sx, T - 0.5, z - 0.25, sx, 0.5, z - 0.25], w: gelap(w, 0.22) }); }
  g = { bagian: [kotak(x0, x1, 0, T, D / 2, -D / 2, w, { sisi: gelap(w, 0.22), hiasan: hias }), ...(d(46) > 0.5 ? [kotak(x0 + L * 0.3, x0 + L * 0.6, T, T + 1.6, 1.5, -1.5, gelap(w, 0.15))] : [])], T, D, x: sisi > 0 ? x0 : x1, lantai, x0, x1 }; gedungS.set(k, g); return g;
}

// Mengumpulkan semua benda tepi jalan. Tiap benda: { z, gambar(ctx) }. `lampu` diisi cahaya yang digambar setelah warna malam.
export function isiTepi(daftar, kam, m, gerbang, s, wk, lampu, tenang) {
  const slot = (jarak, sampai, f) => { const a = Math.ceil((m - 12) / jarak); for (let n = a; ; n++) { const z = m - n * jarak; if (z < -sampai) break; if (gerbang !== null && z < gerbang + 2) break; f(n, z); } };
  const stiker = (g, x, z, balik) => { if (z < kam.z - 3) daftar.push({ z, gambar: (c) => tempelCap(c, g, kam.sx(x, z), kam.sy(0.16, z), kam.skala(z), balik) }); };
  slot(14, 190, (n, z) => { for (const sisi of [-1, 1]) { const g = gedung(n + (sisi > 0 ? 7 : 0), sisi); if (kam.z - z - g.D / 2 < 3) continue; daftar.push({ z: z - g.D * 0.5, gambar: (c) => { lukisBenda(c, kam, g.bagian, { x: kam.geser(z) , z, y: 0 }, { tebal: 0.8 }); } }); if (P.lampu > 0.35 && z > -120) for (let i = 0; i < Math.min(7, g.lantai); i++) if (dadu(n * 9 + i, sisi + 5) > 0.35) { const zz = z + g.D * (dadu(n * 7 + i, 8) - 0.5) * 0.6; lampu.push([g.x + kam.geser(z) - kam.geser(zz), ((i + 0.55) / g.lantai) * g.T, zz, '#ffcf6e', 2.6, 0.5]); } } });
  slot(10, 170, (n, z) => { for (const sisi of [-1, 1]) {
    const a = dadu(n * 2 + (sisi > 0 ? 1 : 0), 51), x = sisi * (BAHU + 2.4 + dadu(n, 52 + sisi) * 0.5); if (a < 0.4) stiker(ambil('tabebuya', POHON.tabebuya), x, z, a < 0.2); else if (a < 0.55) stiker(ambil('trembesi', POHON.trembesi), x + sisi * 1.4, z, a < 0.47); else if (a < 0.67) stiker(ambil('palem', POHON.palem), x, z, sisi > 0); else if (a < 0.77) stiker(ambil('kuning', POHON.kuning), x, z);
    else if (a < 0.9) { const w = (n * 7 + (sisi > 0 ? 1 : 3)) & 3; stiker(ambil('w' + w, () => warung(w)), sisi * (BAHU + 5.2), z); if (P.lampu > 0.3) lampu.push([sisi * (BAHU + 5.2), 1.9, z, '#ffc46a', 5, 0.7]); } else if (a < 0.95) { const w = (n * 5 + (sisi > 0 ? 2 : 0)) & 3; stiker(ambil('r' + w, () => reklame(w)), sisi * (BAHU + 5), z); }
    if (dadu(n, 57 + sisi) > 0.45) stiker(ambil('semak', POHON.semak), sisi * (BAHU + 3.6), z - 4);
  } });
  slot(30, 200, (n, z) => { const zl = z - 12; stiker(ambil('lampu', lampuJalan), -BAHU - 0.7, zl); stiker(ambil('lampu', lampuJalan), BAHU + 0.7, zl, true); if (P.lampu > 0.25 && zl > -110) for (const q of [-1, 1]) lampu.push([q * (BAHU - 1), 6.55, zl, '#ffdf9a', 3.4, 1], [q * (BAHU - 1.2), 0.1, zl, '#ffcf8a', 7, 0.55, 0.32]); });
  // tiang listrik dan kabelnya, di sisi kanan
  slot(34, 190, (n, z) => {
    const x = BAHU + 3.1, z2 = z - 34; stiker(ambil('tiang', tiangListrik), x, z); if (z > kam.z - 4 || (gerbang !== null && z2 < gerbang)) return;
    daftar.push({ z: z - 17, gambar: (c) => { c.strokeStyle = TINTA; for (const [dx, y] of [[-1, 8.25], [-0.5, 8.25], [0.5, 8.25], [1, 8.25], [-0.6, 7.4]]) { const zt = z - 13; c.lineWidth = jepit(kam.skala(zt) * 0.035, 0.6, 2); c.beginPath(); c.moveTo(kam.sx(x + dx, z), kam.sy(y, z)); c.quadraticCurveTo(kam.sx(x + dx, zt), kam.sy(y - 1.7, zt), kam.sx(x + dx, z2), kam.sy(y, z2)); c.stroke(); } } });
  });
  // warga di trotoar: melambai kalau disapa, marah kalau protesnya tinggi
  slot(13, 90, (n, z) => { for (const sisi of [-1, 1]) {
    const a = dadu(n, 81 + sisi); if (a > 0.62) continue; const id = WARGA[(a * 97 | 0) % WARGA.length], disapa = s.dada > 0 && !s.noda && z > -55, marah = s.protes >= 55 && s.screen === 'PLAYING', f = a < 0.1 ? 'foto' : disapa ? 'sorak' + ((wk * (tenang ? 2 : 5) + n) & 1) : marah ? 'marah' : 'santai', x = sisi * (BAHU + 0.9 + a), zz = z - 5 + a * 6; if (zz > kam.z - 4) continue;
    daftar.push({ z: zz, gambar: (c) => tempelCap(c, orang(id, f), kam.sx(x, zz), kam.sy(0.18 + (disapa && !tenang ? Math.abs(Math.sin(wk * 8 + n)) * 0.16 : 0), zz), kam.skala(zz), sisi < 0) });
  } });
}

// ===== Balai Warga dan gerbangnya =====
let balai = null;
function siapBalai() {
  if (balai) return balai; const T = '#fff8e8', G = '#c8503c', K = '#8a5638', E = '#ffcf4a';
  const atap = (x0, x1, y0, y1, z0, z1, ix, iz, w) => { const b = kotak(x0, x1, y0, y1, z0, z1, w, { muka: { 0: w, 1: terang(w, 0.25) }, sisi: gelap(w, 0.25) }); for (const i of [1, 2]) { b.titik[i * 3] += ix; b.titik[(i + 4) * 3] -= ix; } for (const i of [1, 5]) b.titik[i * 3 + 2] -= iz; for (const i of [2, 6]) b.titik[i * 3 + 2] += iz; for (let q = 1; q < 6; q++) { const v0 = q / 6, xa = antara(x0, x0 + ix, v0), xb = antara(x1, x1 - ix, v0), y = antara(y0, y1, v0), z = antara(z0, z0 - iz, v0); b.hiasan.push({ m: 0, p: [xa, y - 0.05, z, xa, y + 0.05, z, xb, y + 0.05, z, xb, y - 0.05, z], w: gelap(w, 0.2) }); } return b; };
  const gedungB = [kotak(-17, 17, 0, 0.7, 6, -12, '#e6dcc6'), kotak(-14.5, 14.5, 0.7, 7.4, 0, -12, T, { hiasan: [...[-11.6, -8.2, 8.2, 11.6].flatMap((x) => [{ m: 0, p: [x - 1.1, 2, 0.02, x - 1.1, 5.8, 0.02, x + 1.1, 5.8, 0.02, x + 1.1, 2, 0.02], w: '#5b86b8', garis: K, tebal: 0.16 }, { m: 0, p: [x - 0.07, 2, 0.03, x - 0.07, 5.8, 0.03, x + 0.07, 5.8, 0.03, x + 0.07, 2, 0.03], w: K }]), { m: 0, p: [-2.4, 0.7, 0.02, -2.4, 5.6, 0.02, 2.4, 5.6, 0.02, 2.4, 0.7, 0.02], w: '#5a3530', garis: E, tebal: 0.14 }] }),
    atap(-16.5, 16.5, 7.4, 10.6, 1.6, -13.6, 5, 4.6, G), atap(-9, 9, 10.6, 14.6, -2.6, -9.6, 5.2, 2.2, G), atap(-7.6, 7.6, 6.2, 8.4, 6, 0, 2.4, 2.6, terang(G, 0.1)), kotak(-7, 7, 5.4, 6.2, 5.6, 0, K, { hiasan: [{ m: 0, teks: 'BALAI WARGA KONOHA', di: [0, 5.82, 5.62], tinggi: 0.62, w: '#ffe9a8', muat: 12.4, mulai: 4 }] }), ...[-6.4, -2.6, 2.6, 6.4].map((x) => kotak(x - 0.26, x + 0.26, 0.7, 5.5, 5.4, 4.9, T))];
  const bata = (x0, x1, h, w = T) => [kotak(x0, x1, 0, h, 0.35, -0.35, w, { hiasan: [{ m: 0, p: [x0, 0, 0.36, x0, 0.6, 0.36, x1, 0.6, 0.36, x1, 0, 0.36], w: '#c9b48e' }] }), atap(x0 - 0.2, x1 + 0.2, h, h + 0.55, 0.65, -0.65, 0, 0.6, G)];
  const pagar = [...bata(-31, -9, 2.6), ...bata(9, 31, 2.6)], tiang = [...[-1, 1].flatMap((q) => [kotak(q * 8.1 - 1.2, q * 8.1 + 1.2, 0, 10.6, 0.9, -0.9, T, { hiasan: [{ m: 0, p: [q * 8.1 - 0.7, 1.4, 0.91, q * 8.1 - 0.7, 8.8, 0.91, q * 8.1 + 0.7, 8.8, 0.91, q * 8.1 + 0.7, 1.4, 0.91], w: '#f0dcb0', garis: E, tebal: 0.12 }] }), atap(q * 8.1 - 1.7, q * 8.1 + 1.7, 10.6, 12.6, 1.5, -1.5, 1.2, 1.2, G)]), kotak(-7.2, 7.2, 9.1, 10.9, 0.5, -0.5, '#b0412f', { hiasan: [{ m: 0, p: [-6.8, 9.35, 0.52, -6.8, 10.65, 0.52, 6.8, 10.65, 0.52, 6.8, 9.35, 0.52], w: null, garis: E, tebal: 0.1 }, { m: 0, teks: 'SELAMAT DATANG', di: [0, 10, 0.54], tinggi: 1.05, w: '#fff3c4', muat: 12.6, mulai: 3 }] })];
  const daun = kotak(0, 6.7, 0.15, 3.6, 0.1, -0.1, '#2f8f6b', { hiasan: [...[0.9, 1.9, 2.9, 3.9, 4.9, 5.9].map((x) => ({ m: 0, p: [x - 0.12, 0.5, 0.11, x - 0.12, 3.3, 0.11, x + 0.12, 3.3, 0.11, x + 0.12, 0.5, 0.11], w: '#e9f7e6' })), { m: 0, p: [0.1, 1.8, 0.12, 0.1, 2.05, 0.12, 6.6, 2.05, 0.12, 6.6, 1.8, 0.12], w: E }] }), daunK = kotak(-6.7, 0, 0.15, 3.6, 0.1, -0.1, '#2f8f6b', { hiasan: daun.hiasan.map((h) => ({ ...h, p: [3, 0, 1, 2].flatMap((i) => [-h.p[i * 3], h.p[i * 3 + 1], h.p[i * 3 + 2]]) })) });
  return (balai = { gedung: gedungB, pagar, tiang, daun: [daun], daunK: [daunK] });
}
export function isiBalai(daftar, kam, gerbang, buka, lampu, wk) {
  if (gerbang === null || gerbang < -260) return; const b = siapBalai(), g = gerbang, taruh = (bagian, z, l = {}) => { if (z < kam.z - 3) daftar.push({ z: l.urut ?? z, gambar: (c) => lukisBenda(c, kam, bagian, { x: 0, z, y: 0, ...l }) }); };
  taruh(b.gedung, g - 58, { urut: g - 58 });
  for (const [i, x] of [-22, -14, 14, 22].entries()) for (const dz of [-14, -34]) { const z = g + dz; if (z < kam.z - 4) daftar.push({ z, gambar: (c) => tempelCap(c, ambil(i % 3 ? 'tabebuya' : 'palem', i % 3 ? POHON.tabebuya : POHON.palem), kam.sx(x, z), kam.sy(0, z), kam.skala(z) * 1.15, i > 1) }); }
  // tiang bendera merah putih
  const zb = g - 44; if (zb < kam.z - 3) daftar.push({ z: zb, gambar: (c) => { const k = kam.skala(zb), x = kam.sx(-9.6, zb), y = kam.sy(0, zb), t = 11 * k; c.strokeStyle = TINTA; c.lineWidth = Math.max(1.4, 0.24 * k); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - t); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(0.7, 0.12 * k); c.stroke(); const o = Math.sin(wk * 3) * 0.16 * k, L = 3 * k, H = k; poligon(c, [x, y - t, x + L / 2, y - t + o, x + L, y - t - o, x + L, y - t + H * 2 - o, x + L / 2, y - t + H * 2 + o, x, y - t + H * 2]); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = TINTA; c.lineWidth = Math.max(0.8, 0.07 * k); c.stroke(); poligon(c, [x, y - t, x + L / 2, y - t + o, x + L, y - t - o, x + L, y - t + H - o, x + L / 2, y - t + H + o, x, y - t + H]); c.fillStyle = '#e8303f'; c.fill(); } });
  taruh(b.pagar, g); if (g < kam.z - 6) { const a = 1.42 * buka; taruh(b.daun, g, { x: -6.85, hadap: a, urut: g + 0.02 }); taruh(b.daunK, g, { x: 6.85, hadap: -a, urut: g + 0.02 }); } taruh(b.tiang, g, { urut: g + 0.05 });
  if (P.lampu > 0.25) { for (const x of [-11.6, -8.2, 0, 8.2, 11.6]) lampu.push([x, 3.6, g - 57.8, '#ffc86a', 5.5, 0.9]); for (const q of [-1, 1]) lampu.push([q * 8.1, 9.4, g + 1, '#ffd98a', 4.5, 0.8]); }
}
export { orang };
