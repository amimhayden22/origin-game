// ASET DASAR: tubuh orang yang dipakai pejabat, warga, dan asasin. Mengubah file ini mengubah semuanya.
// Tinggi sekitar 1,7 m, menghadap -z, telapak kaki di y = 0.
// Wajib dikembalikan: { g, badan, kaki: [kiri, kanan], tangan: [kiri, kanan] }. kaki dan tangan adalah Group dengan titik putar di
// pangkalnya, menggantung lurus ke bawah (-y), karena mesin game memutarnya untuk berjalan, berlari, dan melambai.
import * as THREE from 'three';

// Bentuk dasar tubuh, dibuat sekali lalu dipakai bersama
export const bentukOrang = ({ PI, sekali }) => sekali('bentukOrang', () => ({
  torso: new THREE.BoxGeometry(0.36, 0.52, 0.2),
  pinggul: new THREE.BoxGeometry(0.32, 0.14, 0.19),
  leher: new THREE.CylinderGeometry(0.055, 0.062, 0.09, 8),
  kepala: new THREE.SphereGeometry(0.115, 12, 10),
  rambut: new THREE.SphereGeometry(0.122, 10, 8, 0, PI * 2, 0, PI * 0.62),
  kaki: new THREE.CapsuleGeometry(0.058, 0.62, 3, 6).translate(0, -0.37, 0),
  sepatu: new THREE.BoxGeometry(0.095, 0.08, 0.2).translate(0, -0.74, -0.04),
  lengan: new THREE.CapsuleGeometry(0.045, 0.44, 3, 6).translate(0, -0.26, 0),
  tangan: new THREE.SphereGeometry(0.044, 6, 6).translate(0, -0.52, 0),
  hp: new THREE.BoxGeometry(0.09, 0.16, 0.018),
  layarHp: new THREE.PlaneGeometry(0.075, 0.135),
  headband: new THREE.TorusGeometry(0.125, 0.016, 6, 14, PI),
  earcup: new THREE.CylinderGeometry(0.048, 0.048, 0.032, 10).rotateZ(PI / 2),
}));

// Warna kulit, baju, celana, dan rambut warga
export const warnaOrang = ({ sekali, std, nyala }) => sekali('warnaOrang', () => ({
  kulit: ['#d8a47f', '#be845b', '#e5ba9a'].map((c) => std(c, 0.82)),
  baju: ['#3b6ea5', '#d24d57', '#e6a73c', '#45896b', '#e4e7f0', '#6d5bd0', '#c46d4e', '#2d3b55'].map((c) => std(c, 0.85)),
  celana: ['#202636', '#3a4661', '#4b433b', '#1b1f2b'].map((c) => std(c, 0.88)),
  rambut: ['#191820', '#382720', '#7e4352', '#263f54'].map((c) => std(c, 0.85)),
  hp: std('#181c26', 0.35, 0.5),
  layar: nyala('#bfe6ff'),
  headphone: std('#1c202c', 0.45, 0.2),
  headphoneAksen: ['#e84a5f', '#3da5ff', '#f5b841'].map((c) => std(c, 0.35, 0.3)),
}));

// baju, celana, kulit, rambut = bahan. tambahan(badan, M) = tempat menambah topi, dasi, kacamata, dan lainnya.
export default function orang(alat, { baju, celana, kulit, rambut, tambahan }) {
  const { padatkan, B } = alat, G = bentukOrang(alat);
  const g = new THREE.Group(), badan = new THREE.Group(), M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  badan.add(M(G.pinggul, celana, 0, 0.82, 0), M(G.torso, baju, 0, 1.14, 0), M(G.leher, kulit, 0, 1.44, 0), M(G.kepala, kulit, 0, 1.57, 0));
  if (rambut) badan.add(M(G.rambut, rambut, 0, 1.585, 0));
  tambahan?.(badan, M); padatkan(badan);
  const anggota = (x, y, a, b) => { const q = new THREE.Group(); q.position.set(x, y, 0); q.add(new THREE.Mesh(...a), new THREE.Mesh(...b)); padatkan(q); return q; };
  const kaki = [-1, 1].map((a) => anggota(a * 0.095, 0.78, [G.kaki, celana], [G.sepatu, B.sepatu])), tangan = [-1, 1].map((a) => anggota(a * 0.22, 1.36, [G.lengan, baju], [G.tangan, kulit]));
  badan.add(...tangan); g.add(badan, ...kaki); return { g, badan, kaki, tangan };
}
