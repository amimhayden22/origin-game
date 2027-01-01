// ASET (V4): truk ekspedisi berkabin membulat, bak kayu bergambar warna-warni, dan terpal melengkung.
// Ukuran sekitar 2,3 x 2,7 x 6,8 m, menghadap -z, roda menyentuh y = 0. Pelat kosong, tanpa nomor.
import * as THREE from 'three';
import { selubung } from '../orang/orang.js';
import { BAK, bahanTruk, dasarTruk, pintuTruk } from './bagian/truk-dasar.js';

export default function truk(alat, { warna = '#d9553f' } = {}) {
  const { PI, pilih, sekali, Rakit, bidang, bayang, std } = alat;
  const bakTeks = sekali('bakTrukV4', () => [
    ['SABAR YA BOS', '#f4c644', '#162044', '#c93645'], ['PELAN ASAL SAMPAI', '#f4c644', '#162044', '#246b52'], ['JANGAN DISALIP', '#f6f1df', '#a62634', '#162044'],
    ['UTAMAKAN SELAMAT', '#2e7d5b', '#fff6dc', '#f4c644'], ['REJEKI GAK KETUKER', '#e86838', '#fff8e6', '#162044'],
  ].map(([teks, latar, tinta, aksen]) => new THREE.MeshBasicMaterial({
    toneMapped: false, color: '#dadada', map: bidang(512, 200, (x, w, h) => {
      x.fillStyle = latar; x.fillRect(0, 0, w, h);
      // pemandangan sederhana di bawah tulisan: matahari dan gunung
      x.fillStyle = aksen; x.beginPath(); x.arc(w / 2, h * 0.92, 46, PI, 0); x.fill();
      x.globalAlpha = 0.85; for (const [a, b, t] of [[40, 220, 78], [w - 220, w - 40, 78], [140, 290, 52], [w - 290, w - 140, 52]]) { x.beginPath(); x.moveTo(a, h - 18); x.lineTo((a + b) / 2, h - 18 - t); x.lineTo(b, h - 18); x.closePath(); x.fill(); } x.globalAlpha = 1;
      x.strokeStyle = tinta; x.lineWidth = 12; x.strokeRect(8, 8, w - 16, h - 16); x.strokeStyle = aksen; x.lineWidth = 5; x.strokeRect(21, 21, w - 42, h - 42);
      x.fillStyle = tinta; x.font = '700 48px "League Spartan", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(teks, w / 2, h * 0.36, w - 80);
    }),
  })));

  const k = new Rakit(); dasarTruk(k);

  // bak kayu: papan berselang-seling dua warna, tiang tegak, dan lis atas-bawah
  const { z: BZ, panjang: BP, bawah: B0 } = BAK, papan = 5, tp = 0.3;
  k.kotak('lantai', 2.24, 0.12, BP, 0, B0 - 0.03, BZ);
  for (let i = 0; i < papan; i++) k.kotak(i % 2 ? 'papanB' : 'papanA', 2.2 + (i % 2) * 0.012, tp - 0.018, BP - 0.02, 0, B0 + 0.03 + tp * (i + 0.5), BZ);
  k.kotak('sarung', 2.17, tp * papan, BP - 0.06, 0, B0 + 0.03 + (tp * papan) / 2, BZ).kotak('lantai', 2.28, 0.07, BP + 0.04, 0, B0 + tp * papan + 0.05, BZ);
  for (let i = 0; i < 7; i++) for (const a of [-1, 1]) k.kotak(i % 3 ? 'tiang' : 'papanC', 0.05, tp * papan + 0.06, 0.085, a * 1.128, B0 + (tp * papan) / 2 + 0.03, BZ - BP / 2 + 0.06 + (i * (BP - 0.12)) / 6);
  // terpal: tiga lengkungan rangka terlihat di kainnya, tali di sisinya
  const yB = B0 + tp * papan + 0.06, cincin = Array.from({ length: 10 }, (_, i) => { const t = i / 9, n = 0.2 + 0.055 * Math.abs(Math.cos(t * PI * 3)) - (i % 9 ? 0 : 0.05); return [BP / 2 - 0.02 - t * (BP - 0.04), 1.1, 0.03, n]; });
  k.tambah('terpal', selubung(cincin, 10, { tumpul: 0.72, atas: true, bawah: true }).rotateX(-PI / 2), 0, yB, BZ);
  for (let i = 0; i < 4; i++) for (const a of [-1, 1]) k.kotak('tali', 0.012, 0.34, 0.02, a * 1.142, yB - 0.13, BZ - 1.95 + i * 1.3, 0.35);

  const w = new THREE.Color(warna), muda = w.clone().lerp(new THREE.Color('#f4ead0'), 0.72);
  const g = k.jadi({ ...bahanTruk(alat, warna), papanA: std(muda, 0.78), papanB: std(w.clone().multiplyScalar(0.8), 0.72), papanC: std('#f0b828', 0.6), tiang: std('#3a4358', 0.6, 0.3), lantai: std('#6d4a30', 0.86), terpal: std('#345878', 0.88), tali: std('#e9dcbc', 0.9) });
  const t = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 0.8), pilih(bakTeks)); t.position.set(0, B0 + 0.03 + (tp * papan) / 2 + 0.05, BZ + BP / 2 + 0.012);
  g.add(t, bayang(2.25, 6.85));
  g.userData.pintu = pintuTruk(alat);
  return g;
}
