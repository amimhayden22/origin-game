// ASET DASAR (V3 · threejs-skills r188): tubuh orang anatomis dengan lengan & kaki LatheGeometry meruncing, lidah topi melengkung, dan headband TubeGeometry.
// Tinggi sekitar 1,7 m, menghadap -z, telapak kaki di y = 0.
// Wajib dikembalikan: { g, badan, kaki: [kiri, kanan], tangan: [kiri, kanan] }. kaki dan tangan adalah Group dengan titik putar di
// pangkalnya, menggantung lurus ke bawah (-y), karena mesin game memutarnya untuk berjalan, berlari, dan melambai.
import * as THREE from 'three';

// Bentuk dasar tubuh anatomis, dibuat sekali lalu dipakai bersama via `sekali`
export const bentukOrang = ({ PI, sekali }) => sekali('bentukOrangV3', () => {
  const V = (pts) => pts.map(([a, b]) => new THREE.Vector2(a, b));
  const profilTorso = V([[0.142, -0.26], [0.148, -0.15], [0.168, 0.02], [0.186, 0.17], [0.160, 0.235], [0.068, 0.26], [0, 0.26]]);
  // kaki & lengan meruncing alami (paha->lutut->betis->pergelangan, lengan atas->siku->pergelangan)
  const profilKaki = V([[0.044, -0.71], [0.049, -0.56], [0.058, -0.42], [0.056, -0.32], [0.066, -0.14], [0.062, 0.02], [0, 0.04]]);
  const profilLengan = V([[0.033, -0.47], [0.039, -0.34], [0.044, -0.22], [0.049, -0.07], [0.045, 0.02], [0, 0.04]]);

  // lidah topi melengkung (ExtrudeGeometry bentuk lengkung visor)
  const bentukLidah = new THREE.Shape();
  bentukLidah.moveTo(-0.088, 0);
  bentukLidah.quadraticCurveTo(0, -0.02, 0.088, 0);
  bentukLidah.quadraticCurveTo(0.085, 0.115, 0, 0.125);
  bentukLidah.quadraticCurveTo(-0.085, 0.115, -0.088, 0);
  const lidahTopi = new THREE.ExtrudeGeometry(bentukLidah, { depth: 0.014, bevelEnabled: false });
  lidahTopi.rotateX(PI / 2).translate(0, 0.008, -0.065);

  // headband headphone melengkung halus (CatmullRomCurve3 + TubeGeometry)
  const kurvaBand = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.126, 0.01, 0),
    new THREE.Vector3(-0.118, 0.105, 0),
    new THREE.Vector3(0, 0.146, 0),
    new THREE.Vector3(0.118, 0.105, 0),
    new THREE.Vector3(0.126, 0.01, 0),
  ]);

  return {
    torso: new THREE.LatheGeometry(profilTorso, 12).scale(1.05, 1, 0.62),
    bahu: new THREE.SphereGeometry(0.056, 7, 6),
    pinggul: new THREE.CylinderGeometry(0.152, 0.16, 0.15, 10).scale(1.05, 1, 0.63),
    sabuk: new THREE.CylinderGeometry(0.157, 0.157, 0.034, 10).scale(1.06, 1, 0.64),
    kerah: new THREE.CylinderGeometry(0.064, 0.078, 0.032, 8),
    leher: new THREE.CylinderGeometry(0.05, 0.058, 0.10, 8),
    kepala: new THREE.SphereGeometry(0.114, 12, 10).scale(0.94, 1.08, 1.0),
    telinga: new THREE.SphereGeometry(0.021, 6, 5).scale(0.55, 1.15, 0.9),
    hidung: new THREE.SphereGeometry(0.017, 6, 5).scale(0.8, 1.0, 1.25),
    mata: new THREE.SphereGeometry(0.0105, 6, 5),
    alis: new THREE.BoxGeometry(0.028, 0.008, 0.008),
    mulut: new THREE.BoxGeometry(0.04, 0.008, 0.008),
    rambut: new THREE.SphereGeometry(0.12, 12, 8, 0, PI * 2, 0, PI * 0.60).scale(0.96, 1.06, 1.02),
    poni: new THREE.BoxGeometry(0.14, 0.032, 0.045),
    topi: new THREE.SphereGeometry(0.123, 10, 6, 0, PI * 2, 0, PI * 0.52).scale(0.98, 1.02, 1.04),
    lidahTopi,
    kaki: new THREE.LatheGeometry(profilKaki, 8),
    sepatu: new THREE.CapsuleGeometry(0.043, 0.11, 3, 6).rotateX(PI / 2).scale(1.06, 0.88, 1).translate(0, -0.735, -0.04),
    solSepatu: new THREE.BoxGeometry(0.092, 0.022, 0.19).translate(0, -0.769, -0.04),
    lengan: new THREE.LatheGeometry(profilLengan, 8),
    tangan: new THREE.SphereGeometry(0.041, 7, 6).scale(0.86, 1.14, 0.70).translate(0, -0.515, 0),
    hp: new THREE.BoxGeometry(0.09, 0.165, 0.018),
    kameraHp: new THREE.BoxGeometry(0.032, 0.046, 0.008),
    layarHp: new THREE.PlaneGeometry(0.076, 0.14),
    headband: new THREE.TubeGeometry(kurvaBand, 14, 0.016, 6, false),
    earcup: new THREE.CylinderGeometry(0.049, 0.049, 0.032, 10).rotateZ(PI / 2),
    bantalanCup: new THREE.CylinderGeometry(0.044, 0.044, 0.016, 10).rotateZ(PI / 2),
    ransel: new THREE.BoxGeometry(0.25, 0.32, 0.085),
    sakuRansel: new THREE.BoxGeometry(0.20, 0.12, 0.025),
  };
});

