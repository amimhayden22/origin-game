// ASET (V4): pohon trembesi, batang pendek besar dengan banir akar, dahan membentang, dan tajuk lebar seperti payung.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. Pangkal batang di y = 0.
import { bahanDaun, bahanKayu, dahan, tajuk } from './bagian/daun.js';

export default function pohonTrembesi(alat) {
  const { PI, gabungGeo } = alat;
  const lurus = (a, b) => (t) => a + (b - a) * t;
  const kayu = [dahan([[0, -0.05, 0], [0.05, 0.55, 0.02], [0.08, 1.5, 0.04], [-0.02, 2.4, -0.03], [0, 3.1, 0]], (t, a) => {
    const akar = Math.max(0, 1 - t * 4.2) ** 2; return 0.36 - 0.1 * t + akar * (0.2 + 0.12 * Math.cos(a * 5));
  }, 9, 15, { keliling: 3 })];
  const gumpal = [[0, 5.26, 0, 1.85, 0.72, 1.85, 34]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.35 + (i % 2) * 0.16, c = Math.cos(a), s = Math.sin(a), jauh = 1.62 + (i % 3) * 0.12, y = 4.72 + (i % 2) * 0.24;
    kayu.push(dahan([[c * 0.05, 2.25 + (i % 3) * 0.18, s * 0.05], [c * 0.55, 3.25, s * 0.55], [c * 1.2, 4.05 + (i % 2) * 0.15, s * 1.2], [c * jauh * 1.1, y - 0.1, s * jauh * 1.1]], lurus(0.17, 0.06), 6, 7, { keliling: 1 }));
    const b = a + 0.5; kayu.push(dahan([[c * 0.72, 3.45, s * 0.72], [Math.cos(b) * 1.05, 4.1, Math.sin(b) * 1.05], [Math.cos(b) * 1.35, 4.8, Math.sin(b) * 1.35]], lurus(0.08, 0.035), 3, 5, { keliling: 1 }));
    gumpal.push([c * jauh, y, s * jauh, 1.12, 0.6, 1.12, 24]);
  }
  return { batang: gabungGeo(kayu), daun: tajuk(gumpal, { benih: 7, kartu: 1.32, inti: 0 }), bahanBatang: bahanKayu(alat), bahanDaun: bahanDaun(alat, 'daunTrembesi', '#e6eedd', 0.034) };
}
