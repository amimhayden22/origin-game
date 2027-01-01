// ASET (V4): motor besar patwal pembuka jalan dengan fairing, kaca depan bening, boks samping membulat, dan petugas berompi.
// Ukuran sekitar 1,0 x 1,95 x 2,0 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData: bahu dan siku (Group lengan yang melambai, titik putarnya di sendi), sisi, dan strobo (lihat mobil-patwal.js).
import * as THREE from 'three';
import { satukan, selubung, warnaOrang } from '../orang/orang.js';
import { badanZ, helm, pengendara, pipa, rangkaMotor } from './bagian/motor-dasar.js';

export default function motorPatwal(alat, { sisi = 1 } = {}) {
  const { Rakit, padatkan, bayang, std, B, cat } = alat, { PI } = Math;
  const k = new Rakit(), kulit = warnaOrang(alat).kulit[3];
  const bahan = { ...cat('#f3f5fb'), jok: std('#1b1e29', 0.78), kacaBening: std('#8fa9c9', 0.06, 0.55), celanaP: std('#1b2440', 0.78) };
  rangkaMotor(k, { r: 0.31, depan: -0.68, belakang: 0.64, setang: [1.07, -0.36], lebar: 0.35, knalpot: 'krom', spionBahan: 'cat' });

  // tangki, fairing depan, panel samping, dan ekor
  k.tambah('cat', badanZ([[-0.5, 0.06, 0.74, 0.9], [-0.42, 0.13, 0.68, 0.98], [-0.22, 0.17, 0.66, 1.0], [-0.02, 0.15, 0.68, 0.94], [0.08, 0.1, 0.7, 0.86]], 14, { tumpul: 0.88, atas: true, bawah: true }))
    .tambah('cat', badanZ([[-0.86, 0.1, 0.82, 0.96], [-0.82, 0.18, 0.72, 1.02], [-0.7, 0.235, 0.6, 1.06], [-0.56, 0.245, 0.52, 1.05], [-0.44, 0.215, 0.5, 0.98], [-0.4, 0.2, 0.52, 0.94]], 16, { tumpul: 0.82, atas: true, bawah: true }))
    .tambah('cat', badanZ([[-0.42, 0.18, 0.4, 0.64], [-0.24, 0.17, 0.34, 0.66], [0.02, 0.13, 0.36, 0.7]], 12, { tumpul: 0.7, atas: true, bawah: true }))
    .tambah('cat', badanZ([[0.1, 0.11, 0.6, 0.76], [0.36, 0.15, 0.62, 0.78], [0.72, 0.14, 0.68, 0.85], [0.96, 0.07, 0.76, 0.86]], 12, { tumpul: 0.8, atas: true, bawah: true }))
    .tambah('jok', badanZ([[0.0, 0.09, 0.8, 0.87], [0.08, 0.145, 0.78, 0.88], [0.34, 0.165, 0.77, 0.87], [0.46, 0.155, 0.79, 0.93], [0.7, 0.14, 0.82, 0.95], [0.78, 0.09, 0.84, 0.92]], 12, { tumpul: 0.75, atas: true, bawah: true }))
    .tambah('grille', badanZ([[-0.3, 0.13, 0.26, 0.5], [-0.05, 0.15, 0.24, 0.6], [0.22, 0.12, 0.28, 0.6]], 10, { tumpul: 0.65, atas: true, bawah: true }));
  for (const y of [0.32, 0.38, 0.44]) k.tambah('velg', badanZ([[-0.27, 0.142, y - 0.008, y + 0.008], [0.12, 0.152, y - 0.008, y + 0.008]], 8, { tumpul: 0.6, atas: true, bawah: true }));
  k.tambah('cat', pipa([[0, 0.42, -1.0], [0, 0.6, -0.88], [0, 0.66, -0.68], [0, 0.6, -0.5], [0, 0.46, -0.4]], [0.03, 0.062, 0.074, 0.066, 0.03], 8, 7).scale(1.25, 1, 1));

  // kaca depan melengkung dengan bingkai, dasbor, dan lampu kembar di fairing
  const kaca = new THREE.CylinderGeometry(0.27, 0.3, 0.4, 14, 3, true, PI * 0.68, PI * 0.64), q = kaca.attributes.position;
  for (let i = 0; i < q.count; i++) { const u = (q.getY(i) + 0.2) / 0.4; q.setY(i, q.getY(i) - 0.09 * u * (q.getX(i) / 0.27) ** 2); }
  const kacaDua = satukan(alat, kaca, (() => { const g = kaca.clone(), idx = g.index.array; for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.computeVertexNormals(); return g; })());
  k.tambah('kacaBening', kacaDua, 0, 1.2, -0.37, -0.36).tambah('gelap', badanZ([[-0.62, 0.13, 1.0, 1.06], [-0.48, 0.17, 0.98, 1.075], [-0.42, 0.14, 0.98, 1.05]], 10, { tumpul: 0.7, atas: true, bawah: true }))
    .tambah('sarung', new THREE.SphereGeometry(1, 14, 7).scale(0.155, 0.068, 0.04), 0, 0.9, -0.828, -0.2);
  for (const a of [-1, 1]) {
    k.tambah('depan', new THREE.SphereGeometry(1, 9, 5).scale(0.055, 0.042, 0.03), a * 0.072, 0.905, -0.846, -0.2).tambah('sein', new THREE.SphereGeometry(1, 8, 5).scale(0.05, 0.024, 0.03), a * 0.2, 0.86, -0.735, 0, a * 0.7, 0)
      .tambah('krom', pipa([[a * 0.12, 0.36, -0.3], [a * 0.27, 0.42, -0.31], [a * 0.29, 0.56, -0.29], [a * 0.21, 0.66, -0.28]], 0.015, 7, 6))
      // boks samping membulat, dengan strip dan kunci
      .tambah('cat', badanZ([[0.32, 0.075, 0.55, 0.84], [0.37, 0.115, 0.5, 0.885], [0.8, 0.12, 0.5, 0.89], [0.88, 0.085, 0.55, 0.85]], 12, { tumpul: 0.62, atas: true, bawah: true }), a * 0.335)
      .tambah('biruPol', badanZ([[0.345, 0.112, 0.665, 0.765], [0.37, 0.1195, 0.665, 0.765], [0.8, 0.1245, 0.665, 0.765], [0.835, 0.115, 0.665, 0.765]], 8, { tumpul: 0.35 }), a * 0.335).tambah('kuningPol', badanZ([[0.345, 0.112, 0.615, 0.65], [0.37, 0.1195, 0.615, 0.65], [0.8, 0.1245, 0.615, 0.65], [0.835, 0.115, 0.615, 0.65]], 8, { tumpul: 0.35 }), a * 0.335)
      .kotak('sarung', 0.012, 0.006, 0.46, a * 0.452, 0.8, 0.59).kotak('krom', 0.02, 0.045, 0.05, a * 0.454, 0.8, 0.59).tambah('gelap', pipa([[a * 0.1, 0.62, 0.4], [a * 0.22, 0.62, 0.4]], 0.016, 1, 6)).tambah('gelap', pipa([[a * 0.1, 0.66, 0.78], [a * 0.22, 0.62, 0.78]], 0.016, 1, 6))
      .tambah('ekor', new THREE.SphereGeometry(1, 8, 5).scale(0.05, 0.028, 0.02), a * 0.335, 0.6, 0.876).tambah('sein', new THREE.SphereGeometry(1, 8, 5).scale(0.03, 0.022, 0.03), a * 0.13, 0.78, 0.93);
  }
  // buntut: lampu, pelat kosong, spakbor, dan tiang strobo (lampunya dari mesin game di y = 1,12)
  k.tambah('ekor', badanZ([[0.93, 0.085, 0.79, 0.85], [0.985, 0.055, 0.8, 0.84]], 9, { atas: true, bawah: true })).tambah('gelap', pipa([[0, 0.76, 0.88], [0, 0.6, 0.97], [0, 0.46, 0.99]], [0.05, 0.045, 0.03], 4, 6).scale(1.6, 1, 1)).kotak('putih', 0.18, 0.1, 0.012, 0, 0.62, 1.0, 0.2)
    .tambah('krom', new THREE.CylinderGeometry(0.012, 0.014, 0.28, 8), 0, 0.97, 0.95).kotak('gelap', 0.34, 0.03, 0.06, 0, 1.075, 0.95).kotak('gelap', 0.02, 0.09, 0.055, -0.165, 1.115, 0.95).kotak('gelap', 0.02, 0.09, 0.055, 0.165, 1.115, 0.95);

  // petugas: rompi terang bergaris, sabuk, sarung tangan, dan helm
  const { kepala, badan } = pengendara(alat, k, bahan, { jaket: 'jaketP', celana: 'celanaP', sarungTangan: 'sarung', sepatu: 'sepatu', kulit, pinggul: [0.98, 0.26], condong: 0.1, setang: [1.07, -0.36, 0.35], pijak: [0.36, -0.06, 0.2], tanpaLengan: sisi, bahu: [0.22, 0.42] });
  const rompi = (cincin, nama) => { const [y, z] = badan(0, 0); k.tambah(nama, selubung(cincin, 14, { tumpul: 0.9 }), 0, y, z, -0.1); };
  rompi([[0.478, 0.158, 0.088, 0.096], [0.435, 0.202, 0.105, 0.11], [0.34, 0.194, 0.121, 0.121], [0.2, 0.17, 0.119, 0.117], [0.12, 0.163, 0.116, 0.117]], 'rompiP');
  rompi([[0.262, 0.187, 0.1255, 0.1245], [0.225, 0.18, 0.1245, 0.123]], 'putih'); rompi([[0.375, 0.2005, 0.121, 0.1215], [0.34, 0.1975, 0.1245, 0.1245]], 'putih'); rompi([[0.075, 0.16, 0.112, 0.117], [0.03, 0.161, 0.113, 0.12]], 'sarung');
  k.kotak('krom', 0.055, 0.04, 0.014, 0, badan(0.052, -0.117)[0], badan(0.052, -0.117)[1], -0.1);
  helm(k, 'helm', kepala, { strip: 'biruPol', kaca: 'kaca' });

  const catMotor = new THREE.MeshPhysicalMaterial({ color: '#f3f5fb', roughness: 0.22, metalness: 0.16, clearcoat: 0.95, clearcoatRoughness: 0.08 });
  const rompiRetro = new THREE.MeshPhysicalMaterial({ color: '#daf236', roughness: 0.42, metalness: 0.06, emissive: '#6f8214', emissiveIntensity: 0.26, retroreflectivity: 0.95 });
  const kuningRetro = new THREE.MeshPhysicalMaterial({ color: '#e6f43c', roughness: 0.34, metalness: 0.08, emissive: '#6a7812', emissiveIntensity: 0.26, retroreflectivity: 0.95 });
  const g = k.jadi({ ...bahan, cat: catMotor, rompiP: rompiRetro, kuningPol: kuningRetro });
  g.add(bayang(0.6, 2));

  // lengan yang melambai menyuruh minggir; ujungnya di siku dibuat bulat supaya tidak ada celah saat ditekuk
  const bahu = new THREE.Group(), siku = new THREE.Group(), atasG = new THREE.Group(), bawahG = new THREE.Group(), M = (geo, mat) => new THREE.Mesh(geo, mat);
  bahu.position.set(sisi * 0.24, 1.4, badan(0.42, 0)[1]); siku.position.set(0, -0.28, 0);
  atasG.add(M(selubung([[0.05, 0.02, 0.022, 0.022], [0.034, 0.045, 0.047, 0.047], [-0.02, 0.058, 0.06, 0.06], [-0.14, 0.054, 0.056, 0.055], [-0.28, 0.047, 0.048, 0.049], [-0.308, 0.036, 0.036, 0.038], [-0.322, 0.016, 0.016, 0.017]], 11, { atas: true, bawah: true }), B.jaketP), M(selubung([[-0.15, 0.0565, 0.058, 0.0575], [-0.185, 0.0555, 0.057, 0.0565]], 11), B.putih));
  bawahG.add(
    M(selubung([[0.04, 0.02, 0.02, 0.021], [0.02, 0.041, 0.042, 0.043], [-0.03, 0.047, 0.049, 0.048], [-0.12, 0.042, 0.044, 0.043], [-0.2, 0.036, 0.037, 0.036]], 11, { atas: true, bawah: true }), B.jaketP),
    M(selubung([[-0.17, 0.043, 0.044, 0.043], [-0.225, 0.034, 0.03, 0.03], [-0.25, 0.038, 0.022, 0.022], [-0.285, 0.044, 0.022, 0.021], [-0.31, 0.04, 0.015, 0.015]], 11, { atas: true, bawah: true }), B.sarung),
    M(satukan(alat, ...[-1.5, -0.5, 0.5, 1.5].map((i) => new THREE.CapsuleGeometry(0.0118, 0.046, 2, 6).translate(0, -0.024, 0).rotateZ(i * 0.09).translate(i * 0.0215, -0.302, 0)), new THREE.CapsuleGeometry(0.0135, 0.036, 2, 6).translate(0, -0.02, 0).rotateZ(-sisi * 0.8).translate(-sisi * 0.036, -0.245, 0)), B.sarung),
  );
  padatkan(atasG); padatkan(bawahG);
  siku.add(bawahG); bahu.add(atasG, siku); g.add(bahu);

  Object.assign(g.userData, { bahu, siku, sisi, strobo: [{ x: 0, y: 1.12, z: 0.95, w: 0.3, warna: sisi > 0 ? '#2f7bff' : '#ff2f45', fase: sisi > 0 ? 1 : 0, ukuran: 2.4 }] });
  return g;
}
