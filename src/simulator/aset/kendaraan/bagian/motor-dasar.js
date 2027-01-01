// Rangka motor dan pengendaranya (V4), dipakai motor-warga.js dan motor-patwal.js. Depan = -z, `k` adalah Rakit dari alat.js.
// Tubuh pengendara memakai kepala, muka, dan sepatu dari orang.js supaya serupa dengan orang lain di dalam game.
import * as THREE from 'three';
import { bentukOrang, selubung, tambahWajah, warnaOrang } from '../../orang/orang.js';

const { PI } = Math, V = (q) => new THREE.Vector3(...q);

// Pipa melengkung dengan jari-jari yang bisa berubah. jari = angka atau daftar jari-jari yang dibagi rata di sepanjang pipa.
export function pipa(titik, jari, ruas = 8, sisi = 6, tutup = false) {
  const kurva = new THREE.CatmullRomCurve3(titik.map(V), tutup), g = new THREE.TubeGeometry(kurva, ruas, 1, sisi, tutup), { position: p, normal: n } = g.attributes, c = new THREE.Vector3(), daftar = [jari].flat();
  for (let i = 0; i <= ruas; i++) {
    const t = i / ruas, u = t * (daftar.length - 1), j = Math.min(daftar.length - 2, Math.floor(u)), r = daftar.length > 1 ? daftar[j] + (daftar[j + 1] - daftar[j]) * (u - j) : daftar[0]; kurva.getPointAt(t, c);
    for (let s = 0; s <= sisi; s++) { const q = i * (sisi + 1) + s; p.setXYZ(q, c.x + n.getX(q) * r, c.y + n.getY(q) * r, c.z + n.getZ(q) * r); }
  }
  return g;
}

// Kulit memanjang searah z. cincin = [z, setengah lebar, y bawah, y atas]; tengahnya diambil di antara keduanya.
export const badanZ = (cincin, ruas, opsi) => selubung([...cincin].sort((a, b) => a[0] - b[0]).map(([z, w, y0, y1]) => [-z, w, (y1 - y0) / 2, (y1 - y0) / 2, (y0 + y1) / 2]), ruas, opsi).rotateX(-PI / 2);

// Roda motor: ban, bibir velg, lima palang, dan cakram rem; kelihatan dari kiri dan kanan
function rodaMotor(k, r, t, z) {
  const putar = (g) => g.rotateZ(-PI / 2), V2 = (a) => a.map(([q, y]) => new THREE.Vector2(q * r, y * t)), n = 16;
  k.tambah('ban', putar(new THREE.LatheGeometry(V2([[0.8, -0.42], [0.94, -0.5], [1, 0], [0.94, 0.5], [0.8, 0.42]]), n)), 0, r, z)
    .tambah('velg', putar(new THREE.LatheGeometry(V2([[0.72, 0.34], [0.72, -0.34]]), n)), 0, r, z);
  for (const a of [-1, 1]) k.tambah('velg', putar(new THREE.RingGeometry(r * 0.71, r * 0.82, n, 1).rotateX((-a * PI) / 2).translate(0, a * t * 0.4, 0)), 0, r, z);
  for (let i = 0; i < 5; i++) { const s = (i / 5) * PI * 2; k.kotak('velg', t * 0.34, r * 0.66, r * 0.13, 0, r + Math.cos(s) * r * 0.4, z + Math.sin(s) * r * 0.4, s); }
  k.tambah('gelap', new THREE.CylinderGeometry(r * 0.15, r * 0.15, t * 1.05, 9).rotateZ(PI / 2), 0, r, z);
}

