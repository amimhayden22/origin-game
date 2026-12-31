// ASET: pejabat yang turun dari mobil di akhir permainan. Jas gelap, dasi merah, peci hitam. Orang yang sama dengan pejabat-atap.js.
// Tinggi sekitar 1,95 m, menghadap -z. Wajib mengembalikan bagian yang sama dengan orang.js.
import orang, { dadaJas, jejariTorso, warnaOrang } from './orang.js';

export default function pejabat(alat) {
  const { std } = alat, W = warnaOrang(alat), jas = std('#1c2440', 0.62), depan = dadaJas(alat, { jas, jejari: (y) => jejariTorso(y + 1.452) }); for (const m of depan) m.position.y += 1.452;
  const hasil = orang(alat, { baju: jas, celana: std('#161c33', 0.7), kulit: W.kulit[0], rambut: W.rambut[0], gaya: 'peci', lengan: 'panjang', sepatu: std('#0b0c12', 0.22, 0.1), tambahan: depan });
  hasil.g.scale.setScalar(1.12); return hasil;
}
