// ASET: papan petunjuk hijau yang melintang di atas jalan. nomor memilih tulisannya.
// Lebar sekitar 16 m, tinggi 12,4 m. Bagian bawah papannya minimal 10 m supaya tidak menutupi pandangan.
import * as THREE from 'three';

export default function papanJalan(alat, { nomor = 0 } = {}) {
  const { UKURAN: { BAHU }, Rakit, sekali, bidang, std, B } = alat;
  const papanTeks = sekali('papanJalan', () => {
    const kalimat = ['ADA K 1, MOHON MINGGIR', 'AWAS TOT TOT DI BELAKANG', 'SABAR ITU LURUS TERUS'];
    return kalimat.map((t) => new THREE.MeshBasicMaterial({
      toneMapped: false, color: '#dcdcdc',
      map: bidang(1024, 216, (x, w, h) => {
        const grad = x.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#146949'); grad.addColorStop(1, '#0f523a');
        x.fillStyle = grad; x.fillRect(0, 0, w, h);
        // bingkai rambu tol ganda khas Indonesia
        x.strokeStyle = '#ffffff'; x.lineWidth = 10; x.strokeRect(10, 10, w - 20, h - 20);
        x.strokeStyle = 'rgba(255,255,255,0.45)'; x.lineWidth = 2; x.strokeRect(21, 21, w - 42, h - 42);
        // lencana rute kuning kecil di sudut kiri atas (fiktif)
        x.fillStyle = '#f2c33d'; x.fillRect(34, 26, 134, 34);
        x.fillStyle = '#13203b'; x.font = '700 22px "League Spartan", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('JALUR K-1', 101, 44);
        // tulisan utama tajam
        x.fillStyle = '#ffffff'; x.font = '700 62px "League Spartan", sans-serif';
        x.fillText(t, w / 2, h * 0.56);
        // panah lajur di tepi bawah
        x.fillStyle = '#e7f5ee';
        for (const ax of [w * 0.22, w * 0.5, w * 0.78]) {
          x.beginPath(); x.moveTo(ax - 16, h - 42); x.lineTo(ax + 16, h - 42); x.lineTo(ax, h - 24); x.closePath(); x.fill();
        }
      }),
    }));
  });

  const k = new Rakit(), g = new THREE.Group();
  const X = BAHU + 0.6, bentang = X * 2 + 0.5;
  // dua tiang gantri berumpak beton dengan aksen pengaman kuning-hitam + cincin sambungan
  for (const a of [-1, 1]) {
    k.kotak('beton', 0.44, 0.90, 0.42, a * X, 0.45, 0)
      .kotak('kuning', 0.45, 0.16, 0.43, a * X, 0.72, 0)
      .kotak('gelap', 0.45, 0.14, 0.43, a * X, 0.46, 0)
      .kotak('baja', 0.30, 11.50, 0.30, a * X, 6.65, 0)
      .kotak('gelap', 0.36, 0.12, 0.36, a * X, 1.0, 0)
      .kotak('gelap', 0.36, 0.12, 0.36, a * X, 10.65, 0)
      .kotak('gelap', 0.36, 0.12, 0.36, a * X, 12.25, 0)
      .kotak('baja', 0.16, 1.35, 0.18, a * (X - 0.52), 10.35, 0, 0, 0, a * 0.72); // siku penyangga sudut
  }
  // balok rangka batang (truss) atas-bawah + batang diagonal pengaku
  k.kotak('baja', bentang, 0.24, 0.24, 0, 12.22, 0)
    .kotak('baja', bentang, 0.22, 0.22, 0, 10.80, 0);
  const segmen = 10, langkah = (X * 2 - 1.2) / segmen;
  for (let i = 0; i < segmen; i++) {
    const cx = -(X - 0.6) + (i + 0.5) * langkah;
    k.kotak('baja', 0.08, 1.56, 0.08, cx, 11.51, 0, 0, 0, (i % 2 ? 1 : -1) * 0.68);
  }
  // pelat belakang papan (agar kokoh dilihat dari belakang) + 3 lampu sorot papan tipis
  k.kotak('gelap', 9.56, 2.02, 0.06, 0, 11.52, 0.155);
  for (const lx of [-3.2, 0, 3.2]) {
    k.kotak('baja', 0.12, 0.06, 0.18, lx, 12.48, 0.12)
      .kotak('drl', 0.42, 0.04, 0.05, lx, 12.46, 0.20);
  }

  g.add(k.jadi({ ...B, baja: std('#69738c', 0.48, 0.55), beton: std('#9da2ad', 0.9), kuning: std('#e5b432', 0.45, 0.1) }));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(9.44, 1.94), papanTeks[nomor % papanTeks.length]);
  p.position.set(0, 11.52, 0.192);
  g.add(p);
  return g;
}
