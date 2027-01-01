// ASET: truk dengan tulisan di bak belakang. Ukuran sekitar 2,3 x 2,7 x 6,8 m, menghadap -z, roda menyentuh y = 0.
import * as THREE from 'three';

export default function truk(alat, { warna = '#d9553f' } = {}) {
  const { PI, pilih, sekali, Rakit, bidang, bayang, std, cat } = alat;
  const bakTeks = sekali('bakTruk', () => {
    const daftar = [
      ['SABAR YA BOS', '#f4c644', '#162044', '#c93645'],
      ['PELAN ASAL SAMPAI', '#f4c644', '#162044', '#246b52'],
      ['JANGAN DISALIP', '#f6f1df', '#a62634', '#162044'],
      ['UTAMAKAN SELAMAT', '#2e7d5b', '#fff6dc', '#f4c644'],
      ['REJEKI GAK KETUKER', '#e86838', '#fff8e6', '#162044'],
    ];
    return daftar.map(([teks, latar, tinta, aksen]) => new THREE.MeshBasicMaterial({
      toneMapped: false, color: '#d8d8d8',
      map: bidang(512, 168, (x, w, h) => {
        x.fillStyle = latar; x.fillRect(0, 0, w, h);
        // bingkai khas bak truk Indonesia dengan segitiga sudut
        x.strokeStyle = tinta; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
        x.strokeStyle = aksen; x.lineWidth = 4; x.strokeRect(18, 18, w - 36, h - 36);
        x.fillStyle = aksen;
        for (const [cx, cy, dx, dy] of [[18, 18, 1, 1], [w - 18, 18, -1, 1], [18, h - 18, 1, -1], [w - 18, h - 18, -1, -1]]) {
          x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + dx * 34, cy); x.lineTo(cx, cy + dy * 34); x.closePath(); x.fill();
        }
        x.fillStyle = tinta; x.font = '700 42px "League Spartan", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(teks, w / 2, h * 0.53);
      }),
    }));
  });

  const k = new Rakit();
  // kabin depan dengan atap sedikit aerodinamis, pelindung matahari, kaca depan & samping, grille krom
  k.profil('cat', [[1.66, 0.56], [1.66, 2.34], [1.86, 2.48], [2.88, 2.46], [3.26, 1.56], [3.34, 0.56]], 2.08, 0.08);
  k.kotak('cat', 1.98, 0.14, 0.34, 0, 2.46, -3.02, 0.22) // topi visor atap kabin
    .kotak('kaca', 1.84, 0.76, 0.06, 0, 1.96, -3.19, -0.39)
    .kotak('gelap', 1.90, 0.045, 0.07, 0, 1.56, -3.30) // dudukan wiper
    .kotak('grille', 1.48, 0.44, 0.08, 0, 1.15, -3.37)
    .kotak('krom', 1.42, 0.032, 0.09, 0, 1.28, -3.38)
    .kotak('krom', 1.42, 0.032, 0.09, 0, 1.15, -3.38)
    .kotak('krom', 1.42, 0.032, 0.09, 0, 1.02, -3.38)
    .kotak('gelap', 2.16, 0.24, 0.22, 0, 0.64, -3.34) // bumper depan tebal
    .kotak('putih', 0.42, 0.14, 0.03, 0, 0.64, -3.46); // pelat depan kosong
  for (const cx of [-0.55, 0, 0.55]) k.kotak('sein', 0.10, 0.045, 0.05, cx, 2.50, -3.19); // 3 lampu atap truk

  // sasis panjang, tangki bahan bakar, kotak aki, dan ban serep di kolong
  k.kotak('gelap', 1.88, 0.24, 6.38, 0, 0.62, 0.08)
    .tambah('velg', new THREE.CylinderGeometry(0.22, 0.22, 1.15, 10), -0.92, 0.64, -0.35, PI / 2) // tangki solar kiri
    .kotak('sarung', 0.34, 0.32, 0.68, 0.90, 0.64, -0.45) // kotak aki kanan
    .tambah('ban', new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12), 0, 0.54, 0.45); // ban serep kolong

  // bak truk kayu-baja berusuk + lis atas + muatan terpal rapi (tetap <= 2.74 m)
  k.kotak('bak', 2.26, 1.78, 4.82, 0, 1.72, 0.96)
    .kotak('kayu', 2.29, 0.12, 4.84, 0, 2.58, 0.96) // bingkai atas bak
    .kotak('gelap', 2.29, 0.14, 4.84, 0, 0.90, 0.96) // sabuk bawah bak
    .kotak('terpal', 2.04, 0.26, 4.46, 0, 2.60, 0.96) // muatan terpal
    .kotak('terpal', 1.66, 0.14, 4.24, 0, 2.71, 0.96);
  for (let i = 0; i < 7; i++) {
    const rz = -1.24 + i * 0.74;
    for (const a of [-1, 1]) k.kotak('gelap', 0.055, 1.80, 0.075, a * 1.15, 1.72, rz);
  }
  // pintu bak belakang berengsel + palang pengaman belakang (underrun bar) dengan strip keselamatan merah-putih
  k.kotak('gelap', 2.26, 0.12, 0.09, 0, 0.72, 3.40)
    .kotak('putih', 0.36, 0.08, 0.10, -0.78, 0.72, 3.41)
    .kotak('merahRef', 0.36, 0.08, 0.10, -0.42, 0.72, 3.41)
    .kotak('putih', 0.36, 0.08, 0.10, 0.42, 0.72, 3.41)
    .kotak('merahRef', 0.36, 0.08, 0.10, 0.78, 0.72, 3.41)
    .kotak('pelatKuning', 0.38, 0.14, 0.03, 0, 0.94, 3.39); // pelat kuning truk
  for (const bx of [-0.72, 0, 0.72]) k.kotak('krom', 0.06, 0.24, 0.06, bx, 0.92, 3.39); // engsel bak belakang

  // sisi kiri-kanan: kaca samping, spion truk besar bertangkai, lampu depan-belakang-sein, kepet lumpur, dan 6 roda
  for (const a of [-1, 1]) {
    k.kotak('kaca', 0.04, 0.68, 0.98, a * 1.05, 1.94, -2.38) // kaca pintu kabin
      .kotak('krom', 0.04, 0.05, 0.18, a * 1.06, 1.38, -2.02) // gagang pintu kabin
      .kotak('gelap', 0.05, 0.38, 0.16, a * 1.18, 1.96, -3.08) // spion besar truk
      .kotak('gelap', 0.18, 0.025, 0.025, a * 1.09, 2.13, -3.08)
      .kotak('gelap', 0.18, 0.025, 0.025, a * 1.09, 1.79, -3.08)
      // lampu depan + sein sudut + lampu belakang tiga blok (rem, sein, mundur)
      .kotak('depan', 0.28, 0.17, 0.08, a * 0.74, 0.88, -3.41)
      .kotak('sein', 0.12, 0.15, 0.08, a * 0.94, 0.88, -3.39)
      .kotak('ekor', 0.24, 0.15, 0.08, a * 0.96, 0.86, 3.41)
      .kotak('sein', 0.12, 0.15, 0.08, a * 0.76, 0.86, 3.41)
      .kotak('drl', 0.10, 0.15, 0.08, a * 0.64, 0.86, 3.41)
      .kotak('sarung', 0.36, 0.38, 0.03, a * 0.92, 0.36, 3.12); // kepet lumpur belakang
    for (const z of [-2.5, 1.68, 2.62]) k.roda(0.46, 0.34, a * 0.92, z);
  }

  const bahanTruk = {
    ...cat(warna),
    bak: std('#4d5568', 0.74, 0.16),
    kayu: std('#a87c4b', 0.86),
    terpal: std('#345878', 0.84),
    merahRef: std('#d63642', 0.45, 0.1),
    pelatKuning: std('#f0b828', 0.38, 0.1),
  };
  const g = k.jadi(bahanTruk);
  const t = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 0.65), pilih(bakTeks));
  t.position.set(0, 1.72, 3.39);
  g.add(t, bayang(2.25, 6.85));
  return g;
}
