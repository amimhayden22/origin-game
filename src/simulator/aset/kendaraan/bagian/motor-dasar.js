// Motor dan pengendaranya. Dua rangka: motor touring untuk patwal dan skuter matik untuk warga.
// sisiLambai = sisi lengan yang tidak dibuat di sini, karena digerakkan terpisah (-1 kiri, 1 kanan, 0 tidak ada).
import * as THREE from 'three';
import { bentukOrang } from '../../orang/orang.js';

const PI = Math.PI, putar = (t, n, sx = 1, sz = 1) => new THREE.LatheGeometry(t.map(([r, y]) => new THREE.Vector2(r, y)), n).scale(sx, 1, sz);

function rodaMotor(k, r, lebar, z, jari = 5) {
  const t = lebar / 2, rb = r - t;
  k.tambah('ban', new THREE.TorusGeometry(rb, t, 6, 18).rotateY(PI / 2).scale(0.9, 1, 1), 0, r, z).tambah('velg', new THREE.TorusGeometry(rb - t * 0.8, 0.014, 4, 16).rotateY(PI / 2).scale(2.2, 1, 1), 0, r, z)
    .tambah('krom', new THREE.CylinderGeometry(rb * 0.5, rb * 0.5, 0.012, 16).rotateZ(PI / 2), t * 0.75, r, z).tambah('gelap', new THREE.CylinderGeometry(0.035, 0.035, lebar * 0.95, 10).rotateZ(PI / 2), 0, r, z);
  for (let i = 0; i < jari; i++) { const a = (i / jari) * PI * 2; k.ruas('velg', [0, r, z], [0, r + Math.cos(a) * (rb - t), z + Math.sin(a) * (rb - t)], 0.02, 0.014, 4); }
}

function motorTouring(k) {
  rodaMotor(k, 0.31, 0.14, -0.7); rodaMotor(k, 0.31, 0.17, 0.68);
  // rangka, mesin, dan knalpot
  k.bulat('gelap', 0.24, 0.3, 0.5, 0, 0.5, 0.02, 0.06).pipa('gelap', [[0, 0.86, -0.42], [0, 0.6, -0.36], [0, 0.34, -0.12], [0, 0.32, 0.34]], 0.035, 8, 6);
  for (const a of [-1, 1]) {
    k.ruas('krom', [a * 0.15, 0.52, -0.04], [a * 0.27, 0.5, -0.04], 0.085, 0.07, 10).pipa('krom', [[a * 0.16, 0.44, -0.2], [a * 0.18, 0.28, -0.05], [a * 0.19, 0.27, 0.3], [a * 0.2, 0.32, 0.5]], 0.028, 8, 6).ruas('krom', [a * 0.21, 0.33, 0.5], [a * 0.23, 0.4, 0.98], 0.045, 0.052, 10);
    k.ruas('krom', [a * 0.095, 0.95, -0.52], [a * 0.095, 0.31, -0.7], 0.026, 0.03, 7).ruas('gelap', [a * 0.13, 0.6, 0.28], [a * 0.12, 0.31, 0.68], 0.032, 0.03, 6);
  }
  // bodi: spatbor, fairing, tangki, jok
  k.tambah('cat', new THREE.TorusGeometry(0.345, 0.03, 5, 12, PI * 0.7).rotateY(PI / 2).scale(3, 1, 1), 0, 0.31, -0.7, 0.62).tambah('cat', new THREE.TorusGeometry(0.35, 0.03, 5, 10, PI * 0.6).rotateY(PI / 2).scale(3.4, 1, 1), 0, 0.33, 0.68, -0.5);
  k.tambah('cat', new THREE.SphereGeometry(1, 14, 9).scale(0.25, 0.27, 0.3), 0, 0.92, -0.62, 0.22).tambah('cat', new THREE.SphereGeometry(1, 12, 7).scale(0.17, 0.15, 0.32), 0, 0.92, -0.16, 0.1).tambah('biru', new THREE.SphereGeometry(1, 14, 2, 0, PI * 2, PI * 0.44, PI * 0.1).scale(0.258, 0.278, 0.309), 0, 0.92, -0.62, 0.22);
  k.tambah('depan', new THREE.SphereGeometry(1, 12, 8).scale(0.1, 0.075, 0.04), 0, 0.95, -0.905).tambah('sarung', new THREE.SphereGeometry(1, 12, 8).scale(0.125, 0.095, 0.045), 0, 0.95, -0.89);
  k.tambah('kaca', new THREE.CylinderGeometry(0.19, 0.25, 0.3, 9, 1, true, PI - 1.0, 2.0).scale(1, 1, 0.7), 0, 1.21, -0.53, 0.55).tambah('kaca', new THREE.CylinderGeometry(0.185, 0.245, 0.3, 9, 1, true, PI - 1.0, 2.0).scale(-1, 1, 0.7), 0, 1.21, -0.53, 0.55);
  k.tambah('gelap', new THREE.CapsuleGeometry(0.14, 0.42, 3, 10).rotateX(PI / 2).scale(1.05, 0.42, 1), 0, 0.93, 0.33, 0.05).bulat('cat', 0.26, 0.2, 0.42, 0, 0.76, 0.6, 0.07, -0.08);
  // koper samping dan belakang
  for (const a of [-1, 1]) k.bulat('putih', 0.23, 0.38, 0.54, a * 0.35, 0.69, 0.62, 0.075).bulat('biru', 0.24, 0.085, 0.545, a * 0.351, 0.71, 0.62, 0.03).kotak('ekor', 0.1, 0.05, 0.02, a * 0.36, 0.57, 0.89).bulat('sein', 0.05, 0.04, 0.05, a * 0.24, 0.98, -0.72, 0.015);
  k.bulat('ekor', 0.2, 0.07, 0.05, 0, 0.8, 0.83, 0.02).kotak('putih', 0.2, 0.11, 0.015, 0, 0.62, 0.86, 0.15);
  // setang dan spion
  k.pipa('gelap', [[-0.38, 1.06, -0.34], [-0.24, 1.09, -0.44], [0, 1.06, -0.48], [0.24, 1.09, -0.44], [0.38, 1.06, -0.34]], 0.017, 8, 5);
}

