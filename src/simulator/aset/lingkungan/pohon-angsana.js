// ASET (V4): pohon angsana, batang jenjang dengan dahan menanjak dan tajuk bulat bertingkat.
// Wajib dikembalikan: { batang, daun, bahanBatang, bahanDaun }. Pangkal batang di y = 0.
import { bahanDaun, bahanKayu, dahan, tajuk } from './bagian/daun.js';

export default function pohonAngsana(alat) {
  const { PI, gabungGeo } = alat;
  const lurus = (a, b) => (t) => a + (b - a) * t;
  const kayu = [dahan([[0, -0.05, 0], [0.04, 0.6, -0.02], [0.08, 1.8, -0.05], [-0.03, 3.1, 0.05], [0.04, 4.4, 0], [0.02, 5.6, 0]], (t, a) => {
    const akar = Math.max(0, 1 - t * 6) ** 2; return 0.25 - 0.16 * t + akar * (0.14 + 0.07 * Math.cos(a * 4 + 0.6));
  }, 11, 13, { keliling: 2 })];
  const gumpal = [[0.05, 6.5, 0, 1.2, 0.86, 1.2, 28]];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.25, c = Math.cos(a), s = Math.sin(a), y = 5.5 + (i % 2) * 0.32;
    kayu.push(dahan([[0.02, 3.15 + (i % 3) * 0.3, 0], [c * 0.42, 4.1 + (i % 2) * 0.2, s * 0.42], [c * 0.95, y, s * 0.95]], lurus(0.1, 0.04), 5, 6, { keliling: 1 }));
    gumpal.push([c * 1.05, y, s * 1.05, 0.96, 0.8, 0.96, 24]);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.95, c = Math.cos(a), s = Math.sin(a), y = 4.55 + (i % 2) * 0.2;
    kayu.push(dahan([[0, 2.95 + (i % 2) * 0.2, 0], [c * 0.4, 3.7, s * 0.4], [c * 0.9, y, s * 0.9]], lurus(0.075, 0.03), 4, 5, { keliling: 1 }));
    gumpal.push([c * 0.92, y, s * 0.92, 0.8, 0.58, 0.8, 18]);
  }
  return { batang: gabungGeo(kayu), daun: tajuk(gumpal, { benih: 21, kartu: 1.12, inti: 0 }), bahanBatang: bahanKayu(alat), bahanDaun: bahanDaun(alat, 'daunAngsana', '#e9efdf', 0.036) };
}
