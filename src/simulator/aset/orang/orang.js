// ASET DASAR (V4): tubuh orang berbadan membulat dengan bahu, siku, lutut, sepatu, dan muka sederhana.
// Tinggi sekitar 1,7 m, menghadap -z, telapak kaki di y = 0.
// Wajib dikembalikan: { g, badan, kaki: [kiri, kanan], lutut: [kiri, kanan], tangan: [kiri, kanan] }; dengan kerumunan: true juga berdiri(ya).
// kaki, lutut, dan tangan adalah Group dengan titik putar di pangkalnya, menggantung ke bawah (-y), karena mesin game memutarnya untuk
// berjalan, berlari, dan melambai. Hitung segitiganya dulu (npm run cek:aset) sebelum menambah detail di sini, karena semua orang memakainya.
import * as THREE from 'three';

const PINGGUL = 0.78, LUTUT = 0.345, SIKU = 0.246, Y_KEPALA = 1.57; // tinggi pangkal paha dan tengah kepala dari tanah; jarak pangkal paha ke lutut dan bahu ke siku

// Cincin lonjong ditumpuk dari atas ke bawah, lalu dibungkus jadi satu kulit mulus.
//   cincin = [y, lebar, depan, belakang, z]: setengah lebar (x), lalu jarak ke depan (-z) dan ke belakang (+z) dihitung dari z
//   ruas   = jumlah sisi keliling. tumpul < 1 = penampang makin persegi. atas, bawah = ujungnya ditutup
export function selubung(cincin, ruas, { tumpul = 1, atas = false, bawah = false } = {}) {
  const titik = [], sisi = [], lengkung = (v) => Math.sign(v) * Math.abs(v) ** tumpul;
  for (const [y, lebar, depan, belakang, z = 0] of cincin) {
    for (let i = 0; i < ruas; i++) {
      const a = (i / ruas) * Math.PI * 2, c = lengkung(Math.cos(a));
      titik.push(lengkung(Math.sin(a)) * lebar, y, z - c * (c > 0 ? depan : belakang));
    }
  }
  for (let j = 0; j < cincin.length - 1; j++) {
    for (let i = 0; i < ruas; i++) {
      const a = j * ruas + i, b = j * ruas + ((i + 1) % ruas);
      sisi.push(a, b, a + ruas, b, b + ruas, a + ruas);
    }
  }
  const tutup = (j, dariAtas) => {
    const [y, , depan, belakang, z = 0] = cincin[j], pusat = titik.length / 3;
    titik.push(0, y, z + (belakang - depan) / 2);
    for (let i = 0; i < ruas; i++) { const a = j * ruas + i, b = j * ruas + ((i + 1) % ruas); sisi.push(pusat, ...(dariAtas ? [b, a] : [a, b])); }
  };
  if (atas) tutup(0, true);
  if (bawah) tutup(cincin.length - 1, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setIndex(sisi); g.computeVertexNormals();
  return g;
}

// Rambut dan topi: tempurung yang batas bawahnya beda di tiap arah, jadi dahi dan mata tetap kelihatan. batas = tinggi tepinya dari depan ke tengkuk.
function tempurungRambut(ruas, baris, [lebar, tinggi, depan, belakang], batas) {
  const titik = [0, tinggi, 0], sisi = [], arah = (i) => Math.min(i, ruas - i);
  for (let j = 1; j <= baris + 1; j++) {
    for (let i = 0; i < ruas; i++) {
      const a = (i / ruas) * Math.PI * 2, c = Math.cos(a), dalam = j > baris ? 0.88 : 1; // baris terakhir masuk ke kepala, supaya tepinya berisi
      const t = Math.acos(batas[arah(i)] / tinggi) * (Math.min(j, baris) / baris), s = Math.sin(t) * dalam;
      titik.push(Math.sin(a) * lebar * s, Math.cos(t) * tinggi, -c * (c > 0 ? depan : belakang) * s);
    }
  }
  for (let i = 0; i < ruas; i++) {
    const k = (i + 1) % ruas; sisi.push(0, 1 + k, 1 + i);
    for (let j = 0; j < baris; j++) { const a = 1 + j * ruas + i, b = 1 + j * ruas + k; sisi.push(a, b, a + ruas, b, b + ruas, a + ruas); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setIndex(sisi); g.computeVertexNormals();
  return g;
}

// Satukan beberapa bentuk yang bahannya sama
export function satukan({ mergeGeometries }, ...daftar) {
  return mergeGeometries(daftar.map((geo) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); return g; }));
}

// Bentuk dasar tubuh, dibuat sekali lalu dipakai bersama lewat `sekali`
export const bentukOrang = (alat) => alat.sekali('bentukOrangV4', () => {
  const { PI } = alat, bola = (r, a, b, x, y, z) => new THREE.SphereGeometry(r, a, b).scale(x, y, z);

  // telapak pipih menghadap paha, ibu jari di depan; bentuknya sama untuk kiri dan kanan
  const telapak = selubung([[-0.448, 0.021, 0.023, 0.023, -0.026], [-0.485, 0.021, 0.036, 0.033, -0.031], [-0.53, 0.02, 0.038, 0.034, -0.037], [-0.568, 0.015, 0.03, 0.027, -0.046], [-0.59, 0.008, 0.016, 0.014, -0.054]], 8, { bawah: true });
  const jempol = selubung([[0, 0.011, 0.012, 0.012], [-0.034, 0.011, 0.012, 0.011], [-0.054, 0.006, 0.006, 0.006]], 5, { bawah: true }).rotateX(0.5).translate(0, -0.482, -0.06);

  // lidah topi: melengkung keluar dari tepi topi, menunduk sedikit di ujung dan sisinya
  const garisLidah = new THREE.Shape();
  garisLidah.moveTo(-0.094, 0); garisLidah.quadraticCurveTo(0, 0.09, 0.094, 0);
  garisLidah.quadraticCurveTo(0.088, 0.135, 0, 0.138); garisLidah.quadraticCurveTo(-0.088, 0.135, -0.094, 0);
  const lidahTopi = new THREE.ExtrudeGeometry(garisLidah, { depth: 0.01, bevelEnabled: false, curveSegments: 5 }).rotateX(-PI / 2);
  const pl = lidahTopi.attributes.position;
  for (let i = 0; i < pl.count; i++) pl.setY(i, pl.getY(i) + pl.getZ(i) * 0.16 - pl.getX(i) ** 2 * 2.2);
  lidahTopi.translate(0, 0.024, 0.006); lidahTopi.computeVertexNormals();

  const lengkungBando = new THREE.CatmullRomCurve3([[-0.126, 0.01], [-0.115, 0.095], [0, 0.146], [0.115, 0.095], [0.126, 0.01]].map(([x, y]) => new THREE.Vector3(x, y, 0)));

  const KAKI = [[0.055, 0.045, 0.05, 0.05], [0.036, 0.068, 0.076, 0.078], [-0.03, 0.075, 0.083, 0.082], [-0.23, 0.066, 0.071, 0.067], [-LUTUT, 0.057, 0.064, 0.054, -0.004], [-0.46, 0.055, 0.054, 0.063, 0.002], [-0.6, 0.05, 0.051, 0.055, 0.004], [-0.69, 0.052, 0.056, 0.056, 0.002]];
  const LENGAN = [[0.01, 0.022, 0.026, 0.026], [-0.004, 0.04, 0.045, 0.045], [-0.04, 0.052, 0.056, 0.055], [-0.12, 0.049, 0.052, 0.05], [-0.2, 0.042, 0.043, 0.045, 0.006], [-SIKU, 0.042, 0.041, 0.051, 0.01], [-0.3, 0.043, 0.046, 0.041, 0.002], [-0.39, 0.036, 0.038, 0.036, -0.016], [-0.462, 0.034, 0.036, 0.034, -0.027]];
  const tanganSiku = satukan(alat, telapak, jempol).translate(0, SIKU, 0);
  return {
    // leher -> pundak landai -> dada -> pinggang
    torso: selubung([[0.272, 0.052, 0.05, 0.056, 0.008], [0.254, 0.106, 0.064, 0.076, 0.004], [0.238, 0.166, 0.078, 0.088], [0.205, 0.216, 0.094, 0.1], [0.11, 0.196, 0.109, 0.106], [-0.02, 0.168, 0.106, 0.098], [-0.15, 0.15, 0.099, 0.09], [-0.265, 0.157, 0.102, 0.097]], 12, { tumpul: 0.88 }),
    bahu: bola(0.06, 8, 5, 1.3, 0.92, 1).translate(0, -0.034, 0),
    pinggul: selubung([[0.075, 0.156, 0.1, 0.098], [0.02, 0.167, 0.098, 0.105], [-0.03, 0.165, 0.086, 0.094], [-0.08, 0.12, 0.068, 0.078], [-0.115, 0.03, 0.04, 0.046]], 12, { tumpul: 0.9, bawah: true }),
    sabuk: selubung([[0.017, 0.162, 0.107, 0.103], [-0.017, 0.163, 0.108, 0.104]], 12, { tumpul: 0.9 }),
    gesper: new THREE.CylinderGeometry(0.019, 0.019, 0.01, 8).rotateX(PI / 2).scale(1.25, 0.85, 1).translate(0, 0, -0.11),
    kerah: selubung([[0.026, 0.057, 0.055, 0.06, 0.004], [0.004, 0.068, 0.068, 0.068, 0.004], [-0.022, 0.082, 0.074, 0.076, 0.004]], 10),
    leher: selubung([[0.07, 0.046, 0.044, 0.05, 0.006], [-0.06, 0.051, 0.047, 0.054, 0.006]], 10),

    // ubun-ubun -> pelipis -> pipi -> rahang -> dagu
    kepala: selubung([[0.119, 0.034, 0.036, 0.036], [0.096, 0.067, 0.072, 0.071], [0.06, 0.094, 0.099, 0.096], [0.015, 0.105, 0.108, 0.104], [-0.03, 0.102, 0.108, 0.097], [-0.066, 0.086, 0.102, 0.078], [-0.096, 0.058, 0.084, 0.05], [-0.117, 0.028, 0.052, 0.018]], 12, { atas: true, bawah: true }),
    telinga: bola(0.023, 6, 4, 0.5, 1.25, 0.85),
    hidung: selubung([[0.026, 0.006, 0.004, 0.01], [0.004, 0.01, 0.012, 0.01], [-0.012, 0.0155, 0.02, 0.01], [-0.022, 0.009, 0.01, 0.01]], 6, { bawah: true }),
    putihMata: bola(0.0165, 7, 4, 1.05, 0.82, 0.6),
    mata: bola(0.0092, 6, 4, 1, 1.05, 0.6),
    alis: bola(0.02, 6, 3, 1, 0.26, 0.4),
    mulut: new THREE.TorusGeometry(0.036, 0.004, 4, 6, PI * 0.42).rotateZ(-PI * 0.71).translate(0, 0.036, 0),
    rambut: tempurungRambut(12, 4, [0.115, 0.117, 0.118, 0.119], [0.056, 0.05, 0.034, 0.004, -0.052, -0.078, -0.084]),
    poni: bola(0.05, 7, 4, 1.25, 0.36, 0.44).rotateZ(0.2).rotateX(0.5).translate(-0.012, -0.002, 0.008),

    // tepi topi lebih rendah di tengkuk, supaya kepala tanpa rambut tidak kelihatan botak
    topi: satukan(alat, tempurungRambut(12, 4, [0.118, 0.11, 0.122, 0.122], [0.018, 0.014, 0.004, -0.012, -0.034, -0.05, -0.054]), bola(0.011, 5, 3, 1, 0.6, 1).translate(0, 0.111, 0)),
    lidahTopi,
    peci: selubung([[0.112, 0.046, 0.052, 0.052], [0.114, 0.1, 0.112, 0.112], [0.1, 0.112, 0.125, 0.125], [0.014, 0.119, 0.133, 0.133], [0, 0.116, 0.13, 0.13]], 14, { atas: true }).translate(0, 0.052, 0),
    // rambut sebahu: menggantung di belakang telinga sampai punggung
    rambutPanjang: selubung([[0.062, 0.1, 0.07, 0.05, 0.07], [-0.03, 0.12, 0.07, 0.058, 0.07], [-0.13, 0.122, 0.05, 0.05, 0.088], [-0.23, 0.105, 0.034, 0.032, 0.112], [-0.275, 0.066, 0.018, 0.02, 0.116]], 10, { bawah: true }),
    // kerudung: tudung yang membingkai muka, lalu kain yang jatuh ke pundak dan dada
    hijab: satukan(alat, tempurungRambut(16, 6, [0.121, 0.127, 0.121, 0.128], [0.068, 0.062, 0.028, -0.088, -0.106, -0.11, -0.112, -0.112, -0.112]),
      selubung([[-0.09, 0.084, 0.096, 0.088], [-0.125, 0.1, 0.1, 0.1], [-0.17, 0.146, 0.11, 0.114], [-0.215, 0.208, 0.12, 0.124], [-0.275, 0.216, 0.133, 0.13], [-0.345, 0.196, 0.136, 0.126], [-0.34, 0.17, 0.11, 0.1]], 14, { tumpul: 0.92 })),

    // paha -> lutut -> betis -> ujung celana. kaki = satu kaki utuh untuk yang tidak berjalan; paha dan betis = kaki yang sama, dipotong di lutut.
    // Kedua ujung di lutut dibulatkan dan saling masuk, jadi celananya tidak berlubang saat ditekuk. Semuanya diukur dari pangkal paha.
    kaki: selubung(KAKI, 8, { bawah: true }),
    paha: selubung([...KAKI.slice(0, 5), [-LUTUT - 0.032, 0.046, 0.052, 0.043, -0.003], [-LUTUT - 0.05, 0.022, 0.026, 0.02, -0.002]], 8, { bawah: true }),
    betis: selubung([[-LUTUT + 0.05, 0.024, 0.028, 0.022, -0.002], [-LUTUT + 0.032, 0.047, 0.053, 0.044, -0.003], ...KAKI.slice(4)], 8, { atas: true, bawah: true }),
    // mulut sepatu -> punggung kaki -> ujung jari
    sepatu: selubung([[-0.672, 0.036, 0.04, 0.04, 0.002], [-0.704, 0.041, 0.058, 0.046, 0], [-0.722, 0.044, 0.088, 0.06, -0.014], [-0.74, 0.0455, 0.088, 0.098, -0.054], [-0.76, 0.046, 0.094, 0.108, -0.063]], 10),
    solSepatu: selubung([[-0.756, 0.049, 0.099, 0.112, -0.064], [-0.78, 0.047, 0.096, 0.109, -0.064]], 10, { atas: true, bawah: true }),

    // pundak -> lengan atas -> siku menonjol ke belakang -> lengan bawah agak maju -> pergelangan
    lengan: selubung(LENGAN, 8, { atas: true, bawah: true }),
    lenganAtas: selubung([...LENGAN.slice(0, 6), [-SIKU - 0.024, 0.034, 0.034, 0.04, 0.008], [-SIKU - 0.038, 0.018, 0.018, 0.02, 0.004]], 8, { atas: true, bawah: true }),
    lenganBawah: selubung([[-SIKU + 0.038, 0.018, 0.018, 0.02, 0.004], [-SIKU + 0.024, 0.035, 0.036, 0.042, 0.008], ...LENGAN.slice(5)], 8, { atas: true, bawah: true }).translate(0, SIKU, 0),
    // kaos: lengan pendek yang longgar di atas lengan
    lenganPendek: selubung([[0.013, 0.024, 0.028, 0.028], [-0.002, 0.044, 0.049, 0.049], [-0.04, 0.057, 0.061, 0.06], [-0.12, 0.057, 0.061, 0.059], [-0.178, 0.056, 0.06, 0.058], [-0.172, 0.04, 0.042, 0.043]], 8, { atas: true }),
    tangan: satukan(alat, telapak, jempol),
    tanganSiku,

    hp: new THREE.BoxGeometry(0.068, 0.138, 0.011),
    kameraHp: new THREE.BoxGeometry(0.024, 0.034, 0.005),
    layarHp: new THREE.PlaneGeometry(0.058, 0.12),
    headband: new THREE.TubeGeometry(lengkungBando, 10, 0.014, 5, false),
    earcup: new THREE.CylinderGeometry(0.044, 0.049, 0.032, 10).rotateZ(PI / 2),
    bantalanCup: new THREE.CylinderGeometry(0.044, 0.044, 0.016, 8, 1, true).rotateZ(PI / 2),
    ransel: selubung([[0.165, 0.085, 0.034, 0.026], [0.135, 0.12, 0.043, 0.042], [-0.12, 0.125, 0.043, 0.046], [-0.16, 0.105, 0.04, 0.034]], 8, { tumpul: 0.6, atas: true, bawah: true }),
    sakuRansel: selubung([[0.06, 0.085, 0.012, 0.006], [0, 0.095, 0.012, 0.016], [-0.06, 0.085, 0.012, 0.008]], 6, { tumpul: 0.6, atas: true, bawah: true }),
  };
});

// Warna kulit, baju, celana, dan rambut warga
export const warnaOrang = ({ sekali, std, nyala }) => sekali('warnaOrangV4', () => ({
  kulit: ['#d8a47f', '#be845b', '#e5ba9a', '#c9936d'].map((c) => std(c, 0.82)),
  baju: ['#356ba3', '#d44854', '#e6a536', '#3d8b6b', '#e6e9f2', '#6a58ce', '#c96846', '#2b3b57', '#2e8da6', '#c95c82'].map((c) => std(c, 0.84)),
  celana: ['#1e2536', '#364461', '#4d433a', '#1a1f2c', '#2d3a3a'].map((c) => std(c, 0.88)),
  rambut: ['#18171f', '#38261e', '#593b2c', '#26384c'].map((c) => std(c, 0.86)),
  putihMata: std('#f2f4f8', 0.4),
  mata: std('#12141c', 0.3, 0.1),
  mulut: std('#8a463c', 0.8),
  hijab: ['#d9c3b0', '#7f98a8', '#a35d63', '#2f3e52', '#c9b46f'].map((c) => std(c, 0.9)),
  topi: ['#d44854', '#26324a', '#e0e2e6'].map((c) => std(c, 0.85)),
  peci: std('#0f121c', 0.9),
  sepatu: ['#14161e', '#e3e5ea', '#6b4a35'].map((c) => std(c, 0.7)),
  sol: std('#e8ecf4', 0.72),
  sabuk: std('#1a1c24', 0.55, 0.25),
  gesper: std('#d8b256', 0.3, 0.8),
  tas: ['#2d3345', '#4c5e4b', '#7a4b38', '#334866'].map((c) => std(c, 0.82)),
  hp: std('#181c26', 0.35, 0.5),
  layar: nyala('#bfe6ff'),
  headphone: std('#1c202c', 0.42, 0.24),
  headphoneAksen: ['#e84a5f', '#3da5ff', '#f5b841', '#44c28d'].map((c) => std(c, 0.34, 0.32)),
}));

// Muka: telinga, mata, alis, hidung, dan senyum. y = tinggi tengah kepala
export function tambahWajah(induk, M, y, kulit, warna, G) {
  for (const a of [-1, 1]) {
    const alis = M(G.alis, warna.rambut[0], a * 0.04, y + 0.037, -0.099); alis.rotation.set(0, -a * 0.35, -a * 0.1);
    induk.add(
      M(G.telinga, kulit, a * 0.106, y - 0.004, 0.006),
      M(G.putihMata, warna.putihMata, a * 0.039, y + 0.01, -0.095),
      M(G.mata, warna.mata, a * 0.038, y + 0.009, -0.1025),
      alis,
    );
  }
  induk.add(M(G.hidung, kulit, 0, y - 0.012, -0.105), M(G.mulut, warna.mulut, 0, y - 0.066, -0.1));
}

// Kerangka lengkap yang belum digabung: { g, badan, kepala, kaki, lutut, tangan }.
//   baju, celana, kulit, rambut = bahan
//   gaya    = penutup kepala: 'pendek', 'panjang', 'hijab', 'topi', atau 'peci'. kain = bahan hijab atau topinya
//   lengan  = 'panjang' atau 'pendek' (kaos)
//   bentuk  = pengganti sebagian bentuk dasar, misalnya { torso: jas }
//   tambahan(badan, M) = tempat menambah dasi, tas, dan lainnya, letaknya diukur dari telapak kaki. aksesoris(kepala, M) = sama, diukur dari tengah kepala
//   tambahanLengan(sisi) dan tambahanKaki(sisi) = [[bentuk, bahan], ...] yang ikut lengan dan betis
//   sol     = bahan alas kaki, kalau warnanya bukan putih
//   ramping = lebar badan, 1 = biasa. pusat = tinggi titik putar badan
export function rangkaOrang(alat, { baju, celana, kulit, rambut, gaya = 'pendek', kain, lengan = 'panjang', wajah = true, solPutih = true, sepatu = alat.B.sepatu, tambahan, aksesoris, bentuk, tambahanLengan, tambahanKaki, sol, ramping = 1, pusat = 0, siku = false }) {
  const G = { ...bentukOrang(alat), ...bentuk }, W = warnaOrang(alat);
  const g = new THREE.Group(), badan = new THREE.Group(), kepala = new THREE.Group(), M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }, R = (m) => { m.scale.set(ramping, 1, ramping); return m; };
  badan.add(
    R(M(G.pinggul, celana, 0, 0.82, 0)),
    R(M(G.sabuk, W.sabuk, 0, 0.885, 0)),
    R(M(G.gesper, W.gesper, 0, 0.885, 0)),
    R(M(G.torso, baju, 0, 1.14, 0)),
    M(G.bahu, baju, -0.185 * ramping, 1.35, 0),
    M(G.bahu, baju, 0.185 * ramping, 1.35, 0),
    M(G.kerah, baju, 0, 1.40, 0),
    M(G.leher, kulit, 0, 1.44, 0),
  );
  kepala.position.y = Y_KEPALA; kepala.add(M(G.kepala, kulit)); if (wajah) tambahWajah(kepala, M, 0, kulit, W, G);
  if (gaya === 'hijab') { kepala.remove(...kepala.children.filter((m) => m.geometry === G.telinga)); kepala.add(M(G.hijab, kain ?? W.hijab[0], 0, 0, 0.002)); }
  else if (gaya === 'topi') kepala.add(M(G.topi, kain ?? W.topi[0], 0, 0.03, 0.002), M(G.lidahTopi, kain ?? W.topi[0], 0, 0.035, -0.05));
  else if (rambut) {
    kepala.add(M(G.rambut, rambut, 0, 0.015, 0.004)); if (gaya !== 'peci') kepala.add(M(G.poni, rambut, 0, 0.08, -0.088));
    if (gaya === 'panjang') kepala.add(M(G.rambutPanjang, rambut)); if (gaya === 'peci') kepala.add(M(G.peci, kain ?? W.peci));
  }
  aksesoris?.(kepala, M); tambahan?.(badan, M); badan.add(kepala);
  const anggota = (q, bagian, naik = 0) => { for (const [geo, mat] of bagian) q.add(M(geo, mat, 0, naik)); return q; }, S = [-1, 1];
  const lutut = S.map((a) => { const q = new THREE.Group(); q.position.y = -LUTUT; return anggota(q, [[G.betis, celana], [G.sepatu, sepatu], [G.solSepatu, sol ?? (solPutih ? W.sol : sepatu)], ...(tambahanKaki?.(a) ?? [])], LUTUT); });
  const kaki = S.map((a, i) => { const q = new THREE.Group(); q.position.set(a * 0.095 * ramping, PINGGUL, 0); anggota(q, [[G.paha, celana]]).add(lutut[i]); return q; });
  const sikuG = siku ? S.map((a) => { const q = new THREE.Group(); q.position.y = -SIKU; return anggota(q, [[G.lenganBawah, lengan === 'pendek' ? kulit : baju], [G.tanganSiku, kulit], ...(tambahanLengan?.(a) ?? []).map(([geo, mat]) => [geo.clone().translate(0, SIKU, 0), mat])]); }) : null;
  const tangan = S.map((a, i) => {
    const q = new THREE.Group(); q.position.set(a * 0.22 * ramping, 1.36, 0);
    if (sikuG) { return anggota(q, lengan === 'pendek' ? [[G.lenganAtas, kulit], [G.lenganPendek, baju]] : [[G.lenganAtas, baju]]).add(sikuG[i]); }
    return anggota(q, [...(lengan === 'pendek' ? [[G.lengan, kulit], [G.lenganPendek, baju]] : [[G.lengan, baju]]), [G.tangan, kulit], ...(tambahanLengan?.(a) ?? [])]);
  });
  badan.add(...tangan); if (pusat) { badan.position.y = pusat; for (const c of badan.children) c.position.y -= pusat; }
  g.add(badan, ...kaki); return { g, badan, kepala, kaki, lutut, tangan, ...(sikuG && { siku: sikuG }) };
}

