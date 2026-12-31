import * as THREE from 'three';

// ASET: gedung kota di kiri dan kanan jalan. Semua ukuran dalam meter (1 lantai = 3,5 m).
// Satu potongan jalan = satu geometri gabungan + satu bahan, jadi cuma 1 draw call untuk semua gedungnya.
// Jendela, ruangan di balik kaca, dan noda dinding digambar di shader, tanpa file tekstur.
const LANTAI = 3.5;
const acak = (a, b) => a + Math.random() * (b - a);
const bulat = (a, b) => Math.floor(acak(a, b + 1));
const pilih = (a) => a[(Math.random() * a.length) | 0];

// jenis permukaan
const FASAD = 0, POLOS = 1, LOBI = 2, ATAP = 3, NYALA = 4, ROLLING = 5;
// gaya fasad: 0 dinding kaca, 1 beton berpetak, 2 apartemen, 3 jendela pita, 4 ruko
const KACA = 0, BETON = 1, APART = 2, PITA = 3, RUKO = 4;

class Rangka {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.tanda = { p: [], u: [] }; this.taruh(0, 0, 0); }
  taruh(x, z, ry) { this.x = x; this.z = z; this.co = Math.cos(ry); this.si = Math.sin(ry); this.bibit = bulat(1, 60); }
  titik(x, y, z) { return [this.x + x * this.co + z * this.si, y, this.z - x * this.si + z * this.co]; }
  arah(x, y, z) { return [x * this.co + z * this.si, y, -x * this.si + z * this.co]; }
  // sudut: kiri bawah, kanan bawah, kanan atas, kiri atas (dilihat dari luar)
  sisi(t, n, uv, warna, jenis, gaya = 0, petak = 3, lantai = LANTAI) {
    const P = t.map((v) => this.titik(...v)), N = this.arah(...n), w = new THREE.Color(warna), k = jenis + gaya * 10;
    for (const j of [0, 1, 2, 0, 2, 3]) { this.p.push(...P[j]); this.n.push(...N); this.c.push(w.r, w.g, w.b); this.u.push(...uv[j]); this.i.push(k, this.bibit, petak, lantai); }
  }
  dinding(x0, z0, x1, z1, y0, y1, o) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = [-(z1 - z0) / L, 0, (x1 - x0) / L], petak = L / Math.max(1, Math.round(L / (o.petak || 3)));
    this.sisi([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], n, [[0, 0], [L, 0], [L, y1 - y0], [0, y1 - y0]], o.warna, o.jenis ?? POLOS, o.gaya, petak, o.lantai);
  }
  datar(x0, z0, x1, z1, y, warna, jenis = POLOS, bawah = false) {
    const t = [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], uv = [[0, 0], [x1 - x0, 0], [x1 - x0, z1 - z0], [0, z1 - z0]];
    this.sisi(bawah ? t.reverse() : t, [0, bawah ? -1 : 1, 0], bawah ? uv.reverse() : uv, warna, jenis);
  }
  // balok; z = sisi depan, melebar ke belakang sejauh d
  balok(w, h, d, x, y, z, o, { alas = false, atap = true, samping = true } = {}) {
    const a = x - w / 2, b = x + w / 2, k = z - d;
    this.dinding(a, z, b, z, y, y + h, o);
    if (samping) { this.dinding(b, z, b, k, y, y + h, o); this.dinding(a, k, a, z, y, y + h, o); }
    if (atap) this.datar(a, k, b, z, y + h, o.jenis === FASAD ? '#4a4a55' : o.warna, o.jenis === FASAD ? ATAP : (o.jenis ?? POLOS));
    if (alas) this.datar(a, k, b, z, y, o.warna, o.jenis ?? POLOS, true);
  }
  // badan dengan sudut depan terpotong miring
  serong(w, h, d, x, y, z, s, o) {
    const a = x - w / 2, b = x + w / 2, k = z - d;
    for (const [p, q, r, t] of [[a, k, a, z - s], [a, z - s, a + s, z], [a + s, z, b - s, z], [b - s, z, b, z - s], [b, z - s, b, k]]) this.dinding(p, q, r, t, y, y + h, o);
    this.datar(a, k, b, z - s, y + h, '#4a4a55', ATAP); this.datar(a + s, z - s, b - s, z, y + h, '#4a4a55', ATAP);
  }
  tabung(r, h, x, y, z, warna, n = 10) {
    for (let i = 0; i < n; i++) { const a = -(i / n) * Math.PI * 2, b = -((i + 1) / n) * Math.PI * 2; this.dinding(x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(b) * r, z + Math.sin(b) * r, y, y + h, { warna, petak: 99 }); }
    this.datar(x - r * 0.7, z - r * 0.7, x + r * 0.7, z + r * 0.7, y + h, warna);
  }
  papan(w, h, x, y, z, nomor) {
    const t = [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]].map((v) => this.titik(...v));
    const u0 = (nomor % 2) / 2, v1 = 1 - Math.floor(nomor / 2) / 8, uv = [[u0, v1 - 1 / 8], [u0 + 0.5, v1 - 1 / 8], [u0 + 0.5, v1], [u0, v1]];
    for (const j of [0, 1, 2, 0, 2, 3]) { this.tanda.p.push(...t[j]); this.tanda.u.push(...uv[j]); }
  }
  jadi() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aUv', this.u, 2); f('aInfo', this.i, 4); return g;
  }
  jadiPapan() {
    if (!this.tanda.p.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.tanda.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.tanda.u, 2)); return g;
  }
}

