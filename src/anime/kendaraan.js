// Kendaraan V2 (anime 2D): benda bersudut dengan garis tinta tebal dan tiga nada warna. Menghadap -z, roda di y = 0.
// Ukurannya mengikuti LEBAR dan PANJANG di totot.js, supaya senggolannya pas dengan yang dilihat.
import { PI, TINTA, cap, dadu, diMuka, gelap, kotak, petak, prisma, tempel, terang } from './kanvas.js';
import { motorBelakang, motorSamping } from './orang.js';

const KACA = '#2c4a7c', KACA_T = '#5f8fd0', KILAP = 'rgba(255,255,255,.72)', MERAH = '#ff3b4e';
const ban = (x, z, l = 0.24, r = 0.34) => { const p = (a, b) => ({ p: [a, 0.02, z, a, r * 1.7, z, b, r * 1.7, z, b, 0.02, z], w: '#241d3d' }); return [p(-x - l / 2, -x + l / 2), p(x - l / 2, x + l / 2)]; };
function roda(P, w, z, r = 0.34) { // roda di kedua sisi badan
  const n = P.length, lingkar = (s, j, c) => ({ m: s < 0 ? n : n + 1, p: Array.from({ length: 12 }, (_, i) => [s * w, r + Math.sin((i / 12) * PI * 2) * j, z + Math.cos((i / 12) * PI * 2) * j]).flat(), w: c });
  return [-1, 1].flatMap((s) => [lingkar(s, r * 1.12, '#1b1532'), lingkar(s, r * 0.55, '#d4d9ea')]);
}
const sisi = (P, titik, w) => [-1, 1].map((s) => ({ m: s < 0 ? P.length : P.length + 1, p: titik.flatMap(([z, y, x]) => [s * x, y, z]), w })); // gambar di kedua samping
const kilap = (P, i, u = -0.6) => [tempel(P, i, [[u, 0.05], [u + 0.28, 0.95], [u + 0.5, 0.95], [u + 0.22, 0.05]], KILAP), tempel(P, i, [[u + 0.34, 0.05], [u + 0.62, 0.95], [u + 0.7, 0.95], [u + 0.42, 0.05]], KILAP)];
const plat = (P, i, v, teks, w = 0.27) => { const [, y, z] = diMuka(P, i, 0, v); return [{ m: i, p: [-w, y - 0.08, z + 0.01, -w, y + 0.08, z + 0.01, w, y + 0.08, z + 0.01, w, y - 0.08, z + 0.01], w: '#f7f2dc', garis: TINTA, tebal: 0.03 }, { m: i, teks, di: [0, y, z + 0.02], tinggi: 0.17, w: TINTA, muat: w * 1.8, mulai: 26 }]; };
const nomor = (n) => `KN ${1000 + ((dadu(n, 7) * 8999) | 0)}`;

