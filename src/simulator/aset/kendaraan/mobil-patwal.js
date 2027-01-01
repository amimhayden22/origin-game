// ASET (V4): mobil polisi pengawal putih dengan livery biru-kuning, bar sirine, dan bullbar pipa.
// Ukuran sekitar 1,92 x 1,65 x 4,92 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData: strobo = daftar lampu sirine { x, y, z, w (lebar), warna, fase (0 atau 1), ukuran (besar pendar) }.
// Lampunya sendiri dibuat dan dikedipkan oleh mesin game.
import * as THREE from 'three';
import { selubung } from '../orang/orang.js';
import { bodiMobil, knalpot, sirip, spion } from './bagian/bodi.js';

export default function mobilPatwal(alat) {
  const { gabungGeo, Rakit, alis, bidang, bayang, std, B } = alat;
  const L = 4.92, W = 1.92, T = 1.5, p = L / 2, k = new Rakit();
  const { bodi, ruang, z, melingkar } = bodiMobil(k, {
    L, W, T, roda: [-1.53, 1.48], R: 0.35, mutu: 'resmi', jari: 5, gandaVelg: true, tebalRoda: 0.24, pilarB: [0],
    atas: [[-p, 0.765], [-2.2, 0.865], [-1.5, 0.94], [-0.95, 0.975], [0.4, 0.985], [1.4, 1.02], [2.05, 1.035], [2.32, 1.03], [p, 0.975]], bawah: [[-p, 0.27], [-p + 0.4, 0.215], [p - 0.4, 0.225], [p, 0.31]],
    busur: [0.23, 0.15], condong: [0.13, 0.04], kabin: { dasar: 0.965, kacaD: [-1.08, -0.26], kacaB: [1.82, 0.88], wb: 0.87, wa: 0.675 },
  });
  const cekung = (t) => Math.abs(2 * t - 1) ** 3;

  // muka: grille segi enam, lubang udara bawah, dan bibir bumper; strobo grille ada di x = ±0,26 y = 0,62
  k.tambah('krom', bodi.tempel('depan', -0.41, 0.41, (t) => 0.38 + 0.1 * cekung(t), (t) => 0.8 - 0.05 * cekung(t), 0.006, 12, 2))
    .tambah('grille', bodi.tempel('depan', -0.388, 0.388, (t) => 0.402 + 0.1 * cekung(t), (t) => 0.778 - 0.05 * cekung(t), 0.013, 12, 2))
    .tambah('gelap', bodi.tempel('depan', -0.6, 0.6, (t) => 0.05 + 0.05 * cekung(t), (t) => 0.28 - 0.03 * cekung(t), 0.006, 10, 1))
    .tambah('sarung', bodi.tempel('depan', -0.97, 0.97, 0, 0.04, 0.012, 14, 1));
  for (const b of [0.48, 0.55, 0.69]) k.tambah('velg', bodi.tempel('depan', -0.36, 0.36, b - 0.007, b + 0.007, 0.019, 10, 1));
  // bullbar: bingkai melingkar, palang bawah, dan dua penahan ke bumper
  const pipa = (titik, r, ruas, tutup = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((q) => new THREE.Vector3(...q)), tutup, 'catmullrom', 0.35), ruas, r, 7, tutup), zD = -p - 0.07;
  k.tambah('sarung', pipa([[-0.47, 0.36, zD + 0.02], [-0.48, 0.6, zD], [-0.42, 0.79, zD - 0.005], [0, 0.81, zD - 0.02], [0.42, 0.79, zD - 0.005], [0.48, 0.6, zD], [0.47, 0.36, zD + 0.02]], 0.026, 20))
    .tambah('sarung', pipa([[-0.47, 0.4, zD + 0.015], [0, 0.39, zD - 0.02], [0.47, 0.4, zD + 0.015]], 0.022, 8));
  for (const a of [-1, 1]) k.kotak('gelap', 0.05, 0.05, 0.16, a * 0.44, 0.42, zD + 0.09);

  // livery: kap mesin, sisi, dan buntut; strip kuningnya memantulkan cahaya
  k.tambah('biruPol', bodi.tempel('atas', -0.72, 0.72, z(-2.18), z(-1.34), 0.005, 12, 5)).tambah('kuningPol', bodi.tempel('atas', -0.72, 0.72, z(-1.32), z(-1.25), 0.007, 12, 1)).tambah('kuningPol', bodi.tempel('atas', -0.72, 0.72, z(-2.25), z(-2.2), 0.007, 12, 1));
  melingkar('gelap', 'belakang', 0, 0.19, 0.008, { sampai: 2.3 }); melingkar('biruPol', 'belakang', 0.36, 0.55, 0.006, { sampai: 2.02 }); melingkar('kuningPol', 'belakang', 0.3, 0.348, 0.008, { sampai: 2.06 }); melingkar('biruPol', 'depan', 0.36, 0.52, 0.006, { sampai: -2.12 });
  k.tambah('sarung', bodi.tempel('atas', -0.87, 0.87, z(1.94), z(1.948), 0.004, 8, 1))
    .tambah('gelap', bodi.tempel('atas', -0.84, 0.84, 0.93, 0.985, 0.024, 12, 2));

  // bar sirine: alas melengkung, tudung gelap di tengah, dan dudukan ke atap. Lampunya dari mesin game di y = 1,61
  k.tambah('gelap', selubung([[0.7, 0.03, 0.12, 0.12], [0.66, 0.02, 0.155, 0.155], [-0.66, 0.02, 0.155, 0.155], [-0.7, 0.03, 0.12, 0.12]], 14, { tumpul: 0.7, atas: true, bawah: true }).rotateZ(Math.PI / 2), 0, T + 0.045, 0.08)
    .tambah('grille', selubung([[0.13, 0.04, 0.1, 0.1], [0.115, 0.052, 0.125, 0.125], [-0.115, 0.052, 0.125, 0.125], [-0.13, 0.04, 0.1, 0.1]], 12, { tumpul: 0.7, atas: true, bawah: true }).rotateZ(Math.PI / 2), 0, T + 0.11, 0.08)
    .tambah('velg', selubung([[0.7, 0.004, 0.1, 0.1], [-0.7, 0.004, 0.1, 0.1]], 8, { atas: true, bawah: true }).rotateZ(Math.PI / 2), 0, T + 0.168, 0.08);
  for (const x of [-0.045, 0, 0.045]) k.kotak('velg', 0.012, 0.055, 0.012, x, T + 0.11, -0.045);
  sirip(k, 'gelap', T - 0.01, 0.8);

  const zP = bodi.titik('belakang', 0, 0.45)[2], zKn = bodi.titik('belakang', 0.58, 0.1)[2], sisiTeks = [];
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    k.kotak('gelap', 0.05, 0.05, 0.2, a * 0.5, T + 0.012, 0.08).kotak('gelap', 0.05, 0.12, 0.27, a * 0.715, T + 0.105, 0.08)
      .tambah('sarung', new THREE.CylinderGeometry(0.005, 0.009, 0.4, 6), a * 0.4, T + 0.13, 1.0, -0.16).tambah('gelap', new THREE.CylinderGeometry(0.018, 0.024, 0.03, 8), a * 0.4, T - 0.055, 1.03);
    const m0 = z(-1.53 + 0.5), m1 = z(1.48 - 0.5); k.tambah('biruPol', bodi.tempel(s, m0, m1, 0.42, 0.66, 0.006, 10, 2)).tambah('kuningPol', bodi.tempel(s, m0, m1, 0.36, 0.41, 0.008, 10, 1)).tambah('kuningPol', bodi.tempel(s, m0, m1, 0.67, 0.695, 0.008, 10, 1));
    sisiTeks.push(bodi.tempel(s, a > 0 ? z(0.9) : z(-0.78), a > 0 ? z(-0.78) : z(0.9), 0.435, 0.645, 0.013, 8, 1));

    // lampu depan: tiga lensa di rumah gelap, garis terang di atasnya, sein di sudut, lampu kabut di bumper
    k.tambah('sarung', bodi.tempel('depan', a * 0.45, a * 0.985, alis(0.61, 0.56, -0.01), alis(0.8, 0.86, 0.02), 0.006, 10, 2)).tambah('drl', bodi.tempel('depan', a * 0.465, a * 0.975, alis(0.762, 0.812, 0.018), alis(0.785, 0.842, 0.02), 0.015, 10, 1)).tambah('sein', bodi.tempel('depan', a * 0.9, a * 0.965, 0.61, 0.76, 0.014, 3, 1));
    for (const [x0, x1, b] of [[0.51, 0.61, 0.645], [0.645, 0.745, 0.63], [0.78, 0.87, 0.615]]) k.tambah('depan', bodi.tempel('depan', a * x0, a * x1, b, 0.745, 0.014, 3, 1));
    k.tambah('gelap', bodi.tempel('depan', a * 0.68, a * 0.93, 0.08, (t) => 0.28 - 0.06 * t, 0.006, 4, 1)).tambah('drl', bodi.tempel('depan', a * 0.72, a * 0.85, 0.13, 0.195, 0.013, 3, 1));

    // lampu belakang membungkus sudut
    k.tambah('sarung', bodi.tempel('belakang', a * 0.44, a * 0.9995, alis(0.62, 0.58, 0), alis(0.83, 0.86, 0.01), 0.007, 10, 2)).tambah('ekor', bodi.tempel('belakang', a * 0.455, a * 0.9995, alis(0.745, 0.735, 0), alis(0.81, 0.842, 0.01), 0.014, 10, 1)).tambah('ekor', bodi.tempel('belakang', a * 0.76, a * 0.9995, 0.605, 0.71, 0.014, 4, 1))
      .tambah('drl', bodi.tempel('belakang', a * 0.47, a * 0.58, 0.64, 0.71, 0.014, 2, 1)).tambah('sein', bodi.tempel('belakang', a * 0.6, a * 0.74, 0.632, 0.71, 0.014, 3, 1))
      .tambah('sarung', bodi.tempel(s, 0.85, 0.9995, alis(0.72, 0.58, 0), 0.86, 0.007, 6, 1)).tambah('ekor', bodi.tempel(s, 0.862, 0.9995, alis(0.75, 0.735, 0), 0.842, 0.014, 6, 1));
    knalpot(k, a * 0.58, 0.31, zKn, 0.042, 14);

    for (const m of [-0.95, 0.12, 0.96]) k.tambah('sarung', bodi.tempel(s, z(m) - 0.0024, z(m) + 0.0024, 0.13, 0.965, 0.0125, 1, 8));
    k.tambah('gelap', bodi.tempel(s, z(-1.1), z(1.05), 0, 0.09, 0.012, 10, 1));
    for (const m of [-0.12, 0.8]) k.tambah('sarung', bodi.tempel(s, z(m - 0.09), z(m + 0.09), 0.77, 0.84, 0.004, 3, 1)).tambah('gelap', bodi.tempel(s, z(m - 0.105), z(m + 0.105), 0.805, 0.838, 0.022, 3, 1));
    k.tambah('sarung', bodi.tempel('atas', a * 0.8, a * 0.806, -0.92, z(-1.1), 0.0085, 1, 8));
    spion(k, a, { x: W / 2 + 0.055, y: 1.035, z: -0.72, xBodi: W / 2 - 0.09, ukuran: [0.12, 0.078, 0.088], bahan: 'gelap', halus: true, sein: true });
  }
  for (const a of [-0.76, -0.02]) k.tambah('sarung', ruang.tempel('depan', a, a + 0.66, (t) => 0.075 + 0.07 * t, (t) => 0.095 + 0.07 * t, 0.012, 4, 1));

  const catPutih = new THREE.MeshPhysicalMaterial({ color: '#f5f7fc', roughness: 0.2, metalness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.06, dithering: true });
  const kuningRetro = new THREE.MeshPhysicalMaterial({ color: '#e6f43c', roughness: 0.32, metalness: 0.08, emissive: '#6a7812', emissiveIntensity: 0.26, retroreflectivity: 0.95, clearcoat: 0.4 });
  const g = k.jadi({ ...B, cat: catPutih, kuningPol: kuningRetro, kaca: std('#141d33', 0.07, 0.72) });

  const teks = new THREE.MeshBasicMaterial({
    toneMapped: false, color: '#dcdcdc', map: bidang(512, 112, (x, w, h) => {
      x.fillStyle = '#15368a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e6f242'; x.fillRect(0, 0, w, 7); x.fillRect(0, h - 7, w, 7);
      x.fillStyle = '#f5f7fc'; x.font = '700 76px "League Spartan", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PATWAL', w / 2, h * 0.55);
    }),
  });
  const t = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.175), teks); t.position.set(0, bodi.titik('belakang', 0, 0.435)[1], zP + 0.022);
  g.add(t, new THREE.Mesh(gabungGeo(sisiTeks), teks), bayang(W, L));
  g.userData.strobo = [
    { x: -0.42, y: 1.61, z: 0.08, w: 0.56, warna: '#ff2f45', fase: 0, ukuran: 3.6 }, { x: 0.42, y: 1.61, z: 0.08, w: 0.56, warna: '#2f7bff', fase: 1, ukuran: 3.6 },
    { x: -0.26, y: 0.62, z: -2.5, w: 0.18, warna: '#ff2f45', fase: 1, ukuran: 0.42 }, { x: 0.26, y: 0.62, z: -2.5, w: 0.18, warna: '#2f7bff', fase: 0, ukuran: 0.42 },
  ];
  return g;
}
