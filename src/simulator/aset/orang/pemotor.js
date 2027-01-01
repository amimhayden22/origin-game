// ASET (V4): pengendara motor warga yang sudah turun dari motornya: berhelm, berjaket, dan bertas punggung, sama dengan yang duduk di motor-warga.js.
// Tinggi sekitar 1,8 m karena helmnya, menghadap -z. ciri = userData.ciri dari motornya, supaya warna helm, jaket, kulit, dan sepatunya tidak berubah waktu dia turun.
// Wajib mengembalikan bagian yang sama dengan orang.js.
import * as THREE from 'three';
import { helm, pipa } from '../kendaraan/bagian/motor-dasar.js';
import orang, { bentukOrang, selubung, warnaOrang } from './orang.js';

export default function pemotor(alat, { helm: warnaHelm, jaket, kulit, sepatu, siku = false } = {}) {
  const { B, Rakit, sekali, std } = alat, G = bentukOrang(alat), W = warnaOrang(alat), k = new Rakit();
  const kain = sekali('kainPemotor', () => ({ tas: std('#33415e', 0.82), saku: std('#263149', 0.82), helm: std('#e8ecf4', 0.24, 0.1) }));
  const bentuk = sekali('bentukPemotor', () => ({
    tas: selubung([[0.2, 0.08, 0.03, 0.03], [0.175, 0.125, 0.05, 0.06], [-0.13, 0.135, 0.055, 0.075], [-0.18, 0.1, 0.04, 0.05]], 10, { tumpul: 0.65, atas: true, bawah: true }),
    saku: selubung([[0.06, 0.085, 0.02, 0.014], [0.04, 0.1, 0.02, 0.03], [-0.08, 0.1, 0.02, 0.034], [-0.1, 0.08, 0.02, 0.014]], 8, { tumpul: 0.65, atas: true, bawah: true }),
    tali: [-1, 1].map((a) => pipa([[a * 0.1, 1.28, 0.13], [a * 0.115, 1.37, 0.02], [a * 0.11, 1.31, -0.1], [a * 0.11, 1.14, -0.115], [a * 0.12, 1.02, -0.05]], 0.013, 6, 4)),
    lis: new THREE.BoxGeometry(0.012, 0.42, 0.012),
  }));
  helm(k, 'helm', { x: 0, y: 0, z: 0 }, { kaca: 'kaca' }); // kacanya terangkat, jadi mukanya kelihatan waktu ngomel
  const hasil = orang(alat, {
    baju: jaket ?? B.jaket, celana: B.celana, kulit: kulit ?? W.kulit[0], sepatu: sepatu ?? B.sepatu, rambut: null, siku,
    tambahan: (b, M) => b.add(M(bentuk.tas, kain.tas, 0, 1.17, 0.165), M(bentuk.saku, kain.saku, 0, 1.13, 0.237), M(bentuk.lis, W.baju[4], 0, 1.14, -0.108), ...bentuk.tali.map((g) => M(g, kain.saku))),
    aksesoris: (kepala) => { kepala.remove(...kepala.children.filter((m) => m.geometry === G.telinga)); kepala.add(k.jadi({ helm: warnaHelm ?? kain.helm, kaca: B.kaca, gelap: B.gelap, sarung: B.sarung })); }, // telinganya tertutup helm
  });
  hasil.g.scale.setScalar(1.04);
  return hasil;
}
