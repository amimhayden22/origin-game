// Bodi, roda, spion, dan rincian yang dipakai semua mobil (V4). Kulitnya dari cangkang() di src/simulator/bodi-mobil.js.
// Depan = -z. `k` adalah Rakit dari alat.js.
import * as THREE from 'three';
import { cangkang, kurva } from '../../../bodi-mobil.js';
import { selubung } from '../../orang/orang.js';

const { PI } = Math;
const landai = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const campur = (a, b, t) => a + (b - a) * t;

// Kehalusan: mobil warga muncul banyak sekaligus, mobil resmi dilihat dari dekat
const MUTU = {
  warga: { bodi: { sudut: 2, nx: 4, ny: 4, nz: 8 }, kabin: { sudut: 2, nx: 2, ny: 1, nz: 4 }, busur: 8, roda: 18 },
  resmi: { bodi: { sudut: 3, nx: 6, ny: 5, nz: 14 }, kabin: { sudut: 3, nx: 5, ny: 4, nz: 9 }, busur: 12, roda: 28 },
};

// o: L, W, T = panjang, lebar, tinggi; roda = letak z roda depan dan belakang; R = jari-jari roda; atas, bawah = garis samping [z, tinggi];
//    kabin = { dasar, kacaD: [z bawah, z atas], kacaB, wb, wa = lebar bawah dan atas }; lis = bahan bibir spatbor; jari = jumlah palang velg
export function bodiMobil(k, o) {
  const { L, W, T, roda: [zd, zb], R = 0.34, atas, kabin, mutu = 'warga', ruasRoda, lis = 'cat', jari = 5, tebalRoda = 0.23, gandaVelg = false, atapKaca = false, pilarB = [0.04],
    bawah = [[-L / 2, 0.3], [-L / 2 + 0.4, 0.23], [L / 2 - 0.4, 0.23], [L / 2, 0.32]], lebarZ = [[-1, 0.93], [-0.62, 0.99], [0, 0.985], [0.6, 0.995], [1, 0.94]],
    lebarY = [[0, 0.92], [0.22, 0.972], [0.5, 0.982], [0.72, 1], [0.86, 0.985], [1, 0.925]], busur = [0.2, 0.13], condong = [0.12, 0.05], mahkota = 0.035, sudut = [0.14, 0.09, 0.26] } = o;
  const m = MUTU[mutu], p = L / 2, fA = kurva(atas), fB = kurva(bawah), fZ = kurva(lebarZ), fY = kurva(lebarY), RA = R + 0.055, z = (v) => v / p;
  const bodi = cangkang({
    uk: [W, 0.72, L], r: sudut, ...m.bodi,
    zs: [zd, zb].flatMap((w) => Array.from({ length: m.busur + 1 }, (_, i) => (w + RA * Math.cos((i / m.busur) * PI) * 1.001) / p)),
    peta: (X, Y, Z) => {
      const ax = Math.abs(X), z0 = Z * p, ujung = Z < 0 ? landai(0.45, 1, -Z) : -landai(0.45, 1, Z), i = Z < 0 ? 0 : 1;
      const zz = z0 + ujung * (busur[i] * ax ** 2.6 + condong[i] * Y * Y), dasar = fB(z0), puncak = fA(z0) + mahkota * (1 - X * X);
      let y = campur(dasar, puncak, Y), x = X * (W / 2) * fZ(Z) * fY(Y);
      if (ax > 0.7) for (const w of [zd, zb]) {
        const d = zz - w; if (Math.abs(d) < RA) y = Math.max(y, R + Math.sqrt(RA * RA - d * d));
        x += Math.sign(X) * 0.026 * (1 - landai(RA, RA + 0.17, Math.hypot(d, y - R))) * landai(0.7, 0.95, ax); // spatbor sedikit menggembung
      }
      return [x, y, zz];
    },
    bahan: () => 'cat',
  });
  for (const n in bodi.geo) k.tambah(n, bodi.geo[n]);

  const { dasar = 0.94, kacaD, kacaB, wb = 0.86, wa = 0.66, lengkung = 0.05 } = kabin;
  const ruang = cangkang({
    uk: [W, 0.6, 2.4], r: [0.16, 0.13, 0.26], ...m.kabin, xs: [-0.89, 0.89], ys: [0.05, 0.12, 0.87], zs: [-0.87, 0.87, ...pilarB.flatMap((v) => [v - 0.03, v + 0.03])],
    peta: (X, Y, Z) => {
      const e = Y ** 0.92, a = campur(kacaD[0], kacaD[1], e), b = campur(kacaB[0], kacaB[1], e), zz = campur(a, b, (Z + 1) / 2) + (Z < 0 ? 1 : -1) * 0.13 * Math.abs(X) ** 2.4 * landai(0.3, 1, Math.abs(Z));
      const puncak = T - lengkung * Math.abs(Z - 0.05) ** 2.2 - 0.035 * X * X; return [X * (W / 2) * campur(wb, wa, Y ** 1.25) * (1 - 0.06 * Z * Z), dasar - 0.05 + (puncak - dasar + 0.05) * Y, zz];
    },
    bahan: (s, X, Y, Z) => {
      if (s === 'atas') return atapKaca && Math.abs(X) < 0.7 && Math.abs(Z) < 0.7 ? 'kacaAtap' : 'cat';
      if (s === 'depan' || s === 'belakang') return Math.abs(X) < 0.89 && Y < 0.9 ? 'kaca' : 'cat';
      if (Y > 0.87) return 'cat'; if (Y < 0.12 && Y > 0.05) return mutu === 'resmi' ? 'krom' : 'gelap'; if (Math.abs(Z) > 0.87) return 'cat';
      return pilarB.some((v) => Math.abs(Z - v) < 0.03) ? 'gelap' : 'kaca';
    },
  });
  for (const n in ruang.geo) k.tambah(n, ruang.geo[n]);

  // bibir spatbor: menutup tepi potongan di atas roda
  const n = m.busur + 2;
  for (const s of ['kanan', 'kiri']) for (const w of [zd, zb]) {
    const luar = s === 'kanan' ? 1 : -1, titik = [], sisi = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * PI, za = w + Math.cos(a) * RA, ya = R + Math.sin(a) * RA; let b0 = 0, b1 = 1;
      for (let q = 0; q < 9; q++) { const b = (b0 + b1) / 2; if (bodi.titik(s, z(za), b)[1] > ya + 0.012) b1 = b; else b0 = b; }
      const x = Math.max(Math.abs(bodi.titik(s, z(za), b1)[0]), W * 0.44);
      for (const [r, dx] of [[RA + 0.036, 0.001], [RA + 0.026, 0.013], [RA - 0.006, 0.014], [RA - 0.008, -0.07]]) titik.push(luar * (x + dx), R + Math.sin(a) * r, w + Math.cos(a) * r);
      if (i) for (let j = 0; j < 3; j++) { const q = (i - 1) * 4 + j; sisi.push(...(luar > 0 ? [q, q + 1, q + 4, q + 1, q + 5, q + 4] : [q, q + 4, q + 1, q + 1, q + 4, q + 5])); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((titik.length / 3) * 2), 2)); g.setIndex(sisi); g.computeVertexNormals();
    k.tambah(lis, g);
  }

  // ruang roda, kolong, dan roda
  for (const w of [zd, zb]) k.tambah('sarung', ceruk(RA + 0.012, W - 0.12, m.busur), 0, R, w).kotak('sarung', W - tebalRoda * 2 - 0.16, RA * 0.98, RA * 1.96, 0, R + RA * 0.49, w);
  k.kotak('gelap', W * 0.68, 0.2, L * 0.82, 0, bawah[1][1] + 0.1, 0).kotak('gelap', W * 0.9, 0.14, zb - zd - RA * 2, 0, 0.27, (zb + zd) / 2);
  for (const a of [-1, 1]) for (const w of [zd, zb]) rodaMobil(k, R, tebalRoda, a * (W / 2 - tebalRoda / 2 - 0.005), w, { jari, ruas: ruasRoda ?? m.roda, ganda: gandaVelg });
  // Strip yang melingkari muka atau buntut lalu menyambung ke samping sampai z = `sampai` (biasanya tepi spatbor). Sudutnya diberi titik lebih rapat.
  const melingkar = (bahan, ujung, b0, b1, lepas = 0.01, { sampai, nb = 1 } = {}) => {
    const q = ujung === 'depan' ? -1 : 1, tepi = sampai ?? (q < 0 ? zd - RA - 0.045 : zb + RA + 0.045);
    k.tambah(bahan, bodi.tempel(ujung, -0.8, 0.8, b0, b1, lepas, mutu === 'resmi' ? 14 : 4, nb));
    for (const a of [-1, 1]) {
      const s = a > 0 ? 'kanan' : 'kiri', sisiT = (u, v, n) => bodi.tempel(s, q < 0 ? -v : u, q < 0 ? -u : v, b0, b1, lepas, n, nb);
      k.tambah(bahan, bodi.tempel(ujung, a * 0.8, a * 0.9995, b0, b1, lepas, 4, nb)).tambah(bahan, sisiT(0.9, 0.9995, 4)); if (Math.abs(z(tepi)) < 0.89) k.tambah(bahan, sisiT(Math.abs(z(tepi)), 0.9, mutu === 'resmi' ? 3 : 1));
    }
  };
  return { bodi, ruang, z, melingkar };
}