// ===== sedan dan SUV =====
function mobil(warna, { tinggi = 1.44, suv = false, n = 0 } = {}) {
  const L = suv ? 2.28 : 2.34, b = suv ? 1.02 : 0.9;
  const P = [[L - 0.08, 0.3, 0.8], [L, 0.52, 0.84], [L - 0.06, b, 0.82], [L - 0.3, b + 0.07, 0.84], [-0.95, b + 0.08, 0.88], [-L + 0.25, b - 0.08, 0.82], [-L, 0.6, 0.78], [-L + 0.06, 0.3, 0.76]];
  const K = suv ? [[L - 0.18, b + 0.05, 0.78], [L - 0.5, tinggi, 0.66], [-0.5, tinggi, 0.66], [-1.2, b + 0.06, 0.78]] : [[1.72, b + 0.06, 0.76], [0.98, tinggi, 0.6], [-0.28, tinggi, 0.6], [-1.12, b + 0.06, 0.76]];
  const badan = prisma(P, warna, { bawah: ban(0.66, L - 0.5), hiasan: [
    petak(P, 0, -0.96, 0.96, 0.1, 0.8, gelap(warna, 0.55)), petak(P, 1, -0.97, -0.52, 0.46, 0.84, MERAH), petak(P, 1, 0.52, 0.97, 0.46, 0.84, MERAH), petak(P, 1, -0.93, -0.74, 0.58, 0.74, '#ffd0c4'), petak(P, 1, 0.74, 0.93, 0.58, 0.74, '#ffd0c4'), ...plat(P, 1, 0.52, nomor(n)),
    ...sisi(P, [[1.9, b - 0.12, 0.89], [1.9, b - 0.06, 0.89], [-1.9, b - 0.1, 0.88], [-1.9, b - 0.15, 0.88]], terang(warna, 0.12)), ...roda(P, 0.89, 1.42), ...roda(P, 0.87, -1.45),
  ] });
  const kabin = prisma(K, warna, { muka: { 0: gelap(warna, 0.2), 2: KACA_T }, sisi: gelap(warna, 0.3), hiasan: [
    petak(K, 0, -0.9, 0.9, 0.1, 0.9, KACA), ...kilap(K, 0), ...(suv ? [petak(K, 1, -0.86, -0.78, 0.04, 0.96, '#d4d9ea'), petak(K, 1, 0.78, 0.86, 0.04, 0.96, '#d4d9ea')] : [petak(K, 1, -0.5, 0.5, 0.1, 0.5, terang(warna, 0.42))]),
    ...sisi(K, suv ? [[L - 0.36, b + 0.13, 0.785], [L - 0.62, tinggi - 0.08, 0.685], [-0.48, tinggi - 0.08, 0.685], [-1, b + 0.13, 0.785]] : [[1.42, b + 0.13, 0.755], [0.92, tinggi - 0.08, 0.63], [-0.26, tinggi - 0.08, 0.63], [-0.92, b + 0.13, 0.755]], KACA),
    ...sisi(K, [[0.36, b + 0.1, 0.77], [0.3, tinggi - 0.05, 0.655], [0.2, tinggi - 0.05, 0.655], [0.24, b + 0.1, 0.77]], gelap(warna, 0.3)),
  ] });
  const spion = (s) => kotak(s < 0 ? -1.04 : 0.84, s < 0 ? -0.84 : 1.04, b + 0.06, b + 0.24, -0.66, -0.84, warna);
  return [spion(-1), spion(1), badan, kabin];
}
// ===== angkot =====
function angkot(warna, n) {
  const P = [[2.0, 0.32, 0.8], [2.06, 0.86, 0.82], [1.94, 1.74, 0.76], [1.68, 1.9, 0.7], [-1.15, 1.9, 0.7], [-1.62, 1.18, 0.78], [-2.04, 0.92, 0.78], [-2.06, 0.32, 0.76]], strip = '#fff3cf';
  return [prisma(P, warna, { muka: { 5: KACA_T }, bawah: ban(0.62, 1.7), hiasan: [
    petak(P, 0, -0.96, 0.96, 0.05, 0.42, gelap(warna, 0.55)), petak(P, 0, -1, 1, 0.74, 0.98, strip), petak(P, 1, -0.86, 0.86, 0.34, 0.92, KACA), ...kilap(P, 1), petak(P, 0, -0.96, -0.72, 0.44, 0.72, MERAH), petak(P, 0, 0.72, 0.96, 0.44, 0.72, MERAH), ...plat(P, 0, 0.56, nomor(n)),
    petak(P, 1, -0.6, 0.6, 0.05, 0.27, '#fff'), { m: 1, teks: ['07 PASAR - BALAI', '08 STASIUN - ALUN2', '12 TERMINAL - PASAR'][n % 3], di: [0, 1.0, 2.07], tinggi: 0.15, w: '#c8283c', muat: 0.9, mulai: 24 },
    petak(P, 3, -0.7, 0.7, 0.12, 0.2, gelap(warna, 0.2)), petak(P, 3, -0.7, 0.7, 0.45, 0.53, gelap(warna, 0.2)), petak(P, 3, -0.7, 0.7, 0.78, 0.86, gelap(warna, 0.2)),
    ...sisi(P, [[1.66, 1.16, 0.81], [1.5, 1.68, 0.77], [-1.02, 1.68, 0.73], [-1.32, 1.16, 0.8]], KACA), ...sisi(P, [[2.02, 0.84, 0.83], [2.02, 0.98, 0.83], [-1.9, 0.98, 0.79], [-1.95, 0.84, 0.79]], strip), ...roda(P, 0.83, 1.25), ...roda(P, 0.8, -1.3),
  ] })];
}
// ===== truk =====
const BAK = ['Rindu tapi macet', 'Pelan asal sampai', 'Sabar, bos!', 'Ingat, pajak dari kami'];
function truk(warna, muatan, n) {
  const kab = [[-1.42, 0.5, 1.0], [-1.42, 2.2, 0.95], [-1.62, 2.36, 0.9], [-2.7, 2.34, 0.9], [-3.24, 1.46, 0.98], [-3.36, 0.5, 0.98]], w = 1.1, a = -1.24, b = 3.42;
  const kabin = prisma(kab, warna, { muka: { 3: KACA_T }, hiasan: [petak(kab, 0, -0.6, 0.6, 0.6, 0.9, KACA), ...sisi(kab, [[-1.7, 1.45, 0.985], [-1.75, 2.1, 0.96], [-2.6, 2.1, 0.96], [-2.95, 1.45, 0.985]], KACA), ...roda(kab, 1.0, -2.5, 0.42)] });
  const rangka = kotak(-0.95, 0.95, 0.42, 0.78, b - 0.06, a, '#3b3560', { bawah: [...ban(0.72, 2.9, 0.42, 0.42)], hiasan: [...[-1, 1].map((s) => ({ m: 0, p: [s * 0.55, 0.52, b, s * 0.55, 0.7, b, s * 0.92, 0.7, b, s * 0.92, 0.52, b], w: MERAH })), { m: 0, p: [-0.3, 0.5, b, -0.3, 0.7, b, 0.3, 0.7, b, 0.3, 0.5, b], w: '#ffd94f' }, { m: 0, teks: nomor(n), di: [0, 0.6, b + 0.02], tinggi: 0.17, w: TINTA, muat: 0.54, mulai: 26 }] });
  const lingkar = (z) => [-1, 1].flatMap((s) => [1.12, 0.5].map((k, i) => ({ m: s < 0 ? 4 : 5, p: Array.from({ length: 12 }, (_, q) => [s * (w + 0.01), 0.42 + Math.sin((q / 6) * PI) * 0.42 * k, z + Math.cos((q / 6) * PI) * 0.42 * k]).flat(), w: i ? '#d4d9ea' : '#1b1532' })));
  if (muatan === 'sawit') {
    const kayu = '#c98445', isi = [], bak = kotak(-w, w, 0.78, 1.95, b, a, kayu, { muka: { 1: '#4a2a3e' }, hiasan: [
      ...[0.98, 1.24, 1.5, 1.76].map((y) => ({ m: 0, p: [-w, y - 0.02, b, -w, y + 0.02, b, w, y + 0.02, b, w, y - 0.02, b], w: gelap(kayu, 0.4) })), { m: 0, p: [-0.86, 1.06, b, -0.86, 1.68, b, 0.86, 1.68, b, 0.86, 1.06, b], w: '#2f8f5b', garis: TINTA }, { m: 0, teks: BAK[n % BAK.length], di: [0, 1.37, b + 0.02], tinggi: 0.3, w: '#fff6d8', muat: 1.56 },
      ...[0, 1, 2, 3].flatMap((i) => sisi([0, 0, 0, 0], [[b - 0.3 - i * 1.15, 0.8, w], [b - 0.3 - i * 1.15, 1.95, w], [b - 0.42 - i * 1.15, 1.95, w], [b - 0.42 - i * 1.15, 0.8, w]], gelap(kayu, 0.5))), ...lingkar(2.3) ] });
    // tandan sawit menggunung: gumpalan bersudut merah jingga
    for (let i = 0; i < 9; i++) { const z = a + 0.45 + ((i % 5) / 4) * (b - a - 0.9), x = (dadu(i, 3) - 0.5) * 1.3, y = 1.8 + dadu(i, 5) * 0.24, r = 0.52, k = ['#d8452c', '#a8283a', '#ef7a2c'][i % 3];
      isi.push(prisma([[z + r, y, 0.28], [z + r * 0.86, y + 0.42, 0.42], [z + r * 0.3, y + 0.68, 0.34], [z - r * 0.4, y + 0.66, 0.32], [z - r * 0.9, y + 0.36, 0.4], [z - r, y, 0.28]], k, { hiasan: [] }));
      const t = isi.at(-1); for (let q = 0; q < t.titik.length; q += 3) t.titik[q] += x; t.hiasan = [[0, -0.4, 0.5], [0, 0.35, 0.3], [1, -0.2, 0.4], [1, 0.45, 0.65], [2, 0, 0.4]].map(([m, u, v]) => { const [px, py, pz] = diMuka(t.P, m, u, v); return { m, kecil: 14, p: [px + x - 0.07, py, pz, px + x, py + 0.07, pz - 0.02, px + x + 0.07, py, pz, px + x, py - 0.07, pz + 0.02], w: i % 2 ? '#ffb347' : '#3a1230' }; }); t.z = z; }
    return [kabin, rangka, bak, ...isi.sort((p, q) => p.z - q.z)];
  }
  const kop = muatan === 'koperasi', dasar = kop ? '#f7f4ee' : warna, atas = kop ? 2.5 : 2.85;
  const box = kotak(-w, w, 0.78, atas, b, a, dasar, { hiasan: [
    ...(kop ? [{ m: 0, p: [-w, 0.78, b, -w, 1.3, b, w, 1.3, b, w, 0.78, b], w: '#e0364a' }, ...sisi([0, 0, 0, 0], [[b, 0.78, w], [b, 1.3, w], [a, 1.3, w], [a, 0.78, w]], '#c12b45'), { m: 0, teks: ['KOPERASI', 'KONOHA'], di: [0, 1.88, b + 0.02], tinggi: 0.36, w: '#e0364a', muat: 1.7 }, { m: 0, teks: BAK[n % BAK.length], di: [0, 1.04, b + 0.02], tinggi: 0.24, w: '#fff', muat: 1.8 }]
      : [{ m: 0, p: [-0.02, 0.86, b, -0.02, 2.75, b, 0.02, 2.75, b, 0.02, 0.86, b], w: gelap(dasar, 0.5) }, { m: 0, p: [-0.92, 1.72, b, -0.92, 2.6, b, 0.92, 2.6, b, 0.92, 1.72, b], w: '#fff6d8', garis: TINTA }, { m: 0, teks: ['PAKET KILAT', '(kalau ga macet)'], di: [0, 2.16, b + 0.02], tinggi: 0.29, w: '#c8283c', muat: 1.66 }, { m: 0, teks: BAK[(n + 1) % BAK.length], di: [0, 1.24, b + 0.02], tinggi: 0.24, w: '#fff', muat: 1.7 }]),
    ...[-1, 1].map((s) => ({ m: s < 0 ? 4 : 5, teks: kop ? 'KOPERASI KONOHA' : 'PAKET KILAT', di: [s * (w + 0.01), kop ? 1.9 : 1.9, (a + b) / 2], sisi: s, tinggi: 0.5, w: kop ? '#e0364a' : '#fff6d8', muat: 4 })), ...lingkar(2.3),
  ] });
  return [kabin, rangka, box];
}

