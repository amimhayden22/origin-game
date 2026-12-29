// ASET DASAR: tubuh orang yang dipakai pejabat, warga, asasin, dan pejalan kaki. Mengubah file ini mengubah semuanya.
// Tinggi sekitar 1,72 m, menghadap -z, telapak kaki di y = 0.
// Wajib dikembalikan: { g, badan, kaki: [kiri, kanan], lutut: [kiri, kanan], tangan: [kiri, kanan] }; dengan kerumunan: true juga berdiri(ya). kaki, lutut, dan tangan adalah Group
// dengan titik putar di pangkalnya, menggantung lurus ke bawah (-y), karena mesin game memutarnya untuk berjalan, berlari, dan melambai.
import * as THREE from 'three';

const PINGGUL = 0.86, LUTUT = 0.42, LEHER = 1.475;
const putar = (titik, n, sx = 1, sz = 1) => new THREE.LatheGeometry(titik.map(([r, y]) => new THREE.Vector2(r, y)), n).scale(sx, 1, sz);
const bola = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
// tekuk bagian di bawah y0 ke depan, supaya siku tidak lurus seperti tongkat
const tekuk = (g, y0, sudut) => { const p = g.attributes.position, c = Math.cos(sudut), s = Math.sin(sudut); for (let i = 0; i < p.count; i++) { const y = p.getY(i) - y0, z = p.getZ(i); if (y < 0) p.setXYZ(i, p.getX(i), y0 + y * c + z * s * 0.4, z * c + y * s); } g.computeVertexNormals(); return g; };

