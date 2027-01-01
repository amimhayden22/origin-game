// ASET (V4): skuter matik warga dengan pengendara berhelm, tas punggung, dan jaket.
// Ukuran sekitar 0,75 x 1,9 x 2,0 m, menghadap -z, roda menyentuh y = 0. Pelat putih kosong, tanpa nomor.
// Tambahan di userData: pengendara = Group orangnya, disembunyikan waktu dia turun; ciri = warna helm, jaket, kulit, dan sepatunya, dipakai pemotor.js.
import * as THREE from 'three';
import { selubung, warnaOrang } from '../orang/orang.js';
import { badanZ, helm, pengendara, pipa, rangkaMotor } from './bagian/motor-dasar.js';

const JAKET = ['#e8743a', '#2a9d5c', '#2f4170', '#8b93a5', '#b8323f', '#2b2f3b', '#2a9d5c']; // digilir, supaya sederet motor di kemacetan tidak seragam

export default function motorWarga(alat, { warna = '#d8424f' } = {}) {
  const { Rakit, bayang, cat, pilih, std, B } = alat, { PI } = Math;
  const k = new Rakit(), o = new Rakit(), W = warnaOrang(alat), kulit = pilih(W.kulit); // k = motornya, o = orangnya
  const urut = alat.sekali('urutJaket', () => ({ n: 0 })), jaket = std(JAKET[urut.n++ % JAKET.length], 0.8);
  const bahan = { ...cat(warna), jaketW: jaket, kulitT: kulit, lapis: std('#2a3040', 0.6, 0.1), jok: std('#1b1e29', 0.78), tasP: std('#33415e', 0.82), saku: std('#263149', 0.82), helmP: std(pilih(['#262c3d', '#e8ecf4', '#c93242', '#f0b828']), 0.24, 0.1), sepatuP: pilih([B.sepatu, std('#e8ecf4', 0.7)]) };
  rangkaMotor(k, { r: 0.285, depan: -0.7, belakang: 0.64, setang: [1.05, -0.42], lebar: 0.325 });

  // tameng depan sampai batok setang, dek kaki, lalu bodi belakang yang meninggi ke ekor
  k.tambah('cat', selubung([[1.0, 0.1, 0.05, 0.03, -0.46], [0.93, 0.16, 0.07, 0.04, -0.47], [0.78, 0.2, 0.085, 0.035, -0.46], [0.6, 0.185, 0.08, 0.03, -0.42], [0.44, 0.14, 0.06, 0.03, -0.35], [0.34, 0.1, 0.035, 0.03, -0.27]], 12, { tumpul: 0.86, atas: true, bawah: true }))
    .tambah('lapis', selubung([[0.98, 0.09, 0.02, 0.03, -0.44], [0.8, 0.165, 0.02, 0.04, -0.42], [0.55, 0.15, 0.02, 0.05, -0.36], [0.36, 0.12, 0.02, 0.05, -0.26]], 10, { tumpul: 0.8, atas: true, bawah: true }))
    .tambah('cat', selubung([[1.12, 0.05, 0.03, 0.03, -0.45], [1.09, 0.115, 0.06, 0.05, -0.455], [1.03, 0.13, 0.075, 0.055, -0.455], [0.98, 0.08, 0.05, 0.04, -0.45]], 12, { atas: true, bawah: true }))
    .tambah('lapis', badanZ([[-0.34, 0.1, 0.27, 0.36], [-0.26, 0.165, 0.25, 0.355], [0.02, 0.17, 0.25, 0.355], [0.14, 0.13, 0.27, 0.4]], 10, { tumpul: 0.6, atas: true, bawah: true }))
    .tambah('cat', badanZ([[0.0, 0.1, 0.36, 0.72], [0.06, 0.15, 0.38, 0.78], [0.24, 0.17, 0.44, 0.82], [0.5, 0.165, 0.53, 0.84], [0.74, 0.12, 0.64, 0.86], [0.92, 0.06, 0.73, 0.85]], 12, { tumpul: 0.86, atas: true, bawah: true }))
    .tambah('jok', badanZ([[0.02, 0.1, 0.74, 0.79], [0.08, 0.14, 0.76, 0.83], [0.28, 0.155, 0.78, 0.845], [0.42, 0.15, 0.79, 0.875], [0.66, 0.12, 0.82, 0.915], [0.78, 0.07, 0.84, 0.9]], 10, { tumpul: 0.75, atas: true, bawah: true }))
    .tambah('gelap', badanZ([[-0.12, 0.09, 0.2, 0.36], [0.1, 0.12, 0.2, 0.42], [0.42, 0.11, 0.24, 0.42]], 10, { tumpul: 0.7, atas: true, bawah: true }), -0.03);
  // spakbor mengikuti roda depan; spakbor belakang, pelat, behel, dan standar
  k.tambah('cat', pipa([[0, 0.45, -0.98], [0, 0.6, -0.85], [0, 0.635, -0.68], [0, 0.58, -0.5], [0, 0.46, -0.42]], [0.03, 0.062, 0.072, 0.066, 0.03], 7, 7).scale(1.25, 1, 1))
    .tambah('gelap', pipa([[0, 0.72, 0.84], [0, 0.6, 0.94], [0, 0.47, 0.98]], [0.05, 0.045, 0.03], 4, 6).scale(1.6, 1, 1)).kotak('putih', 0.17, 0.1, 0.012, 0, 0.6, 0.985, 0.25)
    .tambah('velg', pipa([[-0.125, 0.84, 0.6], [-0.13, 0.92, 0.8], [0, 0.935, 0.9], [0.13, 0.92, 0.8], [0.125, 0.84, 0.6]], 0.014, 8, 5)).tambah('gelap', pipa([[-0.1, 0.24, 0.12], [-0.17, 0.13, 0.22]], 0.012, 2, 5));
  // lampu depan di tameng, sein di sisinya, lampu di batok, dan lampu belakang
  k.tambah('gelap', new THREE.SphereGeometry(1, 11, 4).scale(0.135, 0.06, 0.03), 0, 0.79, -0.532, 0.12).tambah('ekor', badanZ([[0.87, 0.085, 0.76, 0.825], [0.935, 0.05, 0.775, 0.82]], 9, { atas: true, bawah: true })).tambah('drl', new THREE.SphereGeometry(1, 8, 4).scale(0.075, 0.022, 0.02), 0, 1.055, -0.525);
  for (const a of [-1, 1]) k.tambah('depan', new THREE.SphereGeometry(1, 9, 4).scale(0.052, 0.034, 0.02), a * 0.06, 0.792, -0.55, 0.12, a * 0.25, 0).tambah('sein', new THREE.SphereGeometry(1, 6, 4).scale(0.045, 0.022, 0.02), a * 0.15, 0.86, -0.5, 0, a * 0.6, 0).tambah('sein', new THREE.SphereGeometry(1, 6, 4).scale(0.03, 0.022, 0.03), a * 0.11, 0.765, 0.84);

  const { kepala, badan } = pengendara(alat, o, bahan, { jaket: 'jaketW', celana: 'celana', sarungTangan: 'kulitT', sepatu: 'sepatuP', kulit, pinggul: [0.93, 0.27], condong: 0.1, setang: [1.05, -0.42, 0.325], pijak: [0.375, -0.12, 0.13] });
  helm(o, 'helmP', kepala, { kaca: 'kaca' });
  // tas punggung dengan saku dan tali di pundak
  const [yt, zt] = badan(0.28, 0.165);
  o.tambah('tasP', selubung([[0.2, 0.08, 0.03, 0.03], [0.175, 0.125, 0.05, 0.06], [-0.13, 0.135, 0.055, 0.075], [-0.18, 0.1, 0.04, 0.05]], 10, { tumpul: 0.65, atas: true, bawah: true }), 0, yt, zt, -0.1)
    .tambah('saku', selubung([[0.06, 0.085, 0.02, 0.014], [0.04, 0.1, 0.02, 0.03], [-0.08, 0.1, 0.02, 0.034], [-0.1, 0.08, 0.02, 0.014]], 8, { tumpul: 0.65, atas: true, bawah: true }), 0, yt - 0.04, zt + 0.072, -0.1).kotak('putih', 0.12, 0.014, 0.006, 0, yt + 0.045, zt + 0.092, -0.1);
  for (const a of [-1, 1]) { const T = ([y, z]) => [a * 0.1, ...badan(y, z)]; o.tambah('saku', pipa([T([0.42, 0.12]), T([0.495, 0.01]), T([0.4, -0.104]), T([0.22, -0.117]), T([0.12, -0.06])], 0.013, 6, 4).scale(1.35, 1, 1)); }
  // lis putih di tengah jaket
  o.tambah('putih', pipa([[0, ...badan(0.47, -0.09)], [0, ...badan(0.3, -0.115)], [0, ...badan(0.05, -0.108)]], 0.005, 5, 4));

  const catMotor = new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.24, metalness: 0.3, clearcoat: 0.92, clearcoatRoughness: 0.09 });
  const g = k.jadi({ ...bahan, cat: catMotor }), orangnya = o.jadi(bahan);
  g.add(orangnya, bayang(0.62, 2.02)); Object.assign(g.userData, { pengendara: orangnya, ciri: { helm: bahan.helmP, jaket, kulit, sepatu: bahan.sepatuP } });
  return g;
}
