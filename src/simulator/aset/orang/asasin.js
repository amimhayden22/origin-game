// ASET (V4): "asasin" kocak bergaya pendekar roh di anime: kimono hitam, sabuk putih, celana lebar berlipit, sandal jerami, dan rambut jabrik.
// Tokohnya buatan sendiri, bukan salinan tokoh mana pun. Pedang di punggungnya pedang kayu mainan yang tidak pernah dicabut; senjatanya tetap telur,
// tomat, sandal, dan pistol air. Tinggi sekitar 2,6 m (sengaja dibesarkan supaya kelihatan dari jauh), menghadap -z.
// Wajib mengembalikan bagian yang sama dengan orang.js, ditambah pistol (Group di tangan kanan, tampil saat memakai pistol air).
import * as THREE from 'three';
import pistolAir from '../barang/pistol-air.js';
import orang, { bentukOrang, satukan, selubung, warnaOrang } from './orang.js';

const Y_DADA = 1.14, Y_MUKA = 1.57, PEDANG = { x: 0.015, y: 1.2, z: 0.165, miring: -0.62 };
// tubuh kimono: [tinggi, lebar, depan, belakang, z], dari leher sampai pinggang
const TORSO = [[0.272, 0.052, 0.05, 0.056, 0.008], [0.254, 0.106, 0.066, 0.078, 0.004], [0.238, 0.168, 0.082, 0.09], [0.205, 0.22, 0.1, 0.104], [0.11, 0.206, 0.118, 0.112], [-0.02, 0.18, 0.116, 0.106], [-0.15, 0.166, 0.11, 0.102], [-0.265, 0.168, 0.11, 0.106]];