// Bentuk dasar tubuh, dibuat sekali lalu dipakai bersama
export const bentukOrang = ({ PI, sekali, gabungGeo }) => sekali('bentukOrang', () => {
  const kepala = bola(0.118, 14, 10), p = kepala.attributes.position;
  for (let i = 0; i < p.count; i++) { // dahi lebar, rahang menyempit, dagu sedikit maju
    const x = p.getX(i), y = p.getY(i) / 0.118, z = p.getZ(i), b = Math.max(0, -y); p.setXYZ(i, x * 0.9 * (1 - 0.3 * b * b), y * 0.137, z * (0.98 - 0.16 * b * b) - 0.016 * b * b);
  } kepala.computeVertexNormals();
  const bukaan = (r, lebar, turun) => new THREE.SphereGeometry(r, 16, 10, PI * 1.5 + lebar / 2, PI * 2 - lebar, 0, turun);
  const lengan = (panjang) => tekuk(putar([[0, 0.035], [0.05, 0.02], [0.056, -0.03], [0.05, -0.16], [0.043, -0.27], [0.044, -0.32], [0.034, -0.48], [0, -0.49]].map(([r, y]) => [r * (panjang ? 1.14 : 1), y]).reverse(), 8), -0.27, 0.28);
  return {
    kepala, telinga: gabungGeo([-1, 1].map((a) => bola(0.026, 6, 5).scale(0.5, 1.15, 0.85).translate(a * 0.106, -0.005, 0.01))),
    hidung: bola(0.017, 7, 5).scale(0.85, 1.35, 1.15).rotateX(-0.25).translate(0, -0.016, -0.118),
    mata: gabungGeo([-1, 1].map((a) => bola(0.0125, 6, 5).scale(1, 0.95, 0.5).translate(a * 0.041, 0.016, -0.103))),
    alis: gabungGeo([-1, 1].map((a) => new THREE.CapsuleGeometry(0.0045, 0.03, 1, 4).rotateZ(PI / 2 - a * 0.12).translate(a * 0.041, 0.044, -0.106))),
    mulut: new THREE.TorusGeometry(0.026, 0.0045, 3, 6, PI * 0.8).rotateZ(PI * 1.1).translate(0, -0.043, -0.1),
    leher: putar([[0.056, -0.06], [0.05, 0], [0.052, 0.07]], 8),
    rambutPendek: gabungGeo([new THREE.SphereGeometry(0.125, 14, 5, 0, PI * 2, 0, PI * 0.44).scale(0.97, 1.2, 1.05).rotateX(0.34).translate(0, 0.006, 0.006), new THREE.SphereGeometry(0.122, 10, 6, PI * 2.02, PI * 0.96, PI * 0.12, PI * 0.56).scale(0.96, 1.12, 1.0).translate(0, 0.002, 0.008)]),
    rambutPanjang: gabungGeo([new THREE.SphereGeometry(0.126, 14, 5, 0, PI * 2, 0, PI * 0.41).scale(0.97, 1.18, 1.05).rotateX(0.42).translate(0, 0.008, 0.005), putar([[0.128, 0.05], [0.13, -0.08], [0.118, -0.19], [0.07, -0.26], [0, -0.27]].reverse(), 12, 0.98, 0.66).translate(0, 0, 0.05)]),
    hijab: gabungGeo([bukaan(0.136, PI * 0.62, PI * 0.8).scale(0.96, 1.12, 1.03), new THREE.SphereGeometry(0.137, 16, 5, 0, PI * 2, 0, PI * 0.3).scale(0.96, 1.12, 1.03), putar([[0.1, -0.07], [0.112, -0.12], [0.155, -0.2], [0.2, -0.29], [0.196, -0.32]].reverse(), 14, 1, 0.74)]),
    topi: gabungGeo([new THREE.SphereGeometry(0.129, 14, 5, 0, PI * 2, 0, PI * 0.46).scale(0.97, 1.05, 1.04).translate(0, 0.022, 0), new THREE.CylinderGeometry(0.1, 0.105, 0.012, 14, 1, false, PI * 0.5, PI).scale(0.95, 1, 1.05).rotateY(PI).rotateX(0.12).translate(0, 0.04, -0.1)]),
    peci: gabungGeo([putar([[0.1, 0.168], [0.111, 0.163], [0.122, 0.048], [0.112, 0.048]].reverse(), 18, 0.95, 1.08), new THREE.CircleGeometry(0.104, 18).rotateX(-PI / 2).scale(0.95, 1, 1.08).translate(0, 0.1665, 0)]),
    // y = 0 di telapak kaki untuk badan
    torso: putar([[0.06, 1.475], [0.098, 1.462], [0.158, 1.43], [0.184, 1.375], [0.184, 1.28], [0.168, 1.14], [0.158, 1.03], [0.166, 0.92], [0.17, 0.83], [0.15, 0.825]].reverse(), 14, 1, 0.62),
    pinggul: putar([[0.12, 0.76], [0.152, 0.8], [0.158, 0.9]], 12, 1, 0.64), sabuk: putar([[0.162, 0.905], [0.164, 0.935]], 16, 1, 0.63),
    kerah: new THREE.TorusGeometry(0.066, 0.016, 6, 14).rotateX(PI / 2 - 0.18).scale(1, 0.8, 0.95).translate(0, 1.468, -0.004),
    // anggota badan, y = 0 di pangkalnya
    paha: putar([[0, 0.05], [0.07, 0.03], [0.081, -0.05], [0.074, -0.2], [0.058, -0.38], [0.055, -0.43], [0, -0.46]].reverse(), 8), betis: putar([[0, 0.04], [0.054, 0.02], [0.059, -0.1], [0.052, -0.24], [0.05, -0.375], [0.043, -0.38]].reverse(), 8),
    sepatu: gabungGeo([bola(0.06, 10, 6).scale(0.8, 0.74, 1.6).translate(0, -0.394, -0.05), new THREE.CylinderGeometry(0.047, 0.047, 0.022, 10).scale(1, 1, 2.0).translate(0, -0.428, -0.05)]),
    lengan: lengan(false), lenganPanjang: lengan(true), lenganPendek: putar([[0, 0.045], [0.056, 0.03], [0.066, -0.03], [0.067, -0.17], [0.058, -0.172]].reverse(), 8),
    tangan: (() => { const g = gabungGeo([bola(0.04, 7, 5).scale(0.62, 1.25, 1).translate(0, -0.525, 0), new THREE.CapsuleGeometry(0.012, 0.03, 1, 4).rotateX(0.6).translate(0, -0.51, -0.036)]); return tekuk(g, -0.27, 0.28); })(),
    hp: new THREE.CapsuleGeometry(0.02, 0.05, 2, 8).scale(1.9, 1.5, 0.35), layarHp: new THREE.PlaneGeometry(0.066, 0.115),
    headband: new THREE.TorusGeometry(0.134, 0.012, 6, 16, PI), earcup: new THREE.CapsuleGeometry(0.036, 0.018, 3, 10).rotateZ(PI / 2),
  };
});

