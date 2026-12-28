// ASET: poster yang dibawa warga di akhir permainan.
// GAMEOVER = warga protes, SAMPAI = warga menyambut. Tiap poster paling banyak dua baris pendek.
import * as THREE from 'three';

const TULISAN = { GAMEOVER: [['JALAN MILIK', 'RAKYAT'], ['ANTRE DONG,', 'PAK!'], ['STOP', 'TOT TOT'], ['DENGERIN', 'KAMI']], SAMPAI: [['SELAMAT', 'DATANG'], ['TERIMA', 'KASIH, PAK'], ['PEJABAT', 'SANTUN'], ['JALAN', 'BERSAMA']] };

// Bahan poster siap pakai: { GAMEOVER: [...], SAMPAI: [...] }
export const bahanPoster = (alat) => alat.sekali('bahanPoster', () => {
  const { bidang } = alat;
  const tulisPoster = (baris) => new THREE.MeshBasicMaterial({ color: '#d2d2d2', side: THREE.DoubleSide, toneMapped: false, map: bidang(384, 224, (x, w, h) => { x.fillStyle = '#fdfbf3'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c93645'; x.lineWidth = 10; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#151e3f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 56px "League Spartan", sans-serif'; baris.forEach((b, i) => x.fillText(b, w / 2, h / 2 + 5 + (i - (baris.length - 1) / 2) * 64)); }) });
  return Object.fromEntries(Object.entries(TULISAN).map(([k, daftar]) => [k, daftar.map(tulisPoster)]));
});

// Mengembalikan { g, kertas }. Mesin game mengganti bahan `kertas` sesuai akhir permainannya. Titik nol di kaki pembawanya.
export default function poster(alat) {
  const { sekali, std } = alat, bentuk = sekali('bentukPoster', () => ({ kertas: new THREE.PlaneGeometry(1.2, 0.7), gagang: new THREE.CylinderGeometry(0.02, 0.02, 1.1, 6), bahan: std('#a77b4d', 0.9) }));
  const g = new THREE.Group(), gagang = new THREE.Mesh(bentuk.gagang, bentuk.bahan), kertas = new THREE.Mesh(bentuk.kertas, bahanPoster(alat).GAMEOVER[0]);
  gagang.position.y = 2; kertas.position.y = 2.75; g.add(gagang, kertas); return { g, kertas };
}
