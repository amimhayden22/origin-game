import * as THREE from 'three';
import { buatAlat } from './alat.js';
import * as A from './aset/index.js';
import angkot from './aset/kendaraan/angkot.js';
import motorWarga from './aset/kendaraan/motor-warga.js';
import sedan from './aset/kendaraan/sedan.js';
import suv from './aset/kendaraan/suv.js';
import trukKoperasi from './aset/kendaraan/truk-koperasi.js';
import trukSawit from './aset/kendaraan/truk-sawit.js';
import truk from './aset/kendaraan/truk.js';
import pistolAir from './aset/barang/pistol-air.js';

// Daftar aset untuk halaman pratinjau (aset.html) dan pemeriksa (npm run cek:aset). Tidak ikut ke game yang tayang.
//   ukuran   = [lebar, tinggi, panjang] yang diharapkan dalam meter, boleh meleset 25%
//   segitiga = batas jumlah segitiga, supaya tetap lancar di HP
//   gambar   = batas jumlah mesh (tiap mesh = satu kali gambar)
//   lantai   = true kalau bagian bawahnya harus menyentuh y = 0
//   wajib    = bagian yang dipakai mesin game; tanpa itu game-nya error
//   gerak    = contoh gerakan di pratinjau, untuk memastikan titik putarnya benar
const orang = ['g', 'badan', 'kaki.0', 'kaki.1', 'lutut.0', 'lutut.1', 'tangan.0', 'tangan.1'];
// lutut dan rumpun belum ada di V2 dan V3, yang juga ditampilkan lewat daftar ini di aset.html
const jalan = (h, t) => { const l = Math.sin(t * 5) * 0.6; h.kaki[0].rotation.x = l; h.kaki[1].rotation.x = -l; if (h.lutut) { h.lutut[0].rotation.x = -Math.max(0, Math.cos(t * 5)) * 0.8; h.lutut[1].rotation.x = -Math.max(0, -Math.cos(t * 5)) * 0.8; } h.tangan[0].rotation.x = -l * 0.7; h.tangan[1].rotation.x = l * 0.7; };
const satu = ({ geo, bahan }) => new THREE.Mesh(geo, bahan), pohon = (p) => new THREE.Group().add(new THREE.Mesh(p.batang, p.bahanBatang), new THREE.Mesh(p.daun, p.bahanDaun));
const angin = (h, t, alat) => { A.anginPohon(alat).value = t; };