// ===== jenis-jenis gedung; sisi depan di z = 0, menghadap jalan =====
const LOGAM = '#5d6470';
function isiAtap(k, w, d, y, x = 0, z = 0, tinggi = false) {
  // pagar tepi, ruang mesin, AC, antena
  k.balok(w, 1.1, 0.25, x, y, z, { warna: '#77747a' }); k.balok(0.25, 1.1, d, x - w / 2 + 0.12, y, z, { warna: '#77747a' }); k.balok(0.25, 1.1, d, x + w / 2 - 0.12, y, z, { warna: '#77747a' });
  k.balok(w * 0.42, 3.4, d * 0.4, x + acak(-0.12, 0.12) * w, y, z - d * 0.35, { warna: '#67646c' });
  for (let i = 0; i < 3; i++) k.balok(1.7, 1.5, 1.7, x + (i - 1) * w * 0.27, y, z - acak(1.6, 3), { warna: '#8e9198' });
  if (tinggi) { const ax = x + w * acak(-0.15, 0.15), az = z - d * 0.5; k.balok(0.28, 11, 0.28, ax, y + 3.2, az, { warna: '#a9adb8' }); k.balok(0.7, 0.7, 0.7, ax, y + 14, az + 0.2, { warna: '#ff2a38', jenis: NYALA }); }
}
function lobi(k, w, d, h, warna) {
  k.balok(w, h, d, 0, 0, 0, { warna, jenis: LOBI, petak: 3.4, lantai: h });
  for (let i = 0; i <= Math.round(w / 6.8); i++) k.balok(0.7, h, 0.7, -w / 2 + 0.35 + (i * (w - 0.7)) / Math.round(w / 6.8), 0, 0.35, { warna });
  k.balok(w * 0.42, 0.35, 3, 0, h - 1.1, 3, { warna: '#3a3d47' }, { alas: true });
}
function menaraKaca(k, w) {
  const d = w * acak(0.8, 1), n = bulat(13, 22), H = 5.2, bawah = Math.round(n * acak(0.6, 0.75)), warna = pilih(['#6d8397', '#5f7f8c', '#7b7f92', '#83786f']), o = { warna, jenis: FASAD, gaya: KACA, petak: 1.6 };
  lobi(k, w, d, H, '#8b8580');
  k.balok(w + 0.5, 0.5, d + 0.5, 0, H, 0.25, { warna: LOGAM }, { alas: true });
  const y1 = H + 0.5 + bawah * LANTAI, s = pilih([0, 2.2, 3.2]);
  if (s) k.serong(w, bawah * LANTAI, d, 0, H + 0.5, 0, s, o); else k.balok(w, bawah * LANTAI, d, 0, H + 0.5, 0, o);
  const m = Math.round(w / 3.2); if (!s) for (let i = 0; i <= m; i++) k.balok(0.14, bawah * LANTAI, 0.32, -w / 2 + (i * w) / m, H + 0.5, 0.32, { warna: '#a4a9b4' }, { atap: false });
  k.balok(w + 0.3, 0.9, 0.3, 0, y1, 0.1, { warna: LOGAM });
  const w2 = w * 0.76, a = n - bawah; k.balok(w2, a * LANTAI, d * 0.76, 0, y1, -d * 0.12, o);
  isiAtap(k, w2, d * 0.76, y1 + a * LANTAI, 0, -d * 0.12, true);
  k.papan(w2 * 0.72, w2 * 0.09, 0, y1 + a * LANTAI - 2.6, -d * 0.12 + 0.12, bulat(8, 13));
}
function kantorBeton(k, w) {
  const d = w * acak(0.75, 0.95), n = bulat(7, 13), H = 5, warna = pilih(['#a79f95', '#b5aea6', '#948f8c', '#a3917f']);
  lobi(k, w, d, H, warna);
  k.balok(w, n * LANTAI, d, 0, H, 0, { warna, jenis: FASAD, gaya: BETON, petak: 3 });
  for (let i = 0; i <= n; i++) k.balok(w + 0.9, 0.42, d + 0.45, 0, H + i * LANTAI - 0.21, 0.45, { warna }, { alas: true });
  const m = Math.round(w / 6); for (let i = 0; i <= m; i++) k.balok(0.62, n * LANTAI, 0.4, -w / 2 + 0.31 + (i * (w - 0.62)) / m, H, 0.4, { warna }, { atap: false });
  isiAtap(k, w, d, H + n * LANTAI);
  if (Math.random() < 0.6) k.papan(w * 0.5, w * 0.0625, 0, H + n * LANTAI + 1.2, 0.05, bulat(8, 13));
}
function apartemen(k, w) {
  const d = w * acak(0.7, 0.85), n = bulat(11, 19), H = 4.6, warna = pilih(['#b8a894', '#a9a49f', '#c0b3a4', '#9d8d83']), aksen = pilih(['#7a4f3e', '#4d5b66', '#6d6259']), m = Math.max(3, Math.round(w / 3.4)), b = w / m;
  lobi(k, w, d, H, warna);
  k.balok(w, n * LANTAI, d, 0, H, 0, { warna, jenis: FASAD, gaya: APART, petak: 3.4 });
  for (let j = 0; j < m; j++) {
    const x = -w / 2 + (j + 0.5) * b;
    if (j % 2 === 1) { k.balok(b * 0.98, n * LANTAI, 0.05, x, H, 0.04, { warna: aksen, jenis: FASAD, gaya: APART, petak: 3.4 }, { atap: false, samping: false }); continue; }
    for (let i = 0; i < n; i++) { const y = H + i * LANTAI; k.balok(b * 0.94, 0.16, 1.4, x, y, 1.4, { warna: '#cdc6bd' }, { alas: true }); k.balok(b * 0.94, 0.95, 0.07, x, y + 0.16, 1.4, { warna: i % 4 ? '#7d8891' : aksen }, { atap: false, samping: false }); }
  }
  k.balok(w + 0.5, 0.6, d + 0.3, 0, H + n * LANTAI, 0.25, { warna: aksen });
  isiAtap(k, w * 0.94, d * 0.9, H + n * LANTAI + 0.6, 0, -0.5, n > 14);
}
function gedungPita(k, w) {
  // podium lebar dengan menara di atasnya, jendela memanjang
  const d = w * 0.9, H = 5, np = 2, n = bulat(8, 15), warna = pilih(['#c2beb9', '#b0b4b9', '#b9a996']);
  lobi(k, w, d, H, '#77736f'); k.balok(w, np * LANTAI, d, 0, H, 0, { warna, jenis: FASAD, gaya: BETON, petak: 3 }); k.balok(w + 0.6, 0.7, 0.6, 0, H + np * LANTAI, 0.3, { warna }, { alas: true });
  const y = H + np * LANTAI, w2 = w * 0.8; k.serong(w2, n * LANTAI, d * 0.75, 0, y, -2.6, 2.6, { warna, jenis: FASAD, gaya: PITA, petak: 1.8 });
  isiAtap(k, w2 * 0.8, d * 0.6, y + n * LANTAI, 0, -4, n > 12);
  k.papan(w * 0.56, w * 0.07, 0, H + 1.2 + LANTAI * 0, 0.16, bulat(8, 13));
}
function ruko(k, w) {
  const m = Math.round(w / 4.8), b = w / m, d = 13;
  for (let j = 0; j < m; j++) {
    k.bibit = bulat(1, 60);
    const x = -w / 2 + (j + 0.5) * b, n = bulat(2, 3), H = 4, warna = pilih(['#cbbfa9', '#b9c0b4', '#c9a58c', '#a9b5bd', '#d3cdc3', '#b98f7c']), y = H + n * LANTAI, z = 0;
    k.balok(b, H, d, x, 0, z, { warna, jenis: Math.random() < 0.72 ? LOBI : ROLLING, petak: b, lantai: H });
    k.balok(b, n * LANTAI, d, x, H, z, { warna, jenis: FASAD, gaya: RUKO, petak: b / 2 });
    k.balok(b * 0.96, 0.14, 1.7, x, H - 0.75, z + 1.7, { warna: pilih(['#7c3f3a', '#3f5a66', '#5b5f66']) }, { alas: true });
    k.papan(b * 0.86, b * 0.1075, x, H + 0.05, z + 0.22, bulat(0, 7));
    for (let i = 1; i <= n; i++) k.balok(b, 0.2, 0.25, x, H + i * LANTAI - 0.1, z + 0.25, { warna }, { alas: true });
    for (let i = 0; i < n; i++) if (Math.random() < 0.75) k.balok(0.85, 0.6, 0.38, x + pilih([-1, 1]) * b * 0.3, H + i * LANTAI + 0.12, z + 0.4, { warna: '#d5d6d6' }, { alas: true });
    k.balok(b, 1, 0.2, x, y, z, { warna }); k.balok(0.2, 1, d, x - b / 2 + 0.1, y, z, { warna }); k.balok(0.2, 1, d, x + b / 2 - 0.1, y, z, { warna });
    // toren air
    if (Math.random() < 0.8) { const tx = x + acak(-0.8, 0.8); k.balok(1.5, 1.3, 1.5, tx, y, z - 3, { warna: '#6d6a6a' }); k.tabung(0.68, 1.7, tx, y + 1.3, z - 3.75, pilih(['#d9772f', '#3f6fa8', '#d9772f'])); }
  }
}
function jauh(k, w, d, h) {
  const g = pilih([KACA, BETON, PITA, APART]), warna = pilih(['#77808f', '#9b948f', '#8d8791', '#a39788']);
  k.balok(w, h * LANTAI, d, 0, 0, 0, { warna, jenis: FASAD, gaya: g, petak: g === KACA ? 1.6 : 3 }); k.balok(w * 0.5, 4, d * 0.5, 0, h * LANTAI, -d * 0.25, { warna: '#67646c' });
}

