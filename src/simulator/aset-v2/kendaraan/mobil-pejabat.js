// ASET: mobil pejabat berpelat K 1. Sedan panjang mewah dengan atap kaca yang bisa terbuka.
// Ukuran sekitar 1,98 x 1,48 x 5,26 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData:
//   bendera   dua Group kecil di kap mesin (kiri, kanan), titik putarnya di tiang
//   pintu     Group pintu kanan, titik putarnya di engsel, awalnya tersembunyi
//   dada      { z, tinggi } tempat pejabat berdiri saat dada: posisi depan-belakang dan tinggi pinggangnya
//   bukaAtap  fungsi(t) membuka atap, 0 = tertutup, 1 = terbuka penuh
import * as THREE from 'three';

export default function mobilPejabat(alat) {
  const { PI, Rakit, mobilHalus, alis, bidang, bayang, std, B, BAHAN } = alat;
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

  // wajah: grille waterfall krom berbilah halus, ornamen kap mesin, intake bawah beraksen krom
  k.tambah('krom', bodi.tempel('depan', -0.35, 0.35, 0.28, alis(0.815, 0.815, 0.035), 0.008, 12, 3))
    .tambah('grille', bodi.tempel('depan', -0.32, 0.32, 0.315, alis(0.775, 0.775, 0.032), 0.015, 12, 3));
  for (let i = -7; i <= 7; i++) k.tambah('krom', bodi.tempel('depan', i * 0.041 - 0.005, i * 0.041 + 0.005, 0.32, 0.785, 0.026, 1, 2));
  k.tambah('krom', bodi.tempel('depan', -0.32, 0.32, 0.535, 0.555, 0.025, 6, 1));
  k.tambah('gelap', bodi.tempel('depan', -0.84, 0.84, 0.03, 0.21, 0.006, 14, 1))
    .tambah('krom', bodi.tempel('depan', -0.85, 0.85, 0.005, 0.035, 0.015, 14, 1))
    .tambah('krom', bodi.tempel('depan', -0.80, 0.80, 0.195, 0.22, 0.014, 12, 1));
  // garis tengah kap mesin + ornamen depan fiktif
  k.tambah('krom', bodi.tempel('atas', -0.012, 0.012, z(-2.36), z(-1.25), 0.006, 2, 6));
  k.tambah('krom', new THREE.CylinderGeometry(0.011, 0.022, 0.075, 8), 0, 0.90, -p + 0.26)
    .tambah('krom', new THREE.TorusGeometry(0.032, 0.0065, 6, 14), 0, 0.97, -p + 0.26)
    .tambah('krom', new THREE.OctahedronGeometry(0.016, 0), 0, 0.97, -p + 0.26);

  // buntut: lampu belakang LED berlapis, lis krom bagasi, diffuser bersirip, knalpot ganda kiri-kanan
  k.tambah('sarung', bodi.tempel('belakang', -0.97, 0.97, 0.585, alis(0.805, 0.805, 0.032), 0.006, 20, 2))
    .tambah('ekorBar', bodi.tempel('belakang', -0.68, 0.68, 0.72, 0.748, 0.015, 14, 1))
    .tambah('krom', bodi.tempel('belakang', -0.92, 0.92, 0.832, 0.858, 0.013, 18, 1))
    .tambah('krom', bodi.tempel('belakang', -0.58, 0.58, 0.59, 0.612, 0.013, 10, 1))
    .tambah('cat', bodi.tempel('atas', -0.78, 0.78, 0.95, 0.995, 0.022, 10, 1)); // lip spoiler halus
  k.tambah('gelap', bodi.tempel('belakang', -0.88, 0.88, 0.0, 0.185, 0.008, 14, 1))
    .tambah('krom', bodi.tempel('belakang', -0.90, 0.90, 0.182, 0.205, 0.015, 14, 1));
  for (const fx of [-0.30, -0.10, 0.10, 0.30]) k.tambah('sarung', bodi.tempel('belakang', fx - 0.014, fx + 0.014, 0.01, 0.175, 0.024, 1, 2)); // sirip diffuser

  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    // lampu depan: rumah gelap, triple-projector LED, alis DRL, sein sudut, foglamp krom
    k.tambah('sarung', bodi.tempel('depan', a * 0.41, a * 0.97, alis(0.54, 0.59, -0.02), alis(0.76, 0.805, 0.03), 0.007, 10, 2));
    for (const [x0, x1] of [[0.45, 0.57], [0.60, 0.72], [0.75, 0.87]]) k.tambah('depan', bodi.tempel('depan', a * x0, a * x1, 0.595, 0.69, 0.015, 3, 1));
    k.tambah('drl', bodi.tempel('depan', a * 0.42, a * 0.96, alis(0.732, 0.778, 0.028), alis(0.76, 0.805, 0.028), 0.017, 10, 1));
    k.tambah('sein', bodi.tempel('depan', a * 0.88, a * 0.96, 0.62, 0.675, 0.016, 3, 1));
    k.tambah('krom', bodi.tempel('depan', a * 0.56, a * 0.82, 0.075, 0.155, 0.014, 4, 1))
      .tambah('drl', bodi.tempel('depan', a * 0.60, a * 0.78, 0.095, 0.135, 0.02, 3, 1));

    // lampu belakang berlapis: blok LED kristal + sein kuning + lampu mundur putih + side wrap
    k.tambah('ekor', bodi.tempel('belakang', a * 0.55, a * 0.955, 0.705, 0.78, 0.014, 8, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.56, a * 0.94, 0.615, 0.665, 0.014, 7, 1))
      .tambah('sein', bodi.tempel('belakang', a * 0.72, a * 0.94, 0.672, 0.698, 0.016, 4, 1))
      .tambah('drl', bodi.tempel('belakang', a * 0.56, a * 0.69, 0.672, 0.698, 0.016, 3, 1))
      .tambah('ekor', bodi.tempel(s, z(p - 0.36), 0.96, 0.66, 0.765, 0.009, 4, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.62, a * 0.84, 0.225, 0.25, 0.014, 4, 1)); // reflektor bumper

    // knalpot ganda kiri & kanan (quad exhaust mewah)
    for (const [e0, e1] of [[0.45, 0.60], [0.63, 0.78]]) {
      k.tambah('krom', bodi.tempel('belakang', a * e0, a * e1, 0.045, 0.14, 0.018, 3, 1))
        .tambah('sarung', bodi.tempel('belakang', a * (e0 + 0.02), a * (e1 - 0.02), 0.062, 0.123, 0.024, 2, 1));
    }

    // garis pintu, lis sabuk jendela, lis samping bawah krom, dan gagang pintu beraksen krom
    for (const m of [-0.98, 0.12, 1.16]) k.tambah('sarung', bodi.tempel(s, z(m) - 0.0024, z(m) + 0.0024, 0.12, 0.97, 0.004, 1, 6));
    k.tambah('krom', bodi.tempel(s, z(-1.24), z(1.16), 0.065, 0.105, 0.01, 14, 1))
      .tambah('krom', bodi.tempel(s, z(-0.98), z(1.22), 0.945, 0.975, 0.007, 12, 1));
    for (const m of [-0.14, 0.94]) {
      k.tambah('cat', bodi.tempel(s, z(m - 0.115), z(m + 0.115), 0.79, 0.835, 0.017, 3, 1))
        .tambah('krom', bodi.tempel(s, z(m - 0.10), z(m + 0.10), 0.818, 0.835, 0.024, 3, 1));
    }

    // spion dengan tangkai dan kap aksen krom + lampu sein
    k.tambah('cat', new THREE.SphereGeometry(1, 12, 8).scale(0.125, 0.074, 0.095), a * (W / 2 + 0.075), 1.06, -0.72)
      .tambah('krom', new THREE.SphereGeometry(1, 10, 6).scale(0.115, 0.032, 0.082), a * (W / 2 + 0.075), 1.105, -0.72)
      .kotak('gelap', 0.14, 0.032, 0.065, a * (W / 2 - 0.045), 1.0, -0.70, 0, 0, a * 0.25)
      .kotak('sein', 0.135, 0.015, 0.02, a * (W / 2 + 0.092), 1.055, -0.812);

    // tiang bendera bertingkat dengan pentol krom mengkilap
    k.tambah('krom', new THREE.CylinderGeometry(0.022, 0.028, 0.05, 8), a * 0.84, 0.84, -2.06)
      .tambah('krom', new THREE.CylinderGeometry(0.010, 0.014, 0.64, 8), a * 0.84, 1.15, -2.06)
      .tambah('krom', new THREE.SphereGeometry(0.026, 8, 6), a * 0.84, 1.48, -2.06);
  }

  // antena sirip hiu & dudukan pelat nomor dengan lampu pelat tipis
  k.kotak('cat', 0.046, 0.075, 0.22, 0, T + 0.022, 0.9, -0.24)
    .kotak('krom', 0.052, 0.014, 0.21, 0, T - 0.008, 0.9);
  const zP = bodi.titik('belakang', 0, 0.5)[2];
  k.kotak('sarung', 1.04, 0.40, 0.032, 0, 0.565, zP + 0.012)
    .kotak('krom', 0.99, 0.355, 0.04, 0, 0.565, zP + 0.02)
    .kotak('drl', 0.56, 0.016, 0.02, 0, 0.745, zP + 0.032);
  k.tambah('gelap', bingkaiAtap(0.032, 0.022)).tambah('krom', bingkaiAtap(0.010, 0.026));

  const g = k.jadi({ ...B, cat: B.hitam });
  g.children[0].material = BAHAN.polos.clone(); g.children[0].material.onBeforeCompile = (q) => {
    BAHAN.polos.onBeforeCompile(q); q.uniforms.uBuka = uBuka;
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAtap;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAtap = position;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBuka; varying vec3 vAtap;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uBuka > 0.0 && vAtap.y > 1.3 && vAtap.y < 1.49 && vAtap.z < ${(LUBANG.z - LUBANG.p).toFixed(3)} + ${(LUBANG.p * 2).toFixed(3)} * uBuka) { vec2 qa = abs(vAtap.xz - vec2(0.0, ${LUBANG.z.toFixed(3)})) - vec2(${LUBANG.x.toFixed(3)}, ${LUBANG.p.toFixed(3)}) + ${LUBANG.r.toFixed(3)}; if (length(max(qa, 0.0)) < ${LUBANG.r.toFixed(3)}) discard; }`);
  }; g.children[0].material.customProgramCacheKey = () => 'k1-atap';

  // pelat nomor K 1 fiktif yang tajam dengan garis aksen & baut sudut
  const platMat = new THREE.MeshBasicMaterial({
    toneMapped: false, color: '#dcdcdc',
    map: bidang(512, 176, (x, w, h) => {
      const grad = x.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#fbf6e3'); grad.addColorStop(1, '#ede3c2');
      x.fillStyle = grad; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#121830'; x.lineWidth = 10; x.strokeRect(10, 10, w - 20, h - 20);
      x.strokeStyle = '#c9a23f'; x.lineWidth = 3; x.strokeRect(20, 20, w - 40, h - 40);
      x.fillStyle = '#121830'; x.font = '700 120px "League Spartan", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('K 1', w / 2, h * 0.53);
      for (const [bx, by] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) { x.beginPath(); x.arc(bx, by, 5, 0, PI * 2); x.fillStyle = '#5b6275'; x.fill(); }
    }),
  });
  const plat = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.31), platMat); plat.position.set(0, 0.565, zP + 0.047);
  g.add(plat, bayang(W, L));

  // bendera di kap mesin; mesin game yang mengibarkannya
  const bendera = [-1, 1].map((a) => {
    const b = new THREE.Group(); b.position.set(a * 0.84, 1.345, -2.06);
    const geo = new THREE.PlaneGeometry(0.44, 0.135, 8, 1); geo.rotateY(-PI / 2); geo.translate(0, 0, 0.22);
    const m = new THREE.Mesh(geo, B.merah), pt = new THREE.Mesh(geo, B.kain); m.position.y = 0.0675; pt.position.y = -0.0675; b.add(m, pt); g.add(b); return b;
  });

  // pintu yang terbuka saat pejabat turun di akhir permainan
  const pintu = new THREE.Group(); {
    const q = new Rakit();
    q.kotak('hitam', 0.065, 0.56, 1.06, 0, 0.7, 0.53)
      .kotak('kaca', 0.04, 0.36, 0.90, 0.02, 1.14, 0.50)
      .kotak('krom', 0.072, 0.028, 1.04, 0, 0.96, 0.52)
      .kotak('krom', 0.072, 0.032, 1.02, 0, 0.46, 0.52)
      .kotak('krom', 0.024, 0.032, 0.21, -0.042, 0.86, 0.85);
    pintu.add(q.jadi(B));
  }
  pintu.position.set(0.99, 0, -0.5); pintu.visible = false; g.add(pintu);

  // isi lubang atap: plafon terang setebal atap, dinding kabin, dan lantai gelap. Kaca atapnya bergeser ke belakang.
  const bukaan = new THREE.Group(), kacaGeser = new THREE.Group(); {
    const qk = new Rakit(), { x, p: lp, z: lz } = LUBANG, X = x + 0.02, P = lp + 0.02;
    const sisi = (bahan, y0, y1) => { const t = y1 - y0, y = (y0 + y1) / 2; qk.tambah(bahan, new THREE.PlaneGeometry(X * 2, t), 0, y, lz - P).tambah(bahan, new THREE.PlaneGeometry(X * 2, t), 0, y, lz + P, 0, PI).tambah(bahan, new THREE.PlaneGeometry(P * 2, t), -X, y, lz, 0, PI / 2).tambah(bahan, new THREE.PlaneGeometry(P * 2, t), X, y, lz, 0, -PI / 2); };
    const warna = { plafon: std('#ded0ba', 0.88), kulit: std('#5a3d2e', 0.78), lantai: std('#161110', 1), kaca: std('#0a1322', 0.06, 0.68), lis: std('#b8c2d4', 0.22, 0.88) };
    sisi('plafon', 1.4, 1.472); sisi('kulit', 1.04, 1.4); qk.tambah('lantai', new THREE.PlaneGeometry(X * 2, P * 2), 0, 1.045, lz, -PI / 2); bukaan.add(qk.jadi(warna));
    const q = new THREE.BoxGeometry(0.6, 0.015, 0.16, 8, 1, 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) - 0.08 * a.getX(i) ** 2);
    kacaGeser.add(new Rakit().tambah('kaca', q).kotak('lis', 0.59, 0.012, 0.014, 0, 0.004, -0.082).kotak('lis', 0.59, 0.01, 0.012, 0, 0.003, 0.082).jadi(warna));
    bukaan.add(kacaGeser);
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
