// ASET: benda-benda pinggir jalan: tiang listrik dengan kabelnya, umbul-umbul merah putih, bangku, tempat sampah, dan patok trotoar.
// Mengembalikan satu Group untuk satu potongan jalan (UKURAN.POTONG = 60 m), digabung jadi satu mesh. Kabelnya menyambung ke potongan berikutnya.
import * as THREE from 'three';

export default function perabotJalan(alat) {
  const { UKURAN: { BAHU }, PI, acak, sekali, Rakit, B, std } = alat, k = new Rakit();
  const W = sekali('warnaPerabot', () => ({ ...B, beton: std('#a5a29b', 0.9), kabel: std('#1d1f24', 0.8), besi: std('#39424a', 0.5, 0.5), kayu: std('#8b5e3c', 0.8), bambu: std('#b9a35f', 0.7), merahP: std('#c4202c', 0.75), putihP: std('#f1efe9', 0.75), hijau: std('#2f6b4a', 0.6), kuningP: std('#d9a92e', 0.6) }));
  for (const a of [-1, 1]) {
    const xT = a * (BAHU + 3.75);
    for (const z of [-15, 15]) { // tiang listrik di antara trotoar dan jalur hijau
      k.ruas('beton', [xT, 0.16, z], [xT, 9.3, z], 0.17, 0.1, 7).kotak('besi', 1.7, 0.09, 0.09, xT, 8.75, z).kotak('besi', 1.1, 0.07, 0.07, xT, 8.15, z);
      for (const q of [-0.75, 0, 0.75]) k.tambah('putih', new THREE.CylinderGeometry(0.035, 0.055, 0.13, 6), xT + q, 8.86, z);
      if (z > 0) k.tambah('besi', new THREE.CylinderGeometry(0.22, 0.22, 0.62, 10), xT + a * 0.34, 7.5, z);
      for (const [q, y, turun] of [[-0.75, 8.92, 0.55], [0, 8.92, 0.62], [0.75, 8.92, 0.5], [-0.45, 8.16, 0.85], [0.45, 8.16, 0.72]]) k.pipa('kabel', [0, 0.25, 0.5, 0.75, 1].map((t) => [xT + q, y - turun * 4 * t * (1 - t), z + 30 * t]), 0.02, 6, 3);
    }
    for (const z of [-24, 6]) { // umbul-umbul: bambu melengkung dengan kain meruncing
      const x = a * (BAHU + 0.55), zz = z + acak(-1, 1), lengkung = [[x, 0, zz], [x, 2.6, zz], [x - a * 0.12, 4.4, zz], [x - a * 0.62, 5.5, zz]]; k.pipa('bambu', lengkung, 0.028, 7, 4);
      const kurva = new THREE.CatmullRomCurve3(lengkung.map((t) => new THREE.Vector3(...t))), n = 9;
      for (const [bahan, u0, u1] of [['merahP', 0, 0.5], ['putihP', 0.5, 1]]) for (const muka of [1, -1]) { // dua sisi, supaya kelihatan dari depan dan belakang
        const P = [], I = []; for (let i = 0; i <= n; i++) { const t = 0.2 + 0.78 * (i / n), c = kurva.getPointAt(t), lb = 0.62 * (1 - 0.82 * (i / n)) + 0.05, o = Math.sin(i * 1.1) * 0.05; for (const u of [u0, u1]) P.push(c.x + 0.03 * a + a * u * lb, c.y - u * lb * 0.12, c.z + o * u + muka * 0.004); if (i) { const v = i * 2; I.push(...(muka * a > 0 ? [v - 2, v - 1, v + 1, v - 2, v + 1, v] : [v - 2, v + 1, v - 1, v - 2, v, v + 1])); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); g.computeVertexNormals(); k.tambah(bahan, g);
      }
    }
    // bangku, tempat sampah, dan patok
    const xB = a * (BAHU + 3.05), zB = acak(-9, -3); for (let i = 0; i < 3; i++) k.kotak('kayu', 0.13, 0.04, 1.6, xB - a * (i * 0.15 - 0.15), 0.6, zB).kotak('kayu', 0.035, 0.11, 1.6, xB + a * 0.26, 0.76 + i * 0.14, zB, 0, 0, a * 0.14);
    for (const q of [-0.62, 0.62]) k.pipa('besi', [[xB - a * 0.24, 0.16, zB + q], [xB - a * 0.2, 0.56, zB + q], [xB + a * 0.2, 0.56, zB + q], [xB + a * 0.32, 1.1, zB + q]], 0.022, 5, 4);
    for (const [q, w] of [[1.35, 'hijau'], [1.85, 'kuningP']]) k.tambah(w, new THREE.CylinderGeometry(0.2, 0.17, 0.72, 10), xB, 0.52, zB + q).tambah('besi', new THREE.SphereGeometry(0.21, 10, 4, 0, PI * 2, 0, PI / 2).scale(1, 0.5, 1), xB, 0.88, zB + q);
    for (let i = 0; i < 6; i++) k.ruas('besi', [a * (BAHU + 0.42), 0.14, 18 + i * 1.7], [a * (BAHU + 0.42), 0.82, 18 + i * 1.7], 0.055, 0.05, 5).tambah('putih', new THREE.CylinderGeometry(0.058, 0.058, 0.07, 6, 1, true), a * (BAHU + 0.42), 0.68, 18 + i * 1.7);
  }
  return k.jadi(W);
}