// ===== bahan =====
const VERT_ATAS = `#include <common>
  attribute vec2 aUv; attribute vec4 aInfo;
  varying vec2 vU; varying vec4 vI; varying vec3 vP; varying vec3 vNo;`;
const FRAG_ATAS = `#include <common>
  varying vec2 vU; varying vec4 vI; varying vec3 vP; varying vec3 vNo; uniform sampler2D uNoda; uniform float uMalam, uSiang, uNyala;
  float gKasar = 0.9, gLogam = 0.0; vec3 gPijar = vec3(0.0), gT = vec3(1.0, 0.0, 0.0); vec2 gMiring = vec2(0.0);
  float ac(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float de(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ac(i), ac(i + vec2(1, 0)), f.x), mix(ac(i + vec2(0, 1)), ac(i + vec2(1, 1)), f.x), f.y); }
  // 1 di dalam kotak a..b, tepinya dihaluskan sebesar 1 piksel
  float kotakM(vec2 p, vec2 a, vec2 b, vec2 w) { vec2 m = smoothstep(a - w, a + w, p) * (1.0 - smoothstep(b - w, b + w, p)); return m.x * m.y; }
  // ruangan di balik kaca: tembak sinar ke kotak selebar petak, setinggi lantai, sedalam D
  vec3 ruangan(vec2 f, vec3 r, vec2 sel, float D, vec2 id, vec3 cahaya, float toko) {
    vec3 s = vec3((r.x > 0.0 ? sel.x - f.x : -f.x) / (abs(r.x) < 1e-4 ? 1e-4 : r.x), (r.y > 0.0 ? sel.y - f.y : -f.y) / (abs(r.y) < 1e-4 ? 1e-4 : r.y), D / max(r.z, 1e-3));
    float t = min(s.x, min(s.y, s.z)); vec3 h = vec3(f, 0.0) + r * t; float redup = 1.0 / (1.0 + h.z * 0.16);
    vec3 cat = mix(vec3(0.62, 0.54, 0.45), vec3(0.5, 0.53, 0.56), ac(id + 7.7));
    if (t == s.y && r.y > 0.0) { vec2 l = abs(fract(vec2(h.x / sel.x, h.z / 2.2)) - 0.5); float panel = step(l.x, 0.27) * step(l.y, 0.13); return cahaya * (cat * 0.6 + panel * 1.7) * redup; }
    if (t == s.y) return cahaya * cat * 0.16 * redup;
    if (toko > 0.5 && h.y < 2.7) { // rak berisi barang warna-warni
      vec2 q = vec2((t == s.z ? h.x : h.z) * 3.2, h.y * 2.4); vec2 iq = floor(q), fq = fract(q); float c = ac(iq + id * 3.1);
      vec3 brg = mix(mix(vec3(0.75, 0.26, 0.16), vec3(0.2, 0.36, 0.5), step(0.4, c)), vec3(0.8, 0.66, 0.36), step(0.72, c));
      return cahaya * mix(cat * 0.22, brg * (0.35 + 0.4 * ac(iq + 5.0)), step(0.14, fq.y) * step(fq.y, 0.5 + 0.4 * c) * step(0.08, fq.x)) * redup; }
    float perabot = t == s.z ? step(h.y, 0.9 + 1.1 * ac(floor(vec2(h.x * 1.4, id.y)) + id.x)) : 0.0;
    return cahaya * cat * (t == s.z ? 0.62 : 0.45) * (1.0 - perabot * 0.62) * redup;
  }`;
