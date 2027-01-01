// ASET (V3 · threejs-skills r188): mobil pejabat berpelat K 1. Sedan panjang mewah dengan cat clearcoat PBR fisik & atap kaca terbuka.
// Ukuran sekitar 1,98 x 1,48 x 5,26 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData:
//   bendera   dua Group kecil di kap mesin (kiri, kanan), titik putarnya di tiang
//   pintu     Group pintu kanan, titik putarnya di engsel, awalnya tersembunyi
//   dada      { z, tinggi } tempat pejabat berdiri saat dada: posisi depan-belakang dan tinggi pinggangnya
//   bukaAtap  fungsi(t) membuka atap, 0 = tertutup, 1 = terbuka penuh
import * as THREE from 'three';

export default function mobilPejabat(alat) {
  const { PI, Rakit, mobilHalus, alis, bidang, bayang, std, B } = alat;
  const LUBANG = { z: 0.3, x: 0.31, p: 0.29, r: 0.07 };
  const tinggiAtap = (x, z) => 1.479 - 0.13 * (z - 0.42) ** 2 - 0.08 * x * x;
  const uBuka = { value: 0 };

  function bingkaiAtap(tebal, tinggi) {
    const kotakBulat = (T, x, z, q) => { const s = new T(); s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q); s.quadraticCurveTo(x, z, x - q, z); s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q); s.quadraticCurveTo(-x, -z, -x + q, -z); return s; };
    const luar = new THREE.Shape(kotakBulat(THREE.Shape, LUBANG.x + tebal, LUBANG.p + tebal, LUBANG.r + tebal).getSpacedPoints(72));
    luar.holes.push(new THREE.Path(kotakBulat(THREE.Path, LUBANG.x - 0.004, LUBANG.p - 0.004, LUBANG.r).getSpacedPoints(72)));
    const q = new THREE.ExtrudeGeometry(luar, { depth: tinggi, bevelEnabled: false }).rotateX(-PI / 2).translate(0, 0, LUBANG.z);
    const a = q.attributes.position;
    for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + tinggiAtap(a.getX(i), a.getZ(i)) - 0.006);
    q.computeVertexNormals(); return q;
  }

  // Potongan lubang atap via onBeforeCompile + customProgramCacheKey unik (threejs-shaders r188)
  const pasangPotongAtap = (mat, kunci) => {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (q, renderer) => {
      prev?.(q, renderer);
      q.uniforms.uBuka = uBuka;
      q.vertexShader = q.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vAtap;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAtap = position;');
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uBuka; varying vec3 vAtap;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (uBuka > 0.0 && vAtap.y > 1.3 && vAtap.y < 1.49 && vAtap.z < ${(LUBANG.z - LUBANG.p).toFixed(3)} + ${(LUBANG.p * 2).toFixed(3)} * uBuka) {
            vec2 qa = abs(vAtap.xz - vec2(0.0, ${LUBANG.z.toFixed(3)})) - vec2(${LUBANG.x.toFixed(3)}, ${LUBANG.p.toFixed(3)}) + ${LUBANG.r.toFixed(3)};
            if (length(max(qa, 0.0)) < ${LUBANG.r.toFixed(3)}) discard;
          }`);
    };
    mat.customProgramCacheKey = () => kunci;
    return mat;
  };

  const L = 5.26, W = 1.98, T = 1.48, p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, {
    L, W, T, roda: [-1.66, 1.56], R: 0.36, rinci: true, jari: 10, atapKaca: true, pilarB: [-0.02],
    atas: [[-p, 0.80], [-2.3, 0.885], [-1.6, 0.95], [-0.95, 0.985], [0.4, 0.985], [1.4, 1.0], [2.15, 0.985], [p, 0.93]],
    kabin: { dasar: 0.965, kacaD: [-1.12, -0.24], kacaB: [2.02, 1.02], wb: 0.87, wa: 0.66 },
  });

  // wajah flagship: grille waterfall krom berbilah rapat, ornamen kap patung bintang-cincin, intake berlapis krom
  k.tambah('krom', bodi.tempel('depan', -0.36, 0.36, 0.27, alis(0.825, 0.825, 0.036), 0.008, 12, 3))
    .tambah('grille', bodi.tempel('depan', -0.33, 0.33, 0.305, alis(0.785, 0.785, 0.033), 0.015, 12, 3));
  for (let i = -7; i <= 7; i++) k.tambah('krom', bodi.tempel('depan', i * 0.041 - 0.005, i * 0.041 + 0.005, 0.31, 0.79, 0.027, 1, 2));
  k.tambah('krom', bodi.tempel('depan', -0.33, 0.33, 0.535, 0.558, 0.026, 6, 1))
    .tambah('gelap', bodi.tempel('depan', -0.85, 0.85, 0.025, 0.215, 0.006, 14, 1))
    .tambah('krom', bodi.tempel('depan', -0.86, 0.86, 0.004, 0.036, 0.016, 14, 1))
    .tambah('krom', bodi.tempel('depan', -0.82, 0.82, 0.195, 0.222, 0.015, 12, 1));
  // garis tengah kap mesin + ornamen kap berlapis LatheGeometry
  k.tambah('krom', bodi.tempel('atas', -0.011, 0.011, z(-2.38), z(-1.22), 0.006, 2, 6));
  const alasOrnamen = new THREE.LatheGeometry([[0.024, 0], [0.020, 0.02], [0.011, 0.05], [0.014, 0.075]].map(([a, b]) => new THREE.Vector2(a, b)), 10);
  k.tambah('krom', alasOrnamen, 0, 0.865, -p + 0.26)
    .tambah('krom', new THREE.TorusGeometry(0.034, 0.0065, 6, 16), 0, 0.972, -p + 0.26)
    .tambah('krom', new THREE.OctahedronGeometry(0.017, 0), 0, 0.972, -p + 0.26);

  // buntut flagship: lampu belakang kristal berlapis, ducktail lip, diffuser bersirip, 4 pipa knalpot melingkar
  k.tambah('sarung', bodi.tempel('belakang', -0.975, 0.975, 0.58, alis(0.81, 0.81, 0.032), 0.006, 20, 2))
    .tambah('ekorBar', bodi.tempel('belakang', -0.72, 0.72, 0.722, 0.748, 0.015, 14, 1))
    .tambah('krom', bodi.tempel('belakang', -0.93, 0.93, 0.835, 0.862, 0.014, 18, 1))
    .tambah('krom', bodi.tempel('belakang', -0.60, 0.60, 0.585, 0.608, 0.014, 10, 1))
    .tambah('cat', bodi.tempel('atas', -0.80, 0.80, 0.945, 0.996, 0.025, 10, 1))
    .tambah('gelap', bodi.tempel('belakang', -0.89, 0.89, 0.0, 0.19, 0.008, 14, 1))
    .tambah('krom', bodi.tempel('belakang', -0.91, 0.91, 0.185, 0.208, 0.016, 14, 1));
  for (const fx of [-0.30, -0.10, 0.10, 0.30]) k.tambah('sarung', bodi.tempel('belakang', fx - 0.013, fx + 0.013, 0.01, 0.175, 0.026, 1, 2));

  const zKnalpot = bodi.titik('belakang', 0.55, 0.10)[2];
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    // lampu depan: proyektor kristal triple-LED, alis DRL tegas, sein sudut, bingkai foglamp krom
    k.tambah('sarung', bodi.tempel('depan', a * 0.40, a * 0.975, alis(0.535, 0.59, -0.02), alis(0.762, 0.81, 0.03), 0.007, 10, 2));
    for (const [x0, x1] of [[0.44, 0.56], [0.59, 0.72], [0.75, 0.87]]) k.tambah('depan', bodi.tempel('depan', a * x0, a * x1, 0.595, 0.692, 0.015, 3, 1));
    k.tambah('drl', bodi.tempel('depan', a * 0.41, a * 0.965, alis(0.734, 0.78, 0.028), alis(0.762, 0.808, 0.028), 0.018, 10, 1))
      .tambah('sein', bodi.tempel('depan', a * 0.88, a * 0.965, 0.618, 0.676, 0.017, 3, 1))
      .tambah('krom', bodi.tempel('depan', a * 0.55, a * 0.83, 0.072, 0.158, 0.014, 4, 1))
      .tambah('drl', bodi.tempel('depan', a * 0.59, a * 0.79, 0.095, 0.136, 0.021, 3, 1));

    // lampu belakang berlapis + side wrap + reflektor
    k.tambah('ekor', bodi.tempel('belakang', a * 0.55, a * 0.96, 0.708, 0.785, 0.014, 8, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.56, a * 0.945, 0.612, 0.665, 0.014, 7, 1))
      .tambah('sein', bodi.tempel('belakang', a * 0.72, a * 0.945, 0.672, 0.70, 0.017, 4, 1))
      .tambah('drl', bodi.tempel('belakang', a * 0.56, a * 0.695, 0.672, 0.70, 0.017, 3, 1))
      .tambah('ekor', bodi.tempel(s, z(p - 0.38), 0.962, 0.66, 0.77, 0.009, 4, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.62, a * 0.85, 0.222, 0.252, 0.015, 4, 1));

    // quad exhaust berbentuk pipa melingkar krom (3D nyata bukan cuma stiker datar)
    for (const ex of [0.51, 0.67]) {
      k.tambah('krom', new THREE.CylinderGeometry(0.044, 0.046, 0.12, 10).rotateX(PI / 2), a * ex, 0.34, zKnalpot - 0.02)
        .tambah('sarung', new THREE.CylinderGeometry(0.034, 0.034, 0.126, 8).rotateX(PI / 2), a * ex, 0.34, zKnalpot - 0.016);
    }

    // garis pintu, sabuk jendela krom, lis samping bawah krom, gagang pintu pahatan
    for (const m of [-0.98, 0.12, 1.16]) k.tambah('sarung', bodi.tempel(s, z(m) - 0.0024, z(m) + 0.0024, 0.12, 0.97, 0.004, 1, 6));
    k.tambah('krom', bodi.tempel(s, z(-1.26), z(1.18), 0.062, 0.105, 0.011, 14, 1))
      .tambah('krom', bodi.tempel(s, z(-1.00), z(1.24), 0.945, 0.976, 0.008, 12, 1));
    for (const m of [-0.14, 0.94]) {
      k.tambah('cat', bodi.tempel(s, z(m - 0.115), z(m + 0.115), 0.79, 0.835, 0.018, 3, 1))
        .tambah('krom', bodi.tempel(s, z(m - 0.10), z(m + 0.10), 0.82, 0.836, 0.025, 3, 1));
    }

    // spion dengan tangkai melengkung TubeGeometry & kap aksen krom + sein
    const tangkaiSpion = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(a * (W / 2 - 0.06), 0.985, -0.69),
      new THREE.Vector3(a * (W / 2 + 0.02), 1.005, -0.70),
      new THREE.Vector3(a * (W / 2 + 0.065), 1.045, -0.715),
    ]), 5, 0.018, 6, false);
    k.tambah('gelap', tangkaiSpion)
      .tambah('cat', new THREE.SphereGeometry(1, 12, 8).scale(0.126, 0.074, 0.095), a * (W / 2 + 0.078), 1.06, -0.72)
      .tambah('krom', new THREE.SphereGeometry(1, 10, 6).scale(0.116, 0.032, 0.082), a * (W / 2 + 0.078), 1.106, -0.72)
      .kotak('sein', 0.135, 0.015, 0.02, a * (W / 2 + 0.095), 1.055, -0.812);

    // tiang bendera bertingkat dengan pentol krom mengkilap
    const dudukanTiang = new THREE.LatheGeometry([[0.028, 0], [0.024, 0.03], [0.014, 0.055], [0.014, 0.68], [0.009, 0.68]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
    k.tambah('krom', dudukanTiang, a * 0.84, 0.82, -2.06)
      .tambah('krom', new THREE.SphereGeometry(0.026, 8, 6), a * 0.84, 1.505, -2.06);
  }

  // antena sirip hiu + dudukan pelat + bingkai sunroof ganda
  k.kotak('cat', 0.046, 0.076, 0.22, 0, T + 0.022, 0.9, -0.24)
    .kotak('krom', 0.052, 0.014, 0.21, 0, T - 0.008, 0.9);
  const zP = bodi.titik('belakang', 0, 0.5)[2];
  k.kotak('sarung', 1.04, 0.40, 0.032, 0, 0.565, zP + 0.012)
    .kotak('krom', 0.99, 0.355, 0.04, 0, 0.565, zP + 0.02)
    .kotak('drl', 0.56, 0.016, 0.02, 0, 0.745, zP + 0.032);
  k.tambah('gelap', bingkaiAtap(0.032, 0.022)).tambah('krom', bingkaiAtap(0.010, 0.026));

  // threejs-materials r188: cat hitam obsidian clearcoat fisik + kaca panoramik clearcoat fisik (tanpa transmission!)
  const catFisik = pasangPotongAtap(new THREE.MeshPhysicalMaterial({
    color: '#090d1a', roughness: 0.15, metalness: 0.52,
    clearcoat: 1.0, clearcoatRoughness: 0.045, ior: 1.52, dithering: true,
  }), 'k1-atap-cat-v3');
  const kacaAtapFisik = pasangPotongAtap(new THREE.MeshPhysicalMaterial({
    color: '#060a16', roughness: 0.05, metalness: 0.25,
    clearcoat: 1.0, clearcoatRoughness: 0.03, ior: 1.52, reflectivity: 0.98,
  }), 'k1-atap-kaca-v3');

  const g = k.jadi({ ...B, cat: catFisik, kacaAtap: kacaAtapFisik });
  // Pastikan material polos bawaan yang ikut di sekitar atap juga dipotong bila perlu
  for (const m of g.children) {
    if (m.isMesh && m.material === alat.BAHAN.polos) {
      m.material = pasangPotongAtap(alat.BAHAN.polos.clone(), 'k1-atap-polos-v3');
    }
  }

  // pelat nomor K 1 fiktif dengan gradasi krem hangat, garis emas & baut sudut
  const platMat = new THREE.MeshBasicMaterial({
    toneMapped: false, color: '#dedede',
    map: bidang(512, 176, (x, w, h) => {
      const grad = x.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#fcf7e6'); grad.addColorStop(1, '#ece0bd');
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
    const b = new THREE.Group(); b.position.set(a * 0.84, 1.37, -2.06);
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

  // isi lubang atap: plafon terang, kulit coklat tua, lantai gelap, kaca geser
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
