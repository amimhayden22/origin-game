// Motor dan pengendaranya: rangka yang sama untuk motor patwal dan motor warga.
// sisiLambai = sisi lengan yang tidak dibuat di sini, karena digerakkan terpisah (-1 kiri, 1 kanan, 0 tidak ada).
import * as THREE from 'three';

export function motorDasar(alat, k, { polisi = false, sisiLambai = 0 } = {}) {
  const jk = polisi ? 'jaketP' : 'jaket', hlm = polisi ? 'helm' : 'helmWarga';
  k.roda(0.31, 0.13, 0, -0.68).roda(0.31, 0.15, 0, 0.66);
  k.profil('cat', [[-0.95, 0.72], [-0.85, 0.88], [-0.1, 0.78], [0.35, 0.98], [0.62, 0.9], [0.5, 0.45], [-0.4, 0.38]], polisi ? 0.42 : 0.3, 0.05);
  k.kotak('gelap', 0.3, 0.1, 0.75, 0, 0.88, 0.32).kotak('gelap', 0.72, 0.05, 0.06, 0, 1.08, -0.42).kotak('ekor', 0.22, 0.1, 0.06, 0, 0.78, 0.98).kotak('depan', 0.2, 0.16, 0.08, 0, 0.92, -0.66);
  if (polisi) {
    k.kotak('kaca', 0.46, 0.42, 0.04, 0, 1.22, -0.56, -0.4);
    for (const a of [-1, 1]) k.kotak('putih', 0.26, 0.4, 0.56, a * 0.36, 0.7, 0.6).kotak('biru', 0.27, 0.09, 0.57, a * 0.36, 0.72, 0.6);
  }

  // Pinggul, pinggang, dada, dan bahu
  k.kotak('celana', 0.32, 0.14, 0.24, 0, 0.97, 0.24);
  k.kotak(jk, 0.34, 0.24, 0.21, 0, 1.15, 0.21, -0.2);
  k.kotak(jk, 0.42, 0.28, 0.23, 0, 1.37, 0.16, -0.22);
  for (const a of [-1, 1]) k.tambah(jk, new THREE.SphereGeometry(0.085, 10, 8), a * 0.23, 1.44, 0.15);

  // Rompi reflektif polisi patwal + sabuk
  if (polisi) {
    k.kotak('rompiP', 0.435, 0.32, 0.245, 0, 1.31, 0.17, -0.21);
    k.kotak('putih', 0.442, 0.045, 0.25, 0, 1.22, 0.18, -0.21);
    k.kotak('putih', 0.442, 0.045, 0.25, 0, 1.36, 0.15, -0.21);
    k.kotak('sarung', 0.36, 0.06, 0.24, 0, 1.05, 0.22, -0.15);
  }

  // Leher + Helm realistis dengan visor & pelindung dagu
  k.tambah('kulit', new THREE.CylinderGeometry(0.065, 0.075, 0.11, 8), 0, 1.56, 0.11, -0.12);
  k.tambah(hlm, new THREE.SphereGeometry(0.165, 16, 12), 0, 1.74, 0.09);
  k.kotak(hlm, 0.23, 0.11, 0.16, 0, 1.65, 0.03, 0.18);
  k.kotak('kaca', 0.27, 0.105, 0.12, 0, 1.74, -0.04, -0.05);
  if (polisi) k.kotak('biru', 0.06, 0.19, 0.33, 0, 1.81, 0.09);

  // Kaki (paha, lutut, betis, sepatu boots)
  for (const a of [-1, 1]) {
    k.tambah('celana', new THREE.CapsuleGeometry(0.078, 0.32, 4, 8), a * 0.19, 0.89, 0.04, 1.25, a * 0.1, 0)
      .tambah('celana', new THREE.SphereGeometry(0.075, 8, 6), a * 0.22, 0.77, -0.14)
      .tambah('celana', new THREE.CapsuleGeometry(0.064, 0.33, 4, 8), a * 0.22, 0.56, -0.11, -0.22)
      .kotak('sepatu', 0.1, 0.09, 0.24, a * 0.22, 0.37, -0.13);
  }

  // Lengan statis (kecuali sisi yang dipakai melambai pada patwal)
  for (const a of [-1, 1]) {
    if (polisi && a === sisiLambai) continue;
    k.tambah(jk, new THREE.CapsuleGeometry(0.058, 0.24, 4, 8), a * 0.26, 1.32, -0.02, 0.82, 0, a * 0.12)
      .tambah(jk, new THREE.CapsuleGeometry(0.048, 0.24, 4, 8), a * 0.3, 1.16, -0.26, 1.22, 0, -a * 0.06)
      .kotak('sarung', 0.075, 0.075, 0.1, a * 0.32, 1.08, -0.42);
  }
  return jk;
}
