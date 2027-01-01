// Alat gambar dasar Simulator Pejabat Konoha V2 (anime 2D): warna, kamera, dan bentuk bergaris tinta.
// Satuannya meter, sama dengan versi 3D: kanan = +x, atas = +y, maju = -z. K 1 selalu di z = 0.
export const PI = Math.PI, TAU = PI * 2;
export const TINTA = '#1f1638';
export const kX = (x) => (x - 120) / 15.5, kZ = (y) => (y - 218) / 10; // piksel di totot.js -> meter
export const jepit = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const antara = (a, b, t) => a + (b - a) * t;
export const mulus = (t) => { t = jepit(t); return t * t * (3 - 2 * t); };
export const pantul = (t) => { t = jepit(t); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }; // lewat sedikit, lalu kembali
export const acak = (a, b) => a + Math.random() * (b - a);
// angka acak yang selalu sama untuk nomor yang sama, supaya pohon dan gedungnya tidak berubah tiap frame
export const dadu = (n, benih = 0) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(benih + 101, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

// ===== warna =====
const ingat = new Map();
export function rgb(c) { // '#rrggbb' atau 'rgb(r,g,b)' -> [r, g, b]
  if (Array.isArray(c)) return c;
  let v = ingat.get(c); if (!v) ingat.set(c, (v = c[0] === '#' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number))); return v;
}
export const campurRgb = (a, b, t) => { a = rgb(a); b = rgb(b); return [antara(a[0], b[0], t), antara(a[1], b[1], t), antara(a[2], b[2], t)]; };
export const css = (c, alfa) => { c = rgb(c); return alfa === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${alfa})`; };
export const campur = (a, b, t) => css(campurRgb(a, b, t));
export const terang = (c, t = 0.22) => campur(c, '#ffffff', t), gelap = (c, t = 0.28) => campur(c, '#2a1650', t);

// ===== kanvas bantu =====
export function kertas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
// Gambar yang dilukis sekali lalu dipakai berkali-kali. Disimpan dalam beberapa ukuran supaya yang jauh tidak berbintik.
// lukis(ctx) menggambar dalam meter: (0, 0) di telapak kaki, y minus = ke atas.
export function cap(lebar, tinggi, lukis, { rapat = 110, bawah = 0.12 } = {}) {
  const tingkat = [];
  for (let r = rapat; r >= 6; r /= 2.2) {
    const c = kertas((lebar + 0.2) * r, (tinggi + bawah) * r), x = c.getContext('2d');
    if (!tingkat.length) { x.scale(r, r); x.translate(lebar / 2 + 0.1, tinggi); x.lineJoin = x.lineCap = 'round'; lukis(x); }
    else { x.imageSmoothingQuality = 'high'; x.drawImage(tingkat.at(-1).c, 0, 0, c.width, c.height); }
    tingkat.push({ c, r });
  }
  return { lebar: lebar + 0.2, tinggi, bawah, tingkat };
}
export function tempelCap(ctx, g, sx, sy, skala, balik = false, miring = 0) {
  const dpr = ctx.rapat || 1; let t = g.tingkat[0];
  for (const q of g.tingkat) if (q.r >= skala * dpr * 0.9) t = q;
  const w = g.lebar * skala, h = (g.tinggi + g.bawah) * skala;
  if (!balik && !miring) return void ctx.drawImage(t.c, sx - w / 2, sy - g.tinggi * skala, w, h);
  ctx.save(); ctx.translate(sx, sy); if (miring) ctx.rotate(miring); if (balik) ctx.scale(-1, 1);
  ctx.drawImage(t.c, -w / 2, -g.tinggi * skala, w, h); ctx.restore();
}
const pijarS = new Map();
export function pijar(warna) { // bulatan cahaya lembut
  let c = pijarS.get(warna); if (c) return c;
  c = kertas(64, 64); const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, css(warna, 1)); g.addColorStop(0.25, css(warna, 0.55)); g.addColorStop(0.6, css(warna, 0.14)); g.addColorStop(1, css(warna, 0));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); pijarS.set(warna, c); return c;
}

// ===== kamera =====
// Kameranya datar: garis tegak selalu tegak, seperti gambar latar anime. `lengkung` membelokkan jalan di kejauhan, cuma gambarnya.
export function buatKamera() {
  const k = {
    x: 0, y: 5.4, z: 15.5, f: 600, hx: 0, hy: 160, lengkung: 0,
    geser: (z) => { const d = Math.max(0, -z - 8); return k.lengkung * d * d; },
    skala: (z) => k.f / Math.max(0.6, k.z - z),
    sx: (x, z) => k.hx + ((x + k.geser(z) - k.x) * k.f) / Math.max(0.6, k.z - z),
    sy: (y, z) => k.hy + ((k.y - y) * k.f) / Math.max(0.6, k.z - z),
  };
  return k;
}
export function poligon(ctx, titik) { ctx.beginPath(); ctx.moveTo(titik[0], titik[1]); for (let i = 2; i < titik.length; i += 2) ctx.lineTo(titik[i], titik[i + 1]); ctx.closePath(); }
// bidang di tanah dari z0 (dekat) sampai z1 (jauh); dipotong-potong kalau jalannya sedang melengkung
export function hampar(ctx, kam, x0, x1, z0, z1, y = 0) {
  const n = Math.abs(kam.lengkung) > 1e-5 && z1 < -10 ? 10 : 1, kiri = [], kanan = [];
  for (let i = 0; i <= n; i++) { // jaraknya dibagi rata di layar, bukan di tanah
    const a = 1 / (kam.z - z0), b = 1 / (kam.z - z1), z = kam.z - 1 / (a + ((b - a) * i) / n), sy = kam.sy(y, z);
    kiri.push(kam.sx(x0, z), sy); kanan.unshift(kam.sx(x1, z), sy);
  }
  ctx.moveTo(kiri[0], kiri[1]); for (let i = 2; i < kiri.length; i += 2) ctx.lineTo(kiri[i], kiri[i + 1]);
  for (let i = 0; i < kanan.length; i += 2) ctx.lineTo(kanan[i], kanan[i + 1]); ctx.closePath();
}

// ===== benda bersudut: penampang samping yang ditarik ke kiri dan kanan =====
// P = [[z, y, setengah lebar], ...] urut dari bawah belakang, ke atas, ke depan, lalu turun. Tiap ruasnya jadi satu muka.
export function prisma(P, warna, { muka = {}, sisi, hiasan = [], bawah = [], cat = true } = {}) {
  const n = P.length, titik = [], daftar = [];
  for (const [z, y, w] of P) titik.push(-w, y, z);
  for (const [z, y, w] of P) titik.push(w, y, z);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, dz = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], pj = Math.hypot(dz, dy) || 1, ny = -dz / pj; // ny = seberapa menghadap ke atas
    daftar.push({ i: [i, j, n + j, n + i], w: muka[i] ?? (cat ? (ny > 0.75 ? terang(warna, 0.2) : ny > 0.25 ? terang(warna, 0.08) : ny < -0.3 ? gelap(warna, 0.5) : warna) : warna) });
  }
  const s = sisi ?? gelap(warna, 0.26), urut = [...Array(n).keys()];
  daftar.push({ i: [...urut].reverse(), w: s }, { i: urut.map((i) => i + n), w: s }); // n = kiri, n + 1 = kanan
  return { titik: Float32Array.from(titik), daftar, hiasan, bawah, n, P };
}
export const kotak = (x0, x1, y0, y1, z0, z1, warna, pilihan = {}) => { // z0 = belakang (dekat kamera), z1 = depan
  const t = prisma([[z0, y0, 0], [z0, y1, 0], [z1, y1, 0], [z1, y0, 0]], warna, pilihan);
  for (let i = 0; i < 4; i++) { t.titik[i * 3] = x0; t.titik[(i + 4) * 3] = x1; } return t;
};
// titik di muka ke-i: u = -1 kiri .. 1 kanan, v = 0 bawah .. 1 atas
export const diMuka = (P, i, u, v) => { const a = P[i], b = P[(i + 1) % P.length]; return [u * antara(a[2], b[2], v), antara(a[1], b[1], v), antara(a[0], b[0], v)]; };
export const tempel = (P, i, uv, w) => ({ m: i, p: uv.flatMap(([u, v]) => diMuka(P, i, u, v)), w });
export const petak = (P, i, u0, u1, v0, v1, w) => tempel(P, i, [[u0, v0], [u0, v1], [u1, v1], [u1, v0]], w);

const X = new Float32Array(128), Y = new Float32Array(128), urutan = new Uint8Array(128);
function tepiLuar(n) { // cangkang cembung (monotone chain), untuk garis tinta di siluetnya
  const idx = []; for (let i = 0; i < n; i++) idx.push(i); idx.sort((a, b) => X[a] - X[b] || Y[a] - Y[b]);
  const silang = (o, a, b) => (X[a] - X[o]) * (Y[b] - Y[o]) - (Y[a] - Y[o]) * (X[b] - X[o]); let k = 0;
  for (const i of idx) { while (k >= 2 && silang(urutan[k - 2], urutan[k - 1], i) <= 0) k--; urutan[k++] = i; }
  for (let q = idx.length - 2, t = k + 1; q >= 0; q--) { const i = idx[q]; while (k >= t && silang(urutan[k - 2], urutan[k - 1], i) <= 0) k--; urutan[k++] = i; }
  return k - 1;
}
const jejak = (ctx, p) => { ctx.beginPath(); for (let i = 0; i < p.length; i++) i ? ctx.lineTo(X[p[i]], Y[p[i]]) : ctx.moveTo(X[p[i]], Y[p[i]]); ctx.closePath(); };

// Letak benda: { x, y, z, hadap (putar di tempat), oleng (miring ke samping), besar }
export function pasangLetak(kam, l) {
  const c = Math.cos(l.hadap || 0), s = Math.sin(l.hadap || 0), co = Math.cos(l.oleng || 0), so = Math.sin(l.oleng || 0), b = l.besar ?? 1;
  return (x, y, z, i) => {
    x *= b; y *= b; z *= b; const x1 = x * co - y * so, y1 = x * so + y * co, x2 = x1 * c + z * s + l.x, z2 = -x1 * s + z * c + l.z, y2 = y1 + (l.y || 0);
    X[i] = kam.sx(x2, z2); Y[i] = kam.sy(y2, z2);
  };
}
export function lukisBenda(ctx, kam, bagian, letak, { detail = true, tebal = 1 } = {}) {
  const taruh = pasangLetak(kam, letak), sk = kam.skala(letak.z) * (letak.besar ?? 1), garis = jepit(sk * 0.075, 0.7, 5.5) * tebal;
  ctx.lineJoin = 'round';
  for (const b of bagian) {
    const isi = (h) => { const n = h.p.length / 3; for (let i = 0; i < n; i++) taruh(h.p[i * 3], h.p[i * 3 + 1], h.p[i * 3 + 2], i); ctx.beginPath(); for (let i = 0; i < n; i++) i ? ctx.lineTo(X[i], Y[i]) : ctx.moveTo(X[i], Y[i]); ctx.closePath(); if (h.garis) { ctx.strokeStyle = h.garis; ctx.lineWidth = Math.max(0.6, sk * (h.tebal ?? 0.03)); ctx.stroke(); } if (h.w) { ctx.fillStyle = h.w; ctx.fill(); } };
    for (const h of b.bawah) isi(h);
    const n = b.titik.length / 3; for (let i = 0; i < n; i++) taruh(b.titik[i * 3], b.titik[i * 3 + 1], b.titik[i * 3 + 2], i);
    const k = tepiLuar(n); ctx.beginPath(); for (let i = 0; i < k; i++) i ? ctx.lineTo(X[urutan[i]], Y[urutan[i]]) : ctx.moveTo(X[urutan[i]], Y[urutan[i]]); ctx.closePath();
    ctx.strokeStyle = ctx.fillStyle = TINTA; ctx.lineWidth = garis; ctx.stroke(); if (!b.cekung) ctx.fill();
    let tampak = 0;
    b.daftar.forEach((m, i) => {
      let luas = 0; for (let q = 0; q < m.i.length; q++) { const a = m.i[q], c = m.i[(q + 1) % m.i.length]; luas += X[a] * Y[c] - X[c] * Y[a]; }
      if (luas <= 0) return; tampak |= 1 << i; jejak(ctx, m.i); ctx.fillStyle = m.w; ctx.fill();
      if (sk > 9) { ctx.strokeStyle = detail && sk > 22 ? 'rgba(31,22,56,.5)' : m.w; ctx.lineWidth = detail && sk > 22 ? Math.max(0.7, sk * 0.018) : 0.6; ctx.stroke(); }
    });
    if (sk > 5) for (const h of b.hiasan) {
      if (h.m !== undefined && !(tampak & (1 << h.m))) continue; if (h.kecil && sk < h.kecil) continue;
      if (h.teks) { if (sk > (h.mulai ?? 12)) tulisDi(ctx, taruh, h); } else isi(h);
    }
  }
  return garis;
}
// tulisan yang menempel di bidang belakang: titik tengah (x, y, z), tinggi huruf dalam meter
function tulisDi(ctx, taruh, h) {
  const [x, y, z] = h.di; taruh(x, y, z, 0);
  if (h.sisi) { taruh(x, y, z - 0.5 * h.sisi, 1); taruh(x, y, z + 0.5 * h.sisi, 2); } else { taruh(x + 0.5, y, z, 1); taruh(x - 0.5, y, z, 2); }
  taruh(x, y - 0.5, z, 3); taruh(x, y + 0.5, z, 4);
  const u = h.tinggi / 20, a = (X[1] - X[2]) * u, b = (Y[1] - Y[2]) * u, c = (X[3] - X[4]) * u, d = (Y[3] - Y[4]) * u;
  ctx.save(); ctx.transform(a, b, c, d, X[0], Y[0]); ctx.font = `${h.tebal ?? 700} 20px "League Spartan", "Plus Jakarta Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = h.w; const baris = Array.isArray(h.teks) ? h.teks : [h.teks];
  baris.forEach((t, i) => ctx.fillText(t, 0, (i - (baris.length - 1) / 2) * 23 + 1.5, h.muat ? (h.muat / h.tinggi) * 20 : undefined)); ctx.restore();
}
export const titikLayar = () => [X, Y];