// Orang siap pakai: tiap bagian yang bergerak sendiri digabung jadi satu mesh. Pilihannya sama dengan rangkaOrang, ditambah kerumunan.
export default function orang(alat, opsi) {
  const { padatkan } = alat, { g, badan, kepala, kaki, lutut, tangan, siku } = rangkaOrang(alat, opsi), hasil = { g, badan, kaki, lutut, tangan, ...(siku && { siku }) };
  padatkan(badan, tangan); badan.remove(kepala); // kepala sudah menyatu dengan badan
  if (opsi.kerumunan) { // orang banyak yang berdiri: kedua kakinya cukup satu mesh, dipisah lagi begitu dia berjalan
    const diam = new THREE.Group(); diam.add(...kaki.map((k) => k.clone())); padatkan(diam); diam.remove(...diam.children.filter((c) => !c.isMesh)); diam.visible = false; g.add(diam);
    hasil.berdiri = (ya) => { if (diam.visible === ya) return; diam.visible = ya; kaki[0].visible = kaki[1].visible = !ya; };
  }
  for (let i = 0; i < 2; i++) {
    padatkan(lutut[i]); padatkan(kaki[i], [lutut[i]]);
    if (siku) { padatkan(siku[i]); padatkan(tangan[i], [siku[i]]); } else padatkan(tangan[i]);
  }
  badan.pivot = new THREE.Vector3(0, 0.82, 0); // membungkuk dari pinggang, bukan dari telapak kaki
  return hasil;
}