// Bagian dalam spatbor: setengah tabung yang permukaannya menghadap ke roda
function ceruk(r, lebar, ruas) {
  const titik = [], sisi = [], x = lebar / 2;
  for (let i = 0; i <= ruas; i++) {
    const a = (i / ruas) * PI, y = Math.sin(a) * r, z = Math.cos(a) * r; titik.push(-x, y, z, x, y, z);
    if (i) { const q = (i - 1) * 2; sisi.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((titik.length / 3) * 2), 2)); g.setIndex(sisi); g.computeVertexNormals();
  return g;
}

const simpananRoda = new Map();
// Roda dengan ban membulat dan velg berpalang. gaya 'truk' = velg pelat berlubang
export function rodaMobil(k, r, t, x, z, { jari = 5, ruas = 18, ganda = false, gaya = 'palang' } = {}) {
  const kunci = [r, t, jari, ruas, ganda, gaya].join('|');
  if (!simpananRoda.has(kunci)) {
    const putar = (g) => g.rotateZ(-PI / 2), V = (a) => a.map(([q, y]) => new THREE.Vector2(q * r, y * t)), bentuk = [], halus = ruas > 20;
    const palang = (pangkal, ujung, lebar0, lebar1, tebal, sudut, y0, y1) => { // makin ke luar makin lebar atau sempit, sedikit cekung
      const g = new THREE.BoxGeometry(1, 1, 1), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) { const u = q.getY(i) + 0.5; q.setXYZ(i, campur(y0, y1, u) * t + q.getX(i) * tebal, campur(pangkal, ujung, u) * r, q.getZ(i) * campur(lebar0, lebar1, u) * r); }
      g.computeVertexNormals(); return g.rotateX(sudut);
    };
    bentuk.push(['ban', putar(new THREE.LatheGeometry(V(halus ? [[0.9, -0.5], [0.975, -0.44], [1, -0.28], [1, 0.28], [0.975, 0.44], [0.92, 0.5], [0.72, 0.46]] : [[0.93, -0.5], [1, -0.3], [1, 0.3], [0.94, 0.49], [0.72, 0.46]]), ruas))]);
    if (gaya === 'truk') {
      bentuk.push(['velg', putar(new THREE.LatheGeometry(V([[0.72, 0.46], [0.62, 0.13], [0.34, 0.2], [0.26, 0.4], [0.001, 0.42]]), ruas))]);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; bentuk.push(['sarung', putar(new THREE.CircleGeometry(r * 0.075, 5).rotateX(-PI / 2).translate(Math.cos(a) * r * 0.48, t * 0.17 + 0.008, Math.sin(a) * r * 0.48))]); }
    } else {
      bentuk.push(['velg', putar(new THREE.LatheGeometry(V([[0.72, 0.46], [0.685, 0.45], [0.655, 0.24]]), ruas))], ['sarung', putar(new THREE.LatheGeometry(V([[0.66, 0.24], [0.6, 0.08], [0.001, 0.06]].slice(halus ? 0 : 1)), ruas))]);
      if (halus) bentuk.push(['grille', putar(new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.016, ruas).translate(0, t * 0.14, 0))]);
      for (let i = 0; i < jari; i++) { const a = (i / jari) * PI * 2 + 0.3; for (const g of ganda ? [-0.12, 0.12] : [0]) bentuk.push(['velg', palang(0.08, 0.68, ganda ? 0.1 : 0.2, ganda ? 0.075 : 0.13, 0.022, a + g, 0.34, 0.4)]); }
      bentuk.push(['velg', putar(new THREE.CylinderGeometry(r * 0.13, r * 0.16, 0.03, 10).translate(0, t * 0.37, 0))], ['gelap', putar(new THREE.CylinderGeometry(r * 0.07, r * 0.07, 0.02, 8).translate(0, t * 0.43, 0))]);
    }
    simpananRoda.set(kunci, bentuk);
  }
  for (const [bahan, geo] of simpananRoda.get(kunci)) k.tambah(bahan, geo, x, r, z, 0, x >= 0 ? 0 : PI, 0);
}

