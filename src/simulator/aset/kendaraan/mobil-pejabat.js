// ASET (V4): mobil pejabat berpelat K 1. Sedan panjang hitam dengan grille tegak krom, lampu kristal, dan atap kaca yang bisa dibuka.
// Ukuran sekitar 1,98 x 1,48 x 5,26 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData:
//   bendera   dua Group kecil di kap mesin (kiri, kanan), titik putarnya di tiang
//   pintu     Group pintu penumpang belakang kanan, titik putarnya di engsel, awalnya tersembunyi
//   bukaPintu fungsi(t) membuka pintu itu dan melubangi bodinya, 0 = tertutup, 1 = terbuka penuh
//   dada      { z, tinggi } tempat pejabat berdiri saat dada: posisi depan-belakang dan tinggi pinggangnya
//   bukaAtap  fungsi(t) membuka atap, 0 = tertutup, 1 = terbuka penuh
import * as THREE from 'three';
import { selubung } from '../orang/orang.js';
import { bodiMobil, knalpot, sirip, spion } from './bagian/bodi.js';
import { potong, sisiDalam } from './bagian/potong.js';

export default function mobilPejabat(alat) {
  const { PI, Rakit, alis, bidang, bayang, std, B } = alat;
  const LUBANG = { z: 0.3, x: 0.31, p: 0.29, r: 0.07 };
  const tinggiAtap = (x, z) => 1.479 - 0.13 * (z - 0.42) ** 2 - 0.08 * x * x;
  const uBuka = { value: 0 }, uPintu = { value: 0 }, uLecet = { value: 0 }, uNoda = { value: new THREE.Vector4(0, 0, 0, 0) };
  // Pintu penumpang belakang kanan, engselnya di depan seperti mobil pada umumnya: sisi belakangnya yang mengayun keluar. Batasnya: z lurus di bawah kaca, miring mengikuti tiang di sisi kaca.
  const PINTU = { y0: 0.35, yb: 1.03, y1: 1.415, z0: 0.15, z1: 0.98, atas0: [0.165, 0.217], atas1: [0.93, -0.682] }; // atas = [z di yb, kemiringan]
  const F = (v) => v.toFixed(4);
  const syaratPintu = `vAtap.x > 0.55 && ((vAtap.y > 0.9 && vAtap.y <= 1.06 && vAtap.z > ${F(PINTU.z0)} && vAtap.z < ${F(PINTU.atas1[0])}) || (vAtap.x > 0.8 && vAtap.y > ${F(PINTU.y0)} && vAtap.y <= ${F(PINTU.yb)} && vAtap.z > ${F(PINTU.z0)} && vAtap.z < ${F(PINTU.z1)})
    || (vAtap.y > ${F(PINTU.yb)} && vAtap.y < ${F(PINTU.y1)} && vAtap.z > ${F(PINTU.atas0[0])} + ${F(PINTU.atas0[1])} * (vAtap.y - ${F(PINTU.yb)}) && vAtap.z < ${F(PINTU.atas1[0])} + ${F(PINTU.atas1[1])} * (vAtap.y - ${F(PINTU.yb)})))`;

  function bingkaiAtap(tebal, tinggi, dalam = -0.004) { // dalam = jarak tepi dalamnya dari lubang
    const kotakBulat = (T, x, z, q) => { const s = new T(); s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q); s.quadraticCurveTo(x, z, x - q, z); s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q); s.quadraticCurveTo(-x, -z, -x + q, -z); return s; };
    const luar = new THREE.Shape(kotakBulat(THREE.Shape, LUBANG.x + tebal, LUBANG.p + tebal, LUBANG.r + tebal).getSpacedPoints(72));
    luar.holes.push(new THREE.Path(kotakBulat(THREE.Path, LUBANG.x + dalam, LUBANG.p + dalam, LUBANG.r).getSpacedPoints(72)));
    const q = new THREE.ExtrudeGeometry(luar, { depth: tinggi, bevelEnabled: false }).rotateX(-PI / 2).translate(0, 0, LUBANG.z);
    const a = q.attributes.position;
    for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + tinggiAtap(a.getX(i), a.getZ(i)) - 0.002);
    q.computeVertexNormals(); return q;
  }

  // Lubang atap dan lubang pintu dipotong di shader. Kuncinya harus beda untuk tiap bahan, supaya potongannya tidak tertukar
  const pasangPotongAtap = (mat, kunci, cat = false) => {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (q, renderer) => {
      prev?.(q, renderer);
      q.uniforms.uBuka = uBuka; q.uniforms.uPintu = uPintu;
      q.vertexShader = q.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vAtap;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAtap = position;');
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uBuka, uPintu; varying vec3 vAtap;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (uBuka > 0.0 && vAtap.y > 1.3 && vAtap.y < 1.49 && vAtap.z < ${(LUBANG.z - LUBANG.p).toFixed(3)} + ${(LUBANG.p * 2).toFixed(3)} * uBuka) {
            vec2 qa = abs(vAtap.xz - vec2(0.0, ${LUBANG.z.toFixed(3)})) - vec2(${LUBANG.x.toFixed(3)}, ${LUBANG.p.toFixed(3)}) + ${LUBANG.r.toFixed(3)};
            if (length(max(qa, 0.0)) < ${LUBANG.r.toFixed(3)}) discard;
          }
          if (uPintu > 0.0 && (${syaratPintu})) discard;
          ${cat ? 'if (uPintu > 0.0 && abs(vAtap.x) < 0.74 && vAtap.y > 0.9 && vAtap.y < 1.06 && vAtap.z > -0.5 && vAtap.z < 1.4) discard; // kulit bodi yang melintang di dalam kabin' : ''}`);
    };
    mat.customProgramCacheKey = () => kunci;
    return mat;
  };

  const L = 5.26, W = 1.98, T = 1.48, p = L / 2, k = new Rakit();
  const { bodi, ruang, z, melingkar } = bodiMobil(k, {
    L, W, T, roda: [-1.68, 1.56], R: 0.365, mutu: 'resmi', jari: 10, tebalRoda: 0.25, atapKaca: true, pilarB: [-0.2, 0.363],
    atas: [[-p, 0.815], [-2.42, 0.885], [-1.7, 0.95], [-0.98, 0.98], [0.4, 0.985], [1.4, 1.005], [2.15, 1.0], [2.45, 0.985], [p, 0.93]],
    bawah: [[-p, 0.28], [-p + 0.4, 0.22], [p - 0.4, 0.225], [p, 0.31]], busur: [0.2, 0.13], condong: [0.08, 0.05], sudut: [0.13, 0.085, 0.24],
    kabin: { dasar: 0.965, kacaD: [-1.12, -0.24], kacaB: [2.02, 1.02], wb: 0.87, wa: 0.66 },
  });
  const pipa = (titik, r, ruas = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((q) => new THREE.Vector3(...q))), ruas, r, 6, false);
  const lathe = (titik, ruas) => new THREE.LatheGeometry(titik.map((q) => new THREE.Vector2(...q)), ruas);

  // muka: grille tegak berbilah krom, lubang udara bawah, dan bibir krom yang melingkar sampai spatbor
  k.tambah('krom', bodi.tempel('depan', -0.37, 0.37, 0.3, alis(0.86, 0.86, 0.045), 0.012, 12, 3)).tambah('grille', bodi.tempel('depan', -0.343, 0.343, 0.33, alis(0.825, 0.825, 0.042), 0.02, 12, 3));
  for (let i = -7; i <= 7; i++) k.tambah('krom', bodi.tempel('depan', i * 0.0435 - 0.0065, i * 0.0435 + 0.0065, 0.332, 0.828 + 0.04 * (1 - (i / 7.5) ** 2), 0.032, 1, 3));
  k.tambah('gelap', bodi.tempel('depan', -0.62, 0.62, 0.06, 0.235, 0.006, 12, 1)).tambah('krom', bodi.tempel('depan', -0.58, 0.58, 0.135, 0.152, 0.013, 12, 1));
  melingkar('krom', 'depan', 0.012, 0.04, 0.012); melingkar('krom', 'belakang', 0.2, 0.226, 0.012);
  // garis krom di tengah kap dan patung kecil di ujungnya
  const [, yO, zO] = bodi.titik('atas', 0, z(-2.4));
  k.tambah('krom', bodi.tempel('atas', -0.01, 0.01, z(-2.34), z(-1.2), 0.006, 1, 8)).tambah('krom', lathe([[0.03, -0.01], [0.026, 0.012], [0.012, 0.03], [0.009, 0.06], [0.013, 0.07], [0.001, 0.074]], 12), 0, yO, zO)
    .tambah('krom', new THREE.TorusGeometry(0.032, 0.006, 6, 18), 0, yO + 0.103, zO).tambah('krom', new THREE.OctahedronGeometry(0.019, 0).scale(0.8, 1.3, 0.6), 0, yO + 0.103, zO);

  // buntut: lampu melintang penuh, lis krom, bibir bagasi, dan bumper bawah
  k.tambah('sarung', bodi.tempel('belakang', -0.9995, 0.9995, 0.6, alis(0.845, 0.845, 0.015), 0.006, 22, 2)).tambah('ekorBar', bodi.tempel('belakang', -0.52, 0.52, 0.752, 0.772, 0.015, 12, 1))
    .tambah('krom', bodi.tempel('belakang', -0.96, 0.96, 0.862, 0.884, 0.013, 18, 1)).tambah('cat', bodi.tempel('atas', -0.84, 0.84, 0.94, 0.988, 0.02, 12, 2)).tambah('sarung', bodi.tempel('atas', -0.87, 0.87, z(2.1), z(2.108), 0.004, 8, 1));
  melingkar('gelap', 'belakang', 0, 0.19, 0.007, { sampai: 2.45 });
  for (const x of [-0.3, -0.1, 0.1, 0.3]) k.tambah('sarung', bodi.tempel('belakang', x - 0.012, x + 0.012, 0.01, 0.175, 0.026, 1, 1));

  const zKn = bodi.titik('belakang', 0.55, 0.1)[2];
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    // lampu depan: tiga lensa kristal, garis terang di atas dan di bawahnya, sein di sudut
    k.tambah('sarung', bodi.tempel('depan', a * 0.42, a * 0.99, alis(0.585, 0.56, -0.01), alis(0.83, 0.865, 0.018), 0.007, 10, 2))
      .tambah('drl', bodi.tempel('depan', a * 0.435, a * 0.98, alis(0.79, 0.82, 0.016), alis(0.812, 0.848, 0.018), 0.016, 10, 1)).tambah('drl', bodi.tempel('depan', a * 0.435, a * 0.88, alis(0.602, 0.585, -0.006), alis(0.616, 0.599, -0.006), 0.016, 8, 1))
      .tambah('sein', bodi.tempel('depan', a * 0.905, a * 0.97, 0.61, 0.77, 0.015, 3, 1));
    for (const [x0, x1] of [[0.47, 0.58], [0.615, 0.725], [0.76, 0.87]]) k.tambah('krom', bodi.tempel('depan', a * (x0 - 0.01), a * (x1 + 0.01), 0.638, 0.77, 0.012, 3, 1)).tambah('depan', bodi.tempel('depan', a * x0, a * x1, 0.65, 0.758, 0.018, 3, 1));
    k.tambah('gelap', bodi.tempel('depan', a * 0.7, a * 0.94, 0.07, (t) => 0.235 - 0.04 * t, 0.006, 4, 1)).tambah('krom', bodi.tempel('depan', a * 0.73, a * 0.9, 0.095, 0.185, 0.011, 3, 1)).tambah('drl', bodi.tempel('depan', a * 0.745, a * 0.885, 0.112, 0.168, 0.018, 3, 1));

    // lampu belakang menyambung ke samping, dengan pemantul di bumper
    k.tambah('ekor', bodi.tempel('belakang', a * 0.53, a * 0.9995, 0.735, alis(0.79, 0.825, 0.008), 0.015, 9, 1)).tambah('ekor', bodi.tempel('belakang', a * 0.74, a * 0.9995, 0.625, 0.7, 0.015, 5, 1))
      .tambah('drl', bodi.tempel('belakang', a * 0.545, a * 0.62, 0.64, 0.7, 0.015, 2, 1)).tambah('sein', bodi.tempel('belakang', a * 0.635, a * 0.725, 0.634, 0.7, 0.015, 2, 1)).tambah('ekor', bodi.tempel('belakang', a * 0.7, a * 0.88, 0.245, 0.272, 0.013, 3, 1))
      .tambah('sarung', bodi.tempel(s, 0.845, 0.9995, alis(0.74, 0.6, 0), alis(0.86, 0.845, 0), 0.006, 7, 1)).tambah('ekor', bodi.tempel(s, 0.858, 0.9995, alis(0.765, 0.735, 0), alis(0.842, 0.825, 0), 0.014, 7, 1));
    for (const x of [0.52, 0.65]) knalpot(k, a * x, 0.315, zKn, 0.042, 14);

    // garis pintu, lis krom bawah, gagang, dan bingkai krom jendela
    celahPintu(s, a);
    k.tambah('gelap', bodi.tempel(s, z(-1.22), z(1.11), 0, 0.06, 0.011, 12, 1)).tambah('krom', bodi.tempel(s, z(-1.22), z(1.11), 0.066, 0.1, 0.013, 12, 1)).tambah('krom', bodi.tempel(s, z(-1.12), z(1.95), 0.948, 0.97, 0.008, 14, 1));
    for (const m of [-0.03, 0.8]) gagang(s, a, m); // di ujung belakang tiap pintu, jauh dari engselnya
    // bingkai krom di atas kaca samping, menyambung dengan lis di bawahnya
    k.tambah('krom', ruang.tempel(s, -0.875, 0.875, 0.868, 0.892, 0.006, 16, 1));
    k.tambah('sarung', bodi.tempel('atas', a * 0.8, a * 0.806, -0.93, z(-1.14), 0.007, 1, 8));
    spion(k, a, { x: W / 2 + 0.055, y: 1.05, z: -0.76, xBodi: W / 2 - 0.09, ukuran: [0.12, 0.076, 0.09], halus: true, sein: true });
    k.tambah('krom', bodi.tempel(s, z(-0.86), z(-0.66), 0.99, 1, 0.01, 1, 1));

    // tiang bendera; benderanya sendiri dibuat di bawah
    k.tambah('krom', lathe([[0.03, -0.02], [0.026, 0.03], [0.012, 0.055], [0.0085, 0.6], [0.0085, 0.69]], 8), a * 0.84, 0.82, -2.06).tambah('emas', new THREE.SphereGeometry(0.022, 10, 7).scale(1, 1.25, 1), a * 0.84, 1.525, -2.06);
  }
  for (const a of [-0.76, -0.02]) k.tambah('sarung', ruang.tempel('depan', a, a + 0.66, (t) => 0.075 + 0.07 * t, (t) => 0.095 + 0.07 * t, 0.012, 4, 1));

  sirip(k, 'cat', T - 0.03, 0.9);
  const zP = bodi.titik('belakang', 0, 0.5)[2];
  k.kotak('sarung', 1.02, 0.38, 0.032, 0, 0.555, zP + 0.012).kotak('krom', 0.97, 0.345, 0.04, 0, 0.555, zP + 0.02).kotak('drl', 0.5, 0.014, 0.02, 0, 0.733, zP + 0.032);
  k.tambah('gelap', bingkaiAtap(0.034, 0.022, 0.01)).tambah('krom', bingkaiAtap(0.012, 0.032));

  const { kulitPintu, lebarDi } = ambilPintu(); isiKabin(lebarDi);

  // Celah di sekeliling dua pintu: alur gelap diapit bibir tipis yang menangkap cahaya, jadi pintunya terbaca sebagai panel sendiri
  function celahPintu(s) {
    const vDi = (zz, y) => { let p0 = 0, p1 = 1; for (let i = 0; i < 14; i++) { const m = (p0 + p1) / 2; if (bodi.titik(s, z(zz), m)[1] > y) p1 = m; else p0 = m; } return p0; };
    const tegak = (zz, w0, w1, bahan, lepas) => { for (const [v0, v1, n, naik] of [[vDi(zz, PINTU.y0), 0.7, 2, zz === PINTU.z1 ? 0.009 : 0], [0.7, 0.955, 7, 0]]) k.tambah(bahan, bodi.tempel(s, z(zz + w0), z(zz + w1), v0, v1, lepas + naik, 1, n)); }; // bagian atasnya melengkung, jadi ruasnya lebih rapat
    for (const m of [-1.0, PINTU.z0, PINTU.z1]) { tegak(m, -0.0045, 0.0045, 'sarung', 0.0065); tegak(m, -0.0085, -0.0045, 'bibir', 0.007); tegak(m, 0.0045, 0.0085, 'bibir', 0.007); }
    for (const [q0, q1] of [[-1.0, PINTU.z0], [PINTU.z0, PINTU.z1]]) for (const [y0, y1, bahan, lepas] of [[-0.0045, 0.0045, 'sarung', 0.0065], [0.0045, 0.0085, 'bibir', 0.007]]) k.tambah(bahan, bodi.tempel(s, z(q0), z(q1), (t) => vDi(q0 + (q1 - q0) * t, PINTU.y0 + y0), (t) => vDi(q0 + (q1 - q0) * t, PINTU.y0 + y1), lepas, 5, 1));
  }
  // Gagang pintu: cekungan untuk jari, batang krom melengkung yang kedua ujungnya masuk ke bodi, dan lubang kunci
  function gagang(s, a, m) {
    const V = 0.815, di = (dz, lepas, v = V) => { const [x, y, zz] = bodi.titik(s, z(m + dz), v); return [x + a * lepas, y, zz]; };
    k.tambah('sarung', bodi.tempel(s, z(m - 0.082), z(m + 0.082), (t) => V - 0.04 * Math.sin(PI * (0.12 + 0.76 * t)), (t) => V + 0.03 * Math.sin(PI * (0.12 + 0.76 * t)), 0.003, 8, 1));
    k.tambah('krom', pipa([di(-0.118, -0.004), di(-0.1, 0.019), di(-0.055, 0.033), di(0.055, 0.033), di(0.1, 0.019), di(0.118, -0.004)], 0.0115, 10));
    for (const q of [-0.108, 0.108]) k.tambah('krom', new THREE.SphereGeometry(0.0165, 7, 4).scale(0.55, 1, 1.25), ...di(q, 0.004));
    if (m < 0) k.tambah('krom', new THREE.CylinderGeometry(0.0105, 0.0105, 0.008, 10).rotateZ(PI / 2), ...di(0.145, 0.003));
  }

  // Daun pintu diambil dari kulit bodi yang sudah jadi: cat, kaca, lis, dan gagangnya ikut, jadi saat tertutup tidak ada bedanya
  function ambilPintu() {
    const { y0, yb, y1, z0, z1, atas0, atas1 } = PINTU, hasil = new Rakit();
    const bawah = [[1, 0, 0, -0.8], [0, 1, 0, -y0], [0, -1, 0, yb], [0, 0, 1, -z0], [0, 0, -1, z1]], atas = [[1, 0, 0, -0.55], [0, 1, 0, -yb], [0, -1, 0, y1], [0, -atas0[1], 1, atas0[1] * yb - atas0[0]], [0, atas1[1], -1, atas1[0] - atas1[1] * yb]];
    for (const [bahan, daftar] of k.m) for (const geo of daftar) for (const [i, bidangnya] of [bawah, atas].entries()) {
      const q = potong(geo, bidangnya); if (!q) continue;
      hasil.tambah(bahan, q); if (bahan === 'cat') hasil.tambah(i ? 'sarung' : 'kulit', sisiDalam(q, 0.055)); if (bahan === 'kaca') hasil.tambah('kaca', sisiDalam(q, 0.03));
    }
    // lebar luar bodi (x) di titik (z, y): bagi dua sampai tingginya cocok
    const cari = (kulit, y, a) => { let p0 = 0, p1 = 1; for (let i = 0; i < 16; i++) { const m = (p0 + p1) / 2; if (kulit.titik('kanan', a(m), m)[1] > y) p1 = m; else p0 = m; } return kulit.titik('kanan', a(p0), p0)[0]; };
    const lebar = (zz, y) => (y < 0.975 ? cari(bodi, y, () => z(zz)) : cari(ruang, y, (Y) => { const e = Y ** 0.92, a = -1.12 + 0.88 * e, b = 2.02 - e; return Math.max(-0.9, Math.min(0.9, (2 * (zz - a)) / (b - a) - 1)); }));
    return { kulitPintu: hasil, lebarDi: lebar };
  }

  // Garis keliling pintu, dipakai untuk kusen di bodi dan tepi daun pintunya
  function kusen(rakit, bahan, lebarDi, masuk, geser, arah) {
    const { y0, yb, y1, z0, z1, atas0, atas1 } = PINTU, garis = [], sisi = (a, b, n) => { for (let i = 0; i < n; i++) garis.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };
    const A = (q, y) => q[0] + q[1] * (y - yb);
    sisi([z0, y0], [z1, y0], 2); sisi([z1, y0], [z1, 0.96], 4); sisi([z1, 0.96], [A(atas1, yb + 0.03), yb + 0.03], 1); sisi([A(atas1, yb + 0.03), yb + 0.03], [A(atas1, y1), y1], 4); sisi([A(atas1, y1), y1], [A(atas0, y1), y1], 2); sisi([A(atas0, y1), y1], [A(atas0, yb + 0.03), yb + 0.03], 4); sisi([A(atas0, yb + 0.03), yb + 0.03], [z0, 0.96], 1); sisi([z0, 0.96], [z0, y0], 4);
    const tz = 0.55, ty = 0.85, P = [], I = []; garis.forEach(([q, y]) => { const x = lebarDi(q, y), j = Math.hypot(q - tz, y - ty), zz = q + ((q - tz) / j) * geser, yy = y + ((y - ty) / j) * geser; P.push(x - 0.004, yy, zz, x - masuk, yy, zz); });
    const m = garis.length; for (let i = 0; i < m; i++) { const a = i * 2, b = ((i + 1) % m) * 2; I.push(...(arah > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); const u = q.toNonIndexed(); u.computeVertexNormals(); rakit.tambah(bahan, u);
  }

  // Isi kabin yang kelihatan saat pintunya terbuka: lantai, jok belakang, jok depan, dan sisi pintu seberang
  function isiKabin(lebarDi) {
    kusen(k, 'sarung', lebarDi, 0.11, 0.003, 1);
    const papan = (bahan, a, b, c, d) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); q.computeVertexNormals(); k.tambah(bahan, q); };
    const [za, zb] = [-0.86, 1.3], jok = (r, w, t, p) => selubung([[t / 2, w * 0.92, p * 0.78, p * 0.78], [t * 0.3, w, p, p], [-t * 0.3, w, p, p], [-t / 2, w * 0.94, p * 0.86, p * 0.86]], 10, { tumpul: r, atas: true, bawah: true });
    papan('karpet', [-0.84, 0.43, 1.1], [0.84, 0.43, 1.1], [0.84, 0.43, za], [-0.84, 0.43, za]); // lantai
    papan('kulit', [-0.82, 0.43, 1.1], [-0.82, 0.43, -0.5], [-0.78, 0.95, -0.5], [-0.78, 0.95, zb]); papan('kaca', [-0.78, 0.95, zb], [-0.78, 0.95, -0.5], [-0.55, 1.385, -0.12], [-0.55, 1.385, 0.78]); // pintu seberang dan kacanya
    papan('plafonK', [-0.56, 1.39, -0.12], [0.6, 1.39, -0.12], [0.6, 1.39, 0.78], [-0.56, 1.39, 0.78]); papan('karpet', [-0.82, 0.43, za], [0.82, 0.43, za], [0.7, 0.92, za], [-0.7, 0.92, za]); papan('karpet', [-0.7, 0.92, za], [0.7, 0.92, za], [0.56, 1.39, -0.12], [-0.56, 1.39, -0.12]); // langit-langit dan sekat depan
    papan('kulit', [0.8, 0.43, 1.1], [-0.8, 0.43, 1.1], [-0.76, 0.95, zb], [0.76, 0.95, zb]); papan('karpet', [0.76, 0.95, zb], [-0.76, 0.95, zb], [-0.56, 1.39, 0.78], [0.56, 1.39, 0.78]); // sandaran sampai kaca belakang
    k.kotak('krom', 0.08, 0.008, 0.72, Math.min(lebarDi(0.2, PINTU.y0), lebarDi(0.92, PINTU.y0)) - 0.052, PINTU.y0 + 0.006, 0.565); // ambang pintu, tidak boleh menembus bodi saat pintunya tertutup
    for (const a of [-1, 1]) k.tambah('jokK', jok(0.6, 0.35, 0.2, 0.27), a * 0.38, 0.58, 0.86).tambah('jokK', jok(0.6, 0.33, 0.5, 0.08), a * 0.36, 0.86, 1.1, 0.16).tambah('jokK', jok(0.6, 0.31, 0.62, 0.08), a * 0.38, 0.78, -0.1, 0.12).tambah('jokK', jok(0.7, 0.13, 0.15, 0.05), a * 0.38, 1.16, -0.06, 0.12);
    k.kotak('kulit', 0.12, 0.12, 0.42, 0, 0.72, 0.84);
  }

  // cat hitam dan kaca atap berlapis bening; keduanya ikut berlubang saat atap dibuka, dan bisa lecet/ternoda bila menerobos lampu merah
  const KULIT = { kulit: std('#6b4632', 0.7), jokK: std('#8a5d42', 0.62), karpet: std('#1d1a20', 0.95), plafonK: std('#d8cab4', 0.9), bibir: std('#566076', 0.42, 0.55) }, ENGSEL = { x: 0.965, z: PINTU.z0 };
  const GLSL_NODA = `
    float nodaBercak(vec2 p, vec2 c, float r, float seed) {
      vec2 d = p - c; float a = atan(d.y, d.x);
      float tepi = r * (1.0 + 0.22 * sin(a * 5.0 + seed) + 0.14 * cos(a * 8.0 - seed * 1.7));
      return 1.0 - smoothstep(tepi * 0.72, tepi, length(d));
    }
    float garisLecet(vec2 p, vec2 a, vec2 b, float w) {
      vec2 pa = p - a, ba = b - a;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
      float dist = length(pa - ba * h) + 0.0025 * sin(h * 26.0 + a.x * 19.0);
      return 1.0 - smoothstep(w * 0.45, w, dist);
    }
  `;
  // Lekuk di sisi bodi: garis tegas setinggi gagang, lalu cekung ke bawah. Dihitung di shader, jadi tidak menambah segitiga. Pantulan langit dan
  // tanahnya ikut dihitung di situ, supaya cat hitamnya tetap berbentuk di malam hari dan di preset Rendah.
  const catK1 = () => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#090d1a', roughness: 0.15, metalness: 0.52, clearcoat: 1.0, clearcoatRoughness: 0.045, ior: 1.52, dithering: true });
    m.onBeforeCompile = (q) => {
      q.uniforms.uLecet = uLecet; q.uniforms.uNoda = uNoda;
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLekuk;\nvarying vec3 vPosisiK1;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLekuk = vec2(position.y, abs(normal.x));\nvPosisiK1 = position;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vLekuk;\nvarying vec3 vPosisiK1; uniform float uLecet; uniform vec4 uNoda;\n${GLSL_NODA}`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          float sisiK = smoothstep(0.6, 0.9, vLekuk.y); { float y = vLekuk.x, w = max(fwidth(y), 0.002);
            float miring = mix(-0.16 * smoothstep(0.50, 0.77, y), 0.27 * (1.0 - smoothstep(0.77, 0.97, y)), smoothstep(0.77 - w, 0.77 + w, y)) + 0.36 * (1.0 - smoothstep(0.33, 0.50, y));
            normal = normalize(normal + (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * miring * sisiK); nonPerturbedNormal = normal; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float kLecet = 0.0, kNoda = 0.0; vec3 wNoda = vec3(0.0);
          if (uLecet > 0.1 && vPosisiK1.y > 0.36) {
            // goresan lecet di kap mesin & sisi bodi
            if (vPosisiK1.z < -1.05 && vPosisiK1.y > 0.76) {
              kLecet = max(kLecet, garisLecet(vPosisiK1.xz, vec2(-0.46, -2.08), vec2(0.18, -1.38), 0.015));
              kLecet = max(kLecet, garisLecet(vPosisiK1.xz, vec2(-0.34, -2.14), vec2(0.28, -1.52), 0.012));
              kLecet = max(kLecet, garisLecet(vPosisiK1.xz, vec2(0.25, -1.96), vec2(0.64, -1.36), 0.014));
            }
            if (abs(vPosisiK1.x) > 0.80 && vPosisiK1.y < 0.98) {
              kLecet = max(kLecet, garisLecet(vPosisiK1.zy, vec2(-0.85, 0.74), vec2(0.55, 0.61), 0.016));
              kLecet = max(kLecet, garisLecet(vPosisiK1.zy, vec2(-0.62, 0.67), vec2(0.75, 0.56), 0.012));
            }
            if (uLecet > 1.1) {
              kLecet = max(kLecet, garisLecet(vPosisiK1.xz, vec2(-0.68, -1.85), vec2(0.58, -1.24), 0.017));
              kLecet = max(kLecet, garisLecet(vPosisiK1.zy, vec2(-0.15, 0.82), vec2(1.25, 0.69), 0.016));
            }
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.68, 0.72, 0.78), kLecet * 0.92);
          }
          if (uNoda.w > 0.1 && vPosisiK1.y > 0.36) {
            if (uNoda.x > 0.1) { // noda telur
              float p1 = nodaBercak(vPosisiK1.xz, vec2(0.28, -1.62), 0.24, 1.3) * step(-2.2, vPosisiK1.z) * step(vPosisiK1.z, -1.1) * step(0.8, vPosisiK1.y);
              float k1 = nodaBercak(vPosisiK1.xz, vec2(0.27, -1.61), 0.085, 2.1) * step(0.8, vPosisiK1.y);
              float p2 = nodaBercak(vPosisiK1.zy, vec2(0.32, 0.72), 0.19, 3.7) * step(0.82, abs(vPosisiK1.x)) * step(vPosisiK1.y, 0.96);
              float b = max(p1, p2);
              if (b > kNoda) { kNoda = b; wNoda = mix(vec3(0.95, 0.92, 0.80), vec3(0.96, 0.68, 0.12), k1); }
            }
            if (uNoda.y > 0.1) { // noda tomat
              float t1 = nodaBercak(vPosisiK1.xz, vec2(-0.34, -1.50), 0.23, 4.5) * step(-2.2, vPosisiK1.z) * step(vPosisiK1.z, -1.0) * step(0.8, vPosisiK1.y);
              float t2 = nodaBercak(vPosisiK1.zy, vec2(-0.45, 0.76), 0.18, 0.9) * step(0.82, abs(vPosisiK1.x)) * step(vPosisiK1.y, 0.96);
              float b = max(t1, t2);
              if (b > kNoda) { kNoda = b; wNoda = vec3(0.82, 0.14, 0.11); }
            }
            if (uNoda.z > 0.1 || uNoda.w > 1.1) { // noda lumpur / kotoran
              float l1 = nodaBercak(vPosisiK1.xz, vec2(0.02, -1.86), 0.22, 6.2) * step(0.8, vPosisiK1.y);
              float l2 = nodaBercak(vPosisiK1.zy, vec2(0.88, 0.62), 0.21, 2.8) * step(0.82, abs(vPosisiK1.x)) * step(vPosisiK1.y, 0.96);
              float b = max(l1, l2);
              if (b > kNoda) { kNoda = b; wNoda = vec3(0.38, 0.27, 0.16); }
            }
            diffuseColor.rgb = mix(diffuseColor.rgb, wNoda, kNoda * 0.95);
          }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.82, min(1.0, kLecet + kNoda * 0.4));`)
        .replace('#include <opaque_fragment>', `if (sisiK > 0.0) { vec3 Vk = normalize(vViewPosition), Rk = inverseTransformDirection(reflect(-Vk, normal), viewMatrix); float Fk = 0.15 + 0.6 * pow(1.0 - saturate(dot(normal, Vk)), 4.0);
            float atasK = smoothstep(-0.03, 0.06, Rk.y); outgoingLight += sisiK * Fk * (1.0 - min(1.0, kLecet + kNoda)) * (vec3(0.40, 0.47, 0.62) * atasK * (1.0 - 0.55 * smoothstep(0.1, 0.8, Rk.y)) + vec3(0.17, 0.15, 0.135) * (1.0 - atasK) * smoothstep(-1.0, -0.1, Rk.y)); }
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'k1-cat-v4'; return m;
  };
  const catFisik = pasangPotongAtap(catK1(), 'k1-atap-cat-v4', true);
  const kacaAtapFisik = pasangPotongAtap(new THREE.MeshPhysicalMaterial({
    color: '#060a16', roughness: 0.05, metalness: 0.25,
    clearcoat: 1.0, clearcoatRoughness: 0.03, ior: 1.52, reflectivity: 0.98,
  }), 'k1-atap-kaca-v4');
  const kacaMobil = std('#10182b', 0.06, 0.75);
  kacaMobil.onBeforeCompile = (q) => {
    q.uniforms.uNoda = uNoda;
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKacaP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKacaP = position;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vKacaP; uniform vec4 uNoda;\n${GLSL_NODA}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (uNoda.w > 0.1 && vKacaP.z < -0.1 && vKacaP.z > -1.15 && vKacaP.y > 0.98) {
          float kn = 0.0; vec3 wn = vec3(0.0);
          if (uNoda.x > 0.1) { float b = nodaBercak(vKacaP.xy, vec2(-0.28, 1.18), 0.17, 1.9); float k = nodaBercak(vKacaP.xy, vec2(-0.29, 1.19), 0.06, 2.5); if (b > kn) { kn = b; wn = mix(vec3(0.95, 0.92, 0.8), vec3(0.96, 0.68, 0.12), k); } }
          if (uNoda.y > 0.1) { float b = nodaBercak(vKacaP.xy, vec2(0.32, 1.15), 0.16, 4.1); if (b > kn) { kn = b; wn = vec3(0.82, 0.14, 0.11); } }
          if (uNoda.z > 0.1 || uNoda.w > 1.1) { float b = nodaBercak(vKacaP.xy, vec2(0.04, 1.24), 0.15, 5.4); if (b > kn) { kn = b; wn = vec3(0.38, 0.27, 0.16); } }
          diffuseColor.rgb = mix(diffuseColor.rgb, wn, kn * 0.92);
        }`);
  };
  kacaMobil.customProgramCacheKey = () => 'k1-kaca-noda-v4';

  const g = k.jadi({ ...B, cat: catFisik, kacaAtap: kacaAtapFisik, kaca: kacaMobil, emas: std('#f2c85b', 0.24, 0.88), ...KULIT });
  // Pastikan material polos bawaan yang ikut di sekitar atap juga dipotong bila perlu
  for (const m of g.children) {
    if (m.isMesh && m.material === alat.BAHAN.polos) {
      const polos = alat.BAHAN.polos.clone(); polos.onBeforeCompile = alat.BAHAN.polos.onBeforeCompile; // clone() tidak ikut menyalin ini
      m.material = pasangPotongAtap(polos, 'k1-atap-polos-v4');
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
  const plat = new THREE.Mesh(new THREE.PlaneGeometry(0.91, 0.3), platMat); plat.position.set(0, 0.555, zP + 0.047);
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
    kusen(kulitPintu, 'sarung', lebarDi, 0.06, -0.002, -1);
    // sandaran tangan, gagang dalam, dan pengeras suara di sisi dalam
    kulitPintu.tambah('jokK', new THREE.CapsuleGeometry(0.03, 0.42, 1, 7).rotateX(PI / 2), 0.885, 0.74, 0.56).kotak('krom', 0.012, 0.022, 0.13, 0.905, 0.88, 0.3).tambah('sarung', new THREE.CircleGeometry(0.075, 14).rotateY(-PI / 2), 0.912, 0.5, 0.36);
    for (const [bahan, daftar] of kulitPintu.m) for (const geo of daftar) q.tambah(bahan, geo, -ENGSEL.x, 0, -ENGSEL.z);
    pintu.add(q.jadi({ ...B, cat: catK1(), kaca: std('#10182b', 0.06, 0.75), ...KULIT }));
  }
  pintu.position.set(ENGSEL.x, 0, ENGSEL.z); pintu.visible = false; g.add(pintu);
  const bukaPintu = (t) => { pintu.visible = t > 0; uPintu.value = t > 0 ? 1 : 0; pintu.rotation.y = 1.18 * t; }; // t = 0 tertutup, 1 terbuka penuh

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

  const nodaMobil = (lecet = 0, jenis = []) => {
    uLecet.value = lecet;
    uNoda.value.set(jenis.includes('telur') ? 1 : 0, jenis.includes('tomat') ? 1 : 0, jenis.includes('lumpur') || jenis.includes('sandal') ? 1 : 0, jenis.length);
  };

  Object.assign(g.userData, { bendera, pintu, bukaPintu, bukaAtap, nodaMobil, dada: { z: LUBANG.z, tinggi: 1.52 } });
  return g;
}