// Dua roda, garpu, mesin, knalpot, setang, dan spion: bagian yang sama untuk kedua motor
export function rangkaMotor(k, { r = 0.3, depan = -0.68, belakang = 0.66, setang = [1.06, -0.4], lebar = 0.34, knalpot = 'gelap', spionBahan = 'gelap' } = {}) {
  const [ys, zs] = setang;
  rodaMotor(k, r, 0.1, depan); rodaMotor(k, r, 0.13, belakang);
  for (const a of [-1, 1]) {
    k.tambah('velg', pipa([[a * 0.085, r, depan], [a * 0.088, 0.62, depan + 0.14], [a * 0.075, ys - 0.1, zs - 0.03]], [0.026, 0.026, 0.02], 4, 6))
      .tambah('gelap', pipa([[a * 0.09, 0.3, 0.12], [a * 0.095, 0.31, 0.4], [a * 0.092, r, belakang]], [0.028, 0.024, 0.03], 3, 5))
      .tambah('sarung', new THREE.CylinderGeometry(0.03, 0.03, 0.12, 7).rotateZ(PI / 2), a * lebar, ys + 0.004, zs + 0.03, 0, a * 0.18, 0)
      .tambah('velg', pipa([[a * (lebar - 0.1), ys + 0.01, zs - 0.03], [a * (lebar - 0.02), ys + 0.004, zs - 0.075], [a * (lebar + 0.05), ys - 0.004, zs - 0.05]], 0.007, 3, 4))
      .tambah('gelap', pipa([[a * (lebar - 0.12), ys + 0.01, zs - 0.02], [a * (lebar - 0.07), ys + 0.12, zs - 0.02], [a * (lebar - 0.03), ys + 0.17, zs - 0.01]], 0.0075, 4, 4))
      .tambah(spionBahan, selubung([[0.038, 0.04, 0.012, 0.004], [0.02, 0.062, 0.022, 0.006], [-0.02, 0.06, 0.022, 0.006], [-0.036, 0.036, 0.012, 0.004]], 7, { atas: true, bawah: true }), a * (lebar - 0.015), ys + 0.19, zs - 0.005)
      .tambah('kaca', new THREE.CircleGeometry(1, 9).scale(0.05, 0.03, 1), a * (lebar - 0.015), ys + 0.19, zs + 0.0025);
  }
  k.tambah('gelap', pipa([[-lebar + 0.04, ys, zs + 0.02], [-0.16, ys + 0.015, zs - 0.03], [0, ys, zs - 0.05], [0.16, ys + 0.015, zs - 0.03], [lebar - 0.04, ys, zs + 0.02]], 0.015, 8, 6));
  // knalpot: leher krom melengkung lalu tabung membesar ke belakang
  k.tambah('krom', pipa([[0.05, 0.4, -0.16], [0.13, 0.27, -0.06], [0.165, 0.27, 0.2]], 0.021, 5, 6))
    .tambah(knalpot, pipa([[0.165, 0.27, 0.18], [0.18, 0.31, 0.42], [0.19, 0.37, 0.72], [0.193, 0.385, 0.8]], [0.024, 0.05, 0.056, 0.05], 5, 9)).tambah('krom', new THREE.RingGeometry(0.026, 0.05, 10).rotateX(-0.2), 0.193, 0.385, 0.801).tambah('sarung', new THREE.CircleGeometry(0.03, 10).rotateX(-0.2), 0.193, 0.385, 0.8);
}

// Kumpulkan Mesh biasa ke Rakit; bahannya didaftarkan ke `bahan` dengan namanya sendiri
export function masukkan(k, bahan, grup) {
  grup.updateMatrixWorld(true);
  grup.traverse((m) => { if (!m.isMesh) return; const nama = `m${m.material.id}`; bahan[nama] = m.material; const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); k.tambah(nama, g); });
}

// Pengendara duduk. o: jaket, celana, sepatu, kulit = nama bahan di Rakit; pinggul = [y, z]; condong = badan ke depan (radian);
//   setang = [y, z, lebar], pijak = [y, z, x] letak kaki; tanpaLengan = sisi lengan yang digerakkan terpisah (-1, 1, atau 0)
export function pengendara(alat, k, bahan, { jaket, celana, sarungTangan, sepatu, pinggul: [yp, zp], condong = 0.16, setang: [ys, zs, lebar], pijak: [yk, zk, xk], tanpaLengan = 0, kulit, bahu = [0.21, 0.41], tinggi = 1 }) {
  const G = bentukOrang(alat), W = warnaOrang(alat), M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const badan = (y, z) => [y * Math.cos(condong) + z * Math.sin(condong) + yp, zp - y * Math.sin(condong) + z * Math.cos(condong)]; // dari sumbu badan ke sumbu motor
  // badan: pinggul lebar di jok, pinggang, dada, pundak landai sampai kerah
  k.tambah(jaket, selubung([[0.535, 0.056, 0.05, 0.056], [0.505, 0.082, 0.062, 0.07], [0.475, 0.15, 0.08, 0.088], [0.435, 0.196, 0.096, 0.1], [0.34, 0.186, 0.112, 0.112], [0.2, 0.162, 0.11, 0.108], [0.06, 0.154, 0.107, 0.112], [-0.05, 0.172, 0.112, 0.146]], 11, { tumpul: 0.9, atas: true, bawah: true }), 0, yp, zp, -condong)
    .tambah(celana, new THREE.SphereGeometry(0.16, 10, 5).scale(1.02, 0.62, 0.84), 0, yp - 0.055, zp);
  for (const a of [-1, 1]) {
    // kaki: pinggul -> lutut ke depan -> mata kaki, satu kulit supaya lututnya tidak bercelah
    const lutut = [a * (xk + 0.02), yp - 0.06, zp - 0.4], mata = [a * xk, yk + 0.1, zk + 0.035];
    k.tambah(celana, pipa([[a * 0.085, yp - 0.03, zp - 0.02], [a * (0.085 + xk) * 0.52, yp - 0.02, zp - 0.2], [lutut[0], lutut[1] + 0.015, lutut[2] + 0.05], [lutut[0], lutut[1] - 0.06, lutut[2] - 0.005], [a * (xk + 0.01), (lutut[1] + mata[1]) / 2, (lutut[2] + mata[2]) / 2 + 0.01], mata], [0.088, 0.084, 0.074, 0.07, 0.062, 0.056], 8, 7));
    k.tambah(sepatu, G.sepatu, a * xk, yk + 0.78, zk);
    // lengan: pundak -> siku menekuk keluar -> genggaman
    const [yb, zb] = badan(bahu[1], 0), tangan = [a * lebar, ys + 0.02, zs + 0.045];
    k.tambah(jaket, new THREE.SphereGeometry(0.068, 7, 4).scale(1.05, 1, 1), a * (bahu[0] - 0.02), yb, zb);
    if (a === tanpaLengan) continue;
    const siku = [a * (lebar + 0.035), (yb + tangan[1]) / 2 - 0.075, (zb + tangan[2]) / 2 + 0.05];
    k.tambah(jaket, pipa([[a * bahu[0], yb - 0.005, zb], [a * (bahu[0] + 0.045), (yb + siku[1]) / 2, (zb + siku[2]) / 2 + 0.02], siku, [a * (lebar + 0.015), (siku[1] + tangan[1]) / 2 + 0.012, (siku[2] + tangan[2]) / 2], [tangan[0], tangan[1], tangan[2] + 0.02]], [0.062, 0.056, 0.05, 0.046, 0.038], 6, 7))
      .tambah(sarungTangan, new THREE.SphereGeometry(0.044, 7, 4).scale(1.15, 0.86, 1), a * lebar, ys + 0.012, zs + 0.02);
    k.tambah(sarungTangan, new THREE.CapsuleGeometry(0.021, 0.055, 1, 6).rotateZ(PI / 2), a * lebar, ys + 0.002, zs - 0.006); // jari yang menggenggam setang
  }
  // leher, kepala, dan muka; kepalanya tetap tegak walau badannya condong
  const [yl, zl] = badan(0.53, 0), kepala = new THREE.Group(); kepala.position.set(0, yl + 0.155 * tinggi, zl - 0.02);
  kepala.add(M(G.kepala, kulit), M(G.leher, kulit, 0, -0.13, 0.012)); tambahWajah(kepala, M, 0, kulit, W, G);
  kepala.children.filter((m) => m.geometry === G.telinga).forEach((m) => kepala.remove(m)); // telinga tertutup helm
  masukkan(k, bahan, kepala);
  return { kepala: kepala.position, badan };
}