function motorMatik(k) {
  rodaMotor(k, 0.27, 0.1, -0.68, 5); rodaMotor(k, 0.27, 0.12, 0.62, 5);
  // tameng depan, dek, dan bodi belakang yang membulat
  k.tambah('cat', new THREE.SphereGeometry(1, 10, 8, PI, PI).scale(0.215, 0.4, 0.13), 0, 0.72, -0.42, 0.24).tambah('gelap', new THREE.SphereGeometry(1, 9, 6).scale(0.205, 0.38, 0.05), 0, 0.71, -0.4, 0.24);
  k.tambah('cat', new THREE.TorusGeometry(0.3, 0.026, 5, 10, PI * 0.72).rotateY(PI / 2).scale(2.6, 1, 1), 0, 0.27, -0.68, 0.7).bulat('gelap', 0.28, 0.07, 0.46, 0, 0.33, -0.13, 0.03);
  k.tambah('cat', new THREE.SphereGeometry(1, 12, 8).scale(0.18, 0.21, 0.46), 0, 0.62, 0.48, 0.12).tambah('gelap', new THREE.SphereGeometry(1, 9, 6).scale(0.16, 0.13, 0.36), 0, 0.42, 0.42).tambah('gelap', new THREE.CapsuleGeometry(0.13, 0.42, 3, 9).rotateX(PI / 2).scale(1, 0.44, 1), 0, 0.83, 0.38, -0.05);
  k.pipa('krom', [[-0.1, 0.86, 0.66], [-0.09, 0.9, 0.86], [0.09, 0.9, 0.86], [0.1, 0.86, 0.66]], 0.014, 8, 5);
  // lampu, setang, spion, knalpot, pelat
  k.tambah('cat', new THREE.SphereGeometry(1, 12, 8).scale(0.16, 0.1, 0.13), 0, 1.02, -0.42).tambah('depan', new THREE.SphereGeometry(1, 10, 6).scale(0.1, 0.055, 0.04), 0, 0.79, -0.57, 0.2).tambah('ekor', new THREE.SphereGeometry(1, 10, 6).scale(0.11, 0.05, 0.05), 0, 0.7, 0.92);
  for (const a of [-1, 1]) k.ruas('gelap', [a * 0.055, 0.6, -0.56], [a * 0.055, 0.27, -0.68], 0.02, 0.022, 6).tambah('sein', new THREE.SphereGeometry(1, 8, 5).scale(0.045, 0.03, 0.03), a * 0.15, 0.7, 0.88);
  k.ruas('gelap', [0.15, 0.3, 0.42], [0.17, 0.4, 0.9], 0.042, 0.05, 9).kotak('putih', 0.19, 0.12, 0.012, 0, 0.56, 0.95, 0.2);
  k.pipa('gelap', [[-0.33, 1.05, -0.28], [-0.2, 1.07, -0.38], [0, 1.05, -0.42], [0.2, 1.07, -0.38], [0.33, 1.05, -0.28]], 0.016, 8, 5);
}