const FRAG_ISI = `#include <map_fragment>
  {
    vec3 N = normalize(vNo); gT = abs(N.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), N));
    vec3 V = normalize(vP - cameraPosition); vec3 r = vec3(dot(V, gT), V.y, max(-dot(V, N), 0.06));
    float jenis = mod(vI.x + 0.5, 10.0), gaya = floor((vI.x + 0.5) / 10.0), bibit = floor(vI.y + 0.5); vec2 sel = vI.zw;
    vec2 w = max(fwidth(vU) * 0.6, vec2(1e-4)); vec3 dinding = vColor.rgb * mix(0.5, 0.78, uSiang);
    // butiran dan noda air hujan yang turun
    float jrk = distance(vP, cameraPosition); float halus = 1.0 - smoothstep(0.04, 0.5, max(w.x, w.y));
    if (jrk < 45.0) dinding *= 0.95 + 0.1 * mix(0.5, de(vU * 9.0 + bibit), halus);
    if (jrk < 130.0) { float nd = texture2D(uNoda, vU * 0.17 + bibit * 0.37).r; dinding *= 0.4 + 1.2 * nd; gKasar = 0.96 - 0.34 * nd; // noda hujan, lumut, dan retak rambut
      if (jrk < 60.0) { vec2 un = vU * 0.17 + bibit * 0.37; vec2 rl = vec2(texture2D(uNoda, un + vec2(0.004, 0.0)).r, texture2D(uNoda, un + vec2(0.0, 0.004)).r) - nd; gMiring = -rl * 2.6 * (1.0 - smoothstep(25.0, 60.0, jrk)); } } // plesterannya tidak rata
    vec3 hasil = dinding;
    // seberapa banyak langit yang terpantul: bagian bawah tertutup gedung seberang
    float buka = mix(0.3, 1.0, smoothstep(4.0, 34.0, vP.y + 5.0 * de(vec2(vP.z * 0.09, bibit)))); vec3 kaca = mix(vec3(0.4, 0.46, 0.53), vec3(0.46, 0.55, 0.62), uSiang) * buka;

    if (jenis < 1.0 || (jenis >= 2.0 && jenis < 3.0)) {
      bool lobi = jenis >= 2.0; vec2 id = floor(vU / sel), f = vU - id * sel; float dalam = 0.3, cerah = 1.0; vec2 a, b;
      if (lobi) { a = vec2(0.1, 0.12); b = sel - vec2(0.1, 0.95); dalam = 0.35; }
      else if (gaya < 0.5) { a = vec2(0.045, 0.75); b = sel - vec2(0.045, 0.05); dalam = 0.06; }
      else if (gaya < 1.5) { a = vec2(0.42, 0.95); b = sel - vec2(0.42, 0.5); dalam = 0.45; }
      else if (gaya < 2.5) { a = vec2(0.55, 0.18 + step(0.5, ac(vec2(id.x, bibit))) * 0.75); b = sel - vec2(0.55, 0.75); dalam = 0.22; }
      else if (gaya < 3.5) { a = vec2(0.03, 1.15); b = sel - vec2(0.03, 0.55); dalam = 0.28; }
      else { a = vec2(0.38, 1.0); b = sel - vec2(0.38, 0.85); dalam = 0.18; }
      vec2 g = f + r.xy / r.z * dalam; float buk = kotakM(f, a, b, w), kc = kotakM(g, a, b, w) * buk;
      // kusen: tengah dan ambang atas
      float tk = lobi ? 2.6 : a.y + (b.y - a.y) * 0.72; vec2 gk = vec2(abs(g.x - sel.x * 0.5), abs(g.y - tk));
      float kusen = gaya < 0.5 && !lobi ? 0.0 : max(1.0 - smoothstep(0.035, 0.035 + w.x * 1.5, gk.x), 1.0 - smoothstep(0.03, 0.03 + w.y * 1.5, gk.y)) * halus;
      float r1 = ac(id + bibit * 1.7), r2 = ac(id * 1.3 + bibit + 11.0), kel = ac(vec2(floor(id.x / 3.0) + bibit, id.y + 3.0));
      // lampu bergerombol per lantai
      float nyala = lobi ? step(0.12, r1) : step(kel, 0.3 + 0.22 * uMalam - 0.27 * uSiang) * step(r1, 0.85) + step(0.93 - 0.05 * uMalam + 0.05 * uSiang, r1); nyala = min(nyala, 1.0);
      vec3 cahaya = mix(vec3(1.0, 0.64, 0.31), vec3(0.88, 0.93, 1.0), gaya < 1.5 && !lobi ? step(0.55, ac(vec2(id.y, bibit))) * 0.8 : step(0.85, r2) * 0.7) * mix(0.55, 1.15, r2);
      // tirai: sebagian jendela tertutup dari atas
      float tirai = lobi ? 0.0 : step(0.52, r2) * smoothstep(-w.y, w.y, g.y - mix(b.y, a.y, fract(r2 * 7.3) * (gaya > 1.5 && gaya < 2.5 ? 1.0 : 0.6)));
      vec3 isi = kaca * mix(0.8, 1.15, r1);
      isi = mix(isi, vec3(0.3, 0.29, 0.28) * mix(0.7, 1.0, buka), tirai * 0.55); float met = mix(0.9, 0.35, tirai);
      vec3 pij = vec3(0.0);
      if (nyala > 0.5) { vec3 ru = jrk > 90.0 ? cahaya * 0.36 : ruangan(clamp(g, vec2(0.0), sel), r, sel, lobi ? 7.0 : 4.5, id + bibit, cahaya, lobi && ac(vec2(id.x, bibit)) > 0.35 ? 1.0 : 0.0); pij = mix(ru, cahaya * vec3(0.62, 0.46, 0.32), tirai) * (lobi ? 2.2 : 2.1); isi *= 0.55; }
      vec3 tepi = dinding * (g.y > b.y ? 0.34 : g.y < a.y ? 0.85 : 0.55);
      vec3 rangka = gaya < 0.5 && !lobi ? vec3(0.34, 0.36, 0.4) : vec3(0.1, 0.105, 0.12);
      if (!lobi && gaya < 0.5) { // panel kaca buram di antara lantai
        dinding = mix(rangka, kaca * vColor.rgb * 1.3, kotakM(f, vec2(0.045, 0.05), vec2(sel.x - 0.045, 0.7), w)); tepi = rangka; gLogam = 0.75; gKasar = 0.3; }
      if (uSiang > 0.01) { // siang: kaca memantulkan langit, makin serong makin terang
        vec3 R = reflect(V, normalize(N + gT * (r1 - 0.5) * 0.06 + vec3(0.0, (r2 - 0.5) * 0.06, 0.0))); float fr = 0.16 + 0.84 * pow(max(0.0, 1.0 - r.z), 3.0);
        vec3 lgt = mix(vec3(0.78, 0.84, 0.88), vec3(0.30, 0.50, 0.76), smoothstep(-0.05, 0.75, R.y)) * mix(0.35, 1.0, smoothstep(-0.12, 0.2, R.y + de(R.xz * 5.0 + bibit) * 0.16 - 0.08));
        pij += lgt * fr * buka * uSiang * (1.0 - 0.6 * tirai) * (lobi ? 1.05 : 1.25); }
      hasil = mix(dinding, tepi, buk); hasil = mix(hasil, mix(isi, rangka, kusen), kc);
      gKasar = mix(mix(gKasar, 0.85, buk), mix(mix(0.07, 0.6, tirai * 0.5), 0.5, kusen), kc); gLogam = mix(gLogam * (1.0 - buk), met * (1.0 - kusen), kc); gPijar = pij * kc * (1.0 - kusen);
      // tiap lembar kaca sedikit miring, jadi pantulannya patah-patah seperti kaca asli
      gMiring = mix(gMiring * (1.0 - buk), (vec2(r1, r2) - 0.5) * 0.05 * (1.0 - smoothstep(0.3, 1.2, w.x)), kc);
    } else if (jenis >= 3.0 && jenis < 4.0) { hasil = dinding * 0.7; }
    else if (jenis >= 4.0 && jenis < 5.0) { hasil = vec3(0.0); gPijar = vColor.rgb * 2.4; }
    else if (jenis >= 5.0) { // rolling door
      float g = fract(vU.y / 0.16), pintu = kotakM(vU, vec2(0.3, 0.05), sel - vec2(0.3, 0.95), w);
      hasil = mix(dinding, vec3(0.36, 0.38, 0.4) * mix(0.8, 0.62 + 0.45 * g, halus), pintu); gLogam = 0.5 * pintu; gKasar = 0.55; }
    // makin ke tanah makin gelap
    hasil *= mix(0.55, 1.0, smoothstep(0.0, 5.0, vP.y));
    diffuseColor.rgb = hasil;
  }`;