// permukaan depan (arah = -1) atau belakang (1) kimono di titik (x, y), supaya kerah dan tali bisa menempel pas
function kulitKimono(x, y, arah = -1) {
  let i = 0; while (i < TORSO.length - 2 && TORSO[i + 1][0] > y) i++;
  const [a, b] = [TORSO[i], TORSO[i + 1]], t = Math.min(1, Math.max(0, (a[0] - y) / (a[0] - b[0]))), n = (k) => (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * t;
  return n(4) + arah * n(arah < 0 ? 2 : 3) * Math.sqrt(1 - Math.min(0.9, Math.abs(x) / n(1)) ** 2.3);
}
// pita sepanjang garis titik [x, y], menempel di kimono. lebar boleh berubah dari awal ke akhir
function pita(titik, lebar, tebal, arah = -1, n = 9) {
  const garis = new THREE.CatmullRomCurve3(titik.map(([x, y]) => new THREE.Vector3(x, y, 0))), P = [], I = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = garis.getPoint(t), q = garis.getTangent(t), w = (Array.isArray(lebar) ? lebar[0] + (lebar[1] - lebar[0]) * t : lebar) / 2;
    for (const [u, h] of [[-1, -0.004], [-0.82, tebal], [0.82, tebal], [1, -0.004]]) { const x = p.x - q.y * u * w, y = p.y + q.x * u * w; P.push(x, y, kulitKimono(x, y, arah) + arah * h); }
    if (i < n) for (let j = 0; j < 3; j++) { const a = i * 4 + j; I.push(...(arah > 0 ? [a, a + 4, a + 1, a + 1, a + 4, a + 5] : [a, a + 1, a + 4, a + 1, a + 5, a + 4])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// kerah kimono: melingkar di tengkuk, dan bagian depannya terbuka (masuk ke dalam leher) karena diteruskan oleh pita kerah di dada
function kerah(cincin) {
  const g = selubung(cincin, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const c = -p.getZ(i) / Math.hypot(p.getX(i), p.getZ(i)), k = 1 - 0.5 * Math.max(0, Math.min(1, (c - 0.02) / 0.25)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
// celana lebar: lipitannya makin dalam ke bawah. Dipotong di lutut (y = -0,345); ujungnya membulat dan saling masuk supaya tidak berlubang saat ditekuk
const PAHA = [[0.055, 0.05, 0.05, 0.05], [0.03, 0.085, 0.09, 0.092], [-0.15, 0.104, 0.108, 0.11], [-0.345, 0.117, 0.12, 0.125], [-0.41, 0.09, 0.093, 0.096], [-0.44, 0.04, 0.042, 0.043]];
const BETIS = [[-0.24, 0.04, 0.042, 0.043], [-0.275, 0.092, 0.095, 0.098], [-0.345, 0.118, 0.121, 0.126], [-0.4, 0.121, 0.124, 0.13], [-0.655, 0.136, 0.137, 0.148], [-0.66, 0.05, 0.05, 0.05]];
function celanaLebar(cincin, atas) {
  const g = selubung(cincin, 16, { atas, bawah: true }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - 0.13 * Math.max(0, Math.min(1, -y / 0.6)) * ((i % 16) % 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
// rambut jabrik: kerucut melengkung yang mencuat dari kulit kepala. [arah, naik, panjang, tebal], arah 0 = depan
const JABRIK = [
  [0.35, 0.78, 0.1, 0.036], [-0.3, 0.72, 0.115, 0.038], [0.95, 0.72, 0.13, 0.042], [-0.9, 0.78, 0.125, 0.042], [1.6, 0.62, 0.14, 0.044], [-1.55, 0.6, 0.145, 0.044],
  [2.2, 0.55, 0.13, 0.046], [-2.2, 0.58, 0.13, 0.046], [2.85, 0.5, 0.12, 0.046], [-2.8, 0.42, 0.125, 0.044], [0.1, 1.25, 0.13, 0.046], [1.7, 1.15, 0.145, 0.048], [-1.8, 1.2, 0.15, 0.048], [3.1, 1.02, 0.14, 0.05],
  [1.5, 0.12, 0.1, 0.036], [-1.5, 0.1, 0.1, 0.036], [2.5, 0.02, 0.12, 0.046], [-2.6, 0, 0.12, 0.046],
];
const PONI = [[-0.62, 0.058, 0.034], [-0.22, 0.078, 0.036], [0.16, 0.06, 0.034], [0.52, 0.082, 0.034], [0.95, 0.075, 0.03], [-1.02, 0.08, 0.03]];
const kerucut = (asal, arah, panjang, tebal, tekuk) => {
  const g = selubung([[1, 0.03, 0.03, 0.03, tekuk], [0.5, 0.6, 0.6, 0.6, tekuk * 0.3], [-0.1, 1, 1, 1]], 5, { atas: true }).scale(tebal * 0.92, panjang, tebal * 0.72);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah.normalize())).translate(asal.x, asal.y, asal.z);
};

const bentukAsasin = (alat) => alat.sekali('bentukAsasinV4', () => {
  const { PI } = alat, V = (x, y, z) => new THREE.Vector3(x, y, z), tubuh = (t, r, n = 6, m = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t.map((q) => V(...q))), n, r, m, false);
  const rambut = JABRIK.map(([a, naik, p, t]) => { const d = V(Math.sin(a) * Math.cos(naik), Math.sin(naik), -Math.cos(a) * Math.cos(naik)); return kerucut(d.clone().multiplyScalar(0.092).add(V(0, 0.012, 0.004)), d.clone().add(V(0, 0.28, 0.12)), p, t, 0.5); });
  const poni = PONI.map(([a, p, t]) => kerucut(V(Math.sin(a) * 0.108, 0.086, -Math.cos(a) * 0.106), V(Math.sin(a) * 0.35 + 0.12, -1, -Math.cos(a) * 0.3), p, t, -0.25));
  // dada yang terbuka di antara kerah
  const dada = new THREE.BufferGeometry(), P = [], I = []; for (const [i, y] of [0.272, 0.254, 0.238, 0.205, 0.11, 0.07].entries()) { const w = 0.002 + 0.056 * Math.min(1, (y - 0.07) / 0.17); for (const u of [-1, 0, 1]) P.push(u * w, y, kulitKimono(u * w * 0.8, y) - 0.006); if (i < 5) for (const j of [0, 1]) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
  dada.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dada.setIndex(I); dada.computeVertexNormals();
  const gambarPedang = (geo) => geo.rotateZ(PEDANG.miring).translate(PEDANG.x, PEDANG.y, PEDANG.z), ekor = (s) => tubuh([[0, 0, 0.118], [s * 0.05 + 0.02, -0.012, 0.155], [s * 0.06 + 0.06, -0.075, 0.17], [s * 0.05 + 0.1, -0.12, 0.2]], 0.015, 5, 4);
  return {
    kecil: new THREE.TetrahedronGeometry(0.001), torso: selubung(TORSO, 12, { tumpul: 0.88 }),
    kerah: kerah([[0.036, 0.062, 0.06, 0.068, 0.004], [0.008, 0.076, 0.074, 0.078, 0.004], [-0.022, 0.088, 0.078, 0.082, 0.004]]),
    kerahDalam: kerah([[0.046, 0.054, 0.052, 0.06, 0.004], [0.012, 0.064, 0.062, 0.07, 0.004]]),
    dada, kerahPutih: satukan(alat, pita([[0.05, 0.278], [0.022, 0.15], [0, 0.085]], [0.03, 0.022], 0.009, -1, 10), pita([[-0.05, 0.278], [-0.02, 0.15], [0.004, 0.085]], [0.03, 0.022], 0.01, -1, 10)),
    kerahHitam: satukan(alat, pita([[0.07, 0.272], [0.04, 0.13], [-0.012, 0], [-0.06, -0.12]], 0.042, 0.012), pita([[-0.07, 0.272], [-0.037, 0.13], [0.02, 0], [0.085, -0.17], [0.1, -0.24]], 0.042, 0.016, -1, 12)),
    // tali merah pembawa pedang, dari pundak kanan ke pinggang kiri, depan dan belakang
    tali: satukan(alat, pita([[0.13, 0.236], [0.03, 0.04], [-0.13, -0.2]], 0.024, 0.022, -1, 7), pita([[0.13, 0.236], [0.03, 0.04], [-0.13, -0.2]], 0.024, 0.012, 1, 7)),
    pinggul: selubung([[0.08, 0.165, 0.108, 0.106], [0, 0.182, 0.116, 0.118], [-0.09, 0.196, 0.122, 0.13], [-0.13, 0.15, 0.1, 0.105], [-0.14, 0.03, 0.03, 0.03]], 16, { tumpul: 0.9, bawah: true }),
    sabuk: selubung([[0.044, 0.166, 0.108, 0.104], [0.04, 0.176, 0.119, 0.115], [-0.034, 0.18, 0.122, 0.119], [-0.04, 0.17, 0.11, 0.108]], 14, { tumpul: 0.9 }),
    // simpul sabuk di depan dengan dua ujung terjuntai
    simpul: satukan(alat, new THREE.SphereGeometry(0.03, 6, 4).scale(1.15, 0.85, 0.6).translate(0, 0, -0.13), ...[-1, 1].flatMap((s) => [new THREE.SphereGeometry(0.036, 6, 4).scale(1.35, 0.62, 0.42).rotateZ(s * 0.35).translate(s * 0.05, 0.012, -0.128),
      new THREE.BoxGeometry(0.034, 0.2, 0.009).translate(0, -0.1, 0).rotateZ(s * 0.13).rotateX(0.05).translate(s * 0.012, -0.015, -0.136)])),
    paha: celanaLebar(PAHA, false), betis: celanaLebar(BETIS, true),
    // kaus kaki putih berjempol, alas jerami, dan tali sandalnya
    sepatu: selubung([[-0.62, 0.034, 0.038, 0.04, 0.004], [-0.69, 0.036, 0.046, 0.044, 0], [-0.72, 0.04, 0.078, 0.052, -0.014], [-0.745, 0.043, 0.086, 0.09, -0.05], [-0.762, 0.04, 0.084, 0.09, -0.052]], 8),
    alas: selubung([[-0.756, 0.05, 0.098, 0.104, -0.056], [-0.768, 0.053, 0.102, 0.108, -0.056], [-0.78, 0.05, 0.098, 0.104, -0.056]], 12, { atas: true, bawah: true }),
    taliSandal: satukan(alat, ...[-1, 1].map((s) => tubuh([[0, -0.733, -0.125], [s * 0.032, -0.722, -0.08], [s * 0.046, -0.752, -0.02]], 0.009, 4, 3))),
    // lengan kimono yang melebar dan menggantung ke belakang, tepi dalamnya putih, lalu lengan bawah
    lengan: selubung([[0.004, 0.016, 0.022, 0.022], [-0.008, 0.036, 0.044, 0.044], [-0.05, 0.05, 0.058, 0.058], [-0.17, 0.054, 0.06, 0.078, 0.006], [-0.29, 0.058, 0.066, 0.116, 0.008], [-0.385, 0.06, 0.074, 0.142, 0.006], [-0.39, 0.052, 0.064, 0.13, 0.006], [-0.33, 0.036, 0.04, 0.06]], 10, { atas: true }),
    tepiLengan: selubung([[-0.372, 0.0555, 0.068, 0.135, 0.006], [-0.397, 0.0555, 0.069, 0.136, 0.006], [-0.397, 0.047, 0.058, 0.124, 0.006], [-0.36, 0.045, 0.056, 0.12, 0.006]], 10),
    lenganBawah: selubung([[-0.3, 0.036, 0.038, 0.036, -0.004], [-0.39, 0.034, 0.036, 0.034, -0.016], [-0.462, 0.031, 0.034, 0.032, -0.027]], 8),
    rambut: satukan(alat, ...rambut), poni: satukan(alat, ...poni),
    ikat: selubung([[0.071, 0.111, 0.113, 0.113], [0.067, 0.118, 0.121, 0.12], [0.04, 0.121, 0.124, 0.122], [0.036, 0.114, 0.116, 0.114]], 12).translate(0, 0.012, 0), ekorIkat: satukan(alat, ekor(-1), ekor(1), new THREE.SphereGeometry(0.022, 6, 4).translate(0, 0, 0.122)),
    alis: new THREE.SphereGeometry(0.024, 6, 3).scale(1.1, 0.3, 0.42), mulut: tubuh([[-0.028, 0.002, 0.0], [0, -0.001, -0.006], [0.026, 0.003, -0.002], [0.036, 0.01, 0.004]], 0.0042, 4, 4), plester: new THREE.BoxGeometry(0.046, 0.017, 0.004),
    // pedang kayu: sarung hitam melengkung, gagang berlilit kain, pelindung bulat, dan pita merah
    sarung: gambarPedang(tubuh([[0, 0.23, 0], [0.012, 0, 0], [0.004, -0.24, 0], [-0.022, -0.46, 0]], 0.021, 6).scale(1, 1, 0.75)), ujungSarung: gambarPedang(new THREE.SphereGeometry(0.0235, 6, 4).scale(1, 1.3, 0.8).translate(-0.022, -0.46, 0)),
    pelindung: gambarPedang(new THREE.CylinderGeometry(0.043, 0.043, 0.012, 10).translate(0, 0.238, 0)), gagang: gambarPedang(new THREE.CylinderGeometry(0.017, 0.0165, 0.235, 7).translate(0, 0.36, 0)),
    lilit: gambarPedang(satukan(alat, ...[0, 1, 2, 3].map((i) => new THREE.TorusGeometry(0.0175, 0.006, 3, 6).rotateX(PI / 2 + 0.35 * (i % 2 ? 1 : -1)).translate(0, 0.28 + i * 0.048, 0)))),
    pita: gambarPedang(satukan(alat, new THREE.TorusGeometry(0.024, 0.009, 3, 7).rotateX(PI / 2).translate(0.003, 0.17, 0), new THREE.SphereGeometry(0.02, 6, 4).translate(0.02, 0.17, 0.012))),
  };
});

export default function asasin(alat) {
  const { std } = alat, warna = warnaOrang(alat), A = bentukAsasin(alat), kulit = warna.kulit[0];
  const kain = std('#1d2136', 0.86), kerahHitam = std('#343a58', 0.8), celana = std('#171a2b', 0.9), putih = std('#f1f0ea', 0.82), rambut = std('#4b3a86', 0.7), merah = std('#e23b45', 0.7);
  const jerami = std('#cfa75f', 0.95), kayu = std('#b8803f', 0.62), emas = std('#d8b256', 0.32, 0.8), sarung = std('#2a1d2c', 0.3, 0.1), plester = std('#f3d9b4', 0.8);

  const hasil = orang(alat, {
    baju: kain, celana, kulit, sepatu: putih, sol: jerami,
    // sabuk dan gesper bawaan diganti sabuk kain
    bentuk: { torso: A.torso, kerah: A.kerah, pinggul: A.pinggul, sabuk: A.kecil, gesper: A.kecil, paha: A.paha, betis: A.betis, sepatu: A.sepatu, solSepatu: A.alas, lengan: A.lengan, bahu: A.kecil, alis: A.kecil, mulut: A.mulut },
    tambahan: (b, M) => {
      const tempel = M(A.plester, plester, 0.066, Y_MUKA - 0.034, -0.089); tempel.rotation.set(0, -0.72, 0.35);
      b.add(
        M(A.kerahDalam, putih, 0, 1.4, 0), M(A.dada, kulit, 0, Y_DADA, 0), M(A.kerahPutih, putih, 0, Y_DADA, 0), M(A.kerahHitam, kerahHitam, 0, Y_DADA, 0), M(A.tali, merah, 0, Y_DADA, 0),
        M(A.sabuk, putih, 0, 0.885, 0), M(A.simpul, putih, 0, 0.885, 0),
        M(bentukOrang(alat).rambut, rambut, 0, Y_MUKA + 0.015, 0.004), M(A.rambut, rambut, 0, Y_MUKA, 0), M(A.poni, rambut, 0, Y_MUKA, 0),
        ...[-1, 1].map((a) => { const m = M(A.alis, rambut, a * 0.04, Y_MUKA + 0.034, -0.102); m.rotation.set(0, -a * 0.35, a * 0.3); return m; }), // alis galak
        M(A.ikat, merah, 0, Y_MUKA, 0), M(A.ekorIkat, merah, 0, Y_MUKA + 0.05, 0), tempel,
        ...[[A.sarung, sarung], [A.ujungSarung, emas], [A.pelindung, emas], [A.gagang, kayu], [A.lilit, putih], [A.pita, merah]].map(([q, bahan]) => M(q, bahan, 0, 0, 0)),
      );
    },
    tambahanLengan: () => [[A.tepiLengan, putih], [A.lenganBawah, kulit]],
    tambahanKaki: () => [[A.taliSandal, merah]],
  });

  hasil.g.scale.setScalar(1.5);
  hasil.pistol = pistolAir(alat); hasil.tangan[1].add(hasil.pistol);
  return hasil;
}
