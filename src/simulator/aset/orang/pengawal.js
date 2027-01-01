// ASET (V4): pengawal pejabat yang turun dari mobil pengawal waktu iring-iringannya dicegat: jas abu gelap, dasi hitam, kacamata hitam, dan earphone berkabel.
// Rekaan sendiri, tanpa lencana atau lambang lembaga mana pun, dan tidak membawa senjata. Tinggi sekitar 1,85 m, menghadap -z.
// Wajib mengembalikan bagian yang sama dengan orang.js.
import * as THREE from 'three';
import orang, { warnaOrang } from './orang.js';
import { bentukPejabat, isiJas } from './pejabat.js';

export default function pengawal(alat, { nomor = 0 } = {}) {
  const { sekali, std } = alat, P = bentukPejabat(alat), W = warnaOrang(alat);
  const K = sekali('warnaPengawal', () => ({ jas: std('#2b2f38', 0.62), kerahJas: std('#20242c', 0.56), putih: std('#eef1f7', 0.7), dasi: std('#12141a', 0.5), emas: std('#8f97a6', 0.35, 0.7), rambut: std('#17181f', 0.94), sepatu: std('#0e1017', 0.24, 0.2), kaca: std('#0b0d13', 0.14, 0.35), kabel: std('#dfe5ee', 0.6) }));
  const G = sekali('bentukPengawal', () => ({
    lensa: new THREE.SphereGeometry(1, 9, 5).scale(0.036, 0.024, 0.012), jembatan: new THREE.BoxGeometry(0.03, 0.008, 0.008), gagang: new THREE.BoxGeometry(0.007, 0.009, 0.11),
    // kabel earphone: dari telinga kanan, melingkar di belakang telinga, lalu turun ke dalam kerah
    kabel: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.108, 0, -0.012], [0.122, 0.018, 0.014], [0.116, -0.03, 0.034], [0.098, -0.09, 0.05], [0.086, -0.16, 0.058]].map((q) => new THREE.Vector3(...q))), 10, 0.0055, 4), bantalan: new THREE.SphereGeometry(0.013, 6, 4),
  }));
  const hasil = orang(alat, {
    baju: K.jas, celana: K.jas, kulit: W.kulit[nomor % 2 ? 3 : 1], rambut: K.rambut, sepatu: K.sepatu, solPutih: false, bentuk: P.dasar,
    tambahanLengan: () => [[P.manset, K.putih]],
    tambahan: (b, M) => b.add(...isiJas(P, K).filter(([geo]) => geo !== P.pin && geo !== P.klip && geo !== P.saputangan).map((bagian) => M(...bagian))), // jasnya sama potongannya, tanpa hiasan pejabat
    aksesoris: (k, M) => k.add(...[-1, 1].flatMap((a) => [M(G.lensa, K.kaca, a * 0.041, 0.01, -0.107), M(G.gagang, K.kaca, a * 0.096, 0.014, -0.052)]), M(G.jembatan, K.kaca, 0, 0.014, -0.112), M(G.kabel, K.kabel), M(G.bantalan, K.kabel, 0.11, -0.002, -0.012)),
  });
  hasil.g.scale.setScalar(1.08);
  return hasil;
}
