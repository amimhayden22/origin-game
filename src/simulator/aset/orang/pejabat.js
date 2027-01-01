// ASET (V4): pejabat di akhir permainan, disamakan dengan pejabat-atap.js: jas berkerah, dasi merah, peci, dan muka tersenyum.
// Tinggi sekitar 1,95 m, menghadap -z. Wajib mengembalikan bagian yang sama dengan orang.js.
import * as THREE from 'three';
import orang, { satukan, selubung, warnaOrang } from './orang.js';

const TUMPUL = 0.88, Y_JAS = 1.14;
// badan jas dari leher sampai ujung bawah: [y, lebar, depan, belakang, z], dihitung dari Y_JAS
const JAS = [[0.272, 0.056, 0.054, 0.06, 0.008], [0.254, 0.11, 0.068, 0.08, 0.004], [0.24, 0.172, 0.082, 0.092], [0.207, 0.222, 0.098, 0.104], [0.11, 0.202, 0.114, 0.112], [-0.02, 0.177, 0.112, 0.104], [-0.15, 0.161, 0.106, 0.097], [-0.255, 0.162, 0.108, 0.102], [-0.33, 0.176, 0.116, 0.116], [-0.4, 0.184, 0.121, 0.123]];

// titik di permukaan depan jas, supaya kerah, dasi, dan saku ikut lengkung dada
function dada(x, y) {
  const t = y - Y_JAS, j = Math.min(JAS.length - 2, Math.max(0, JAS.findIndex((c) => c[0] < t) - 1)), a = JAS[j], b = JAS[j + 1], u = (a[0] - t) / (a[0] - b[0]);
  const [, lebar, depan, , z = 0] = a.map((v, i) => v + ((b[i] ?? 0) - v) * u), s = Math.min(1, Math.abs(x) / lebar) ** (1 / TUMPUL);
  return z - depan * Math.sqrt(1 - s * s) ** TUMPUL;
}

