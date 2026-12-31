// ASET: orang di trotoar. peran = 'foto' (memotret iring-iringan), 'acuh' (main HP atau diam), atau 'musik' (jalan sambil pakai headphone).
// Tinggi sekitar 1,7 m, menghadap -z, telapak kaki di y = 0.
// Wajib dikembalikan: { g, badan, kepalaG, kakiL, kakiR, lututL, lututR, lenganL, lenganR, kilat }. Untuk 'musik', semuanya Group dengan titik
// putar di pangkalnya karena bergerak sendiri-sendiri. kilat = pendar lampu kamera, hanya untuk 'foto' (selain itu null).
import * as THREE from 'three';
import { bentukOrang, rangkaOrang, warnaOrang } from './orang.js';
import { ciriWarga } from './warga.js';

export default function pejalanKaki(alat, { peran = 'acuh' } = {}) {
  const { acak, pilih, padatkan, pijar } = alat, G = bentukOrang(alat), W = warnaOrang(alat), M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const ciri = ciriWarga(alat, Math.floor(Math.random() * 110)), aksesoris = []; if (peran === 'musik' && ciri.gaya === 'topi') ciri.gaya = 'pendek';
  if (peran === 'musik') { const warna = pilih(W.headphoneAksen); aksesoris.push(M(G.headband, W.headphone, 0, 0.02), M(G.earcup, warna, -0.128, 0.0), M(G.earcup, warna, 0.128, 0.0)); }
  const { g, badan, kepala: kepalaG, kaki: [kakiL, kakiR], lutut: [lututL, lututR], tangan: [lenganL, lenganR] } = rangkaOrang(alat, { ...ciri, aksesoris, pusat: 0.88 });

  let kilat = null;
  const hp = (y, z, rx) => { const q = new THREE.Group(); q.add(M(G.hp, W.hp), M(G.layarHp, W.layar, 0, 0, 0.0195)); q.position.set(0, y, z); q.rotation.x = rx; badan.add(q); };
  if (peran === 'foto') {
    lenganL.rotation.set(1.15, 0, 0.3); lenganR.rotation.set(1.15, 0, -0.3); hp(0.6, -0.47, 0); kilat = pijar('#ffffff', 1.35, 0, true); kilat.position.set(0, 0.62, -0.5); badan.add(kilat);
  } else if (peran === 'acuh') {
    if (Math.random() < 0.55) { lenganL.rotation.set(0.62, 0, 0.3); lenganR.rotation.set(0.62, 0, -0.3); kepalaG.rotation.x = -0.38; hp(0.18, -0.37, -0.65); }
    else { lenganL.rotation.set(0.05, 0, -0.06); lenganR.rotation.set(0.05, 0, 0.06); }
    kakiL.rotation.set(0.08, 0, -0.05); kakiR.rotation.set(-0.04, 0, 0.05);
  }
  g.scale.setScalar(acak(0.94, 1.06));

  // ringkas: bagian yang tidak bergerak sendiri-sendiri jadi satu mesh
  if (peran === 'musik') { for (const b of [kepalaG, lututL, lututR, lenganL, lenganR]) padatkan(b); padatkan(kakiL, [lututL]); padatkan(kakiR, [lututR]); padatkan(badan, [kepalaG, lenganL, lenganR]); } else { padatkan(badan); padatkan(g, [badan]); g.remove(kakiL, kakiR); badan.remove(kepalaG, lenganL, lenganR); } // sendi yang sudah kosong tidak perlu dihitung lagi tiap frame
  return { g, badan, kepalaG, kakiL, kakiR, lututL, lututR, lenganL, lenganR, kilat };
}