export function motorDasar(alat, k, { polisi = false, sisiLambai = 0 } = {}) {
  const jk = polisi ? 'jaketP' : 'jaket', hlm = polisi ? 'helm' : 'helmWarga', G = bentukOrang(alat); polisi ? motorTouring(k) : motorMatik(k);
  for (const a of [-1, 1]) k.pipa('gelap', [[a * 0.26, 1.08, -0.4], [a * 0.3, 1.18, -0.42], [a * 0.33, 1.24, -0.4]], 0.007, 3, 4).tambah('sarung', new THREE.SphereGeometry(1, 8, 5).scale(0.065, 0.042, 0.02), a * 0.35, 1.26, -0.4);

  // ===== pengendara: pinggul di (0; 0,92; 0,28), badan condong sedikit ke depan =====
  const Y = 0.92, Z = 0.28, miring = polisi ? -0.16 : -0.1, badan = (geo) => geo.clone().translate(0, -0.84, 0).scale(1.08, 1, 1.18);
  k.tambah('celana', new THREE.SphereGeometry(1, 12, 8).scale(0.17, 0.11, 0.15), 0, Y - 0.01, Z).tambah(jk, badan(G.torso), 0, Y - 0.02, Z, miring).tambah('kulit', badan(G.leher), 0, Y + 0.6, Z - 0.09, miring);
  if (polisi) {
    const L = (t, bahan) => k.tambah(bahan, putar(t, 14, 1.09, 0.75), 0, Y - 0.02, Z, miring); // rompi reflektif, sabuk
    L([[0.166, 0.14], [0.176, 0.3], [0.192, 0.44], [0.193, 0.54], [0.17, 0.585]], 'rompiP'); for (const y of [0.2, 0.38]) L([[0.173 + y * 0.03, y], [0.176 + y * 0.03, y + 0.02], [0.175 + y * 0.03, y + 0.045]], 'putih'); L([[0.167, 0.06], [0.17, 0.085], [0.166, 0.11]], 'sarung');
  }
  // helm: tempurung, kaca, pelindung dagu
  const hy = Y + 0.79, hz = Z - (polisi ? 0.15 : 0.11);
  k.tambah(hlm, new THREE.SphereGeometry(1, 14, 9).scale(0.148, 0.165, 0.172), 0, hy, hz).tambah(hlm, new THREE.TorusGeometry(0.112, 0.036, 6, 9, PI).rotateX(PI / 2).rotateY(PI).scale(1, 1.25, 1.1), 0, hy - 0.088, hz - 0.02).tambah('kaca', new THREE.SphereGeometry(1, 11, 4, PI * 1.08, PI * 0.84, PI * 0.36, PI * 0.25).scale(0.152, 0.17, 0.178), 0, hy + 0.005, hz - 0.002);
  if (polisi) k.tambah('biru', new THREE.TorusGeometry(0.163, 0.012, 5, 16, PI * 0.95).rotateY(PI / 2).scale(3.4, 1.02, 1.06), 0, hy, hz, -0.25);

  for (const a of [-1, 1]) {
    // kaki: patwal menapak pijakan samping, warga menapak dek skuter
    const lutut = polisi ? [a * 0.25, 0.82, -0.12] : [a * 0.16, 0.88, -0.17], tumit = polisi ? [a * 0.25, 0.44, 0.06] : [a * 0.12, 0.44, -0.1];
    k.ruas('celana', [a * 0.1, Y - 0.01, Z - 0.02], lutut, 0.086, 0.066, 7).ruas('celana', lutut, tumit, 0.064, 0.05, 7).ruas('sepatu', [tumit[0], tumit[1] - 0.05, tumit[2] + 0.02], [tumit[0], tumit[1] - 0.075, tumit[2] - 0.15], 0.05, 0.04, 7);
    if (polisi) k.ruas('sepatu', [tumit[0], tumit[1] + 0.17, tumit[2] - 0.06], tumit, 0.06, 0.056, 7);
    if (polisi && a === sisiLambai) continue;
    const siku = [a * 0.31, 1.24, -0.02], tangan = [a * 0.34, 1.085, polisi ? -0.31 : -0.27];
    k.ruas(jk, [a * 0.2, Y + 0.525, Z - 0.09], siku, 0.066, 0.052, 7).ruas(jk, siku, tangan, 0.052, 0.038, 7).tambah('sarung', new THREE.SphereGeometry(1, 7, 5).scale(0.045, 0.04, 0.062), tangan[0], tangan[1], tangan[2] - 0.03);
  }
  return jk;
}
