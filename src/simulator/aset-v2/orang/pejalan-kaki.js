// ASET: orang di trotoar. peran = 'foto' (memotret iring-iringan), 'acuh' (main HP atau diam), atau 'musik' (jalan sambil pakai headphone).
// Tinggi sekitar 1,7 m, menghadap -z, telapak kaki di y = 0.
// Wajib dikembalikan: { g, badan, kepalaG, kakiL, kakiR, lenganL, lenganR, kilat }. Untuk 'musik', semuanya Group dengan titik putar di
// pangkalnya karena bergerak sendiri-sendiri. kilat = pendar lampu kamera, hanya untuk 'foto' (selain itu null).
import * as THREE from 'three';
import { bentukOrang, tambahWajah, warnaOrang } from './orang.js';

export default function pejalanKaki(alat, { peran = 'acuh' } = {}) {
  const { acak, pilih, padatkan, pijar, B } = alat;
  const G = bentukOrang(alat), warna = warnaOrang(alat);
  const g = new THREE.Group();
  const kulitM = pilih(warna.kulit);
  const bajuM = pilih(warna.baju);
  const celanaM = pilih(warna.celana);
  const rambutM = pilih(warna.rambut);
  const M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };

  const pinggul = M(G.pinggul, celanaM, 0, 0.82, 0);
  const badan = new THREE.Group(); badan.position.y = 0.88;
  badan.add(
    M(G.sabuk, warna.sabuk, 0, 0.005, 0),
    M(G.torso, bajuM, 0, 0.26, 0),
    M(G.bahu, bajuM, -0.185, 0.47, 0),
    M(G.bahu, bajuM, 0.185, 0.47, 0),
    M(G.kerah, bajuM, 0, 0.52, 0),
    M(G.leher, kulitM, 0, 0.56, 0),
  );

  const kepalaG = new THREE.Group(); kepalaG.position.y = 0.69;
  kepalaG.add(M(G.kepala, kulitM, 0, 0, 0));
  tambahWajah(kepalaG, M, 0, kulitM, warna, G);
  const pakaiTopi = peran !== 'musik' && Math.random() < 0.35;
  if (pakaiTopi) {
    const wTopi = pilih(warna.baju);
    kepalaG.add(M(G.topi, wTopi, 0, 0.03, 0.002), M(G.lidahTopi, wTopi, 0, 0.045, -0.12));
  } else {
    kepalaG.add(M(G.rambut, rambutM, 0, 0.015, 0.004), M(G.poni, rambutM, 0, 0.08, -0.088));
  }

  if (peran === 'musik') {
    const aksen = pilih(warna.headphoneAksen), tasM = pilih(warna.tas);
    kepalaG.add(
      M(G.headband, warna.headphone, 0, 0.024, 0),
      M(G.bantalanCup, warna.headphone, -0.114, 0.008, 0),
      M(G.bantalanCup, warna.headphone, 0.114, 0.008, 0),
      M(G.earcup, aksen, -0.13, 0.008, 0),
      M(G.earcup, aksen, 0.13, 0.008, 0),
    );
    // ransel santai untuk pejalan kaki bermusik
    badan.add(M(G.ransel, tasM, 0, 0.27, 0.135), M(G.sakuRansel, warna.celana[0], 0, 0.19, 0.185));
  } else if (Math.random() < 0.5) {
    const tasM = pilih(warna.tas);
    badan.add(M(G.ransel, tasM, 0, 0.26, 0.135));
  }

  badan.add(kepalaG);

  const buatKaki = (sx) => {
    const kg = new THREE.Group(); kg.position.set(sx * 0.095, 0.78, 0);
    kg.add(new THREE.Mesh(G.kaki, celanaM), new THREE.Mesh(G.sepatu, B.sepatu), new THREE.Mesh(G.solSepatu, warna.sol));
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
    const hp = M(G.hp, warna.hp, 0, 0.56, -0.46);
    const kam = M(G.kameraHp, warna.headphone, -0.022, 0.60, -0.471);
    const layar = M(G.layarHp, warna.layar, 0, 0.56, -0.449);
    kilat = pijar('#ffffff', 1.35, 0, true);
    kilat.position.set(0, 0.58, -0.5);
    badan.add(hp, kam, layar, kilat);
  } else if (peran === 'acuh') {
    if (Math.random() < 0.55) {
      lenganL.rotation.set(0.55, 0, 0.22);
      lenganR.rotation.set(0.55, 0, -0.22);
      kepalaG.rotation.x = -0.35;
      const hp = M(G.hp, warna.hp, 0, 0.24, -0.34); hp.rotation.x = -0.65;
      const layar = M(G.layarHp, warna.layar, 0, 0.248, -0.332); layar.rotation.x = -0.65;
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
