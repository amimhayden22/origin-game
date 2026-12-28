// Lampu depan, lampu belakang, dan garis pintu yang dipakai sedan, SUV, dan angkot.
// bd dan bb = tinggi lampu depan dan belakang (0..1 dari tinggi bodi).
export function lampuWarga({ alis }, k, bodi, z, { bd = 0.62, bb = 0.68 } = {}) {
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    k.tambah('sarung', bodi.tempel('depan', a * 0.48, a * 0.95, bd - 0.07, alis(bd + 0.09, bd + 0.14, 0), 0.006, 5, 1)).tambah('depan', bodi.tempel('depan', a * 0.54, a * 0.80, bd - 0.03, bd + 0.06, 0.013, 3, 1)).tambah('drl', bodi.tempel('depan', a * 0.49, a * 0.94, alis(bd + 0.065, bd + 0.115, 0), alis(bd + 0.09, bd + 0.14, 0), 0.014, 5, 1));
    k.tambah('ekor', bodi.tempel('belakang', a * 0.50, a * 0.95, bb - 0.05, alis(bb + 0.06, bb + 0.09, 0), 0.010, 5, 1)).tambah('sarung', bodi.tempel(s, z(0.1) - 0.003, z(0.1) + 0.003, 0.14, 0.97, 0.004, 1, 4));
  }
}