// ===== K 1: sedan panjang hitam =====
export const K1 = (() => {
  const c = '#232448', P = [[2.56, 0.3, 0.9], [2.66, 0.54, 0.94], [2.6, 0.96, 0.92], [2.34, 1.04, 0.94], [-1.2, 1.06, 0.98], [-2.4, 0.94, 0.92], [-2.66, 0.62, 0.88], [-2.58, 0.3, 0.86]], K = [[2.02, 1.03, 0.84], [1.2, 1.5, 0.67], [-0.42, 1.5, 0.67], [-1.36, 1.04, 0.84]], krom = '#e6ebf8';
  const badan = prisma(P, c, { muka: { 1: '#2b2c56', 3: '#4a4d8c', 4: '#4a4d8c' }, bawah: ban(0.72, 2.06, 0.28), hiasan: [
    petak(P, 0, -0.97, 0.97, 0.05, 0.6, '#14122a'), petak(P, 1, -0.98, -0.5, 0.55, 0.8, MERAH), petak(P, 1, 0.5, 0.98, 0.55, 0.8, MERAH), petak(P, 1, -0.95, -0.72, 0.62, 0.74, '#ffd6cc'), petak(P, 1, 0.72, 0.95, 0.62, 0.74, '#ffd6cc'), petak(P, 1, -0.48, 0.48, 0.84, 0.91, krom), petak(P, 0, -0.9, -0.56, 0.3, 0.7, krom), petak(P, 0, 0.56, 0.9, 0.3, 0.7, krom),
    { m: 1, p: [-0.36, 0.56, 2.68, -0.36, 0.83, 2.65, 0.36, 0.83, 2.65, 0.36, 0.56, 2.68], w: '#fff7d6', garis: TINTA, tebal: 0.045 }, { m: 1, teks: 'K 1', di: [0, 0.695, 2.69], tinggi: 0.29, w: '#c8283c', muat: 0.6, mulai: 14 },
    petak(P, 3, -0.72, -0.5, 0.02, 0.98, 'rgba(255,255,255,.18)'), ...sisi(P, [[2.3, 0.86, 0.95], [2.3, 0.92, 0.95], [-2.2, 0.86, 0.95], [-2.2, 0.8, 0.95]], krom), ...roda(P, 0.97, 1.6, 0.36), ...roda(P, 0.97, -1.66, 0.36),
  ] });
  const kabin = prisma(K, c, { muka: { 1: '#4a4d8c', 2: KACA_T }, hiasan: [
    petak(K, 0, -0.9, 0.9, 0.12, 0.9, '#27406f'), ...kilap(K, 0), ...sisi(K, [[1.7, 1.13, 0.83], [1.12, 1.42, 0.71], [-0.38, 1.42, 0.71], [-1.12, 1.13, 0.83]], '#27406f'), ...sisi(K, [[0.44, 1.1, 0.84], [0.38, 1.46, 0.7], [0.24, 1.46, 0.7], [0.3, 1.1, 0.84]], c),
  ] });
  const spion = (s) => kotak(s < 0 ? -1.14 : 0.94, s < 0 ? -0.94 : 1.14, 1.06, 1.26, -0.8, -0.98, c);
  return { bagian: [spion(-1), spion(1), badan, kabin], lubang: [[-0.4, 1.505, 0.72], [-0.4, 1.505, -0.1], [0.4, 1.505, -0.1], [0.4, 1.505, 0.72]] };
})();
// ===== mobil pengawal =====
export const KAWAL = (() => {
  const c = '#f4f6ff', b = '#2f4fae', [s1, s2, badan, kabin] = mobil(c, { suv: true, tinggi: 1.62, n: 3 }), P = badan.P;
  badan.hiasan.splice(1, 0, petak(P, 1, -1, 1, 0.02, 0.34, b)); badan.hiasan.push(petak(P, 4, -0.9, 0.9, 0.2, 0.75, b), ...sisi(P, [[2.2, 0.44, 0.895], [2.2, 0.72, 0.895], [-2.1, 0.72, 0.885], [-2.1, 0.44, 0.885]], b), ...roda(P, 0.9, 1.42), ...roda(P, 0.89, -1.45));
  badan.hiasan = badan.hiasan.filter((h) => !h.teks); badan.hiasan.push({ m: 1, teks: 'PATWAL', di: [0, 0.78, 2.265], tinggi: 0.17, w: TINTA, muat: 0.5, mulai: 26 });
  const lampu = kotak(-0.62, 0.62, 1.63, 1.84, 0.5, 0.14, '#c9cfe0'); // warna strobonya diganti tiap kedip
  return { bagian: [s1, s2, badan, kabin], lampu };
})();
export function warnaStrobo(merah, nyala) {
  const m = nyala ? (merah ? '#ff4d5e' : '#7a3048') : '#c84a5c', b = nyala ? (merah ? '#31508f' : '#5aa8ff') : '#4a72b8', q = KAWAL.lampu;
  const bidang = (x0, x1, w) => [0, 1].map((i) => ({ m: i, p: i ? [x0, 1.84, 0.5, x0, 1.84, 0.14, x1, 1.84, 0.14, x1, 1.84, 0.5] : [x0, 1.63, 0.5, x0, 1.84, 0.5, x1, 1.84, 0.5, x1, 1.63, 0.5], w: i ? terang(w, 0.35) : w }));
  q.hiasan = [...bidang(-0.6, -0.08, m), ...bidang(0.08, 0.6, b)];
}

