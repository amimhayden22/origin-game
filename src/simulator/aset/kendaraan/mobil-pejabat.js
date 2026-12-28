// ASET: mobil pejabat berpelat K 1. Sedan panjang mewah dengan atap kaca yang bisa terbuka.
// Ukuran sekitar 1,98 x 1,48 x 5,26 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData:
//   bendera   dua Group kecil di kap mesin (kiri, kanan), titik putarnya di tiang
//   pintu     Group pintu kanan, titik putarnya di engsel, awalnya tersembunyi
//   dada      { z, tinggi } tempat pejabat berdiri saat dada: posisi depan-belakang dan tinggi pinggangnya
//   bukaAtap  fungsi(t) membuka atap, 0 = tertutup, 1 = terbuka penuh
import * as THREE from 'three';

export default function mobilPejabat(alat) {
  const { PI, Rakit, mobilHalus, alis, tulisan, bayang, std, B, BAHAN } = alat;
  // Lubang atap: kotak bersudut bulat, tengahnya di z = LUBANG.z. Lubangnya sungguhan: bagian atap di dalamnya tidak digambar.
  const LUBANG = { z: 0.3, x: 0.31, p: 0.29, r: 0.07 }, tinggiAtap = (x, z) => 1.479 - 0.13 * (z - 0.42) ** 2 - 0.08 * x * x, uBuka = { value: 0 };
  function bingkaiAtap(tebal, tinggi) {
    const kotakBulat = (T, x, z, q) => { const s = new T(); s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q); s.quadraticCurveTo(x, z, x - q, z); s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q); s.quadraticCurveTo(-x, -z, -x + q, -z); return s; };
    const luar = new THREE.Shape(kotakBulat(THREE.Shape, LUBANG.x + tebal, LUBANG.p + tebal, LUBANG.r + tebal).getSpacedPoints(72)); luar.holes.push(new THREE.Path(kotakBulat(THREE.Path, LUBANG.x - 0.004, LUBANG.p - 0.004, LUBANG.r).getSpacedPoints(72)));
    const q = new THREE.ExtrudeGeometry(luar, { depth: tinggi, bevelEnabled: false }).rotateX(-PI / 2).translate(0, 0, LUBANG.z), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + tinggiAtap(a.getX(i), a.getZ(i)) - 0.006); q.computeVertexNormals(); return q;
  }

  const L = 5.26, W = 1.98, T = 1.48, p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, {
    L, W, T, roda: [-1.66, 1.56], R: 0.36, rinci: true, jari: 10, atapKaca: true, pilarB: [-0.02],
    atas: [[-p, 0.80], [-2.3, 0.885], [-1.6, 0.95], [-0.95, 0.985], [0.4, 0.985], [1.4, 1.0], [2.15, 0.985], [p, 0.93]],
    kabin: { dasar: 0.965, kacaD: [-1.12, -0.24], kacaB: [2.02, 1.02], wb: 0.87, wa: 0.66 },
  });
  // wajah: grille krom berbilah, lampu LED, dan celah udara bawah
  k.tambah('krom', bodi.tempel('depan', -0.33, 0.33, 0.30, alis(0.80, 0.80, 0.03), 0.008, 12, 3)).tambah('grille', bodi.tempel('depan', -0.305, 0.305, 0.33, alis(0.765, 0.765, 0.03), 0.014, 12, 3));
  for (let i = -6; i <= 6; i++) k.tambah('krom', bodi.tempel('depan', i * 0.045 - 0.006, i * 0.045 + 0.006, 0.335, 0.775, 0.026, 1, 2));
  k.tambah('gelap', bodi.tempel('depan', -0.80, 0.80, 0.04, 0.20, 0.006, 14, 1)).tambah('krom', bodi.tempel('depan', -0.82, 0.82, 0.005, 0.035, 0.014, 14, 1));
  k.tambah('krom', new THREE.CylinderGeometry(0.010, 0.02, 0.07, 8), 0, 0.90, -p + 0.26).tambah('krom', new THREE.TorusGeometry(0.03, 0.006, 6, 14), 0, 0.965, -p + 0.26);
  // buntut: lampu LED selebar mobil, lis krom, knalpot
  k.tambah('sarung', bodi.tempel('belakang', -0.97, 0.97, 0.60, alis(0.79, 0.79, 0.03), 0.006, 24, 2)).tambah('ekorBar', bodi.tempel('belakang', -0.62, 0.62, 0.715, 0.745, 0.014, 14, 1)).tambah('krom', bodi.tempel('belakang', -0.9, 0.9, 0.835, 0.855, 0.012, 20, 1));
  k.tambah('gelap', bodi.tempel('belakang', -0.86, 0.86, 0.0, 0.17, 0.008, 14, 1)).tambah('krom', bodi.tempel('belakang', -0.88, 0.88, 0.175, 0.195, 0.014, 14, 1));
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    k.tambah('sarung', bodi.tempel('depan', a * 0.42, a * 0.97, alis(0.56, 0.60, -0.02), alis(0.755, 0.80, 0.03), 0.007, 10, 2));
    for (const [x0, x1] of [[0.46, 0.62], [0.66, 0.82]]) k.tambah('depan', bodi.tempel('depan', a * x0, a * x1, 0.60, 0.695, 0.014, 4, 1));
    k.tambah('drl', bodi.tempel('depan', a * 0.43, a * 0.96, alis(0.735, 0.775, 0.028), alis(0.76, 0.80, 0.028), 0.016, 10, 1));
    k.tambah('ekor', bodi.tempel('belakang', a * 0.56, a * 0.95, 0.63, 0.70, 0.013, 8, 1)).tambah('ekor', bodi.tempel('belakang', a * 0.60, a * 0.95, 0.715, 0.775, 0.013, 8, 1)).tambah('ekor', bodi.tempel(s, z(p - 0.34), 0.955, 0.66, 0.76, 0.008, 4, 1));
    k.tambah('krom', bodi.tempel('belakang', a * 0.46, a * 0.72, 0.05, 0.14, 0.016, 4, 1)).tambah('sarung', bodi.tempel('belakang', a * 0.48, a * 0.70, 0.065, 0.125, 0.022, 4, 1));
    // garis pintu, gagang, lis bawah
    for (const m of [-0.98, 0.12, 1.16]) k.tambah('sarung', bodi.tempel(s, z(m) - 0.0022, z(m) + 0.0022, 0.14, 0.97, 0.004, 1, 8));
    k.tambah('krom', bodi.tempel(s, z(-1.2), z(1.1), 0.075, 0.105, 0.008, 16, 1));
    for (const m of [-0.14, 0.94]) k.tambah('krom', bodi.tempel(s, z(m - 0.11), z(m + 0.11), 0.80, 0.83, 0.02, 3, 1));
    // spion
    k.tambah('cat', new THREE.SphereGeometry(1, 14, 10).scale(0.125, 0.075, 0.095), a * (W / 2 + 0.07), 1.06, -0.72).kotak('gelap', 0.14, 0.03, 0.07, a * (W / 2 - 0.05), 1.0, -0.70).kotak('sein', 0.13, 0.014, 0.02, a * (W / 2 + 0.09), 1.055, -0.812);
    // tiang bendera
    k.tambah('krom', new THREE.CylinderGeometry(0.011, 0.014, 0.66, 8), a * 0.84, 1.14, -2.06).tambah('krom', new THREE.SphereGeometry(0.024, 8, 6), a * 0.84, 1.47, -2.06);
  }
  k.kotak('cat', 0.045, 0.07, 0.2, 0, T + 0.02, 0.9, -0.25);
  const zP = bodi.titik('belakang', 0, 0.5)[2]; k.kotak('krom', 0.98, 0.35, 0.04, 0, 0.565, zP + 0.02);
  k.tambah('gelap', bingkaiAtap(0.028, 0.02));
  const g = k.jadi({ ...B, cat: B.hitam });
  g.children[0].material = BAHAN.polos.clone(); g.children[0].material.onBeforeCompile = (q) => {
    BAHAN.polos.onBeforeCompile(q); q.uniforms.uBuka = uBuka;
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAtap;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAtap = position;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBuka; varying vec3 vAtap;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uBuka > 0.0 && vAtap.y > 1.3 && vAtap.y < 1.49 && vAtap.z < ${(LUBANG.z - LUBANG.p).toFixed(3)} + ${(LUBANG.p * 2).toFixed(3)} * uBuka) { vec2 qa = abs(vAtap.xz - vec2(0.0, ${LUBANG.z.toFixed(3)})) - vec2(${LUBANG.x.toFixed(3)}, ${LUBANG.p.toFixed(3)}) + ${LUBANG.r.toFixed(3)}; if (length(max(qa, 0.0)) < ${LUBANG.r.toFixed(3)}) discard; }`);
  }; g.children[0].material.customProgramCacheKey = () => 'k1-atap';
  const plat = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.31), tulisan('K 1', 368, 128, '#f6f1d9', '#10162e', '700 104px "League Spartan", sans-serif', '#10162e')); plat.position.set(0, 0.565, zP + 0.047);
  g.add(plat, bayang(W, L));

  // bendera di kap mesin; mesin game yang mengibarkannya
  const bendera = [-1, 1].map((a) => {
    const b = new THREE.Group(); b.position.set(a * 0.84, 1.34, -2.06);
    const geo = new THREE.PlaneGeometry(0.42, 0.13, 6, 1); geo.rotateY(-PI / 2); geo.translate(0, 0, 0.21);
    const m = new THREE.Mesh(geo, B.merah), p = new THREE.Mesh(geo, B.kain); m.position.y = 0.065; p.position.y = -0.065; b.add(m, p); g.add(b); return b;
  });

  // pintu yang terbuka saat pejabat turun di akhir permainan
  const pintu = new THREE.Group(); {
    const q = new Rakit(); q.kotak('hitam', 0.06, 0.56, 1.05, 0, 0.7, 0.52).kotak('kaca', 0.04, 0.36, 0.9, 0.02, 1.14, 0.5).kotak('krom', 0.02, 0.03, 0.2, -0.04, 0.86, 0.85); pintu.add(q.jadi(B));
  }
  pintu.position.set(0.99, 0, -0.5); pintu.visible = false; g.add(pintu);

  // isi lubang atap: plafon terang setebal atap, dinding kabin, dan lantai gelap. Kaca atapnya bergeser ke belakang.
  const bukaan = new THREE.Group(), kacaGeser = new THREE.Group(); {
    const k = new Rakit(), { x, p, z } = LUBANG, X = x + 0.02, P = p + 0.02, sisi = (bahan, y0, y1) => { const t = y1 - y0, y = (y0 + y1) / 2; k.tambah(bahan, new THREE.PlaneGeometry(X * 2, t), 0, y, z - P).tambah(bahan, new THREE.PlaneGeometry(X * 2, t), 0, y, z + P, 0, PI).tambah(bahan, new THREE.PlaneGeometry(P * 2, t), -X, y, z, 0, PI / 2).tambah(bahan, new THREE.PlaneGeometry(P * 2, t), X, y, z, 0, -PI / 2); };
    const warna = { plafon: std('#d9c7ae', 0.9), kulit: std('#5b4032', 0.8), lantai: std('#171210', 1), kaca: std('#0b1424', 0.08, 0.6), lis: std('#8d95a5', 0.3, 0.8) };
    sisi('plafon', 1.4, 1.472); sisi('kulit', 1.04, 1.4); k.tambah('lantai', new THREE.PlaneGeometry(X * 2, P * 2), 0, 1.045, z, -PI / 2); bukaan.add(k.jadi(warna));
    const q = new THREE.BoxGeometry(0.6, 0.014, 0.15, 8, 1, 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) - 0.08 * a.getX(i) ** 2); kacaGeser.add(new Rakit().tambah('kaca', q).kotak('lis', 0.58, 0.01, 0.012, 0, 0.003, -0.078).jadi(warna)); bukaan.add(kacaGeser);
  }
  bukaan.visible = false; g.add(bukaan);
  const bukaAtap = (t) => {
    bukaan.visible = t > 0; uBuka.value = t; const zk = LUBANG.z - LUBANG.p + LUBANG.p * 2 * t + 0.1;
    kacaGeser.position.set(0, tinggiAtap(0, zk) + 0.012 + 0.016 * t, zk);
  };
  bukaAtap(0);

  Object.assign(g.userData, { bendera, pintu, bukaAtap, dada: { z: LUBANG.z, tinggi: 1.52 } });
  return g;
}