export const ASET = {
  'mobil-pejabat': { grup: 'Kendaraan', nama: 'Mobil pejabat K 1', berkas: 'kendaraan/mobil-pejabat.js', buat: A.mobilPejabat, ukuran: [2.32, 1.54, 5.22], segitiga: 16000, gambar: 14, lantai: true, wajib: ['userData.bendera.0', 'userData.bendera.1', 'userData.pintu', 'userData.bukaAtap', 'userData.dada.z', 'userData.dada.tinggi'], gerak: (h, t) => { const u = h.userData; u.bukaAtap(Math.max(0, Math.sin(t))); const b = 0.5 - 0.5 * Math.cos(t); if (u.bukaPintu) u.bukaPintu(b); else { u.pintu.visible = true; u.pintu.rotation.y = b; } u.bendera.forEach((b) => { b.rotation.y = Math.sin(t * 9) * 0.22; }); } },
  'mobil-patwal': { grup: 'Kendaraan', nama: 'Mobil patwal', berkas: 'kendaraan/mobil-patwal.js', buat: A.mobilPatwal, ukuran: [2.3, 1.65, 4.92], segitiga: 14000, gambar: 8, lantai: true, wajib: ['userData.strobo.0'] },
  'motor-patwal': { grup: 'Kendaraan', nama: 'Motor patwal', berkas: 'kendaraan/motor-patwal.js', buat: A.motorPatwal, ukuran: [1, 1.92, 2], segitiga: 8000, gambar: 9, lantai: true, wajib: ['userData.bahu', 'userData.siku', 'userData.sisi', 'userData.strobo.0'], gerak: (h, t) => { const { bahu, siku, sisi } = h.userData; bahu.rotation.set(0.34, 0, sisi * (1.86 + Math.sin(t * 6) * 0.24)); siku.rotation.set(0.1, 0, sisi * (0.38 + Math.sin(t * 6) * 0.5)); } },
  sedan: { grup: 'Kendaraan', nama: 'Sedan warga', berkas: 'kendaraan/sedan.js', buat: sedan, ukuran: [2.1, 1.48, 4.42], segitiga: 5000, gambar: 5, lantai: true },
  suv: { grup: 'Kendaraan', nama: 'SUV warga', berkas: 'kendaraan/suv.js', buat: suv, ukuran: [2.2, 1.78, 4.62], segitiga: 5500, gambar: 5, lantai: true },
  angkot: { grup: 'Kendaraan', nama: 'Angkot', berkas: 'kendaraan/angkot.js', buat: angkot, ukuran: [2, 1.95, 4.2], segitiga: 5500, gambar: 5, lantai: true },
  truk: { grup: 'Kendaraan', nama: 'Truk', berkas: 'kendaraan/truk.js', buat: truk, ukuran: [2.33, 2.7, 6.86], segitiga: 6000, gambar: 5, lantai: true },
  'truk-sawit': { grup: 'Kendaraan', nama: 'Truk sawit', berkas: 'kendaraan/truk-sawit.js', buat: trukSawit, ukuran: [2.33, 2.7, 6.86], segitiga: 6000, gambar: 5, lantai: true },
  'truk-koperasi': { grup: 'Kendaraan', nama: 'Truk koperasi', berkas: 'kendaraan/truk-koperasi.js', buat: trukKoperasi, ukuran: [2.33, 2.7, 6.86], segitiga: 6000, gambar: 5, lantai: true },
  'motor-warga': { grup: 'Kendaraan', nama: 'Motor warga', berkas: 'kendaraan/motor-warga.js', buat: motorWarga, ukuran: [0.72, 1.9, 2], segitiga: 5000, gambar: 7, lantai: true, wajib: ['userData.pengendara', 'userData.ciri'] },

  pejabat: { grup: 'Orang', nama: 'Pejabat (akhir permainan)', berkas: 'orang/pejabat.js', buat: A.pejabat, ukuran: [0.6, 1.93, 0.33], segitiga: 5000, gambar: 7, lantai: true, wajib: orang, gerak: jalan },
  'pejabat-atap': { grup: 'Orang', nama: 'Pejabat (dada dari atap)', berkas: 'orang/pejabat-atap.js', buat: A.pejabatAtap, ukuran: [0.72, 1.8, 0.4], segitiga: 12000, gambar: 26, wajib: ['g', 'badan', 'kepala', 'lengan.0.bahu', 'lengan.0.siku', 'lengan.0.telapak', 'lengan.1.bahu', 'lengan.1.siku', 'lengan.1.telapak', 'belepotan'], gerak: (h, t) => { h.lengan[1].bahu.rotation.set(0.22, 0, 1.95); h.lengan[1].siku.rotation.set(0.05, 0, 1.05 + Math.sin(t * 7) * 0.36); h.kepala.rotation.y = Math.sin(t) * 0.7; h.badan.rotation.y = Math.sin(t) * 0.4; const jenis = ['', 'telur', '', 'tomat', '', 'sandal', '', 'air'][Math.floor(t / 2) % 8], lama = t % 2; h.lengan[0].bahu.rotation.set(0.12, 0, -0.62); h.lengan[0].siku.rotation.set(0.1, 0, 0.42); h.lengan[0].telapak.rotation.set(0.9, 0, 0); h.lengan[1].telapak.rotation.set(0, 0, 0); h.badan.rotation.x = h.badan.rotation.z = h.kepala.rotation.x = h.kepala.rotation.z = 0; if (jenis) h.terkena?.(jenis, 1, lama); h.belepotan(jenis, 1, lama); } },
  asasin: { grup: 'Orang', nama: 'Asasin', berkas: 'orang/asasin.js', buat: A.asasin, ukuran: [0.8, 2.62, 0.48], segitiga: 5500, gambar: 9, lantai: true, wajib: [...orang, 'pistol'], gerak: jalan },
  warga: { grup: 'Orang', nama: 'Warga', berkas: 'orang/warga.js', buat: A.warga, ukuran: [0.53, 1.72, 0.29], segitiga: 3400, gambar: 8, lantai: true, wajib: [...orang, 'berdiri'], gerak: jalan },
  pemotor: { grup: 'Orang', nama: 'Pengendara motor (turun)', berkas: 'orang/pemotor.js', buat: A.pemotor, ukuran: [0.55, 1.79, 0.42], segitiga: 5000, gambar: 9, lantai: true, wajib: orang, gerak: jalan },
  pengawal: { grup: 'Orang', nama: 'Pengawal pejabat', berkas: 'orang/pengawal.js', buat: A.pengawal, ukuran: [0.58, 1.83, 0.33], segitiga: 5000, gambar: 8, lantai: true, wajib: orang, gerak: jalan },
  'pejalan-kaki': { grup: 'Orang', nama: 'Pejalan kaki', berkas: 'orang/pejalan-kaki.js', buat: (alat) => A.pejalanKaki(alat, { peran: 'musik' }), ukuran: [0.53, 1.71, 0.3], segitiga: 3000, gambar: 9, lantai: true, wajib: ['g', 'badan', 'kepalaG', 'kakiL', 'kakiR', 'lututL', 'lututR', 'lenganL', 'lenganR'], gerak: (h, t) => { const l = Math.sin(t * 5) * 0.52; h.kakiL.rotation.x = l; h.kakiR.rotation.x = -l; h.lenganL.rotation.x = -l * 0.65; h.lenganR.rotation.x = l * 0.65; } },
  poster: { grup: 'Orang', nama: 'Poster warga', berkas: 'orang/poster.js', buat: A.poster, ukuran: [1.2, 1.65, 0.04], segitiga: 200, gambar: 3, wajib: ['g', 'kertas'] },

  petir: { grup: 'Barang', nama: 'Petir energi', berkas: 'barang/petir.js', buat: A.petir, ukuran: [1.12, 2.03, 0.3], segitiga: 1500, gambar: 3, wajib: ['g', 'b', 'c'], gerak: (h, t) => { h.b.rotation.y = t * 2.6; h.c.scale.setScalar(1 + Math.sin(t * 5) * 0.08); } },
  telur: { grup: 'Barang', nama: 'Telur', berkas: 'barang/telur.js', buat: A.telur, ukuran: [0.34, 0.44, 0.34], segitiga: 800, gambar: 1 },
  tomat: { grup: 'Barang', nama: 'Tomat', berkas: 'barang/tomat.js', buat: A.tomat, ukuran: [0.4, 0.39, 0.4], segitiga: 800, gambar: 1 },
  sandal: { grup: 'Barang', nama: 'Sandal jepit', berkas: 'barang/sandal.js', buat: A.sandal, ukuran: [0.26, 0.2, 0.58], segitiga: 1500, gambar: 1 },
  air: { grup: 'Barang', nama: 'Semprotan air', berkas: 'barang/air.js', buat: A.air, ukuran: [0.36, 0.36, 1.62], segitiga: 1500, gambar: 2, gerak: (h, t) => h.userData?.alir?.(t) },
  'tanda-marah': { grup: 'Barang', nama: 'Tanda marah', berkas: 'barang/tanda-marah.js', buat: A.tandaMarah, ukuran: [0.9, 0.9, 0], segitiga: 10, gambar: 1, gerak: (h, t) => h.scale.setScalar(0.9 + Math.sin(t * 8) * 0.08) },
  'pistol-air': { grup: 'Barang', nama: 'Pistol air', berkas: 'barang/pistol-air.js', buat: pistolAir, ukuran: [0.17, 0.35, 0.36], segitiga: 800, gambar: 2 },

  'pohon-trembesi': { grup: 'Lingkungan', nama: 'Pohon trembesi', berkas: 'lingkungan/pohon-trembesi.js', buat: A.pohonTrembesi, tampil: pohon, ukuran: [5.7, 6.3, 5.7], segitiga: 2000, gambar: 2, lantai: true, wajib: ['batang', 'daun', 'bahanBatang', 'bahanDaun'], gerak: angin },
  'pohon-angsana': { grup: 'Lingkungan', nama: 'Pohon angsana', berkas: 'lingkungan/pohon-angsana.js', buat: A.pohonAngsana, tampil: pohon, ukuran: [4.4, 7.7, 4.4], segitiga: 2000, gambar: 2, lantai: true, wajib: ['batang', 'daun', 'bahanBatang', 'bahanDaun'], gerak: angin },
  'pohon-palem': { grup: 'Lingkungan', nama: 'Pohon palem', berkas: 'lingkungan/pohon-palem.js', buat: A.pohonPalem, tampil: pohon, ukuran: [4.4, 7.6, 4.4], segitiga: 2000, gambar: 2, lantai: true, wajib: ['batang', 'daun', 'bahanBatang', 'bahanDaun'], gerak: angin },
  semak: { grup: 'Lingkungan', nama: 'Semak', berkas: 'lingkungan/semak.js', buat: A.semak, tampil: ({ daun, bahanDaun }) => new THREE.Mesh(daun, bahanDaun), ukuran: [2.1, 1.1, 1.5], segitiga: 200, gambar: 1, wajib: ['daun', 'bahanDaun'] },
  'lampu-jalan': { grup: 'Lingkungan', nama: 'Lampu jalan', berkas: 'lingkungan/lampu-jalan.js', buat: A.lampuJalan, tampil: (l) => new THREE.Group().add(new THREE.Mesh(l.rangka, l.bahanRangka), new THREE.Mesh(l.lampu, l.bahanLampu)), ukuran: [2.2, 6.44, 0.24], segitiga: 400, gambar: 2, lantai: true, wajib: ['rangka', 'lampu', 'bahanRangka', 'bahanLampu'] },
  'papan-jalan': { grup: 'Lingkungan', nama: 'Papan jalan', berkas: 'lingkungan/papan-jalan.js', buat: A.papanJalan, ukuran: [15.9, 12.4, 0.36], segitiga: 600, gambar: 3, lantai: true },
  'perabot-jalan': { grup: 'Lingkungan', nama: 'Perabot jalan', berkas: 'lingkungan/perabot-jalan.js', buat: A.perabotJalan, ukuran: [23.6, 9.4, 69], segitiga: 9000, gambar: 1, lantai: true },
  trotoar: { grup: 'Lingkungan', nama: 'Trotoar', berkas: 'lingkungan/trotoar.js', buat: A.trotoar, tampil: satu, ukuran: [21.2, 0.22, 60], segitiga: 200, gambar: 1, wajib: ['geo', 'bahan'] },
  kerb: { grup: 'Lingkungan', nama: 'Kerb', berkas: 'lingkungan/kerb.js', buat: A.kerb, tampil: satu, ukuran: [14.76, 0.25, 60], segitiga: 200, gambar: 1, wajib: ['geo', 'bahan'] },
  rumput: { grup: 'Lingkungan', nama: 'Rumput', berkas: 'lingkungan/rumput.js', buat: A.rumput, tampil: ({ geo, bahan, rumpun, bahanRumpun }) => { const g = new THREE.Group().add(new THREE.Mesh(geo, bahan)); for (let i = 0; rumpun && i < 40; i++) { const m = new THREE.Mesh(rumpun, bahanRumpun); m.position.set(11 + (i % 8) * 0.55, 0.15, -4 + Math.floor(i / 8) * 0.8); g.add(m); } return g; }, ukuran: [31.2, 0.5, 60], segitiga: 600, gambar: 41, wajib: ['geo', 'bahan', 'rumpun', 'bahanRumpun'] },
  'daun-gugur': { grup: 'Lingkungan', nama: 'Daun gugur', berkas: 'lingkungan/daun-gugur.js', buat: A.daunGugur, tampil: ({ daun, bahan }) => new THREE.Mesh(daun, bahan), ukuran: [0.2, 0.03, 0.15], segitiga: 20, gambar: 1, wajib: ['daun', 'bahan', 'jatuh.mesh', 'jatuh.un'] },
  burung: { grup: 'Lingkungan', nama: 'Kawanan burung', berkas: 'lingkungan/burung.js', buat: A.burung, tampil: ({ mesh }) => mesh, segitiga: 200, gambar: 1, wajib: ['mesh', 'un.uT', 'un.uTampak'] },
  pelataran: { grup: 'Lingkungan', nama: 'Pelataran', berkas: 'lingkungan/pelataran.js', buat: A.pelataran, tampil: satu, ukuran: [55.2, 0.16, 60], segitiga: 200, gambar: 1, wajib: ['geo', 'bahan'] },
  'balai-warga': { grup: 'Lingkungan', nama: 'Balai Warga dan gerbangnya', berkas: 'lingkungan/balai-warga.js', buat: A.balaiWarga, ukuran: [90, 13.8, 96.6], segitiga: 20000, gambar: 18, lantai: true, wajib: ['userData.bukaGerbang', 'userData.gerbang.0', 'userData.gerbang.1'], gerak: (h, t) => h.userData.bukaGerbang(0.5 - 0.5 * Math.cos(t * 0.8)) },
  pertigaan: { grup: 'Lingkungan', nama: 'Pertigaan Balai Warga', berkas: 'lingkungan/pertigaan.js', buat: A.pertigaan, ukuran: [280, 7.9, 47], segitiga: 9000, gambar: 22, wajib: ['userData.simpang', 'userData.henti', 'userData.lajur.0', 'userData.lampu'], gerak: (h, t) => h.userData.lampu(t % 4 > 2) },
  simpang: { grup: 'Lingkungan', nama: 'Simpang lampu merah', berkas: 'lingkungan/simpang.js', buat: A.simpangJalan, ukuran: [192, 6.7, 60], segitiga: 7000, gambar: 22, wajib: ['userData.jenis', 'userData.henti', 'userData.lampu', 'userData.titikWarga.0'], gerak: (h, t) => h.userData.lampu(['merah', 'kuning', 'hijau'][Math.floor(t / 1.5) % 3]) },
  gedung: { grup: 'Lingkungan', nama: 'Gedung kota', berkas: 'lingkungan/gedung.js', buat: () => A.buatKota(22.7)(60), tampil: (daftar) => new THREE.Group().add(...daftar), segitiga: 10000, gambar: 2, wajib: ['0'] },
};