// ===== model tiap kendaraan warga; dibuat sekali per pilihan, lalu dipakai bersama =====
const CAT = { mobil: ['#3f7fe0', '#e0445a', '#f3f5ff', '#35a881', '#8a93b4', '#f0b23a', '#7a5cc8', '#ff8fae'], angkot: ['#2fb37a', '#ff9238', '#34a9dc', '#f2c230'], truk: ['#f0603f', '#3a86cc', '#f5bd3a', '#38a08f'], motor: ['#e8424f', '#3a7fd0', '#4a4f7c', '#f59a34', '#38a884'] };
const JAKET = ['#2f9e8f', '#e0564a', '#4a5fae', '#f0a63a', '#8c5fb0'], TAS = ['#e08b2c', null, '#3a7fd0', null, '#d8455a'], HELM = ['#f4f6ff', '#ffcf4a', '#ff7f8d', '#6fc6e8', '#3b3560'];
const gudang = new Map(), milik = new WeakMap(); let nomorK = 0;
export function modelUntuk(k) {
  const lama = milik.get(k), kunciM = k.jenis + (k.muatan ?? ''); if (lama?.kunciM === kunciM && !(lama.yl < 200 && k.y < lama.yl - 600)) { lama.yl = k.y; return lama; }
  const n = lama && lama.kunciM === kunciM ? lama.n + 5 : nomorK++, cat = CAT[k.jenis][n % CAT[k.jenis].length], suv = k.jenis === 'mobil' && n % 5 > 2, kunci = `${kunciM}|${cat}|${suv}|${n % 4}`;
  let m = gudang.get(kunci);
  if (!m) {
    if (k.jenis === 'motor') { const o = { cat, jaket: JAKET[n % 5], tas: TAS[(n * 3) % 5], helm: HELM[(n * 2) % 5] }; m = { motor: cap(1.5, 1.95, (c) => { c.scale(0.01, 0.01); motorBelakang(c, o); }), samping: cap(2.2, 2.2, (c) => { c.scale(0.01, 0.01); motorSamping(c, o); }) }; }
    else m = { bagian: k.jenis === 'truk' ? truk(cat, k.muatan, n) : k.jenis === 'angkot' ? angkot(cat, n) : mobil(cat, { suv, tinggi: suv ? 1.66 : 1.44, n }) };
    gudang.set(kunci, m);
  }
  const baru = { ...m, n, kunciM, yl: k.y, goyang: { x: 0, v: 0 } }; milik.set(k, baru); return baru;
}
export const capPatwal = () => cap(1.5, 1.95, (c) => { c.scale(0.01, 0.01); motorBelakang(c, { patwal: true, cat: '#f7f9ff', jaket: '#8a6a44' }); });
export const UJUNG = { mobil: 2.3, angkot: 2.06, truk: 3.42, motor: 0.9 }, TINGGI = { mobil: 1.9, angkot: 2.2, truk: 3.1, motor: 2.1, orang: 2.6, atap: 3.9, asasin: 4.2 }, LEBAR_M = { mobil: 1.9, angkot: 1.8, truk: 2.3, motor: 0.8 };
