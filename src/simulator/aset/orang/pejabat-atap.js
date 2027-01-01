// ASET (V4): pejabat di atap K 1, badan dan jasnya sama dengan pejabat.js, lengkap sampai sepatu.
// Titik nol di pinggang, menghadap -z, tinggi dari pinggang ke ujung peci sekitar 1,1 m.
// Wajib dikembalikan:
//   g        Group utama
//   badan    Group, titik putar di pinggang
//   kepala   Group di dalam badan, titik putar di leher
//   lengan   [kiri, kanan], masing-masing { bahu, siku, telapak }: Group bersarang, titik putar di sendinya, menggantung ke bawah (-y)
//   belepotan(jenis, sisi, t)   bekas timpukan. jenis = 'telur', 'tomat', 'sandal', 'air', atau '' untuk bersih; sisi = arah datangnya (-1 atau 1);
//                               t = detik sejak kena, supaya cairannya meleleh dan sandalnya terpental. Tanpa t = bekas yang sudah diam.
//   terkena(jenis, sisi, t, tenang)     menambahkan gerak kaget di atas gerak yang sedang dipakai: tersentak, melindungi muka, lalu mengusap
import * as THREE from 'three';
import { WARNA_BARANG } from '../barang/warna.js';
import sandal from '../barang/sandal.js';
import { bentukOrang, satukan, selubung, tambahWajah, warnaOrang } from './orang.js';
import { bentukPejabat, isiJas, warnaPejabat } from './pejabat.js';

const PI2 = Math.PI * 2, KECIL = 0.93, BAHU = 0.432; // ukuran badan pejabat.js dan tinggi pundaknya kalau dipasang di sini
const Y_KEPALA = 0.05, BESAR = 1.06;

// Cairan yang menutup benda dari atas lalu meleleh di sisinya. jari = lebar tutupnya, tetesan = [arah, lebar, panjang] tiap lelehan; ujungnya membulat
function lelehan(jari, tetesan, tebal, lonjong = 1, n = 40) {
  const leleh = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return tetesan.reduce((dalam, [b, w, d]) => { const x = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) / w; return x < 1 ? Math.max(dalam, d * Math.sqrt(1 - x ** 3)) : dalam; }, 0.022 + 0.006 * Math.sin(a * 3 + 1)); }), titik = [0, tebal, 0], sisi = [];
  const baris = (r, y) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, [rr, yy] = [r(leleh[i]), y(leleh[i])]; titik.push(Math.sin(a) * rr, yy, -Math.cos(a) * rr * lonjong); } };
  baris(() => jari * 0.62, () => tebal * 0.86); baris(() => jari * 0.98, () => tebal * 0.25); baris(() => jari * 1.13, () => -tebal * 0.8);
  baris((d) => jari * (1.15 + d * 0.5), (d) => -d * 0.72); baris((d) => jari * (1.17 + d * 0.5), (d) => -d); baris(() => jari * 0.98, (d) => -d - 0.012);
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n; sisi.push(0, 1 + k, 1 + i);
    for (let j = 0; j < 5; j++) { const a = 1 + j * n + i, b = 1 + j * n + k; sisi.push(a, b, a + n, b, b + n, a + n); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setIndex(sisi); g.computeVertexNormals();
  return g;
}