// Warna kulit, baju, celana, dan rambut warga
export const warnaOrang = ({ sekali, std, nyala }) => sekali('warnaOrangV3', () => ({
  kulit: ['#d8a47f', '#be845b', '#e5ba9a', '#c9936d'].map((c) => std(c, 0.82)),
  baju: ['#356ba3', '#d44854', '#e6a536', '#3d8b6b', '#e6e9f2', '#6a58ce', '#c96846', '#2b3b57', '#2e8da6', '#c95c82'].map((c) => std(c, 0.84)),
  celana: ['#1e2536', '#364461', '#4d433a', '#1a1f2c', '#2d3a3a'].map((c) => std(c, 0.88)),
  rambut: ['#18171f', '#38261e', '#593b2c', '#26384c'].map((c) => std(c, 0.86)),
  mata: std('#12141c', 0.3, 0.1),
  mulut: std('#8c453e', 0.8),
  sol: std('#e8ecf4', 0.72),
  sabuk: std('#1a1c24', 0.55, 0.25),
  gesper: std('#d8b256', 0.3, 0.8),
  tas: ['#2d3345', '#4c5e4b', '#7a4b38', '#334866'].map((c) => std(c, 0.82)),
  hp: std('#181c26', 0.35, 0.5),
  layar: nyala('#bfe6ff'),
  headphone: std('#1c202c', 0.42, 0.24),
  headphoneAksen: ['#e84a5f', '#3da5ff', '#f5b841', '#44c28d'].map((c) => std(c, 0.34, 0.32)),
}));

// Tambahkan fitur wajah sederhana yang rapi pada posisi kepala y
export function tambahWajah(induk, M, y, kulit, warna, G) {
  for (const a of [-1, 1]) {
    induk.add(
      M(G.telinga, kulit, a * 0.106, y - 0.005, 0.005),
      M(G.mata, warna.mata, a * 0.038, y + 0.012, -0.104),
      M(G.alis, warna.rambut[0], a * 0.038, y + 0.036, -0.106),
    );
  }
  induk.add(M(G.hidung, kulit, 0, y - 0.005, -0.114), M(G.mulut, warna.mulut, 0, y - 0.048, -0.103));
}

// baju, celana, kulit, rambut = bahan. tambahan(badan, M) = tempat menambah topi, dasi, kacamata, dan lainnya.
export default function orang(alat, { baju, celana, kulit, rambut, wajah = true, solPutih = true, tambahan }) {
  const { padatkan, B } = alat, G = bentukOrang(alat), W = warnaOrang(alat);
  const g = new THREE.Group(), badan = new THREE.Group(), M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  badan.add(
    M(G.pinggul, celana, 0, 0.82, 0),
    M(G.sabuk, W.sabuk, 0, 0.885, 0),
    M(G.torso, baju, 0, 1.14, 0),
    M(G.bahu, baju, -0.185, 1.35, 0),
    M(G.bahu, baju, 0.185, 1.35, 0),
    M(G.kerah, baju, 0, 1.40, 0),
    M(G.leher, kulit, 0, 1.44, 0),
    M(G.kepala, kulit, 0, 1.57, 0),
  );
  if (wajah) tambahWajah(badan, M, 1.57, kulit, W, G);
  if (rambut) badan.add(M(G.rambut, rambut, 0, 1.585, 0.004), M(G.poni, rambut, 0, 1.65, -0.088));
  tambahan?.(badan, M); padatkan(badan);
  const anggota = (x, y, bagian) => { const q = new THREE.Group(); q.position.set(x, y, 0); for (const [geo, mat] of bagian) q.add(new THREE.Mesh(geo, mat)); padatkan(q); return q; };
  const kaki = [-1, 1].map((a) => anggota(a * 0.095, 0.78, [[G.kaki, celana], [G.sepatu, B.sepatu], ...(solPutih ? [[G.solSepatu, W.sol]] : [[G.solSepatu, B.sepatu]])]));
  const tangan = [-1, 1].map((a) => anggota(a * 0.22, 1.36, [[G.lengan, baju], [G.tangan, kulit]]));
  badan.add(...tangan); g.add(badan, ...kaki); return { g, badan, kaki, tangan };
}
