// ASET: orang di trotoar. peran = 'foto' (memotret iring-iringan), 'acuh' (main HP atau diam), atau 'musik' (jalan sambil pakai headphone).
// Tinggi sekitar 1,7 m, menghadap -z, telapak kaki di y = 0.
// Wajib dikembalikan: { g, badan, kepalaG, kakiL, kakiR, lenganL, lenganR, kilat }. Untuk 'musik', semuanya Group dengan titik putar di
// pangkalnya karena bergerak sendiri-sendiri. kilat = pendar lampu kamera, hanya untuk 'foto' (selain itu null).
import * as THREE from 'three';
import { bentukOrang, warnaOrang } from './orang.js';

export default function pejalanKaki(alat, { peran = 'acuh' } = {}) {
  const { acak, pilih, padatkan, pijar, B } = alat;
  const G = bentukOrang(alat), warna = warnaOrang(alat);
  const g = new THREE.Group();
  const kulitM = pilih(warna.kulit);
  const bajuM = pilih(warna.baju);
  const celanaM = pilih(warna.celana);
  const rambutM = pilih(warna.rambut);

  const pinggul = new THREE.Mesh(G.pinggul, celanaM); pinggul.position.y = 0.82;
  const badan = new THREE.Group(); badan.position.y = 0.88;
  const torso = new THREE.Mesh(G.torso, bajuM); torso.position.y = 0.26;
  const leher = new THREE.Mesh(G.leher, kulitM); leher.position.y = 0.56;

  const kepalaG = new THREE.Group(); kepalaG.position.y = 0.69;
  const kepala = new THREE.Mesh(G.kepala, kulitM);
  const rambut = new THREE.Mesh(G.rambut, rambutM); rambut.position.y = 0.015;
  kepalaG.add(kepala, rambut);

  if (peran === 'musik') {
    const band = new THREE.Mesh(G.headband, warna.headphone);
    band.position.y = 0.02;
    const aksen = pilih(warna.headphoneAksen);
    const cupL = new THREE.Mesh(G.earcup, aksen); cupL.position.set(-0.125, 0.01, 0);
    const cupR = new THREE.Mesh(G.earcup, aksen); cupR.position.set(0.125, 0.01, 0);
    kepalaG.add(band, cupL, cupR);
  }

  badan.add(torso, leher, kepalaG);

  const buatKaki = (sx) => {
    const kg = new THREE.Group(); kg.position.set(sx * 0.095, 0.78, 0);
    kg.add(new THREE.Mesh(G.kaki, celanaM), new THREE.Mesh(G.sepatu, B.sepatu));
    return kg;
  };
  const kakiL = buatKaki(-1), kakiR = buatKaki(1);

  const buatLengan = (sx) => {
    const lg = new THREE.Group(); lg.position.set(sx * 0.22, 0.48, 0);
    lg.add(new THREE.Mesh(G.lengan, bajuM), new THREE.Mesh(G.tangan, kulitM));
    return lg;
  };
  const lenganL = buatLengan(-1), lenganR = buatLengan(1);
  badan.add(lenganL, lenganR);

  let kilat = null;
  if (peran === 'foto') {
    lenganL.rotation.set(1.25, 0, 0.24);
    lenganR.rotation.set(1.25, 0, -0.24);
    const hp = new THREE.Mesh(G.hp, warna.hp);
    hp.position.set(0, 0.56, -0.46);
    const layar = new THREE.Mesh(G.layarHp, warna.layar);
    layar.position.set(0, 0.56, -0.449);
    kilat = pijar('#ffffff', 1.35, 0, true);
    kilat.position.set(0, 0.58, -0.5);
    badan.add(hp, layar, kilat);
  } else if (peran === 'acuh') {
    if (Math.random() < 0.55) {
      lenganL.rotation.set(0.55, 0, 0.22);
      lenganR.rotation.set(0.55, 0, -0.22);
      kepalaG.rotation.x = -0.35;
      const hp = new THREE.Mesh(G.hp, warna.hp);
      hp.position.set(0, 0.24, -0.34); hp.rotation.x = -0.65;
      const layar = new THREE.Mesh(G.layarHp, warna.layar);
      layar.position.set(0, 0.248, -0.332); layar.rotation.x = -0.65;
      badan.add(hp, layar);
    } else {
      lenganL.rotation.set(0.2, 0, 0.12);
      lenganR.rotation.set(0.2, 0, -0.12);
    }
  }

  g.add(pinggul, badan, kakiL, kakiR);
  const skala = acak(0.94, 1.06);
  g.scale.setScalar(skala);

  // ringkas: bagian yang tidak bergerak sendiri-sendiri jadi satu mesh
  if (peran === 'musik') { for (const b of [kepalaG, kakiL, kakiR, lenganL, lenganR]) padatkan(b); padatkan(badan, [kepalaG, lenganL, lenganR]); } else { padatkan(badan); padatkan(g, [badan]); }
  return { g, badan, kepalaG, kakiL, kakiR, lenganL, lenganR, kilat };
}
