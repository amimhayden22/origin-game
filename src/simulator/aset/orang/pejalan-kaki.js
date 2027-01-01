// ASET (V4): orang di trotoar. peran = 'foto' (memotret iring-iringan), 'acuh' (main HP atau diam), atau 'musik' (jalan sambil pakai headphone).
// Tinggi sekitar 1,7 m, menghadap -z, telapak kaki di y = 0.
// Wajib dikembalikan: { g, badan, kepalaG, kakiL, kakiR, lututL, lututR, lenganL, lenganR, kilat }. Untuk 'musik', semuanya Group dengan titik
// putar di pangkalnya karena bergerak sendiri-sendiri. kilat = pendar lampu kamera, hanya untuk 'foto' (selain itu null).
import * as THREE from 'three';
import { bentukOrang, rangkaOrang, warnaOrang } from './orang.js';
import { ciriWarga } from './warga.js';

export default function pejalanKaki(alat, { peran = 'acuh' } = {}) {
  const { acak, pilih, padatkan, pijar } = alat, G = bentukOrang(alat), W = warnaOrang(alat), musik = peran === 'musik';
  const ciri = ciriWarga(alat, Math.floor(Math.random() * 110));
  if (musik) {
    const aksen = pilih(W.headphoneAksen), tas = pilih(W.tas); if (ciri.gaya === 'topi' || ciri.gaya === 'peci') { ciri.gaya = 'pendek'; ciri.kain = undefined; } // headphone tidak muat di atas topi
    ciri.aksesoris = (k, M) => k.add(M(G.headband, W.headphone, 0, 0.005, 0), ...[-1, 1].flatMap((a) => [M(G.bantalanCup, W.headphone, a * 0.114, 0.008, 0), M(G.earcup, aksen, a * 0.13, 0.008, 0)]));
    ciri.tambahan = (b, M) => b.add(M(G.ransel, tas, 0, 1.15, 0.135), M(G.sakuRansel, W.celana[0], 0, 1.07, 0.185));
  }
  const { g, badan, kepala: kepalaG, kaki: [kakiL, kakiR], lutut: [lututL, lututR], tangan: [lenganL, lenganR] } = rangkaOrang(alat, { ...ciri, pusat: 0.88 });

  let kilat = null;
  const hp = (y, z, miring) => { // layarnya menghadap pemiliknya, kameranya di sisi seberang
    const q = new THREE.Group(), M = (geo, mat, x, y1, z1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y1, z1); q.add(m); }; M(G.hp, W.hp, 0, 0, 0); M(G.kameraHp, W.headphone, -0.022, 0.04, -0.011); M(G.layarHp, W.layar, 0, 0, 0.011);
    q.position.set(0, y, z); q.rotation.x = miring; badan.add(q);
  };
  if (peran === 'foto') {
    lenganL.rotation.set(1.25, 0, 0.24); lenganR.rotation.set(1.25, 0, -0.24); hp(0.56, -0.46, 0);
    kilat = pijar('#ffffff', 1.35, 0, true); kilat.position.set(0, 0.58, -0.5); badan.add(kilat);
  } else if (peran === 'acuh') {
    if (Math.random() < 0.55) { lenganL.rotation.set(0.55, 0, 0.22); lenganR.rotation.set(0.55, 0, -0.22); kepalaG.rotation.x = -0.35; hp(0.24, -0.34, -0.65); }
    else { lenganL.rotation.set(0.05, 0, -0.06); lenganR.rotation.set(0.05, 0, 0.06); }
    kakiL.rotation.set(0.08, 0, -0.05); kakiR.rotation.set(-0.04, 0, 0.05); // berdiri santai
  }
  g.scale.setScalar(acak(0.94, 1.06));

  // ringkas: bagian yang tidak bergerak sendiri-sendiri jadi satu mesh, dan sendi yang sudah kosong tidak perlu dihitung lagi tiap frame
  if (musik) { for (const b of [kepalaG, lututL, lututR, lenganL, lenganR]) padatkan(b); padatkan(kakiL, [lututL]); padatkan(kakiR, [lututR]); padatkan(badan, [kepalaG, lenganL, lenganR]); }
  else { padatkan(badan); padatkan(g, [badan]); g.remove(kakiL, kakiR); badan.remove(kepalaG, lenganL, lenganR); }
  return { g, badan, kepalaG, kakiL, kakiR, lututL, lututR, lenganL, lenganR, kilat };
}