const kelihatan = (m, akar) => { for (let n = m; n; n = n.parent) { if (!n.visible) return false; if (n === akar) break; } return true; };
const ambil = (o, jalur) => jalur.split('.').reduce((a, k) => a?.[k], o);

// Buat satu aset lalu periksa. Mengembalikan { hasil, objek, ukuran, segitiga, gambar, masalah }.
export function periksa(id, alat = buatAlat()) {
  const a = ASET[id], masalah = [], hasil = a.buat(alat), objek = a.tampil ? a.tampil(hasil) : hasil?.g ?? hasil;
  for (const w of a.wajib ?? []) if (ambil(hasil, w) === undefined) masalah.push(`bagian wajib tidak ada: ${w}`);
  if (!objek?.isObject3D) return { hasil, objek: null, ukuran: [0, 0, 0], segitiga: 0, gambar: 0, masalah: [...masalah, 'tidak mengembalikan objek yang bisa ditampilkan'] };
  let segitiga = 0, gambar = 0; const kotak = new THREE.Box3(), satuan = new THREE.Box3(); objek.updateMatrixWorld(true);
  objek.traverse((m) => {
    if (m.isSprite) { gambar++; segitiga += 2; return; } if (!m.isMesh) return; gambar++;
    const p = m.geometry.attributes.position, n = (m.geometry.index ?? p).count / 3; segitiga += n;
    for (let i = 0; i < p.count * 3; i++) if (!Number.isFinite(p.array[i])) { masalah.push('ada titik yang posisinya bukan angka (NaN)'); return; }
    if (kelihatan(m, objek) && !m.material.transparent) kotak.union(satuan.setFromBufferAttribute(p).applyMatrix4(m.matrixWorld)); // bayangan dan pendar tidak dihitung
  });
  if (kotak.isEmpty()) kotak.setFromObject(objek); // yang isinya cuma sprite atau bahan bening
  const ukuran = kotak.isEmpty() ? [0, 0, 0] : kotak.getSize(new THREE.Vector3()).toArray();
  if (a.ukuran) ['lebar', 'tinggi', 'panjang'].forEach((n, i) => { const beda = Math.abs(ukuran[i] - a.ukuran[i]); if (beda > Math.max(0.12, a.ukuran[i] * 0.25)) masalah.push(`${n} ${ukuran[i].toFixed(2)} m, seharusnya sekitar ${a.ukuran[i]} m`); });
  if (a.lantai && Math.abs(kotak.min.y) > 0.12) masalah.push(`bagian bawahnya di y = ${kotak.min.y.toFixed(2)}, seharusnya menyentuh y = 0`);
  if (segitiga > a.segitiga) masalah.push(`${Math.round(segitiga)} segitiga, paling banyak ${a.segitiga}`);
  if (gambar > a.gambar) masalah.push(`${gambar} mesh, paling banyak ${a.gambar} (gabungkan dengan padatkan atau Rakit)`);
  return { hasil, objek, ukuran, segitiga: Math.round(segitiga), gambar, masalah };
}
