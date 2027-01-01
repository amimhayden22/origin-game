// Lampu, garis pintu, gagang, wiper, dan garis kap yang dipakai sedan, SUV, dan angkot (V4).
// depan dan belakang = [bawah, atas] lampunya, dihitung 0..1 dari tinggi bodi. pintu = letak z garis pintu, gagang = letak z gagangnya.
export function lampuWarga({ alis }, k, { bodi, ruang, z }, { depan: [d0, d1], belakang: [b0, b1], pintu = [-0.72, 0.12, 0.98], gagang = [-0.06, 0.8], kap = true, sisiB = 0.86 } = {}) {
  for (const a of [-1, 1]) {
    const s = a > 0 ? 'kanan' : 'kiri', td = d1 - d0, tb = b1 - b0;
    // lampu depan: rumah gelap menyempit ke arah grille, dua lensa, garis terang di atasnya, dan sein di sudut
    k.tambah('sarung', bodi.tempel('depan', a * 0.45, a * 0.985, alis(d0 + td * 0.3, d0, -0.01), alis(d1 - td * 0.14, d1, 0.015), 0.005, 7, 2))
      .tambah('depan', bodi.tempel('depan', a * 0.53, a * 0.67, d0 + td * 0.3, d1 - td * 0.36, 0.012, 2, 1))
      .tambah('depan', bodi.tempel('depan', a * 0.71, a * 0.86, d0 + td * 0.22, d1 - td * 0.34, 0.012, 2, 1))
      .tambah('drl', bodi.tempel('depan', a * 0.47, a * 0.97, alis(d1 - td * 0.32, d1 - td * 0.2, 0.012), alis(d1 - td * 0.2, d1 - td * 0.07, 0.014), 0.012, 6, 1))
      .tambah('sein', bodi.tempel('depan', a * 0.885, a * 0.965, d0 + td * 0.16, d1 - td * 0.34, 0.012, 2, 1));
    // lampu belakang: merah membungkus sudut, dengan garis lampu mundur dan sein di dalamnya
    k.tambah('sarung', bodi.tempel('belakang', a * 0.47, a * 0.9995, alis(b0 + tb * 0.12, b0, 0), alis(b1 - tb * 0.1, b1, 0.01), 0.005, 6, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.49, a * 0.9995, alis(b0 + tb * 0.58, b0 + tb * 0.5, 0), alis(b1 - tb * 0.17, b1 - tb * 0.08, 0.01), 0.011, 6, 1))
      .tambah('ekor', bodi.tempel('belakang', a * 0.8, a * 0.9995, b0 + tb * 0.1, b0 + tb * 0.42, 0.011, 3, 1))
      .tambah('drl', bodi.tempel('belakang', a * 0.5, a * 0.62, b0 + tb * 0.2, b0 + tb * 0.42, 0.011, 2, 1))
      .tambah('sein', bodi.tempel('belakang', a * 0.64, a * 0.78, b0 + tb * 0.17, b0 + tb * 0.42, 0.011, 2, 1))
      .tambah('sarung', bodi.tempel(s, sisiB - 0.01, 0.9995, alis(b0 + tb * 0.5, b0, -0.01), alis(b1 - tb * 0.04, b1, 0), 0.005, 5, 1))
      .tambah('ekor', bodi.tempel(s, sisiB, 0.9995, alis(b0 + tb * 0.62, b0 + tb * 0.5, 0), alis(b1 - tb * 0.13, b1 - tb * 0.08, 0), 0.011, 5, 1));
    // garis pintu dan gagang pintu dengan cekungan di belakangnya
    for (const m of pintu) k.tambah('sarung', bodi.tempel(s, z(m) - 0.003, z(m) + 0.003, 0.13, 0.96, 0.007, 1, 7));
    for (const m of gagang) k.tambah('sarung', bodi.tempel(s, z(m - 0.085), z(m + 0.085), 0.765, 0.835, 0.003, 2, 1)).tambah('cat', bodi.tempel(s, z(m - 0.1), z(m + 0.1), 0.8, 0.836, 0.02, 2, 1));
  }
  if (kap) for (const a of [-1, 1]) k.tambah('sarung', bodi.tempel('atas', a * 0.8, a * 0.807, -0.93, kap, 0.007, 1, 6));
  for (const a of [-0.78, -0.02]) k.tambah('sarung', ruang.tempel('depan', a, a + 0.68, (t) => 0.075 + 0.07 * t, (t) => 0.1 + 0.07 * t, 0.012, 2, 1));
}
