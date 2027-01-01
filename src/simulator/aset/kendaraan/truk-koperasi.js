// ASET (V4): truk putih Koperasi Rukun Makmur Desa Konoha, bak berpagar dengan muatan karung. Nama dan logonya sama dengan gedung di Menara Koperasi.
// Ukuran sekitar 2,3 x 2,6 x 6,8 m, menghadap -z, roda menyentuh y = 0. Pelat kosong, tanpa nomor.
import * as THREE from 'three';
import { selubung } from '../orang/orang.js';
import { BAK, bahanTruk, dasarTruk, pintuTruk } from './bagian/truk-dasar.js';

const PUTIH = '#f3f5fb', MERAH = '#c92f3a';

// Satu gambar untuk tulisan samping (atas), tulisan belakang (kiri bawah), dan logo pintu (kanan bawah)
const [GW, GH] = [1024, 512], SAMPING = [0, 0, 1024, 196], BELAKANG = [0, 200, 560, 312], PINTU = [600, 200, 312, 312];
function gambarNama(x) {
  x.fillStyle = PUTIH; x.fillRect(0, 0, GW, GH);
  const logo = (cx, cy, s) => { // rumah dengan lingkaran merah
    x.save(); x.translate(cx, cy); x.scale(s, s); x.lineJoin = 'round';
    x.fillStyle = '#f0a35a'; x.strokeStyle = '#7a3a22'; x.lineWidth = 4; x.beginPath(); x.roundRect(-40, -12, 80, 60, 8); x.fill(); x.stroke();
    x.fillStyle = '#d5573a'; x.beginPath(); x.rect(20, -52, 13, 28); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(-56, -6); x.lineTo(0, -58); x.lineTo(56, -6); x.lineTo(48, 5); x.lineTo(0, -40); x.lineTo(-48, 5); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#d9dde6'; x.beginPath(); x.arc(0, 11, 34, 0, Math.PI * 2); x.fill(); x.fillStyle = '#d3232e'; x.beginPath(); x.arc(0, 11, 28, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#1b1416'; x.beginPath(); x.arc(0, 11, 5, 0, Math.PI * 2); x.fill();
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 - Math.PI / 2; x.beginPath(); x.arc(Math.cos(a) * 17, 11 + Math.sin(a) * 17, 5, 0, Math.PI * 2); x.fill(); }
    x.restore();
  };
  const tulis = (t, cx, cy, ukuran, warna, rata = 'left') => { x.font = `700 ${ukuran}px "League Spartan", sans-serif`; x.textAlign = rata; x.textBaseline = 'middle'; x.fillStyle = warna; x.fillText(t, cx, cy + ukuran * 0.06); return x.measureText(t).width; };
  // RUKUN merah, MAKMUR putih di atas kotak merah
  const rukunMakmur = (cx, cy, ukuran) => { const a = tulis('RUKUN', cx, cy, ukuran, MERAH) + ukuran * 0.22, b = x.measureText('MAKMUR').width; x.fillStyle = MERAH; x.beginPath(); x.roundRect(cx + a, cy - ukuran * 0.56, b + ukuran * 0.36, ukuran * 1.12, ukuran * 0.14); x.fill(); tulis('MAKMUR', cx + a + ukuran * 0.18, cy, ukuran, '#ffffff'); return a + b + ukuran * 0.36; };
  const lebarRM = (ukuran) => { x.font = `700 ${ukuran}px "League Spartan", sans-serif`; return x.measureText('RUKUN').width + x.measureText('MAKMUR').width + ukuran * 0.58; };
  logo(104, 98, 1.45); tulis('KOPERASI', 206, 48, 58, '#161b2b'); tulis('DESA KONOHA', 206 + x.measureText('KOPERASI').width + 28, 50, 40, '#161b2b'); rukunMakmur(206, 134, 92);
  logo(280, 262, 1.05); tulis('KOPERASI', 280, 354, 50, '#161b2b', 'center'); const l = lebarRM(60); rukunMakmur(280 - l / 2, 414, 60); tulis('DESA KONOHA', 280, 476, 40, '#161b2b', 'center');
  logo(756, 356, 2.3);
}
const tempelGambar = ([px, py, pw, ph], w, h) => { // bidang yang menampilkan satu potongan gambar
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (px + uv.getX(i) * pw) / GW, 1 - (py + (1 - uv.getY(i)) * ph) / GH); return g;
};

