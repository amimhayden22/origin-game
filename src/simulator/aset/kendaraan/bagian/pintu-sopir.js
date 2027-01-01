// Pintu depan kanan (sisi sopir) yang bisa dibuka, dipakai waktu yang kesenggol turun dari kendaraannya (src/lib/maaf3d.js).
// Di sini cuma data dan isi kabinnya. Daun pintunya dipotong dari kulit bodi oleh src/lib/armada3d.js, jadi selalu pas dengan bodinya.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// W = lebar; z0, z1 = tepi depan dan belakang pintu; y0, y1 = tepi bawah dan atasnya; miring = [[y, z] bawah, [y, z] atas] garis pilar depan
// samping = [[x, y], ...] penampang kabin dari bawah ke atas (setengah kanan); kursi = [x, tinggi pinggul waktu duduk, z]; injak = tinggi pijakan, 0 = langsung ke tanah
// kulit = bagian dari lubang itu yang jadi daun pintu (beberapa kumpulan bidang); sisanya, misalnya kulit bodi yang melintang di dalam kabin, dibuang
// Hasil: { bidang, kulit, engsel, kursi, injak, lantai, lebar, isi }
export function pintuSopir({ Rakit, std, sekali, PI }, { W, z0, z1, y0, y1, miring: [[ya, za], [yb, zb]], samping, kursi, kulit = [[[1, 0, 0, -W * 0.27]]], injak = 0, lantai = y0 - 0.05 }) {
  const s = (zb - za) / (yb - ya), depan = (y) => Math.max(z0, za + s * (y - ya)), k = new Rakit(), D = -0.05, zB = z1 + 0.05;
  const kain = sekali('kabinSopir', () => ({ kabin: std('#39435c', 0.9), jok: std('#5d6885', 0.86), dasbor: std('#252c3f', 0.7), setir: std('#12151f', 0.6) }));
  // dinding kabin yang menghadap ke dalam. Sisi kanannya dibiarkan terbuka, tempat pintunya
  const P = [], segi = (...q) => { for (const [a, b, c] of [[0, 2, 1], [0, 3, 2]]) P.push(...q[a], ...q[b], ...q[c]); }, n = samping.length;
  for (let i = 0; i < n - 1; i++) { const [xa, yA] = samping[i], [xb, yB] = samping[i + 1], fa = depan(yA) + D, fb = depan(yB) + D; segi([-xa, yA, fa], [-xa, yA, zB], [-xb, yB, zB], [-xb, yB, fb]); segi([-xa, yA, fa], [-xb, yB, fb], [xb, yB, fb], [xa, yA, fa]); segi([-xa, yA, zB], [xa, yA, zB], [xb, yB, zB], [-xb, yB, zB]); }
  const [x0, yL] = samping[0], [x1, yT] = samping[n - 1]; segi([-x0, yL, depan(yL) + D], [x0, yL, depan(yL) + D], [x0, yL, zB], [-x0, yL, zB]); segi([-x1, yT, depan(yT) + D], [-x1, yT, zB], [x1, yT, zB], [x1, yT, depan(yT) + D]);
  const dinding = new THREE.BufferGeometry(); dinding.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dinding.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); dinding.computeVertexNormals();
  const [kx, ky, kz] = kursi, yD = ky + 0.3, zD = depan(yD); k.tambah('kabin', dinding);
  for (const a of [-1, 1]) k.kotak('jok', 0.46, 0.14, 0.48, a * kx, ky - 0.17, kz - 0.06).kotak('jok', 0.44, 0.6, 0.12, a * kx, ky + 0.16, kz + 0.2, -0.2).kotak('jok', 0.24, 0.15, 0.08, a * kx, ky + 0.54, kz + 0.28, -0.2);
  k.kotak('dasbor', x0 * 1.86, 0.26, 0.24, 0, yD - 0.08, zD + 0.06).tambah('setir', new THREE.TorusGeometry(0.17, 0.016, 5, 16).rotateX(-0.42), kx, yD + 0.06, zD + 0.27).kotak('setir', 0.3, 0.03, 0.02, kx, yD + 0.06, zD + 0.27, -0.42).kotak('setir', 0.05, 0.05, 0.2, kx, yD, zD + 0.18, 0.5);
  const isi = k.jadi(kain).children[0].geometry; kain.trim ??= std('#454f6b', 0.86);
  return { bidang: [[1, 0, 0, W * 0.3], [0, 0, 1, -z0], [0, 0, -1, z1], [0, 1, 0, -y0], [0, -1, 0, y1], [0, -s, 1, s * ya - za]], kulit, engsel: [W * 0.485, z0], kursi, injak, lantai, lebar: W, isi, trim: kain.trim.color };
}

// Ukuran pintu mobil dari ukuran kabinnya (lihat bodiMobil di bodi.js)
export function pintuMobil(alat, { W, T, pintu: [z0, z1], y0, kursi, kabin: { dasar, kacaD, kacaB, wb, wa } }) {
  const campur = (a, b, t) => a + (b - a) * t, yDi = (Y) => dasar - 0.05 + (T - dasar + 0.02) * Y, pilar = (Y) => { const e = Y ** 0.92; return campur(campur(kacaD[0], kacaD[1], e), campur(kacaB[0], kacaB[1], e), 0.065) + 0.14; }, lebarDi = (Y) => (W / 2) * campur(wb, wa, Y ** 1.25), m = ((wb - wa) * W * 0.5) / (T - dasar), sisi = lebarDi(0);
  return pintuSopir(alat, { W, z0, z1, y0, y1: yDi(0.88), miring: [[yDi(0.06), pilar(0.06)], [yDi(0.88), pilar(0.88)]], samping: [[W * 0.45, y0 - 0.02], [W * 0.475, dasar - 0.1], [lebarDi(0.05) - 0.015, dasar], [lebarDi(0.87) - 0.03, yDi(0.89)]], kursi,
    kulit: [[[0, -1, 0, dasar + 0.03], [1, 0, 0, 0.03 - sisi]], [[0, 1, 0, -dasar - 0.03], [1, m, 0, 0.09 - sisi - m * dasar]]] });
}

// Sisi dalam daun pintunya: kulit yang sama digeser ke dalam, dibalik, dan diberi warna polos
export function lapisDalam(daun, contoh, warna, tebal = 0.045) {
  const potongan = daun.map((g) => {
    const p = g.attributes.position.array, n = p.length / 3, h = new THREE.BufferGeometry(), balik = (i) => (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i);
    for (const [nama, a] of Object.entries(contoh.attributes)) {
      const w = a.itemSize, asal = g.attributes[nama]?.array, b = new Float32Array(n * w);
      for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) b[i * w + c] = nama === 'position' ? asal[balik(i) * 3 + c] - (c ? 0 : tebal) : nama === 'normal' ? -asal[balik(i) * 3 + c] : nama === 'color' ? [warna.r, warna.g, warna.b][c] : nama === 'aKL' ? (c ? 0 : 0.86) : 0;
      h.setAttribute(nama, new THREE.BufferAttribute(b, w));
    }
    return h;
  });
  return potongan.length > 1 ? mergeGeometries(potongan) : potongan[0];
}