// Lembar kain yang menempel di dada. tepi = [[y, xKiri, xKanan], ...] dari atas ke bawah, angkat = jarak dari permukaan jas
function lembar(tepi, angkat, kolom = 2) {
  const titik = [], sisi = [], n = kolom + 1, m = tepi.length;
  for (const [y, a, b] of tepi) for (let i = 0; i < n; i++) { const x = a + ((b - a) * i) / kolom; titik.push(x, y, dada(x, y) - angkat); }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < kolom; i++) { const a = j * n + i; sisi.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  // pinggiran ke arah badan, supaya lembarnya punya tebal
  const keliling = [...Array(n).keys(), ...Array.from({ length: m - 1 }, (_, j) => (j + 2) * n - 1), ...Array.from({ length: kolom }, (_, i) => m * n - 2 - i), ...Array.from({ length: m - 1 }, (_, j) => (m - 2 - j) * n)];
  for (let i = 0; i < keliling.length - 1; i++) {
    const k = titik.length / 3;
    for (const q of [keliling[i], keliling[i + 1]]) { const [x, y, z] = titik.slice(q * 3, q * 3 + 3); titik.push(x, y, z, x, y, z + angkat + 0.004); }
    sisi.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setIndex(sisi); g.computeVertexNormals();
  return g;
}
const cermin = (tepi) => tepi.map(([y, a, b]) => [y, -b, -a]);

export const bentukPejabat = (alat) => alat.sekali('bentukPejabatV4', () => {
  const bola = (r, x, y, z) => new THREE.SphereGeometry(r, 8, 5).scale(x, y, z);
  // bukaan jas membentuk V sampai kancing atas; kerahnya bertakik
  const kerahJas = [[1.392, 0.05, 0.082], [1.35, 0.05, 0.1], [1.342, 0.049, 0.084], [1.328, 0.047, 0.112], [1.24, 0.034, 0.088], [1.15, 0.016, 0.046], [1.08, 0.001, 0.012]];
  const daunKerah = [[1.396, 0.006, 0.056], [1.37, 0.014, 0.06], [1.336, 0.036, 0.042]];
  const jari = [-1.5, -0.5, 0.5, 1.5].map((k) => new THREE.CapsuleGeometry(0.0095, 0.048, 2, 6).rotateX(0.16 - k * 0.05).translate(0, -0.572 + Math.abs(k) * 0.005, -0.044 + k * 0.0185));
  const peci = [[0.112, 0.045], [0.114, 0.1], [0.1, 0.112], [0.014, 0.119], [0, 0.116]].map(([y, r]) => [y, r, r * 1.12, r * 1.12]);
  return {
    dasar: {
      torso: selubung(JAS, 16, { tumpul: TUMPUL }),
      kerah: selubung([[0.02, 0.058, 0.04, 0.074, 0.004], [-0.024, 0.09, 0.04, 0.094, 0.004]], 12), // kerah jas berdiri di tengkuk saja
      sabuk: selubung([[0.017, 0.17, 0.116, 0.11], [-0.017, 0.171, 0.117, 0.111]], 16, { tumpul: TUMPUL }),
      gesper: new THREE.BoxGeometry(0.048, 0.034, 0.012).translate(0, 0, -0.12),
      lengan: selubung([[0.012, 0.024, 0.028, 0.028], [-0.003, 0.043, 0.048, 0.048], [-0.04, 0.055, 0.059, 0.058], [-0.12, 0.052, 0.055, 0.053], [-0.2, 0.046, 0.047, 0.049, 0.006], [-0.246, 0.046, 0.045, 0.055, 0.01], [-0.3, 0.047, 0.05, 0.045, 0.002], [-0.38, 0.041, 0.043, 0.041, -0.014], [-0.44, 0.04, 0.042, 0.04, -0.024]], 12, { atas: true, bawah: true }),
      tangan: satukan(alat,
        selubung([[-0.448, 0.022, 0.024, 0.024, -0.026], [-0.485, 0.021, 0.036, 0.034, -0.03], [-0.525, 0.02, 0.039, 0.037, -0.036], [-0.55, 0.014, 0.034, 0.032, -0.041]], 10, { bawah: true }),
        ...jari, new THREE.CapsuleGeometry(0.011, 0.036, 2, 6).rotateX(0.55).translate(0, -0.51, -0.078)),
    },
    // barisnya mengikuti cincin JAS, supaya kemeja tidak tenggelam di lengkungnya
    kemeja: lembar([[1.394, -0.054, 0.054], [1.38, -0.054, 0.054], [1.347, -0.052, 0.052], [1.25, -0.041, 0.041], [1.15, -0.022, 0.022], [1.08, -0.006, 0.006]], 0.002, 4),
    kerahKemeja: selubung([[0.034, 0.056, 0.054, 0.06, 0.005], [0.008, 0.064, 0.066, 0.066, 0.005], [-0.03, 0.074, 0.082, 0.07, 0.005]], 14),
    daunKerah: satukan(alat, lembar(daunKerah, 0.013), lembar(cermin(daunKerah), 0.013)),
    kerahJas: satukan(alat, lembar(kerahJas, 0.011), lembar(cermin(kerahJas), 0.011)),
    simpul: selubung([[0.018, 0.021, 0.012, 0.012], [0.004, 0.02, 0.016, 0.012], [-0.018, 0.012, 0.011, 0.012]], 8, { atas: true, bawah: true }).rotateX(-0.25),
    dasi: lembar([[1.352, -0.012, 0.012], [1.29, -0.018, 0.018], [1.15, -0.024, 0.024], [1.115, -0.022, 0.022], [1.088, -0.003, 0.003]], 0.008),
    klip: lembar([[1.241, -0.024, 0.024], [1.229, -0.024, 0.024]], 0.011),
    pin: bola(0.016, 1, 1, 0.4),
    saku: lembar([[1.262, -0.134, -0.076], [1.252, -0.134, -0.076]], 0.004),
    saputangan: lembar([[1.284, -0.094, -0.09], [1.274, -0.126, -0.084], [1.258, -0.13, -0.08]], 0.003),
    lipatan: lembar([[1.08, -0.002, 0.003], [0.91, -0.002, 0.003]], 0.002, 1),
    kancing: bola(0.0125, 1, 1, 0.5),
    peci: selubung(peci, 20, { atas: true }),
    manset: selubung([[-0.436, 0.036, 0.038, 0.036, -0.024], [-0.462, 0.037, 0.039, 0.037, -0.027]], 12, { bawah: true }),
    kancingManset: new THREE.SphereGeometry(0.0075, 6, 4),
  };
});

// Warna pakaian pejabat, dipakai juga oleh pejabat-atap.js
export const warnaPejabat = ({ sekali, std }) => sekali('warnaPejabatV4', () => ({
  jas: std('#1a223d', 0.56), kerahJas: std('#13192f', 0.52), putih: std('#f5f7fc', 0.68), dasi: std('#c93242', 0.5),
  emas: std('#f2c85b', 0.24, 0.88), peci: std('#0f121c', 0.9), rambut: std('#17181f', 0.94), sepatu: std('#0e1017', 0.22, 0.22),
}));

// Kemeja, kerah, dasi, pin, saku, dan kancing: [bentuk, bahan, x, y, z] pada ukuran orang.js
export const isiJas = (P, W) => [
  [P.kemeja, W.putih, 0, 0, 0], [P.kerahKemeja, W.putih, 0, 1.405, 0], [P.daunKerah, W.putih, 0, 0, 0], [P.kerahJas, W.kerahJas, 0, 0, 0],
  [P.simpul, W.dasi, 0, 1.362, dada(0, 1.362) - 0.008], [P.dasi, W.dasi, 0, 0, 0], [P.klip, W.emas, 0, 0, 0],
  [P.saku, W.kerahJas, 0, 0, 0], [P.saputangan, W.putih, 0, 0, 0], [P.pin, W.emas, 0.108, 1.275, dada(0.108, 1.275) - 0.004],
  [P.lipatan, W.kerahJas, 0, 0, 0], ...[1.05, 0.975].map((y) => [P.kancing, W.emas, 0, y, dada(0, y) - 0.004]),
];

export default function pejabat(alat) {
  const P = bentukPejabat(alat), W = warnaPejabat(alat);
  const hasil = orang(alat, {
    baju: W.jas, celana: W.jas, kulit: warnaOrang(alat).kulit[0], rambut: W.rambut, solPutih: false, sepatu: W.sepatu, bentuk: P.dasar,
    tambahanLengan: (a) => [[P.manset, W.putih], [P.kancingManset.clone().translate(a * 0.037, -0.452, -0.026), W.emas]],
    tambahan: (b, M) => b.add(...isiJas(P, W).map((bagian) => M(...bagian)), M(P.peci, W.peci, 0, 1.622, 0)),
  });
  hasil.g.scale.setScalar(1.12);
  return hasil;
}