// Spion: rumah membulat dengan kaca rata di belakang, menempel ke bodi lewat tangkai. (x, y, z) = tengah rumahnya, xBodi = pangkal tangkai
export function spion(k, a, { x, y, z, xBodi, ukuran = [0.115, 0.074, 0.085], bahan = 'cat', halus = false, sein = false }) {
  const [w, h, d] = ukuran, g = new THREE.SphereGeometry(1, halus ? 14 : 9, halus ? 9 : 6), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const [u, v, s] = [q.getX(i), q.getY(i), q.getZ(i)].map((c) => Math.sign(c) * Math.abs(c) ** 0.72); q.setXYZ(i, u * w, v * h * (1 - 0.2 * Math.max(0, -u * a)), Math.min(s, 0.45) * d); }
  g.computeVertexNormals();
  k.tambah(bahan, g, a * x, y, z)
    .tambah('kaca', new THREE.CircleGeometry(1, halus ? 14 : 8).scale(w * 0.84, h * 0.8, 1), a * x, y, z + d * 0.46)
    .tambah('gelap', selubung([[0, 0.02, 0.034, 0.03], [-Math.abs(x - xBodi) - 0.02, 0.028, 0.045, 0.045]], 6).rotateZ((-a * PI) / 2), a * (x - 0.02), y - h * 0.55, z);
  if (sein) k.tambah('sein', new THREE.BoxGeometry(w * 0.95, 0.013, 0.02), a * (x + w * 0.12), y - 0.004, z - d * 0.93);
}

// Sirip antena di atap
export const sirip = (k, bahan, y, z, s = 1) => k.tambah(bahan, selubung([[0.062, 0.005, 0.004, 0.022, 0.045], [0.03, 0.014, 0.04, 0.05, 0.02], [-0.006, 0.026, 0.1, 0.07, 0]].map((c) => c.map((v) => v * s)), 6, { atas: true }), 0, y, z);

// Knalpot krom berlubang di bumper belakang
export function knalpot(k, x, y, z, r = 0.04, ruas = 10) {
  k.tambah('krom', new THREE.CylinderGeometry(r, r * 1.05, 0.13, ruas, 1, true).rotateX(PI / 2), x, y, z - 0.03).tambah('krom', new THREE.RingGeometry(r * 0.76, r, ruas), x, y, z + 0.035).tambah('sarung', new THREE.CircleGeometry(r * 0.78, ruas), x, y, z + 0.034);
}
