// ASET (V4): Balai Warga Konoha, tujuan akhir perjalanan. Pagar, gapura, gerbang berdaun dua, halaman, dan gedung beratap joglo.
// Titik nol di garis gerbang, tepat di sumbu jalan. Halaman dan gedungnya ke arah -z. Iring-iringan masuk lewat x = 0.
// Wajib di userData: bukaGerbang(t), 0 = tertutup rapat, 1 = terbuka penuh. Daun gerbang berayun ke dalam.
// Jarak yang dipakai mesin game: jalan masuk selebar 13 m bebas sampai setinggi langit (kamera lewat di situ), K 1 berhenti di z = -30,
// dan warga berkumpul di sekitar z = -36. Daerah itu harus kosong.
import * as THREE from 'three';
import pohonAngsana from './pohon-angsana.js';
import pohonPalem from './pohon-palem.js';

const BUKA = 6.6, SAMPING = 31, DALAM = 80, Z_TANGGA = -50, LANTAI = 0.6; // setengah lebar gerbang, letak pagar samping, panjang halaman, dan letak gedung
const Z_PENDOPO = Z_TANGGA - 2.2, Z_INDUK = Z_PENDOPO - 9.5;

export default function balaiWarga(alat) {
  const { PI, Rakit, B, std, kusam, nyala, bidang, sekali, tekstur, landai, mergeGeometries, pijarTex } = alat;
  const g = new THREE.Group(), k = new Rakit();
  const bahan = {
    ...B, tembok: std('#e9e2d2', 0.86, 0, { emissive: '#4a3d2c', emissiveIntensity: 0.55 }), temboK2: std('#cfc3ab', 0.88), batu: std('#8b8791', 0.9), batuTua: std('#5d5a66', 0.92),
    kayu: std('#6d4227', 0.62), kayuTua: std('#3f2618', 0.7), emas: std('#e8b84f', 0.3, 0.75), besi: std('#1f3a34', 0.42, 0.5), hijau: std('#2f6b45', 0.8), hijauTua: std('#1f4d33', 0.85),
    lampuHangat: nyala('#ffd9a0'), lampuJendela: nyala('#ffca7e'),
  };

  // ===== atap limas: dari kotak bawah (w x d) mengecil ke kotak atas (w2 x d2). uv dalam meter untuk gambar genteng =====
  const atapG = [];
  function limas(w, d, w2, d2, t, x, y, z) {
    const P = [], U = [], a = [[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]], b = [[-w2 / 2, t, d2 / 2], [w2 / 2, t, d2 / 2], [w2 / 2, t, -d2 / 2], [-w2 / 2, t, -d2 / 2]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, p = a[i], q = a[j], r = b[j], s = b[i], L = Math.hypot(q[0] - p[0], q[2] - p[2]), L2 = Math.hypot(r[0] - s[0], r[2] - s[2]), m = Math.hypot(t, i % 2 ? (w - w2) / 2 : (d - d2) / 2);
      const uv = [[-L / 2, 0], [L / 2, 0], [L2 / 2, m], [-L2 / 2, m]]; [[p, 0], [q, 1], [r, 2], [p, 0], [r, 2], [s, 3]].forEach(([v, n]) => { P.push(...v); U.push(uv[n][0] / 1.6, uv[n][1] / 1.6); });
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.computeVertexNormals(); atapG.push(q.translate(x, y, z));
    k.siku('kayuTua', w - 0.1, 0.16, d - 0.1, x, y - 0.03, z); // lisplang dan langit-langit
    // bubungan di keempat sudut miringnya
    for (let i = 0; i < 4; i++) { const A = new THREE.Vector3(...a[i]), C = new THREE.Vector3(...b[i]), arah = C.clone().sub(A), n = arah.length(), q2 = new THREE.CylinderGeometry(0.1, 0.1, n, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah.normalize())); const c = A.add(C).multiplyScalar(0.5); k.tambah('kayu', q2, x + c.x, y + c.y, z + c.z); }
    if (w2 > 0.3) k.siku('kayu', w2 + 0.2, 0.2, Math.max(0.22, d2 + 0.12), x, y + t, z);
  }
  const mustaka = (x, y, z, u = 1) => k.tambah('emas', new THREE.LatheGeometry([[0, 0], [0.2, 0.02], [0.1, 0.16], [0.17, 0.34], [0.05, 0.52], [0.03, 0.8], [0, 0.95]].map(([r, t]) => new THREE.Vector2(r * u, t * u)), 8), x, y, z);

  // ===== halaman =====
  const batuHalaman = sekali('batuHalaman', () => { // susunan batu persegi panjang selang-seling
    const t = bidang(256, 256, (x, w, h) => { let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647; x.fillStyle = '#8d8982'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const c = 205 + ((r() * 46) | 0), X = i * 64 + (j % 2) * 32, W = 60; for (const d of X < 0 ? [0, 256] : [0]) { x.fillStyle = `rgb(${c},${c - 4},${c - 10})`; x.fillRect(X + d + 2, j * 32 + 2, W, 28); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(X + d + 2, j * 32 + 2, W, 2); x.fillStyle = 'rgba(40,34,30,.2)'; x.fillRect(X + d + 2, j * 32 + 28, W, 2); } } for (let i = 0; i < 700; i++) { x.fillStyle = r() < 0.5 ? 'rgba(60,54,50,.16)' : 'rgba(255,255,255,.14)'; x.fillRect(r() * w, r() * h, 2, 2); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  });
  const lantai = []; // [bentuk datar, ukuran ulangan tekstur, warna]
  const petak = (x0, x1, z0, z1, y, warna, ulang = 3) => { const q = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), c = new THREE.Color(warna), p = q.attributes.position, w = []; for (let i = 0; i < p.count; i++) { q.attributes.uv.setXY(i, p.getX(i) / ulang, p.getZ(i) / ulang); w.push(c.r, c.g, c.b); } q.setAttribute('color', new THREE.Float32BufferAttribute(w, 3)); lantai.push(q); };
  petak(-SAMPING - 14, SAMPING + 14, -DALAM - 16, 0, 0.03, '#8a8790'); petak(-BUKA, BUKA, -DALAM, 0.6, 0.045, '#b9b2aa', 2.4); petak(-BUKA - 2.2, BUKA + 2.2, 0.5, 4.9, 0.04, '#b9b2aa', 2.4); /* jalan masuk dari pertigaan */ petak(-BUKA - 0.5, -BUKA, -46, 0, 0.05, '#e0d8c8', 3); petak(BUKA, BUKA + 0.5, -46, 0, 0.05, '#e0d8c8', 3);
  { // pola lingkaran di tempat pejabat disambut
    for (const [r0, r1, c, y] of [[0, 5.6, '#c9bfae', 0.056], [5.6, 6.1, '#7d3f34', 0.06], [0, 1.5, '#7d3f34', 0.062]]) { const q = new THREE.RingGeometry(r0, r1, 40).rotateX(-PI / 2).translate(0, y, -36), col = new THREE.Color(c), p = q.attributes.position, w = []; for (let i = 0; i < p.count; i++) { q.attributes.uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3); w.push(col.r, col.g, col.b); } q.setAttribute('color', new THREE.Float32BufferAttribute(w, 3)); lantai.push(q); }
  }
  const tanahM = new THREE.Mesh(mergeGeometries(lantai.map((q) => q.toNonIndexed())), new THREE.MeshStandardMaterial({ map: batuHalaman, vertexColors: true, roughness: 0.82, metalness: 0 })); g.add(tanahM);
  { const q = [-1, 1].map((a) => { const r = new THREE.PlaneGeometry(11.5, 38).rotateX(-PI / 2).translate(a * 14.2, 0.115, -23), p = r.attributes.position; for (let i = 0; i < p.count; i++) r.attributes.uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); return r; }); g.add(new THREE.Mesh(mergeGeometries(q), kusam('#8fae7c', { map: tekstur('rumput', true, 1, 1, 4) }))); }
  // taman kiri dan kanan jalan masuk, dibatasi tanaman pagar
  for (const a of [-1, 1]) {
    k.siku('hijauTua', 11.5, 0.1, 38, a * 14.2, 0.05, -23);
    k.siku('batu', 0.22, 0.24, 38.4, a * 8.3, 0.12, -23).siku('batu', 0.22, 0.24, 38.4, a * 20.1, 0.12, -23).siku('batu', 11.8, 0.24, 0.22, a * 14.2, 0.12, -3.9).siku('batu', 11.8, 0.24, 0.22, a * 14.2, 0.12, -42.1);
    k.siku('hijau', 0.7, 0.62, 37, a * 8.9, 0.42, -23); for (let i = 0; i < 10; i++) k.tambah('hijau', new THREE.IcosahedronGeometry(0.52, 1).scale(1, 0.86, 1), a * 8.9, 0.62, -5.4 - i * 3.9);
  }

  // ===== pagar depan dan samping =====
  for (const a of [-1, 1]) {
    const x0 = BUKA + 2.4, L = SAMPING - x0, cx = a * (x0 + L / 2);
    k.siku('tembok', L, 0.9, 0.34, cx, 0.45, 0).siku('batu', L, 0.14, 0.46, cx, 0.97, 0).siku('besi', L, 0.08, 0.08, cx, 2.42, 0).siku('besi', L, 0.07, 0.07, cx, 1.3, 0);
    for (let i = 0; i <= 5; i++) { const x = a * (x0 + (L * i) / 5); k.siku('tembok', 0.62, 2.7, 0.62, x, 1.35, 0).siku('batu', 0.8, 0.16, 0.8, x, 2.78, 0).tambah('lampuHangat', new THREE.SphereGeometry(0.17, 8, 6), x, 3.02, 0); }
    for (let i = 0; i < 52; i++) { const x = a * (x0 + ((i + 0.5) * L) / 52); k.siku('besi', 0.05, 1.6, 0.05, x, 1.8, 0); if (i % 2) k.tambah('emas', new THREE.ConeGeometry(0.055, 0.2, 4), x, 2.68, 0); }
    k.siku('tembok', 0.34, 2.5, DALAM, a * SAMPING, 1.25, -DALAM / 2).siku('batu', 0.5, 0.14, DALAM, a * SAMPING, 2.55, -DALAM / 2);
  }

  // ===== gapura: sepasang tiang berundak yang tidak menyambung di atas, jadi jalannya terbuka ke langit =====
  for (const a of [-1, 1]) {
    const x = a * (BUKA + 1.25);
    [[2.3, 0.9, 1.7], [2.0, 3.1, 1.42], [2.3, 0.34, 1.7], [1.7, 1.5, 1.26], [2.0, 0.26, 1.5], [1.32, 1.1, 1.06], [1.6, 0.22, 1.28], [0.92, 0.8, 0.84]].reduce((y, [w, t, d], i) => { const geser = a * (2.3 - w) * 0.42; k.siku(i % 2 ? 'tembok' : i ? 'batu' : 'batuTua', w, t, d, x - geser, y + t / 2, 0); if (i % 2 === 0 && i) k.siku('emas', w + 0.04, 0.06, d + 0.04, x - geser, y + t * 0.5, 0); return y + t; }, 0);
    mustaka(x - a * 0.58, 8.2, 0, 0.95);
    k.siku('kayu', 1.28, 1.7, 0.1, x, 2.55, 0.74).siku('emas', 1.4, 0.07, 0.12, x, 3.44, 0.75).siku('emas', 1.4, 0.07, 0.12, x, 1.66, 0.75); // papan nama kecil di tiang
    k.siku('gelap', 0.3, 0.46, 0.3, x, 5.05, 0.86).tambah('lampuHangat', new THREE.BoxGeometry(0.24, 0.34, 0.24), x, 5.02, 0.88);
  }
  const papanTeks = sekali('papanBalaiWarga', () => {
    const bikin = (w, h, f) => new THREE.MeshBasicMaterial({ toneMapped: false, color: '#e2e2e2', map: bidang(w, h, f) }), font = (n) => `700 ${n}px "League Spartan", sans-serif`;
    return {
      besar: bikin(1024, 160, (x, w, h) => { const l = x.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#5c2f1b'); l.addColorStop(1, '#42200f'); x.fillStyle = l; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8b84f'; x.lineWidth = 9; x.strokeRect(9, 9, w - 18, h - 18); x.lineWidth = 2; x.strokeRect(22, 22, w - 44, h - 44); x.fillStyle = '#ffe9b8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(82); x.fillText('BALAI WARGA KONOHA', w / 2, h * 0.55); }),
      kecil: bikin(256, 340, (x, w, h) => { x.fillStyle = '#4b2513'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe9b8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(58); ['BALAI', 'WARGA'].forEach((t, i) => x.fillText(t, w / 2, 84 + i * 62)); x.fillStyle = '#e8b84f'; x.fillRect(52, 188, w - 104, 5); x.font = font(32); ['RUMAH', 'BERSAMA'].forEach((t, i) => x.fillText(t, w / 2, 230 + i * 42)); }),
    };
  });
  const papan = (b, w, t, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, t), b); m.position.set(x, y, z); g.add(m); };
  { const q = [-1, 1].map((a) => new THREE.PlaneGeometry(1.2, 1.6).translate(a * (BUKA + 1.25), 2.55, 0.8)); g.add(new THREE.Mesh(mergeGeometries(q), papanTeks.kecil)); }

  // ===== daun gerbang: rangka besi, jeruji, pelat bawah, dan lambang daun =====
  const daunGerbang = (a) => {
    const q = new Rakit(), L = BUKA - 0.06, T = 3.1, x = (u) => -a * u, daun = (r, putar) => { const s = new THREE.Shape(); s.moveTo(0, -r); s.quadraticCurveTo(r * 0.95, -r * 0.25, 0, r); s.quadraticCurveTo(-r * 0.95, -r * 0.25, 0, -r); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 6 }).rotateZ(putar); };
    for (const u of [0.07, L - 0.05]) q.siku('besi', 0.14, T + (u < 1 ? 0.3 : 0), 0.13, x(u), 0.14 + T / 2, 0);
    for (const y of [0.2, 1.12, T - 0.32, T + 0.08]) q.siku('besi', L - 0.1, 0.11, 0.11, x(L / 2), y, 0);
    q.siku('besi', L - 0.2, 0.86, 0.045, x(L / 2), 0.66, 0); for (let i = 0; i < 4; i++) q.siku('emas', L / 4 - 0.35, 0.035, 0.06, x((L * (i + 0.5)) / 4), 0.98, 0).siku('emas', L / 4 - 0.35, 0.035, 0.06, x((L * (i + 0.5)) / 4), 0.36, 0);
    for (let i = 1; i < 26; i++) { const u = (L * i) / 26, tinggi = 0.18 + 0.36 * Math.sin((u / L) * PI * 0.5); q.siku('besi', 0.045, T - 1.1 + tinggi, 0.045, x(u), 1.12 + (T - 1.1 + tinggi) / 2, 0).tambah('emas', new THREE.ConeGeometry(0.05, 0.2, 4), x(u), T + 0.1 + tinggi, 0); }
    q.tambah('emas', new THREE.TorusGeometry(0.62, 0.05, 5, 20), x(L / 2), 1.98, 0).tambah('besi', new THREE.CylinderGeometry(0.6, 0.6, 0.03, 20).rotateX(PI / 2), x(L / 2), 1.98, 0);
    for (const [r, putar, dx, dy] of [[0.4, 0, 0, 0.1], [0.3, 0.85, -0.2, -0.12], [0.3, -0.85, 0.2, -0.12]]) for (const z of [0.02, -0.07]) q.tambah('hijau', daun(r, putar), x(L / 2) + dx, 1.98 + dy, z);
    q.tambah('emas', new THREE.TorusGeometry(0.1, 0.022, 5, 12), x(L - 0.24), 1.45, 0.09).tambah('emas', new THREE.TorusGeometry(0.1, 0.022, 5, 12), x(L - 0.24), 1.45, -0.09);
    q.tambah('gelap', new THREE.CylinderGeometry(0.09, 0.09, 0.07, 10).rotateX(PI / 2), x(L - 0.3), 0.1, 0); // roda penahan
    const d = q.jadi(bahan); d.position.x = a * BUKA; g.add(d); return d;
  };
  const gerbang = [-1, 1].map(daunGerbang);

  // ===== gedung: tangga, pendopo beratap joglo, lalu gedung induk dua lantai =====
  for (let i = 0; i < 4; i++) k.siku(i % 2 ? 'batu' : 'temboK2', 17 - i * 0.7, LANTAI / 4, 2.2 - i * 0.5, 0, (LANTAI / 4) * (i + 0.5), Z_TANGGA - 1.1 - i * 0.25);
  k.siku('temboK2', 19, LANTAI, 9.8, 0, LANTAI / 2, Z_PENDOPO - 4.7).siku('batu', 19.4, 0.1, 10, 0, LANTAI + 0.02, Z_PENDOPO - 4.7);
  const TIANG = 4.5;
  for (const x of [-8.2, -3.6, 3.6, 8.2]) for (const z of [-0.9, -8.2]) {
    k.siku('batuTua', 0.86, 0.5, 0.86, x, LANTAI + 0.25, Z_PENDOPO + z).siku('kayu', 0.46, TIANG, 0.46, x, LANTAI + TIANG / 2, Z_PENDOPO + z).siku('emas', 0.54, 0.1, 0.54, x, LANTAI + 0.62, Z_PENDOPO + z).siku('emas', 0.56, 0.1, 0.56, x, LANTAI + TIANG - 0.55, Z_PENDOPO + z);
    for (const s of [-1, 1]) k.siku('kayu', 0.9, 0.14, 0.14, x + s * 0.42, LANTAI + TIANG - 0.34, Z_PENDOPO + z, 0, 0, s * 0.7);
  }
  for (const z of [-0.9, -8.2]) k.siku('kayuTua', 17.6, 0.42, 0.36, 0, LANTAI + TIANG - 0.02, Z_PENDOPO + z); for (const x of [-8.2, 8.2]) k.siku('kayuTua', 0.36, 0.42, 7.6, x, LANTAI + TIANG - 0.02, Z_PENDOPO - 4.5);
  const Y = LANTAI + TIANG + 0.24; limas(21.4, 12, 11, 5.4, 1.7, 0, Y, Z_PENDOPO - 4.5); limas(10.6, 5, 6.2, 0.7, 3, 0, Y + 1.75, Z_PENDOPO - 4.5); for (const a of [-1, 1]) mustaka(a * 3.1, Y + 4.8, Z_PENDOPO - 4.5, 1);
  papan(papanTeks.besar, 9.6, 1.5, 0, LANTAI + TIANG - 0.72, Z_PENDOPO - 0.6); k.siku('kayuTua', 9.9, 1.72, 0.12, 0, LANTAI + TIANG - 0.72, Z_PENDOPO - 0.69);
  for (const x of [-5.9, 0, 5.9]) k.siku('gelap', 0.04, 0.5, 0.04, x, LANTAI + TIANG - 0.5, Z_PENDOPO - 4.5).tambah('lampuHangat', new THREE.SphereGeometry(0.3, 10, 7).scale(1, 0.8, 1), x, LANTAI + TIANG - 0.95, Z_PENDOPO - 4.5); // lampu gantung

  const zI = Z_INDUK - 6, TI = 8.4;
  k.siku('batuTua', 45, 0.9, 12.4, 0, 0.45, zI).siku('tembok', 44, TI, 12, 0, TI / 2, zI).siku('temboK2', 44.5, 0.34, 12.5, 0, 4.5, zI).siku('temboK2', 44.7, 0.4, 12.7, 0, TI, zI);
  limas(47, 15, 30, 1, 4, 0, TI + 0.28, zI); for (const a of [-1, 1]) mustaka(a * 15, TI + 4.4, zI, 1.1);
  const zM = Z_INDUK + 0.02, jendela = (x, y, w, t) => { k.siku('kayu', w + 0.36, t + 0.36, 0.14, x, y, zM).siku('lampuJendela', w, t, 0.05, x, y, zM + 0.06).siku('kayuTua', 0.09, t, 0.05, x, y, zM + 0.1).siku('kayuTua', w, 0.09, 0.05, x, y + t * 0.16, zM + 0.1).siku('batu', w + 0.6, 0.12, 0.34, x, y - t / 2 - 0.22, zM + 0.1); };
  for (const a of [-1, 1]) { for (let i = 0; i < 4; i++) { const x = a * (9.6 + i * 3.3); jendela(x, 2.6, 1.5, 2.1); jendela(x, 6.3, 1.5, 1.8); if (i < 3) k.siku('temboK2', 0.44, TI - 0.9, 0.24, x + a * 1.65, 0.9 + (TI - 0.9) / 2, zM); } k.siku('batu', 0.9, TI, 0.4, a * 21.7, TI / 2, zM); jendela(a * 5.6, 2.75, 1.5, 2.1); }
  k.siku('kayu', 4.2, 3.5, 0.2, 0, LANTAI + 1.75, zM).siku('lampuJendela', 3.5, 3.05, 0.06, 0, LANTAI + 1.6, zM + 0.09).siku('kayuTua', 0.16, 3.1, 0.08, 0, LANTAI + 1.6, zM + 0.13); // pintu utama terbuka terang
  for (const x of [-1.75, -0.88, 0.88, 1.75]) k.siku('kayuTua', 0.08, 3.1, 0.08, x, LANTAI + 1.6, zM + 0.13);

  // ===== lampu taman, umbul-umbul, dan tiang bendera =====
  for (const a of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const z = -6 - i * 8.6, x = a * 7.6; k.siku('batu', 0.34, 0.3, 0.34, x, 0.15, z).tambah('besi', new THREE.CylinderGeometry(0.05, 0.075, 2.9, 7), x, 1.6, z).siku('besi', 0.44, 0.06, 0.44, x, 3.06, z).siku('besi', 0.5, 0.07, 0.5, x, 3.56, z).tambah('lampuHangat', new THREE.BoxGeometry(0.3, 0.42, 0.3), x, 3.31, z); }
    for (let i = 0; i < 4; i++) k.tambah('kayu', new THREE.CylinderGeometry(0.04, 0.05, 6.4, 6), a * 10.6, 3.2, -9 - i * 9);
  }
  const umbul = []; { // kain panjang melengkung, warnanya berselang-seling
    const warna = ['#d6404a', '#f0b63c', '#3c8f6a', '#3f74c0'];
    for (const a of [-1, 1]) for (let i = 0; i < 4; i++) { const q = new THREE.PlaneGeometry(0.85, 4.9, 2, 10), p = q.attributes.position, c = new THREE.Color(warna[(i + (a > 0 ? 2 : 0)) % 4]), w = []; for (let n = 0; n < p.count; n++) { const y = (p.getY(n) + 2.45) / 4.9, x = p.getX(n) + 0.425; p.setXYZ(n, a * 10.6 - a * (x * (0.5 + 0.5 * y) + 0.05 + 0.5 * landai(0.75, 1, y) * (1 - y) * 4), 1.4 + y * 4.9, -9 - i * 9 + Math.sin(y * 5 + x * 2.4) * 0.12); const s = 0.78 + 0.3 * Math.sin(y * 5 + x * 2.4 + 1); w.push(c.r * s, c.g * s, c.b * s); } q.setAttribute('color', new THREE.Float32BufferAttribute(w, 3)); q.computeVertexNormals(); umbul.push(q.toNonIndexed()); }
    g.add(new THREE.Mesh(mergeGeometries(umbul), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.035 })));
  }

  g.add(...k.jadi(bahan).children.slice()); // satu mesh polos, satu mesh lampu, dan tembok yang sedikit berpendar
  g.add(new THREE.Mesh(mergeGeometries(atapG), sekali('gentengBalai', () => {
    const t = bidang(128, 128, (x, w, h) => { x.fillStyle = '#a5512f'; x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const X = i * 32 + (j % 2) * 16, l = x.createLinearGradient(X, 0, X + 32, 0); l.addColorStop(0, 'rgba(40,14,8,.55)'); l.addColorStop(0.45, 'rgba(255,190,140,.24)'); l.addColorStop(1, 'rgba(40,14,8,.5)'); for (const d of [0, -128]) { x.fillStyle = l; x.fillRect(X + d, j * 32, 32, 32); } x.fillStyle = 'rgba(28,10,6,.6)'; x.fillRect(0, j * 32, w, 5); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.78, emissive: '#2a120a', emissiveIntensity: 0.5 });
  })));

  // ===== pohon: palem di taman, angsana di belakang pagar supaya gedungnya punya latar =====
  const palem = pohonPalem(alat), angsana = pohonAngsana(alat), o = new THREE.Object3D();
  const tanam = (p, daftar) => { for (const [geo, b] of [[p.batang, p.bahanBatang], [p.daun, p.bahanDaun]]) { const m = new THREE.InstancedMesh(geo, b, daftar.length); daftar.forEach(([x, z, u, ry], i) => { o.position.set(x, 0.05, z); o.scale.setScalar(u); o.rotation.y = ry; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); g.add(m); } };
  tanam(palem, [-1, 1].flatMap((a) => [[a * 14.6, -8, 0.95, a], [a * 17, -20, 1.05, 2 + a], [a * 14.4, -33, 1, 4 * a]]));
  tanam(angsana, [-1, 1].flatMap((a) => [[a * 26, -12, 1.15, 1], [a * 27, -30, 1.3, 2.4 * a], [a * 27.5, -50, 1.4, 4], [a * 36, -6, 1.25, 5 * a], [a * 37, -40, 1.4, 1 + a]]));

  // genangan cahaya di bawah lampu dan sorot hangat di tembok, digambar sekali jalan
  const pendar = []; const sinar = (geo) => pendar.push(geo);
  for (const a of [-1, 1]) for (let i = 0; i < 5; i++) sinar(new THREE.PlaneGeometry(6.5, 6.5).rotateX(-PI / 2).translate(a * 7.2, 0.075, -6 - i * 8.6));
  for (const a of [-1, 1]) sinar(new THREE.PlaneGeometry(9, 9).translate(a * (BUKA + 1.25), 4.6, 0.95)); sinar(new THREE.PlaneGeometry(30, 15).rotateX(-PI / 2).translate(0, 0.08, -45)); sinar(new THREE.PlaneGeometry(24, 9).translate(0, 3.4, Z_INDUK + 0.35));
  const cahayaM = new THREE.Mesh(mergeGeometries(pendar), new THREE.MeshBasicMaterial({ map: pijarTex, color: '#ffb866', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(cahayaM);

  // t digeser halus oleh mesin game; ayunannya sedikit berbeda supaya kedua daun tidak kembar persis
  const bukaGerbang = (t) => gerbang.forEach((d, i) => { const u = Math.min(1, Math.max(0, t * 1.06 - i * 0.06)); d.rotation.y = (i ? -1 : 1) * 1.62 * u; });
  Object.assign(g.userData, { bukaGerbang, gerbang });
  return g;
}
