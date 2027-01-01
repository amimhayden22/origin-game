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
  const { g, badan, kepala: kepalaG, kaki: [kakiL, kakiR], lutut: [lututL, lututR], tangan: [lenganL, lenganR], siku } = rangkaOrang(alat, { ...ciri, pusat: 0.88, siku: !musik });

  let kilat = null;
  const hp = (y, z, miring, datar = false) => { // layarnya menghadap pemiliknya, kameranya di sisi seberang
    const q = new THREE.Group(), M = (geo, mat, x, y1, z1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y1, z1); q.add(m); }; M(G.hp, W.hp, 0, 0, 0); M(G.kameraHp, W.headphone, -0.018, 0.036, -0.007); M(G.layarHp, W.layar, 0, 0, 0.0065);
    q.position.set(0, y, z); q.rotation.set(miring, 0, datar ? Math.PI / 2 : 0); badan.add(q);
  };
  if (peran === 'foto') {
    // siku menekuk wajar di depan dada, bukan lengan lurus kaku
    lenganL.rotation.set(0.58, 0, -0.1); lenganR.rotation.set(0.58, 0, 0.1);
    siku[0].rotation.set(1.42, 0.12, 0.56); siku[1].rotation.set(1.42, -0.12, -0.56);
    kepalaG.rotation.x = -0.08;
    hp(0.47, -0.36, 0.16, true);
    kilat = pijar('#ffffff', 1.15, 0, true); kilat.position.set(-0.04, 0.49, -0.4); badan.add(kilat);
  } else if (peran === 'acuh') {
    if (Math.random() < 0.55) {
      lenganL.rotation.set(0.24, 0, -0.08); lenganR.rotation.set(0.24, 0, 0.08);
      siku[0].rotation.set(1.22, 0, 0.52); siku[1].rotation.set(1.22, 0, -0.52);
      kepalaG.rotation.x = -0.3;
      hp(0.29, -0.31, -0.68, false);
    }
    else {
      lenganL.rotation.set(0.05, 0, -0.06); lenganR.rotation.set(0.05, 0, 0.06);
      siku[0].rotation.set(0.18, 0, 0.05); siku[1].rotation.set(0.18, 0, -0.05);
    }
    kakiL.rotation.set(0.08, 0, -0.05); kakiR.rotation.set(-0.04, 0, 0.05); // berdiri santai
  }
  g.scale.setScalar(acak(0.94, 1.06));

  // ringkas: bagian yang tidak bergerak sendiri-sendiri jadi satu mesh, dan sendi yang sudah kosong tidak perlu dihitung lagi tiap frame
  if (musik) { for (const b of [kepalaG, lututL, lututR, lenganL, lenganR]) padatkan(b); padatkan(kakiL, [lututL]); padatkan(kakiR, [lututR]); padatkan(badan, [kepalaG, lenganL, lenganR]); }
  else { padatkan(badan); padatkan(g, [badan]); g.remove(kakiL, kakiR); badan.remove(kepalaG, lenganL, lenganR); }
  return { g, badan, kepalaG, kakiL, kakiR, lututL, lututR, lenganL, lenganR, kilat };
}