function bahanFasad(uMalam, noda, uSiang, uNyala) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  const ganti = (s, a, b) => { if (!s.includes(a)) console.warn('gedung: bagian shader tidak ketemu:', a); return s.replace(a, b); };
  m.onBeforeCompile = (s) => {
    s.uniforms.uMalam = uMalam; s.uniforms.uSiang = uSiang; s.uniforms.uNyala = uNyala; s.uniforms.uNoda = { value: noda };
    s.vertexShader = ganti(ganti(s.vertexShader, '#include <common>', VERT_ATAS), '#include <begin_vertex>', '#include <begin_vertex>\n  vU = aUv; vI = aInfo; vNo = mat3(modelMatrix) * normal; vP = (modelMatrix * vec4(position, 1.0)).xyz;');
    let f = ganti(s.fragmentShader, '#include <common>', FRAG_ATAS);
    f = ganti(f, '#include <map_fragment>', ''); f = ganti(f, '#include <color_fragment>', FRAG_ISI);
    f = ganti(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = gKasar;'); f = ganti(f, '#include <metalnessmap_fragment>', 'float metalnessFactor = gLogam;');
    f = ganti(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + (viewMatrix * vec4(gT * gMiring.x + vec3(0.0, gMiring.y, 0.0), 0.0)).xyz);');
    f = ganti(f, '#include <tonemapping_fragment>', '#include <tonemapping_fragment>\n  gl_FragColor.rgb *= 1.0 + (uNyala - 1.0) * smoothstep(0.35, 1.3, max(gPijar.r, gPijar.g)) * (1.0 - uSiang) * 0.8; // jendela yang menyala ikut berpendar');
    s.fragmentShader = ganti(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += gPijar * mix(1.0, 0.62, uMalam) * (1.0 - 0.7 * uSiang);');
  };
  return m;
}

// 0-7 papan toko, 8-13 nama gedung (semuanya fiktif)
const NAMA = [['KOPI NUSANTARA', '#5b2f22'], ['APOTEK SEHAT', '#1c6b4a'], ['TOKO BUKU PELITA', '#23457f'], ['BAKMI JAYA', '#a62b2b'], ['FOTOKOPI KILAT', '#3b3f55'], ['WARUNG MBAK SRI', '#8a5a14'], ['LAUNDRY WANGI', '#2a6f8f'], ['SERVIS HP', '#33363f'],
  ['MENARA SABAR', null], ['GRAHA SANTAI', null], ['WISMA LANCAR', null], ['HOTEL SENJA', null], ['PLAZA ANTRE', null], ['MENARA SATSET', null]];
function bahanPapan() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  NAMA.forEach(([t, w], i) => { const px = (i % 2) * 512, py = Math.floor(i / 2) * 64; if (w) { x.fillStyle = w; x.fillRect(px, py, 512, 64); } x.fillStyle = w ? '#fff3d9' : '#ffe9c4'; x.font = '700 40px "League Spartan", sans-serif'; x.fillText(t, px + 256, py + 35); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.35 });
}