// Warna kulit, baju, celana, dan rambut warga
export const warnaOrang = ({ sekali, std, nyala }) => sekali('warnaOrang', () => ({
  kulit: ['#c98f69', '#a9714b', '#dcae8b', '#b98058'].map((c) => std(c, 0.62)),
  baju: ['#35608f', '#b8434a', '#d59a3a', '#3f7d60', '#dcdfe6', '#6a5aa8', '#b7654a', '#2d3b55', '#7d8b6a', '#8d4f63'].map((c) => std(c, 0.88)),
  celana: ['#232a3a', '#3b4660', '#574b3f', '#1c2028', '#4d5566'].map((c) => std(c, 0.9)),
  rambut: ['#17161b', '#241a16', '#1e1c22', '#3a2a20'].map((c) => std(c, 0.6)),
  hijab: ['#d9c3b0', '#7f98a8', '#a35d63', '#2f3e52', '#c9b46f'].map((c) => std(c, 0.9)),
  topi: ['#b8434a', '#26324a', '#e0e2e6'].map((c) => std(c, 0.85)),
  hitam: std('#101116', 0.35), bibir: std('#8f4c42', 0.6), peci: std('#0c0e16', 0.9), sol: std('#dfe2e8', 0.8),
  sepatu: ['#1b1d26', '#e3e5ea', '#6b4a35'].map((c) => std(c, 0.65)),
  hp: std('#181c26', 0.35, 0.5),
  layar: nyala('#bfe6ff'),
  headphone: std('#1c202c', 0.45, 0.2),
  headphoneAksen: ['#e84a5f', '#3da5ff', '#f5b841'].map((c) => std(c, 0.35, 0.3)),
}));

// Kepala lengkap dengan muka; titik nol di tengah kepala. gaya = 'pendek', 'panjang', 'hijab', 'topi', 'peci', atau '' (polos)
export function kepalaOrang(alat, { kulit, rambut, gaya = 'pendek', kain, muka = true }) {
  const G = bentukOrang(alat), W = warnaOrang(alat), m = (g, b) => new THREE.Mesh(g, b), o = [m(G.kepala, kulit), m(G.hidung, kulit)];
  if (muka) o.push(m(G.mata, W.hitam), m(G.alis, rambut ?? W.rambut[0]), m(G.mulut, W.bibir));
  if (gaya === 'hijab') return [...o, m(G.hijab, kain ?? W.hijab[0])];
  o.push(m(G.telinga, kulit)); if (!gaya) return o; o.push(m(gaya === 'panjang' ? G.rambutPanjang : G.rambutPendek, rambut ?? W.rambut[0]));
  if (gaya === 'topi') o.push(m(G.topi, kain ?? W.topi[0])); if (gaya === 'peci') o.push(m(G.peci, W.peci)); return o;
}