export default function trukKoperasi(alat) {
  const { PI, Rakit, sekali, bidang, bayang, std, gabungGeo } = alat, { z: BZ, panjang: BP, bawah: B0 } = BAK;
  const k = new Rakit(), kabin = dasarTruk(k, { lis: 'merah' }), D = 1.5, T = 2.26, zD = BZ - BP / 2, zB = BZ + BP / 2, h = D - B0;
  // dinding bawah penuh dengan lis merah, lantai, dan papan merah di balik pagar
  for (const a of [-1, 1]) k.kotak('bak', 0.06, h, BP, a * 1.1, B0 + h / 2, BZ).kotak('merah', 0.02, 0.05, BP - 0.1, a * 1.125, B0 + 0.06, BZ).kotak('merah', 0.02, 0.35, BP - 0.16, a * 1.045, D + 0.24, BZ);
  k.kotak('bak', 2.24, h, 0.06, 0, B0 + h / 2, zD + 0.03).kotak('bak', 2.24, h, 0.06, 0, B0 + h / 2, zB - 0.03).kotak('lantai', 2.14, 0.06, BP - 0.1, 0, B0 + 0.03, BZ);
  // pagar: tiang dan tiga bilah di samping, dua bilah di belakang, gawang di atas kabin
  for (const a of [-1, 1]) {
    for (let i = 0; i < 9; i++) k.kotak('bak', 0.045, T - B0, 0.07, a * 1.115, (T + B0) / 2, zD + 0.04 + (i * (BP - 0.08)) / 8);
    for (const y of [D + 0.14, D + 0.38, T - 0.04]) k.kotak('bak', 0.04, 0.1, BP, a * 1.1, y, BZ);
    k.kotak('bak', 0.06, 0.24, 0.07, a * 1.1, T + 0.1, zD + 0.04);
  }
  for (const z of [zD + 0.03, zB - 0.03]) for (const y of [D + 0.14, D + 0.38, T - 0.04]) k.kotak('bak', 2.2, z > 0 ? 0.05 : 0.09, 0.045, 0, y, z);
  k.kotak('bak', 2.26, 0.07, 0.07, 0, T + 0.21, zD + 0.04); for (const x of [-0.55, 0, 0.55]) k.kotak('bak', 0.05, T - D, 0.045, x, (T + D) / 2, zB - 0.03);
  // pintu belakang berbingkai merah di kiri dan kanan tulisan
  for (const a of [-1, 1]) k.tambah('merah', new THREE.PlaneGeometry(0.4, h - 0.13), a * 0.83, B0 + h / 2, zB + 0.004).tambah('bak', new THREE.PlaneGeometry(0.35, h - 0.18), a * 0.83, B0 + h / 2, zB + 0.007);
  // pelindung samping dengan pemantul kuning-merah
  for (const a of [-1, 1]) {
    k.kotak('bak', 0.04, 0.07, 2.3, a * 1.08, 0.7, 0.02).kotak('bak', 0.04, 0.07, 2.1, a * 1.08, 0.46, 0.02);
    for (const z of [-1.0, 0, 1.0]) k.kotak('bak', 0.04, 0.42, 0.06, a * 1.07, 0.66, z + 0.02);
    for (let i = 0; i < 6; i++) k.tambah(i % 2 ? 'merahRef' : 'pelatKuning', new THREE.PlaneGeometry(0.2, 0.045), a * 1.104, 0.7, -0.92 + i * 0.38, 0, (a * PI) / 2);
  }
  // muatan karung beras dan pupuk, tidak lebih tinggi dari pagarnya
  const karung = selubung([[0.5, 0.12, 0.05, 0.05], [0.42, 0.28, 0.1, 0.12], [-0.42, 0.28, 0.1, 0.12], [-0.5, 0.12, 0.05, 0.05]], 6, { tumpul: 0.8, atas: true, bawah: true }).rotateX(-PI / 2);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.tambah((i + j) % 3 ? 'karungA' : 'karungB', karung, -0.66 + j * 0.66, D + 0.36 + (j % 2) * 0.05 + (i % 2) * 0.05, zD + 0.68 + i * 1.12, 0.04 * ((i % 3) - 1), 0.08 * ((j % 3) - 1));
  k.kotak('karungG', 1.98, 0.9, BP - 0.3, 0, B0 + 0.5, BZ);

  const nama = sekali('namaKoperasiV4', () => std('#ffffff', 0.55, 0, { map: bidang(GW, GH, gambarNama) }));
  const papan = [tempelGambar(BELAKANG, 1.06, 0.59).translate(0, B0 + h / 2, zB + 0.006)];
  for (const a of [-1, 1]) {
    papan.push(tempelGambar(SAMPING, 2.9, 0.5).rotateY((a * PI) / 2).translate(a * 1.1385, B0 + h / 2 + 0.03, BZ));
    const [x, y, z] = kabin.titik(a > 0 ? 'kanan' : 'kiri', -0.12, 0.42); papan.push(tempelGambar(PINTU, 0.25, 0.25).rotateY((a * PI) / 2).translate(x + a * 0.012, y, z));
  }
  const g = k.jadi({ ...bahanTruk(alat, PUTIH), bak: std(PUTIH, 0.55), merah: std(MERAH, 0.5), lantai: std('#6b7080', 0.8), karungA: std('#e8e0cc', 0.9), karungB: std('#c9d8c4', 0.9), karungG: std('#8e8874', 0.95) });
  g.add(new THREE.Mesh(gabungGeo(papan), nama), bayang(2.25, 6.85));
  g.userData.pintu = pintuTruk(alat);
  return g;
}