// Helm setengah muka dengan kaca bening kebiruan di depan dahi. warna = nama bahan, sisi = letak tengah kepala
export function helm(k, warna, { x, y, z }, { strip, kaca = 'kaca', kacaTurun = false } = {}) {
  const n = 15, baris = 6, titik = [], sisi = [];
  // batas bawah helm: di dahi lebih tinggi daripada di telinga dan tengkuk
  const batas = (a) => { const c = Math.cos(a); return c > 0.55 ? 0.045 : c > 0.1 ? 0.045 - ((0.55 - c) / 0.45) * 0.135 : -0.09 - Math.max(0, -c) * 0.012; };
  titik.push(0, 0.158, 0.006);
  for (let j = 1; j <= baris; j++) for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2, b = batas(a), tMax = Math.acos(Math.max(-0.99, b / 0.158)), t = (tMax * Math.min(j, baris - 1)) / (baris - 1), s = Math.sin(t) * (j === baris ? 0.9 : 1);
    titik.push(Math.sin(a) * 0.137 * s, Math.cos(t) * 0.158, 0.006 - Math.cos(a) * (Math.cos(a) > 0 ? 0.15 : 0.152) * s);
  }
  for (let i = 0; i < n; i++) { const l = (i + 1) % n; sisi.push(0, 1 + l, 1 + i); for (let j = 0; j < baris - 1; j++) { const p = 1 + j * n + i, q = 1 + j * n + l; sisi.push(p, q, p + n, q, q + n, p + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setIndex(sisi); g.computeVertexNormals();
  k.tambah(warna, g, x, y, z);
  // kaca helm: potongan bola di depan; terangkat ke dahi, atau turun menutup mata
  k.tambah(kaca, new THREE.SphereGeometry(0.163, 10, 4, PI * 1.17, PI * 0.66, PI * 0.36, PI * 0.2).scale(0.875, 1.0, 0.985), x, y + (kacaTurun ? -0.012 : 0.03), z, kacaTurun ? -0.02 : 0.42);
  for (const a of [-1, 1]) k.tambah('gelap', new THREE.CylinderGeometry(0.022, 0.024, 0.014, 7).rotateZ(PI / 2), x + a * 0.137, y + 0.02, z - 0.02).tambah('sarung', pipa([[a * 0.122, -0.07, -0.03], [a * 0.09, -0.125, -0.06], [0, -0.142, -0.075]], 0.006, 4, 3), x, y, z);
  // garis di tengah helm, dari dahi sampai tengkuk
  if (strip) k.tambah(strip, pipa(Array.from({ length: 7 }, (_, i) => { const t = -0.95 + i * 0.44; return [0, Math.cos(t) * 0.153, 0.006 + Math.sin(t) * 0.147]; }), 0.012, 9, 5).scale(2, 1, 1), x, y, z);
}
