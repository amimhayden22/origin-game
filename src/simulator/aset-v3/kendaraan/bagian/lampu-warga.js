// Lampu depan, lampu belakang, garis pintu, dan gagang pintu yang dipakai sedan, SUV, dan angkot.
// bd dan bb = tinggi lampu depan dan belakang (0..1 dari tinggi bodi).
export function lampuWarga({ alis }, k, bodi, z, { bd = 0.62, bb = 0.68 } = {}) {
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri';
    // lampu depan: rumah gelap, proyektor LED, alis DRL, dan lampu sein sudut
    k.tambah('sarung', bodi.tempel('depan', a * 0.47, a * 0.96, bd - 0.08, alis(bd + 0.095, bd + 0.145, 0), 0.006, 6, 1))
      .tambah('depan', bodi.tempel('depan', a * 0.52, a * 0.81, bd - 0.035, bd + 0.06, 0.013, 3, 1))
      .tambah('drl', bodi.tempel('depan', a * 0.48, a * 0.95, alis(bd + 0.065, bd + 0.115, 0), alis(bd + 0.092, bd + 0.142, 0), 0.015, 5, 1))
      .tambah('sein', bodi.tempel('depan', a * 0.84, a * 0.94, bd - 0.03, bd + 0.04, 0.014, 2, 1));
    // lampu belakang berlapis: rumah gelap, lampu rem, sein, lampu mundur, dan wrap samping
    k.tambah('sarung', bodi.tempel('belakang', a * 0.48, a * 0.96, bb - 0.065, alis(bb + 0.075, bb + 0.105, 0), 0.006, 6, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.50, a * 0.95, bb + 0.005, alis(bb + 0.065, bb + 0.095, 0), 0.012, 5, 1))
      .tambah('sein', bodi.tempel('belakang', a * 0.72, a * 0.94, bb - 0.045, bb - 0.005, 0.012, 3, 1))
      .tambah('drl', bodi.tempel('belakang', a * 0.52, a * 0.68, bb - 0.045, bb - 0.005, 0.012, 2, 1))
      .tambah('ekor', bodi.tempel(s, 0.84, 0.96, bb - 0.02, bb + 0.07, 0.008, 3, 1));
    // garis pintu & gagang pintu
    for (const m of [-0.75, 0.12, 0.98]) k.tambah('sarung', bodi.tempel(s, z(m) - 0.003, z(m) + 0.003, 0.14, 0.96, 0.004, 1, 3));
    for (const m of [-0.08, 0.78]) k.tambah('gelap', bodi.tempel(s, z(m - 0.085), z(m + 0.085), 0.79, 0.825, 0.016, 2, 1));
  }
}
