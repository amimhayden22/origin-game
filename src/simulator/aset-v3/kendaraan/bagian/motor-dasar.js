// Motor dan pengendaranya (V3 · threejs-skills r188): pipa knalpot, setang, crash bar & behel melengkung TubeGeometry, helm LatheGeometry.
// sisiLambai = sisi lengan yang tidak dibuat di sini, karena digerakkan terpisah (-1 kiri, 1 kanan, 0 tidak ada).
import * as THREE from 'three';

export function motorDasar(alat, k, { polisi = false, sisiLambai = 0 } = {}) {
  const { PI } = alat;
  const jk = polisi ? 'jaketP' : 'jaket', hlm = polisi ? 'helm' : 'helmWarga';

  // roda depan & belakang
  k.roda(0.31, 0.13, 0, -0.68, polisi).roda(0.31, 0.15, 0, 0.66, polisi);

  // bodi motor aerodinamis + spakbor depan melengkung + spakbor belakang & pelat
  k.profil('cat', [[-0.96, 0.72], [-0.88, 0.89], [-0.56, 0.90], [-0.14, 0.80], [0.22, 1.00], [0.54, 0.98], [0.68, 0.86], [0.56, 0.44], [-0.42, 0.36]], polisi ? 0.42 : 0.32, 0.05);
  k.tambah('cat', new THREE.CylinderGeometry(0.35, 0.35, 0.16, 10, 1, false, -0.6, 1.7), 0, 0.31, -0.68, 0, 0, PI / 2)
    .kotak('gelap', 0.18, 0.04, 0.32, 0, 0.68, 0.86, -0.45)
    .kotak('putih', 0.14, 0.09, 0.02, 0, 0.60, 0.98, 0.25);

  // garpu depan teleskopik + shock belakang + swingarm
  for (const a of [-1, 1]) {
    k.tambah('krom', new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), a * 0.095, 0.64, -0.58, 0.32)
      .tambah('gelap', new THREE.CylinderGeometry(0.028, 0.026, 0.34, 8), a * 0.095, 0.47, -0.63, 0.32)
      .tambah('gelap', new THREE.CylinderGeometry(0.022, 0.022, 0.36, 6), a * 0.11, 0.52, 0.56, -0.42)
      .kotak('gelap', 0.03, 0.05, 0.44, a * 0.10, 0.34, 0.44);
  }

  // blok mesin + leher pipa knalpot melengkung (TubeGeometry) menyambung ke silencer krom
  const leherKnalpot = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.48, -0.14),
    new THREE.Vector3(0.15, 0.34, 0.04),
    new THREE.Vector3(0.17, 0.36, 0.24),
  ]), 10, 0.026, 6, false);
  k.kotak('grille', 0.26, 0.26, 0.34, 0, 0.42, 0.02)
    .tambah('krom', leherKnalpot)
    .tambah('gelap', new THREE.CylinderGeometry(0.054, 0.044, 0.56, 8), 0.17, 0.43, 0.46, PI / 2 - 0.18)
    .tambah('krom', new THREE.CylinderGeometry(0.058, 0.054, 0.14, 8), 0.17, 0.49, 0.74, PI / 2 - 0.18);

  // jok bertingkat + setang melengkung ergonomis (TubeGeometry) + spion tangkai melengkung + speedometer
  const setang = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, 1.07, -0.40),
    new THREE.Vector3(-0.18, 1.10, -0.46),
    new THREE.Vector3(0, 1.08, -0.47),
    new THREE.Vector3(0.18, 1.10, -0.46),
    new THREE.Vector3(0.36, 1.07, -0.40),
  ]), 12, 0.020, 6, false);
  k.kotak('sarung', 0.30, 0.09, 0.48, 0, 0.88, 0.20)
    .kotak('sarung', 0.28, 0.10, 0.32, 0, 0.92, 0.56, 0.08)
    .tambah('gelap', setang)
    .kotak('gelap', 0.18, 0.06, 0.10, 0, 1.11, -0.50, -0.35);
  for (const a of [-1, 1]) {
    const tangkai = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(a * 0.21, 1.10, -0.46),
      new THREE.Vector3(a * 0.27, 1.19, -0.44),
      new THREE.Vector3(a * 0.32, 1.24, -0.43),
    ]), 6, 0.008, 5, false);
    k.tambah('sarung', new THREE.CylinderGeometry(0.025, 0.025, 0.13, 8), a * 0.34, 1.072, -0.405, 0, -a * 0.2, PI / 2)
      .tambah('gelap', tangkai)
      .kotak('gelap', 0.11, 0.065, 0.032, a * 0.32, 1.24, -0.43)
      .kotak('sein', 0.055, 0.035, 0.04, a * 0.15, 0.78, 0.96)
      .kotak('sein', 0.055, 0.035, 0.04, a * 0.16, 0.92, -0.64);
  }
  k.kotak('ekor', 0.22, 0.095, 0.055, 0, 0.79, 0.985)
    .kotak('depan', 0.22, 0.15, 0.075, 0, 0.93, -0.67)
    .kotak('drl', 0.24, 0.028, 0.06, 0, 1.015, -0.66);

  if (polisi) {
    // windshield berbingkai + tiang strobo + boks samping patwal + crash bar pipa lengkung (TubeGeometry)
    k.kotak('kaca', 0.46, 0.44, 0.035, 0, 1.23, -0.57, -0.38)
      .kotak('gelap', 0.48, 0.035, 0.045, 0, 1.04, -0.63, -0.38)
      .tambah('krom', new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6), 0, 0.95, 0.95);
    for (const a of [-1, 1]) {
      const crashBar = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(a * 0.16, 0.42, -0.26),
        new THREE.Vector3(a * 0.28, 0.46, -0.25),
        new THREE.Vector3(a * 0.27, 0.68, -0.22),
        new THREE.Vector3(a * 0.16, 0.66, -0.20),
      ]), 10, 0.016, 6, false);
      k.tambah('krom', crashBar)
        .kotak('putih', 0.25, 0.39, 0.56, a * 0.36, 0.70, 0.60)
        .kotak('biruPol', 0.262, 0.10, 0.57, a * 0.36, 0.73, 0.60)
        .kotak('kuningPol', 0.264, 0.042, 0.572, a * 0.36, 0.65, 0.60)
        .kotak('gelap', 0.26, 0.035, 0.54, a * 0.36, 0.895, 0.60)
        .kotak('krom', 0.035, 0.03, 0.10, a * 0.485, 0.86, 0.60);
    }
  } else {
    // behel belakang melengkung TubeGeometry untuk motor warga
    const behel = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, 0.90, 0.66),
      new THREE.Vector3(-0.14, 0.94, 0.82),
      new THREE.Vector3(0, 0.95, 0.86),
      new THREE.Vector3(0.14, 0.94, 0.82),
      new THREE.Vector3(0.14, 0.90, 0.66),
    ]), 10, 0.015, 6, false);
    k.tambah('velg', behel);
  }

  // Pengendara dengan tubuh terpahat (LatheGeometry) & helm full-face melengkung
  const profilJaket = [[0.14, 0], [0.165, 0.14], [0.195, 0.32], [0.19, 0.42], [0.12, 0.48], [0.06, 0.51]].map(([a, b]) => new THREE.Vector2(a, b));
  k.kotak('celana', 0.32, 0.14, 0.24, 0, 0.97, 0.24)
    .tambah(jk, new THREE.LatheGeometry(profilJaket, 12).scale(1.06, 1, 0.64), 0, 1.03, 0.22, -0.21);
  for (const a of [-1, 1]) k.tambah(jk, new THREE.SphereGeometry(0.086, 10, 8), a * 0.23, 1.44, 0.15);

  if (polisi) {
    k.kotak('rompiP', 0.436, 0.32, 0.245, 0, 1.31, 0.17, -0.21)
      .kotak('putih', 0.444, 0.042, 0.252, 0, 1.22, 0.18, -0.21)
      .kotak('putih', 0.444, 0.042, 0.252, 0, 1.36, 0.15, -0.21)
      .kotak('sarung', 0.36, 0.065, 0.245, 0, 1.05, 0.22, -0.15)
      .kotak('krom', 0.07, 0.055, 0.03, 0, 1.05, 0.10, -0.15);
  } else {
    k.kotak('celana', 0.30, 0.36, 0.13, 0, 1.31, 0.33, -0.22)
      .kotak('gelap', 0.24, 0.14, 0.05, 0, 1.23, 0.41, -0.22)
      .kotak('putih', 0.22, 0.022, 0.02, 0, 1.30, 0.435, -0.22);
  }

  // Leher + Helm aerodinamis + visor melengkung + pelindung dagu + spoiler belakang helm
  k.tambah('kulit', new THREE.CylinderGeometry(0.062, 0.074, 0.11, 8), 0, 1.56, 0.11, -0.12)
    .tambah(hlm, new THREE.SphereGeometry(0.165, 14, 10).scale(0.96, 1.02, 1.08), 0, 1.74, 0.09)
    .kotak(hlm, 0.22, 0.10, 0.165, 0, 1.65, 0.022, 0.18)
    .tambah('kaca', new THREE.CylinderGeometry(0.160, 0.158, 0.106, 10, 1, true, PI * 0.62, PI * 0.76), 0, 1.735, 0.065)
    .kotak('gelap', 0.08, 0.024, 0.14, 0, 1.89, 0.08, 0.12)
    .kotak('gelap', 0.14, 0.032, 0.06, 0, 1.76, 0.255, -0.22); // spoiler belakang helm
  if (polisi) k.kotak('biruPol', 0.065, 0.18, 0.34, 0, 1.81, 0.09).kotak('putih', 0.34, 0.024, 0.24, 0, 1.70, 0.11);

  // Kaki & sepatu
  for (const a of [-1, 1]) {
    k.tambah('celana', new THREE.CapsuleGeometry(0.078, 0.32, 4, 8), a * 0.19, 0.89, 0.04, 1.25, a * 0.1, 0)
      .tambah(polisi ? 'sarung' : 'celana', new THREE.SphereGeometry(0.076, 8, 6), a * 0.22, 0.77, -0.14)
      .tambah('celana', new THREE.CapsuleGeometry(0.064, 0.33, 4, 8), a * 0.22, 0.56, -0.11, -0.22)
      .kotak('sepatu', 0.105, 0.10, 0.25, a * 0.22, 0.37, -0.13);
    if (polisi) k.tambah('sepatu', new THREE.CylinderGeometry(0.066, 0.06, 0.18, 8), a * 0.22, 0.45, -0.12, -0.22);
  }

  // Lengan statis
  for (const a of [-1, 1]) {
    if (polisi && a === sisiLambai) continue;
    k.tambah(jk, new THREE.CapsuleGeometry(0.058, 0.24, 4, 8), a * 0.26, 1.32, -0.02, 0.82, 0, a * 0.12)
      .tambah(jk, new THREE.CapsuleGeometry(0.048, 0.24, 4, 8), a * 0.30, 1.16, -0.26, 1.22, 0, -a * 0.06)
      .kotak('sarung', 0.078, 0.078, 0.11, a * 0.32, 1.08, -0.42);
  }
  return jk;
}
