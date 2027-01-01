import * as THREE from 'three';

// Perjalanan hari: siang, senja, malam. Angka di antara dua keadaan dicampur halus.
//   kabut, mendung   = warna kabut saat cerah dan saat hujan; padat = ketebalannya (FogExp2)
//   langit, tanah    = warna cahaya sekitar dari atas dan bawah (HemisphereLight)
//   surya, arah      = warna, kekuatan, dan arah datangnya matahari atau bulan
//   sekitar          = cahaya sekitar untuk bahan kusam (daun, rumput, trotoar) yang tidak memakai pantulan
const W = (c) => new THREE.Color(c), V = (...a) => new THREE.Vector3(...a);
const HARI = [
  { kabut: W('#c3d3dd'), mendung: W('#8f979f'), padat: 0.0040, langit: W('#bcd7ff'), tanah: W('#8f8468'), hemi: 0.40, surya: W('#ffe9c4'), kuat: 5.0, arah: V(0.62, 0.56, -0.44), sekitar: [0.17, 0.215, 0.25], pantul: 0.50 },
  { kabut: W('#cf9474'), mendung: W('#75686c'), padat: 0.0052, langit: W('#a9b3e0'), tanah: W('#6a4a3c'), hemi: 0.60, surya: W('#ff9a52'), kuat: 4.0, arah: V(0.08, 0.075, -1), sekitar: [0.34, 0.27, 0.29], pantul: 0.80 },
  { kabut: W('#1a2140'), mendung: W('#171b2a'), padat: 0.0060, langit: W('#7683ad'), tanah: W('#2c2836'), hemi: 0.62, surya: W('#b9c6ec'), kuat: 0.9, arah: V(-0.12, 0.72, 0.68), sekitar: [0.10, 0.115, 0.20], pantul: 0.72 },
];
const campur = (a, b, t) => a + (b - a) * t, landai = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Bagian perjalanan yang sudah ditempuh (0..1) ke waktu: 0 = siang, 1 = senja, 2 = malam.
export const waktuDi = (bagian) => Math.min(1, Math.max(0, (bagian - 0.117) / 0.283)) + Math.min(1, Math.max(0, (bagian - 0.45) / 0.317));

// Mengembalikan objek yang sama tiap kali dipanggil, jadi tidak ada sampah memori di tiap frame.
export function buatHari() {
  const h = { siang: 1, malam: 0, kabut: W('#fff'), padat: 0, langit: W('#fff'), tanah: W('#fff'), hemi: 0, surya: W('#fff'), kuat: 0, arah: V(0, 1, 0), arahSurya: V(0, 1, 0), arahBulan: V(0, 0, -1), sekitar: W('#fff'), pantul: 0 }, m = W('#fff');
  return (waktu, mendung) => {
    const i = waktu < 1 ? 0 : 1, t = waktu - i, a = HARI[i], b = HARI[i + 1];
    h.siang = i ? 0 : 1 - t; h.malam = i ? t : 0;
    h.kabut.lerpColors(a.kabut, b.kabut, t).lerp(m.lerpColors(a.mendung, b.mendung, t), mendung); h.padat = campur(a.padat, b.padat, t) * (1 + 0.5 * mendung);
    h.langit.lerpColors(a.langit, b.langit, t); h.tanah.lerpColors(a.tanah, b.tanah, t); h.hemi = campur(a.hemi, b.hemi, t); h.pantul = campur(a.pantul, b.pantul, t);
    h.sekitar.setRGB(campur(a.sekitar[0], b.sekitar[0], t), campur(a.sekitar[1], b.sekitar[1], t), campur(a.sekitar[2], b.sekitar[2], t));
    // Matahari terbenam dulu, baru cahaya bulan naik: arahnya pindah saat cahayanya padam, jadi bayangannya tidak menyapu jalan.
    if (!i) { h.arah.lerpVectors(a.arah, b.arah, landai(0, 1, t)); h.surya.lerpColors(a.surya, b.surya, t); h.kuat = campur(a.kuat, b.kuat, t); }
    else if (t < 0.5) { h.arah.copy(a.arah); h.surya.copy(a.surya); h.kuat = a.kuat * (1 - landai(0.08, 0.46, t)); }
    else { h.arah.copy(b.arah); h.surya.copy(b.surya); h.kuat = b.kuat * landai(0.5, 0.85, t); }
    h.kuat *= 1 - 0.82 * mendung;
    h.arahSurya.copy(i ? a.arah : h.arah); h.arahSurya.y -= i ? 0.2 * t : 0; h.arahSurya.normalize();
    h.arahBulan.set(0.02, -0.03 + 0.125 * landai(0.35, 1, h.malam), -1).normalize();
    h.arah.normalize(); if (h.arah.y < 0.19) { h.arah.y = 0.19; h.arah.normalize(); } // bayangan senja panjang, tapi tidak sampai tak terhingga
    return h;
  };
}