// Mengembalikan fungsi: beri panjang potongan, dapat daftar mesh gedung kiri dan kanan jalan.
export function buatKota(DEPAN = 22.7, uMalam = { value: 0 }, noda = null, uSiang = { value: 0 }, uNyala = { value: 1 }) {
  const fasad = bahanFasad(uMalam, noda, uSiang, uNyala), papan = bahanPapan(); let kantong = [];
  const JENIS = [menaraKaca, kantorBeton, apartemen, gedungPita, ruko];
  const ambil = () => { if (!kantong.length) kantong = [...JENIS, ruko].sort(() => Math.random() - 0.5); return kantong.pop(); };
  return (panjang) => {
    const k = new Rangka();
    for (const a of [-1, 1]) {
      const ry = -a * Math.PI / 2; let z = -panjang / 2 + 1;
      while (z < panjang / 2 - 9) {
        const f = ambil(), sisa = panjang / 2 - 1 - z; let w = f === ruko ? acak(14, 20) : acak(15, 21); if (sisa - w < 11) w = Math.min(sisa, 25);
        k.taruh(a * (DEPAN + (f === ruko ? 0 : acak(0.5, 3))), z + w / 2, ry); f(k, w - 1.2); z += w;
      }
      for (let i = 0; i < 2; i++) { k.taruh(a * acak(50, 58), -panjang / 4 + (i * panjang) / 2 + acak(-3, 3), ry); jauh(k, acak(17, 25), acak(16, 22), bulat(16, 30)); }
      k.taruh(a * acak(88, 100), acak(-12, 12), ry); jauh(k, acak(24, 32), 24, bulat(30, 46));
    }
    const m = [new THREE.Mesh(k.jadi(), fasad)], g = k.jadiPapan(); if (g) m.push(new THREE.Mesh(g, papan));
    return m;
  };
}

