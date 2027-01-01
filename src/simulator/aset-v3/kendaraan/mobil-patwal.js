// ASET (V3 · threejs-skills r188): mobil polisi pengawal dengan cat putih clearcoat PBR, strip retroreflektif r188, dan bullbar pipa lengkung.
// Ukuran sekitar 1,92 x 1,65 x 4,92 m, menghadap -z, roda menyentuh y = 0.
// Wajib di userData: strobo = daftar lampu sirine { x, y, z, w (lebar), warna, fase (0 atau 1), ukuran (besar pendar) }.
// Lampunya sendiri dibuat dan dikedipkan oleh mesin game.
import * as THREE from 'three';

export default function mobilPatwal(alat) {
  const { PI, gabungGeo, Rakit, mobilHalus, alis, bidang, bayang, B } = alat;
  const L = 4.92, W = 1.92, T = 1.50, p = L / 2, k = new Rakit();
  const { bodi, z } = mobilHalus(k, {
    L, W, T, roda: [-1.53, 1.48], R: 0.35, rinci: true, jari: 5, pilarB: [0],
    atas: [[-p, 0.78], [-2.15, 0.88], [-1.5, 0.95], [-0.9, 0.985], [0.4, 0.985], [1.4, 1.02], [2.0, 1.02], [p, 0.97]], busur: [0.22, 0.14], condong: [0.14, 0.04],
    kabin: { dasar: 0.965, kacaD: [-1.08, -0.26], kacaB: [1.82, 0.88], wb: 0.87, wa: 0.67 },
  });

  // wajah: grille berbilah + bullbar tubular lengkung TubeGeometry (tidak menghalangi strobo grille di x=±0.26 y=0.62)
  k.tambah('krom', bodi.tempel('depan', -0.41, 0.41, 0.37, alis(0.75, 0.75, 0.03), 0.008, 12, 2))
    .tambah('grille', bodi.tempel('depan', -0.39, 0.39, 0.40, alis(0.72, 0.72, 0.03), 0.015, 12, 2))
    .tambah('gelap', bodi.tempel('depan', -0.84, 0.84, 0.02, 0.24, 0.006, 14, 1));
  for (const b of [0.48, 0.56, 0.64]) k.tambah('velg', bodi.tempel('depan', -0.38, 0.38, b, b + 0.015, 0.022, 10, 1));
  // bullbar pipa baja melengkung mulus (CatmullRomCurve3 + TubeGeometry)
  const bullbarAtas = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, 0.40, -p - 0.05),
    new THREE.Vector3(-0.45, 0.75, -p - 0.075),
    new THREE.Vector3(0, 0.775, -p - 0.095),
    new THREE.Vector3(0.45, 0.75, -p - 0.075),
    new THREE.Vector3(0.46, 0.40, -p - 0.05),
  ]), 16, 0.028, 7, false);
  const bullbarBawah = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, 0.42, -p - 0.06),
    new THREE.Vector3(0, 0.41, -p - 0.088),
    new THREE.Vector3(0.46, 0.42, -p - 0.06),
  ]), 10, 0.025, 6, false);
  k.tambah('sarung', bullbarAtas).tambah('sarung', bullbarBawah);

  // buntut: diffuser, lip spoiler, livery biru-kuning retroreflektif, lampu belakang berlapis, pipa knalpot
  k.tambah('gelap', bodi.tempel('belakang', -0.88, 0.88, 0, 0.21, 0.008, 14, 1))
    .tambah('gelap', bodi.tempel('atas', -0.86, 0.86, 0.95, 0.99, 0.032, 12, 1))
    .tambah('sarung', bodi.tempel('belakang', -0.97, 0.97, 0.615, 0.805, 0.006, 20, 2))
    .tambah('biruPol', bodi.tempel('belakang', -0.98, 0.98, 0.29, 0.57, 0.007, 20, 2))
    .tambah('kuningPol', bodi.tempel('belakang', -0.98, 0.98, 0.225, 0.285, 0.009, 20, 1))
    .tambah('ekorBar', bodi.tempel('belakang', -0.44, 0.44, 0.725, 0.75, 0.014, 10, 1));
  for (const a of [-1, 1]) {
    k.tambah('kuningPol', bodi.tempel('belakang', a * 0.66, a * 0.94, 0.30, 0.40, 0.013, 4, 1))
      .tambah('kuningPol', bodi.tempel('belakang', a * 0.74, a * 0.94, 0.45, 0.54, 0.013, 4, 1));
  }

  // livery kap mesin biru + strip retroreflektif kuning
  k.tambah('biruPol', bodi.tempel('atas', -0.80, 0.80, z(-2.22), z(-1.32), 0.005, 12, 5))
    .tambah('kuningPol', bodi.tempel('atas', -0.80, 0.80, z(-1.31), z(-1.21), 0.007, 12, 1))
    .tambah('kuningPol', bodi.tempel('atas', -0.80, 0.80, z(-2.26), z(-2.21), 0.007, 12, 1));

  // rak sirine aerodinamis melengkung di atap + speaker sirine + antena radio kembar + sirip hiu
  const relAtap = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.66, T + 0.01, 0.08),
    new THREE.Vector3(-0.56, T + 0.045, 0.08),
    new THREE.Vector3(0.56, T + 0.045, 0.08),
    new THREE.Vector3(0.66, T + 0.01, 0.08),
  ]), 12, 0.024, 6, false);
  k.tambah('velg', relAtap)
    .kotak('gelap', 1.32, 0.04, 0.31, 0, T + 0.036, 0.08)
    .kotak('gelap', 0.26, 0.095, 0.24, 0, T + 0.105, 0.08)
    .kotak('grille', 0.20, 0.06, 0.03, 0, T + 0.105, -0.045)
    .kotak('gelap', 0.048, 0.075, 0.20, 0, T + 0.022, 0.80, -0.25);
  for (const a of [-1, 1]) {
    k.kotak('gelap', 0.065, 0.095, 0.24, a * 0.71, T + 0.105, 0.08)
      .tambah('sarung', new THREE.CylinderGeometry(0.006, 0.011, 0.42, 6), a * 0.42, T + 0.14, 1.05, -0.14);
  }

  const zP = bodi.titik('belakang', 0, 0.45)[2], zKn = bodi.titik('belakang', 0.58, 0.10)[2], sisiTeks = [];
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    for (const [m0, m1] of [[-0.92, z(-1.53 - 0.58)], [z(-1.53 + 0.44), z(1.48 - 0.44)], [z(1.48 + 0.60), 0.95]]) {
      k.tambah('biruPol', bodi.tempel(s, m0, m1, 0.435, 0.685, 0.006, 12, 2))
        .tambah('kuningPol', bodi.tempel(s, m0, m1, 0.365, 0.425, 0.008, 12, 1))
        .tambah('kuningPol', bodi.tempel(s, m0, m1, 0.692, 0.725, 0.008, 12, 1));
    }
    sisiTeks.push(bodi.tempel(s, a > 0 ? z(0.95) : z(-0.75), a > 0 ? z(-0.75) : z(0.95), 0.46, 0.67, 0.013, 8, 1));
    k.tambah('sarung', bodi.tempel('depan', a * 0.45, a * 0.97, alis(0.535, 0.595, -0.02), alis(0.725, 0.805, 0.03), 0.007, 10, 2));
    for (const [x0, x1] of [[0.49, 0.63], [0.67, 0.82]]) k.tambah('depan', bodi.tempel('depan', a * x0, a * x1, 0.585, 0.685, 0.014, 3, 1));
    k.tambah('drl', bodi.tempel('depan', a * 0.46, a * 0.96, alis(0.70, 0.775, 0.028), alis(0.725, 0.805, 0.028), 0.016, 10, 1))
      .tambah('drl', bodi.tempel('depan', a * 0.60, a * 0.78, 0.095, 0.145, 0.014, 3, 1));
    k.tambah('ekor', bodi.tempel('belakang', a * 0.44, a * 0.95, 0.71, 0.78, 0.014, 8, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.46, a * 0.94, 0.635, 0.678, 0.014, 7, 1))
      .tambah('sein', bodi.tempel('belakang', a * 0.72, a * 0.94, 0.682, 0.705, 0.016, 4, 1))
      .tambah('drl', bodi.tempel('belakang', a * 0.48, a * 0.64, 0.682, 0.705, 0.016, 3, 1))
      .tambah('ekor', bodi.tempel(s, z(p - 0.34), 0.955, 0.66, 0.765, 0.012, 4, 1))
      .tambah('krom', new THREE.CylinderGeometry(0.044, 0.046, 0.11, 10).rotateX(PI / 2), a * 0.58, 0.34, zKn - 0.01)
      .tambah('sarung', new THREE.CylinderGeometry(0.034, 0.034, 0.115, 8).rotateX(PI / 2), a * 0.58, 0.34, zKn - 0.006);
    for (const m of [-0.92, 0.12, 1.08]) k.tambah('sarung', bodi.tempel(s, z(m) - 0.0022, z(m) + 0.0022, 0.14, 0.97, 0.009, 1, 6));
    k.tambah('gelap', bodi.tempel(s, z(-1.12), z(1.06), 0.07, 0.11, 0.009, 10, 1));
    for (const m of [-0.14, 0.86]) k.tambah('gelap', bodi.tempel(s, z(m - 0.105), z(m + 0.105), 0.80, 0.832, 0.021, 3, 1));
    k.tambah('gelap', new THREE.SphereGeometry(1, 12, 8).scale(0.12, 0.075, 0.09), a * (W / 2 + 0.072), 1.06, -0.70)
      .kotak('gelap', 0.14, 0.03, 0.07, a * (W / 2 - 0.05), 1.0, -0.68)
      .kotak('sein', 0.125, 0.014, 0.02, a * (W / 2 + 0.088), 1.055, -0.785);
  }

  // threejs-materials r188: cat putih mutiara clearcoat + strip keselamatan retroreflectivity
  const catPutih = new THREE.MeshPhysicalMaterial({ color: '#f5f7fc', roughness: 0.18, metalness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.06, dithering: true });
  const kuningRetro = new THREE.MeshPhysicalMaterial({ color: '#e6f43c', roughness: 0.32, metalness: 0.08, emissive: '#6a7812', emissiveIntensity: 0.26, retroreflectivity: 0.95, clearcoat: 0.4 });
  const g = k.jadi({ ...B, cat: catPutih, kuningPol: kuningRetro });

  const teks = new THREE.MeshBasicMaterial({
    toneMapped: false, color: '#dcdcdc',
    map: bidang(512, 112, (x, w, h) => {
      x.fillStyle = '#15368a'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#e6f242'; x.fillRect(0, 0, w, 9); x.fillRect(0, h - 9, w, 9);
      x.fillStyle = '#f5f7fc'; x.font = '700 72px "League Spartan", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('PATWAL', w / 2, h * 0.54);
    }),
  });
  const t = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.18), teks); t.position.set(0, 0.545, zP + 0.032);
  g.add(t, new THREE.Mesh(gabungGeo(sisiTeks), teks), bayang(W, L));
  g.userData.strobo = [
    { x: -0.42, y: 1.61, z: 0.08, w: 0.56, warna: '#ff2f45', fase: 0, ukuran: 3.6 }, { x: 0.42, y: 1.61, z: 0.08, w: 0.56, warna: '#2f7bff', fase: 1, ukuran: 3.6 },
    { x: -0.26, y: 0.62, z: -2.50, w: 0.18, warna: '#ff2f45', fase: 1, ukuran: 0.42 }, { x: 0.26, y: 0.62, z: -2.50, w: 0.18, warna: '#2f7bff', fase: 0, ukuran: 0.42 },
  ];
  return g;
}