// Bercak pipih yang mengikuti permukaan, dengan lelehan ke bawah. Tiap titiknya ditembakkan ke kulit benda, jadi tidak ada yang tenggelam.
// daftar = [arah (0 = depan, positif = ke kanan), tinggi, jari-jari, panjang lelehan]
function ciprat(kulit, daftar) {
  const titik = [], sisi = [], N = 16, sinar = new THREE.Raycaster(), asal = new THREE.Vector3(), arah = new THREE.Vector3();
  const jarak = (a, y) => { sinar.set(asal.set(Math.sin(a), y, -Math.cos(a)), arah.set(-Math.sin(a), 0, Math.cos(a))); const kena = sinar.intersectObject(kulit, false)[0]; return kena ? 1 - kena.distance : 0.06; };
  const taruh = (a, y, tebal) => { const r = jarak(a, y) + tebal; titik.push(Math.sin(a) * r, y, -Math.cos(a) * r); };
  for (const [a0, y0, r, leleh] of daftar) {
    const l = jarak(a0, y0), k = titik.length / 3; taruh(a0, y0, 0.008);
    for (const [f, tebal] of [[0.7, 0.007], [1, -0.002]]) for (let i = 0; i < N; i++) {
      const a = (i / N) * PI2, bawah = Math.max(0, -Math.cos(a)) ** 3, jari = r * f * (1 + 0.16 * Math.sin(a * 3 + a0 * 9) + 0.08 * Math.sin(a * 5 + y0 * 40)); taruh(a0 + (Math.sin(a) * jari * (1 - 0.35 * bawah)) / l, y0 + Math.cos(a) * jari - bawah * leleh * f, tebal);
    }
    for (let i = 0; i < N; i++) { const n = (i + 1) % N, a = k + 1 + i, b = k + 1 + n; sisi.push(k, a, b, a, a + N, b, b, a + N, b + N); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setIndex(sisi); g.computeVertexNormals(); return g;
}

const bentukAtap = (alat) => alat.sekali('bentukPejabatAtapV4', () => ({
  // ujung lengan di siku dibuat bulat, supaya tidak ada celah saat sikunya ditekuk
  lenganAtas: selubung([[0.05, 0.012, 0.014, 0.014], [0.036, 0.034, 0.036, 0.036], [0.008, 0.05, 0.053, 0.053], [-0.05, 0.054, 0.057, 0.056], [-0.13, 0.05, 0.053, 0.052], [-0.21, 0.046, 0.048, 0.048], [-0.265, 0.046, 0.047, 0.049], [-0.29, 0.039, 0.04, 0.042], [-0.308, 0.02, 0.021, 0.022]], 12, { atas: true, bawah: true }),
  lenganBawah: selubung([[0.043, 0.02, 0.02, 0.021], [0.025, 0.038, 0.039, 0.041], [0, 0.046, 0.047, 0.049], [-0.05, 0.047, 0.05, 0.047], [-0.13, 0.042, 0.044, 0.042], [-0.2, 0.041, 0.042, 0.041], [-0.205, 0.034, 0.035, 0.034]], 12, { atas: true, bawah: true }),
  manset: selubung([[-0.196, 0.036, 0.037, 0.036], [-0.224, 0.037, 0.038, 0.037], [-0.226, 0.028, 0.028, 0.028]], 12, { bawah: true }),
  // telapak terbuka untuk melambai; ibu jarinya di sisi badan
  telapak: selubung([[0.02, 0.021, 0.018, 0.018], [-0.012, 0.024, 0.018, 0.018], [-0.036, 0.036, 0.02, 0.02], [-0.07, 0.042, 0.02, 0.019], [-0.092, 0.041, 0.016, 0.016], [-0.104, 0.034, 0.009, 0.009]], 10, { bawah: true }),
  jari: satukan(alat, ...[[-1.5, 0.036], [-0.5, 0.048], [0.5, 0.05], [1.5, 0.042]].map(([k, p]) => new THREE.CapsuleGeometry(0.0108, p, 2, 7).translate(0, -p / 2, 0).rotateZ(k * 0.1).translate(k * 0.0208, -0.094 + Math.abs(k) * 0.004, 0))),
  jempol: (a) => new THREE.CapsuleGeometry(0.0125, 0.04, 2, 7).translate(0, -0.024, 0).rotateZ(-a * 0.75).translate(-a * 0.034, -0.034, -0.004),
  nodaPeci: lelehan(0.109, [[0.35, 0.3, 0.085], [1.2, 0.24, 0.1], [1.75, 0.2, 0.06], [2.5, 0.28, 0.1], [3.2, 0.22, 0.07], [3.9, 0.26, 0.11], [4.7, 0.2, 0.055], [5.4, 0.3, 0.095]], 0.018, 1.12),
  nodaBahu: lelehan(0.062, [[0.2, 0.4, 0.12], [1.5, 0.35, 0.07], [2.9, 0.42, 0.13], [3.8, 0.3, 0.07], [5, 0.35, 0.06]], 0.018, 1.05, 26),
  // pecahan kulit telur (potongan bola tipis) dan daging tomat beserta bijinya, menempel di peci dan pundak
  cangkang: satukan(alat, ...[[0.05, 0.02, -0.05, 0.4, 0.9], [-0.04, 0.026, 0.03, -0.5, 2.4], [0.02, 0.03, 0.06, 0.9, 4], [-0.07, 0.008, -0.03, 1.2, 5.2]].map(([x, y, z, rx, ry]) => new THREE.SphereGeometry(0.042, 6, 3, 0, PI2 * 0.42, 0.2, 1.05).rotateX(rx).rotateY(ry).translate(x, y - 0.02, z))),
  daging: satukan(alat, ...[[0.03, 0.02, -0.04, 0.03], [-0.045, 0.018, 0.02, 0.024], [0.02, 0.022, 0.05, 0.02], [0.075, 0.0, 0.015, 0.018], [-0.02, 0.024, -0.075, 0.016]].map(([x, y, z, r]) => new THREE.DodecahedronGeometry(r, 0).scale(1.3, 0.6, 1).rotateY(x * 40).translate(x, y, z))),
  biji: satukan(alat, ...Array.from({ length: 10 }, (_, i) => new THREE.OctahedronGeometry(0.0085, 0).scale(1, 0.6, 1.5).rotateY(i).translate(Math.sin(i * 2.4) * (0.03 + i * 0.007), 0.03 - i * 0.0012, Math.cos(i * 2.4) * (0.03 + i * 0.007)))),
  tetes: satukan(alat, ...[[0.1, 0.1, -0.09], [-0.09, 0.08, -0.1], [0.12, 0.02, 0.05], [-0.12, 0.05, 0.03], [0.02, -0.11, -0.1], [-0.05, 0.0, 0.12], [0.06, -0.05, 0.12], [0.2, -0.14, 0.02], [-0.2, -0.16, -0.02]].map(([x, y, z], i) => new THREE.SphereGeometry(0.011 + (i % 3) * 0.003, 5, 4).scale(0.8, 1.5, 0.8).translate(x, y, z))),
  // kelopak mata yang terpejam rapat dan mulut menganga
  kelopak: satukan(alat, ...[-1, 1].map((a) => new THREE.SphereGeometry(0.0195, 8, 5).scale(1.08, 0.86, 0.72).translate(a * 0.039, 0.01, -0.0975))),
  garisMata: satukan(alat, ...[-1, 1].map((a) => new THREE.TorusGeometry(0.017, 0.0032, 4, 6, Math.PI * 0.8).rotateZ(Math.PI * 1.1).translate(a * 0.039, 0.013, -0.111))),
  nganga: new THREE.SphereGeometry(0.02, 9, 6).scale(1.1, 1.25, 0.5).translate(0, -0.066, -0.098),
}));

export default function pejabatAtap(alat) {
  const { padatkan, std } = alat, G = { ...bentukOrang(alat), ...bentukPejabat(alat).dasar }, P = bentukPejabat(alat), A = bentukAtap(alat);
  const W = warnaPejabat(alat), muka = warnaOrang(alat), kulit = muka.kulit[0];
  const M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const kumpul = (skala, y, ...bentuk) => { const q = new THREE.Group(); q.scale.setScalar(skala); q.position.y = y; if (bentuk.length) q.add(...bentuk); return q; };
  const sendi = (induk, x, y, z, ...bentuk) => { const q = new THREE.Group(), isi = new THREE.Group(); q.position.set(x, y, z); isi.add(...bentuk); padatkan(isi); q.add(isi); induk.add(q); return q; };
  const yBadan = BAHU - 1.36 * KECIL;

  const g = new THREE.Group();
  // pinggul dan kaki tidak ikut berputar
  sendi(g, 0, 0, 0,
    kumpul(KECIL, yBadan, M(G.pinggul, W.jas, 0, 0.82, 0)),
    kumpul(0.92, -0.049, ...[-1, 1].flatMap((a) => [M(G.kaki, W.jas, a * 0.095), M(G.sepatu, W.sepatu, a * 0.095), M(G.solSepatu, W.sepatu, a * 0.095)])));

  // tubuh atas berputar di pinggang
  const badan = sendi(g, 0, 0, 0, kumpul(KECIL, yBadan,
    M(G.torso, W.jas, 0, 1.14, 0), M(G.kerah, W.jas, 0, 1.40, 0), M(G.leher, kulit, 0, 1.45, 0),
    ...[-1, 1].map((a) => M(G.bahu, W.jas, a * 0.185, 1.35, 0)), ...isiJas(P, W).map((bagian) => M(...bagian))));

  const isiKepala = kumpul(BESAR, Y_KEPALA, M(G.kepala, kulit), M(G.rambut, W.rambut, 0, 0.015, 0.004), M(G.poni, W.rambut, 0, 0.08, -0.088));
  tambahWajah(isiKepala, M, 0, kulit, muka, G);
  const kepala = sendi(badan, 0, 0.6, 0, isiKepala);

  const lengan = [-1, 1].map((a) => {
    const bahu = sendi(badan, a * 0.2, 0.405, 0, M(A.lenganAtas, W.jas));
    const siku = sendi(bahu, 0, -0.265, 0, M(A.lenganBawah, W.jas), M(A.manset, W.putih), M(P.kancingManset, W.emas, a * 0.037, -0.212, 0.004));
    const telapak = sendi(siku, 0, -0.235, 0, M(A.telapak, kulit), M(A.jari, kulit), M(A.jempol(a), kulit));
    telapak.scale.setScalar(1.25);
    return { bahu, siku, telapak };
  });
  g.scale.setScalar(1.25);

  // Bahan badan yang bisa basah: makin basah makin gelap dan mengilap
  const uBasah = { value: 0 }, basah = alat.BAHAN.polos.clone(), asli = alat.BAHAN.polos.onBeforeCompile;
  basah.onBeforeCompile = (q, r) => {
    asli(q, r); q.uniforms.uBasah = uBasah;
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBasah;').replace('float roughnessFactor = vKL.x;', 'float roughnessFactor = mix(vKL.x, 0.16, uBasah);').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= 1.0 - 0.36 * uBasah;');
  };
  basah.customProgramCacheKey = () => 'pejabat-atap-basah-v4'; g.traverse((m) => { if (m.isMesh && m.material === alat.BAHAN.polos) m.material = basah; });

  // peci terpisah dari kepala, supaya bisa miring kalau kena sandal; titik putarnya di tepi bawah
  const topi = new THREE.Group(), pakai = (induk, geo, mat, x = 0, y = 0, z = 0) => { const m = M(geo, mat, x, y, z); induk.add(m); return m; }, yTopi = Y_KEPALA + 0.052 * BESAR, atasPeci = 0.119 * BESAR;
  topi.position.y = yTopi; kepala.add(topi); { const isi = kumpul(BESAR, 0, M(P.peci, W.peci)); padatkan(isi); isi.children[0].material = basah; topi.add(isi); }

  // cipratan di pipi, dahi, dan belakang kepala; di dada, lengan jas, dan punggung
  const noda = alat.sekali('cipratAtapV4', () => ({
    muka: ciprat(kepala.children[0].children.at(-1), [[0.75, 0.075, 0.032, 0.05], [1.35, 0.045, 0.026, 0.035], [0.2, 0.112, 0.02, 0.012], [0.62, 0.002, 0.014, 0.012], [2.3, 0.06, 0.03, 0.05], [2.9, 0.03, 0.018, 0.02]]),
    badan: ciprat(badan.children[0].children.at(-1), [[0.75, 0.33, 0.04, 0.09], [0.35, 0.22, 0.022, 0.04], [1.15, 0.2, 0.022, 0.05], [2.35, 0.34, 0.042, 0.1], [2.85, 0.27, 0.026, 0.06], [3.3, 0.36, 0.02, 0.03], [2.1, 0.17, 0.016, 0.02]]),
  }));
  // bekas timpukan. Putih telur agak bening, tomat pekat; keduanya memakai bentuk lelehan yang sama
  const cair = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.12, clearcoat: 0.8, clearcoatRoughness: 0.1, transparent: true, opacity: 0.9 });
  const diPeci = new THREE.Group(), diBahu = new THREE.Group(), diMuka = new THREE.Group(), diBadan = new THREE.Group(); diPeci.position.y = atasPeci; topi.add(diPeci); kepala.add(diMuka); badan.add(diBahu, diBadan);
  diBahu.position.y = 0.452;
  pakai(diPeci, A.nodaPeci, cair); pakai(diBahu, A.nodaBahu, cair); pakai(diMuka, noda.muka, cair); pakai(diBadan, noda.badan, cair);
  const kuning = pakai(diPeci, new THREE.SphereGeometry(0.046, 12, 8).scale(1, 0.55, 1), std('#ffb52e', 0.12)), kuningBahu = pakai(diBahu, new THREE.SphereGeometry(0.03, 10, 6).scale(1.1, 0.5, 1.2), std('#ffb52e', 0.12), 0.012, 0.014, -0.02);
  const cangkang = pakai(diPeci, A.cangkang, std('#f3e3cd', 0.6)); cangkang.material.side = THREE.DoubleSide; const daging = pakai(diPeci, A.daging, std('#b3141a', 0.35)), biji = pakai(diPeci, A.biji, std('#f3cf62', 0.4));
  const tetes = pakai(kepala, A.tetes, std('#bfe8ff', 0.05)); tetes.position.y = Y_KEPALA;
  const kaget = new THREE.Group(); kaget.position.y = Y_KEPALA; kaget.scale.setScalar(BESAR); kaget.add(M(A.kelopak, kulit), M(A.garisMata, muka.mata), M(A.nganga, std('#4a1518', 0.7))); padatkan(kaget); kepala.add(kaget);
  const merah = pakai(kepala, new THREE.SphereGeometry(0.034, 9, 6).scale(1, 1.35, 0.3), new THREE.MeshStandardMaterial({ color: '#d8483f', roughness: 0.8, transparent: true, opacity: 0.55 }));
  const sandalNoda = sandal(alat); kepala.add(sandalNoda);

  const lunak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const belepotan = (jenis, sisi = 1, t = 9) => {
    const telur = jenis === 'telur', tomat = jenis === 'tomat', air = jenis === 'air', kotor = telur || tomat, muncul = 0.35 + 0.65 * lunak(0, 0.09, t), leleh = 0.25 + 0.75 * lunak(0.05, 1.3, t);
    diPeci.visible = diBahu.visible = diMuka.visible = diBadan.visible = kotor; kuning.visible = kuningBahu.visible = cangkang.visible = telur; daging.visible = biji.visible = tomat;
    tetes.visible = air; sandalNoda.visible = merah.visible = jenis === 'sandal'; kaget.visible = !!jenis && t < 9 && t < 0.95;
    uBasah.value = air ? lunak(0, 0.25, t) : 0;
    if (kotor) {
      cair.color.set(telur ? '#fffaf0' : WARNA_BARANG.tomat); cair.opacity = telur ? 0.9 : 0.97;
      diPeci.scale.set(muncul, leleh, muncul); diMuka.scale.x = sisi; diBadan.scale.x = sisi; diBahu.position.x = sisi * 0.15; diBahu.scale.set(muncul * sisi, leleh, muncul);
      const turun = lunak(0.15, 1.6, t); kuning.position.set(sisi * (0.02 + 0.05 * turun), 0.026 - 0.004 * turun, 0.012 - 0.04 * turun); // kuning telurnya meluncur ke tepi
    }
    if (air) tetes.position.y = Y_KEPALA - (t < 9 ? (t * 0.9) % 0.3 : 0.05); // menetes berulang
    // sandal: kena dahi, terpental sambil berputar, lalu hilang ke samping; pecinya miring dan pipinya merah
    let miring = 0, geser = 0;
    if (jenis === 'sandal') {
      const u = Math.max(0, t - 0.07), jatuh = t < 9; miring = (0.27 * lunak(0.02, 0.14, t) + (jatuh ? 0.12 * Math.sin(Math.min(u, 0.6) * 26) * Math.max(0, 1 - u * 2.2) : 0)) * sisi; geser = 0.022 * lunak(0.02, 0.14, t);
      sandalNoda.visible = jatuh && t < 0.85; sandalNoda.position.set(sisi * (0.07 + u * 1.15), Y_KEPALA + 0.07 + u * 2.1 - u * u * 4.6, -0.15 - u * 0.5); sandalNoda.rotation.set(1.2 + u * 13, u * 5, sisi * 0.5);
      merah.position.set(sisi * 0.072, Y_KEPALA + 0.004, -0.078); merah.rotation.y = -sisi * 0.72;
    }
    topi.rotation.set(jenis === 'sandal' ? 0.1 : 0, 0, miring); topi.position.set(-geser * sisi, yTopi + geser * 0.6, 0);
  };
  belepotan('');

  // Gerak kaget, dicampur ke gerak yang sedang dipakai. Kepala tersentak menjauh dari lemparan, tangan refleks menutup muka, lalu mengusap.
  const terkena = (jenis, sisi = 1, t = 0, tenang = false) => {
    if (!jenis) return;
    const hentak = Math.exp(-Math.max(0, t - 0.06) * 5.5) * lunak(0, 0.12, t), goyang = tenang ? 0 : Math.exp(-t * 4) * Math.sin(t * 22), lindung = lunak(0.08, 0.24, t), usap = lunak(0.5, 0.72, t), ayun = Math.sin(t * (tenang ? 5 : 15));
    const campur = (q, x, y, z, w) => { q.rotation.x += (x - q.rotation.x) * w; q.rotation.y += (y - q.rotation.y) * w; q.rotation.z += (z - q.rotation.z) * w; };
    const kuat = jenis === 'sandal' ? 1.35 : jenis === 'air' ? 0.8 : 1;
    badan.rotation.x += kuat * 0.3 * hentak - 0.3 * lindung; badan.rotation.z += sisi * kuat * 0.22 * hentak; badan.rotation.y += -sisi * 0.35 * lindung;
    kepala.rotation.x += kuat * 0.5 * hentak - 0.34 * lindung + (jenis === 'air' ? 0.05 * ayun * usap : 0); kepala.rotation.z += sisi * (kuat * 0.5 * hentak + 0.1 * lindung) + 0.05 * goyang; kepala.rotation.y += -sisi * 0.3 * lindung + (jenis === 'air' && !tenang ? 0.32 * Math.sin(t * 24) * usap * (1 - lunak(0.95, 1.2, t)) : 0); // kalau basah, kepalanya dikibaskan
    for (const [i, q] of lengan.entries()) {
      const a = i ? 1 : -1, dekat = a === sisi; // tangan di sisi yang kena naik lebih tinggi
      let b = [1.52, 0, -a * 0.2], k = [1.95, 0, -a * 0.28], p = [-0.25, 0, 0];
      if (jenis === 'sandal') { b = dekat ? [1.5, 0, a * 0.12] : [1.15, 0, -a * 0.1]; k = dekat ? [2.2, 0, -a * 0.2] : [1.8, 0, -a * 0.2]; } // memegangi kepala
      else if (usap > 0) { // mengusap muka naik-turun; tangan satunya mengibas ke bawah
        const w = usap; b = dekat ? b : [1.52 - 0.62 * w, 0, -a * 0.2 + a * 0.3 * w]; k = dekat ? [1.95 + 0.16 * ayun * w, 0, -a * 0.28 + 0.1 * ayun * w] : [1.95 - 0.75 * w + 0.35 * ayun * ayun * w, 0, -a * 0.28]; p = dekat ? p : [0.5 * ayun * w, 0, 0];
      }
      const w = lunak(0.06 + (dekat ? 0 : 0.05), 0.24 + (dekat ? 0 : 0.05), t); campur(q.bahu, ...b, w); campur(q.siku, ...k, w); campur(q.telapak, ...p, w);
    }
  };
  return { g, badan, kepala, lengan, belepotan, terkena };
}