// Bagian depan jas: kemeja, dasi, kerah jas, kancing, dan pin, mengikuti lekuk dada. Titik nol di pangkal leher.
// jejari(y) = jari-jari badan setinggi y, pipih = tebal badan dibanding lebarnya, sx = lebar badan
export function dadaJas({ std }, { jas, dasi = '#b3202e', jejari, pipih = 0.62, sx = 1 }) {
  const z = (x, y, lepas) => -(pipih * Math.sqrt(Math.max(0, jejari(y) ** 2 - (x / sx) ** 2)) + lepas), campur = (daftar, y) => { let i = 0; while (i < daftar.length - 2 && y < daftar[i + 1][0]) i++; const [y0, a0] = daftar[i], [y1, a1] = daftar[i + 1]; return a0 + (a1 - a0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); };
  const pita = (kiri, kanan, lepas, bahan, kol = 2) => { // lembar tipis yang menempel di dada, tiap barisnya dari kiri(y) ke kanan(y)
    const baris = [...new Set([...kiri, ...kanan].map(([y]) => y).concat([-0.05, -0.1, -0.15, -0.2]))].filter((y) => y <= kiri[0][0] && y >= kiri[kiri.length - 1][0]).sort((p, q) => q - p), P = [], I = [];
    baris.forEach((y, j) => { const a = campur(kiri, y), b = campur(kanan, y); for (let i = 0; i <= kol; i++) { const x = a + ((b - a) * i) / kol; P.push(x, y, z(x, y, lepas)); if (j && i) { const v = P.length / 3 - 1, w = v - kol - 1; I.push(w - 1, w, v, w - 1, v, v - 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return new THREE.Mesh(g, bahan);
  };
  const kerah = std('#' + jas.color.clone().multiplyScalar(1.9).getHexString(), 0.42), hitam = std('#0a0d1a', 0.3), V = [[0.004, 0.056], [-0.27, 0.004]], balik = (d) => d.map(([y, x]) => [y, -x]);
  const o = [pita(balik(V), V, 0.004, std('#eef1f6', 0.75)), pita([[-0.002, -0.017], [-0.034, -0.011], [-0.2, -0.022], [-0.24, -0.001]], [[-0.002, 0.017], [-0.034, 0.011], [-0.2, 0.022], [-0.24, 0.001]], 0.010, std(dasi, 0.42))];
  const luar = [[0.012, 0.07], [-0.07, 0.1], [-0.078, 0.078], [-0.09, 0.094], [-0.28, 0.012]], dalam = [[0.012, 0.05], [-0.28, 0.0]]; o.push(pita(dalam, luar, 0.009, kerah), pita(balik(luar), balik(dalam), 0.009, kerah));
  const butir = (x, y, r, bahan) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6).scale(1, 1, 0.45), bahan); m.position.set(x, y, z(x, y, 0.012)); return m; };
  o.push(butir(-0.082, -0.13, 0.012, std('#ffcf4a', 0.25, 0.9)), butir(0, -0.32, 0.009, hitam), butir(0, -0.4, 0.009, hitam)); return o;
}
export const jejariTorso = (y) => { const T = [[1.475, 0.06], [1.462, 0.098], [1.43, 0.158], [1.375, 0.184], [1.28, 0.184], [1.14, 0.168], [1.03, 0.158], [0.92, 0.166], [0.83, 0.17]]; let i = 0; while (i < T.length - 2 && y < T[i + 1][0]) i++; const [a, p] = T[i], [b, q] = T[i + 1]; return p + (q - p) * Math.min(1, Math.max(0, (y - a) / (b - a))); };

// Kerangka lengkap yang belum digabung: { g, badan, kepala, kaki, lutut, tangan }. pusat = tinggi titik putar badan.
// lengan = 'pendek' (kaos) atau 'panjang'. tambahan = daftar mesh untuk badan, letaknya diukur dari telapak kaki.
export function rangkaOrang(alat, { baju, celana, kulit, rambut, gaya, kain, muka, lengan = 'pendek', sepatu, sabuk, kerah = false, tambahan = [], aksesoris = [], pusat = 0, ramping = 1 }) {
  const G = bentukOrang(alat), W = warnaOrang(alat), g = new THREE.Group(), badan = new THREE.Group(), kepala = new THREE.Group(), m = (geo, mat, y = 0, sx = 1) => { const q = new THREE.Mesh(geo, mat); q.position.y = y; q.scale.set(sx, 1, sx); return q; };
  badan.position.y = pusat; kepala.position.y = LEHER - pusat; const isi = kepalaOrang(alat, { kulit, rambut, gaya, kain, muka }); for (const q of [...isi, ...aksesoris]) { q.position.y += 0.125; kepala.add(q); }
  badan.add(m(G.pinggul, celana, -pusat, ramping), m(G.torso, baju, -pusat, ramping), m(G.leher, kulit, LEHER - pusat), kepala); if (sabuk) badan.add(m(G.sabuk, sabuk, -pusat, ramping)); if (kerah) badan.add(m(G.kerah, baju, -pusat));
  for (const q of tambahan) { q.position.y -= pusat; badan.add(q); }
  const S = sepatu ?? W.sepatu[0], kaki = [], lutut = [], tangan = [];
  for (const a of [-1, 1]) {
    const k = new THREE.Group(), l = new THREE.Group(), t = new THREE.Group(); k.position.set(a * 0.082 * ramping, PINGGUL, 0); l.position.y = -LUTUT; k.add(m(G.paha, celana), l); l.add(m(G.betis, celana), m(G.sepatu, S)); g.add(k); kaki.push(k); lutut.push(l);
    t.position.set(a * 0.196 * ramping, 1.385 - pusat, 0); t.add(...(lengan === 'panjang' ? [m(G.lenganPanjang, baju)] : [m(G.lengan, kulit), m(G.lenganPendek, baju)]), m(G.tangan, kulit)); badan.add(t); tangan.push(t);
  }
  g.add(badan); return { g, badan, kepala, kaki, lutut, tangan };
}

// Orang siap pakai: tiap bagian yang bergerak sendiri digabung jadi satu mesh.
export default function orang(alat, opsi) {
  const { padatkan } = alat, h = rangkaOrang(alat, opsi);
  h.badan.remove(...h.tangan); padatkan(h.badan); h.badan.add(...h.tangan);
  if (opsi.kerumunan) { // orang banyak yang berdiri: kedua kakinya cukup satu mesh, dipisah lagi begitu dia berjalan
    const diam = new THREE.Group(); for (const k of h.kaki) diam.add(k.clone()); padatkan(diam); diam.remove(...diam.children.filter((c) => !c.isMesh)); diam.visible = false; h.g.add(diam);
    h.berdiri = (ya) => { if (diam.visible === ya) return; diam.visible = ya; h.kaki[0].visible = h.kaki[1].visible = !ya; };
  }
  for (let i = 0; i < 2; i++) { padatkan(h.lutut[i]); padatkan(h.kaki[i], [h.lutut[i]]); padatkan(h.tangan[i]); }
  return h;
}
