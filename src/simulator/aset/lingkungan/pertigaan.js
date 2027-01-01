// ASET (V4): pertigaan di depan Balai Warga. Jalan utama berakhir di jalan melintang, dan gerbang Balai Warga ada tepat di seberangnya.
// Titik nolnya sama dengan balai-warga: garis gerbang, di sumbu jalan utama. Pertigaannya ke arah +z sampai SIMPANG = 24 m, lalu disambung potongan
// jalan biasa. Jalan melintangnya selebar jalan utama, sepanjang sumbu x.
// Wajib di userData:
//   simpang   panjang pertigaan dari gerbang sampai jalan utama (meter)
//   henti     jarak tengah K 1 ke gerbang saat menunggu di garis henti (meter)
//   lajur     [{ arah, z, henti }] jalur kendaraan yang melintas: arah 1 = ke +x, henti = letak moncong kendaraan saat menunggu
//   lampu     fungsi(hijau) mengganti lampu lalu lintas: true = jalan utama hijau dan jalan melintang merah
// kota = fungsi(panjang, sisi) dari buatKota, untuk gedung di kiri dan kanan Balai Warga. Tanpa itu pinggirnya hanya pohon.
import * as THREE from 'three';
import buatKerb from './kerb.js';
import lampuJalan from './lampu-jalan.js';
import pohonTrembesi from './pohon-trembesi.js';

const SIMPANG = 24, UJUNG = 140, Z1 = 4.85, SUDUT = 4.75, BUKAAN = 7.7; // UJUNG = panjang jalan melintang ke tiap sisi, Z1 = tepi aspal di sisi gerbang, BUKAAN = setengah lebar jalan masuk

export default function pertigaan(alat, { kota = null, pohon = pohonTrembesi(alat) } = {}) {
  const { PI, UKURAN: { BAHU }, Rakit, B, std, bidang, mergeGeometries, permukaan, tekstur, tulisan, pijarTex, mutu } = alat;
  const g = new THREE.Group(), Z0 = Z1 + BAHU * 2, TENGAH = Z1 + BAHU, XS = BAHU + SUDUT, halus = mutu === 'tinggi' ? 8 : 4; // Z0 = tepi aspal di sisi jalan utama
  const pasang = (geo, bahan) => { const m = new THREE.Mesh(mergeGeometries(geo.map((q) => (q.index ? q.toNonIndexed() : q))), bahan); m.receiveShadow = true; g.add(m); return m; };
  // bidang datar setinggi y; petaUv(x, z) memberi letak teksturnya
  const datar = (x0, x1, z0, z1, y, petaUv) => { const q = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) q.attributes.uv.setXY(i, ...petaUv(p.getX(i), p.getZ(i))); return q; };

  // ===== aspal: memakai bagian tengah lajur di gambar aspal, jadi marka jalan utamanya tidak ikut =====
  const aspal = [], lembar = (x0, x1, z0, z1, n) => { for (let i = 0; i < n; i++) { const a = z0 + ((z1 - z0) * i) / n, b = z0 + ((z1 - z0) * (i + 1)) / n, balik = i % 2; aspal.push(datar(x0, x1, a, b, 0.02, (x, z) => { const t = (z - a) / (b - a); return [0.395 + 0.21 * (balik ? 1 - t : t), x / 20 + i * 0.37]; })); } };
  lembar(-UJUNG, UJUNG, Z1, Z0, 5); lembar(-XS, XS, Z0, SIMPANG, 2);
  const bahanAspal = permukaan('#ffffff', { map: tekstur('aspal', true, 1, 1, halus), kuat: 1.6, kasar: [0.98, 0.72] }); bahanAspal.envMapIntensity = 0.55; bahanAspal.color.setRGB(0.81, 0.79, 0.78); bahanAspal.userData.ringan?.color.setRGB(0.81, 0.79, 0.78);
  pasang(aspal, bahanAspal);

  // ===== marka: zebra cross, garis henti, garis tepi, garis tengah, dan panah di tiap lajur jalan utama =====
  const marka = [], cat = (x0, x1, z0, z1) => marka.push(datar(Math.min(x0, x1), Math.max(x0, x1), z0, z1, 0.034, () => [0, 0]));
  for (let x = -6.3; x <= 6.31; x += 1.05) cat(x - 0.27, x + 0.27, 20.5, 23.2); // menyeberang jalan utama
  cat(-5.45, 5.45, 24.7, 25.1);
  for (const a of [-1, 1]) {
    for (let z = Z1 + 0.8; z < Z0 - 0.5; z += 1.05) cat(a * (XS + 0.9), a * (XS + 3.6), z - 0.27, z + 0.27); // menyeberang jalan melintang
    const [zA, zB] = a > 0 ? [TENGAH + 0.25, Z0 - 1.75] : [Z1 + 1.75, TENGAH - 0.25]; cat(a * (XS + 4.5), a * (XS + 4.9), zA, zB);
    for (const z of [Z1 + 1.7, Z0 - 1.7]) cat(a * (XS + 4.5), a * UJUNG, z - 0.07, z + 0.07);
    for (const z of [-0.14, 0.14]) cat(a * (XS + 4.5), a * (XS + 26), TENGAH + z - 0.055, TENGAH + z + 0.055); for (let x = XS + 29; x < UJUNG; x += 8) cat(a * x, a * (x + 4), TENGAH - 0.06, TENGAH + 0.06);
  }
  const panah = (x, titik) => { const s = new THREE.Shape(titik.map(([p, q]) => new THREE.Vector2(p, q))), q = new THREE.ShapeGeometry(s).rotateX(-PI / 2).translate(x, 0.034, 33); marka.push(q); };
  const belok = (a) => [[-0.09, 0], [0.09, 0], [0.09, 1.9], [0.42, 1.9], [0.42, 1.55], [1.05, 2.05], [0.42, 2.55], [0.42, 2.2], [-0.09, 2.2]].map(([p, q]) => [p * a, q]);
  panah(-3.63, belok(-1)); panah(3.63, belok(1).reverse()); panah(0, [[-0.09, 0], [0.09, 0], [0.09, 2.2], [0.36, 2.2], [0, 3.5], [-0.36, 2.2], [-0.09, 2.2]]);
  pasang(marka, std('#a9a79c', 0.82, 0, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }));

  // ===== kerb: profil yang sama dengan jalan utama, ditarik mengikuti garis (x, z, arah keluar, tinggi) =====
  const kerbG = [], PROFIL = [[-0.02, -0.075, 0], [-0.02, 0.11, 0.26], [0.04, 0.175, 0.45], [0.18, 0.175, 0.72], [0.18, -0.075, 1]];
  const tarik = (garis) => {
    const P = [], U = []; let jarak = 0; const titik = garis.map(([x, z, nx, nz, t = 1], i) => { if (i) jarak += Math.hypot(x - garis[i - 1][0], z - garis[i - 1][1]); return { v: jarak / 2, sisi: PROFIL.map(([d, y]) => [x + nx * d, y > 0 ? 0.02 + (y - 0.02) * t : y, z + nz * d]) }; });
    for (let i = 1; i < titik.length; i++) for (let k = 1; k < PROFIL.length; k++) for (const [n, m] of [[i - 1, k - 1], [i, k - 1], [i, k], [i - 1, k - 1], [i, k], [i - 1, k]]) { P.push(...titik[n].sisi[m]); U.push(PROFIL[m][2], titik[n].v); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.computeVertexNormals(); return q;
  };
  const RUAS = 9, busur = (a) => Array.from({ length: RUAS + 1 }, (_, i) => { const s = (i / RUAS) * PI / 2, nx = Math.sin(s), nz = Math.cos(s); return [a * (XS - SUDUT * nx), SIMPANG - SUDUT * nz, a * nx, nz]; }); // dari jalan melintang ke jalan utama
  const balikN = (daftar) => daftar.map(([x, z, nx, nz, t]) => [x, z, nx, nz, t]).reverse();
  for (const a of [-1, 1]) {
    const luar = [[a * UJUNG, Z0, 0, 1], ...busur(a)], dalam = [[a * BUKAAN, Z1, 0, -1, 0], [a * (BUKAAN + 1.1), Z1, 0, -1, 1], [a * UJUNG, Z1, 0, -1, 1]]; // di jalan masuk kerbnya melandai sampai rata
    kerbG.push(tarik(a > 0 ? luar : balikN(luar)), tarik(a > 0 ? dalam : balikN(dalam)));
  }
  const kerbM = pasang(kerbG, buatKerb(alat).bahan); kerbM.name = 'kerb';

  // ===== trotoar di kedua sisi jalan melintang, membulat di sudutnya =====
  const trotoar = [], uvT = (z0) => (x, z) => [(z - z0) / 3.4, x / (60 / 18)];
  for (const a of [-1, 1]) {
    const xs = [a * (BUKAAN + 1), a * UJUNG].sort((p, q) => p - q); trotoar.push(datar(xs[0], xs[1], 0.5, Z1 - 0.17, 0.16, uvT(1.28)));
    const tepi = busur(a).map(([x, z, nx, nz]) => [x + nx * 0.17, z + nz * 0.17]), s = new THREE.Shape([[a * UJUNG, Z0 + 0.17], ...tepi, [a * (BAHU + 3.4), SIMPANG], [a * (BAHU + 3.4), Z0 + 3.57], [a * UJUNG, Z0 + 3.57]].map(([x, z]) => new THREE.Vector2(x, -z)));
    const q = new THREE.ShapeGeometry(s).rotateX(-PI / 2).translate(0, 0.16, 0), p = q.attributes.position, u = uvT(Z0 + 0.17); for (let i = 0; i < p.count; i++) q.attributes.uv.setXY(i, ...u(p.getX(i), p.getZ(i))); trotoar.push(q);
  }
  pasang(trotoar, permukaan('#c4c5cc', { map: tekstur('trotoar', true, 1, 1, halus), kuat: 2.6, kasar: [0.98, 0.62] }));

  // ===== jalur hijau: di antara trotoar dan gedung =====
  const hijau = [], uvH = (x, z) => [x / 4, z / 4];
  for (const a of [-1, 1]) { const x = (p, q) => (a > 0 ? [p, q] : [-q, -p]); hijau.push(datar(...x(45, UJUNG), -10.4, 0.5, 0.13, uvH), datar(...x(BAHU + 3.4, UJUNG), Z0 + 3.57, SIMPANG, 0.13, uvH), datar(...x(56, UJUNG), SIMPANG, SIMPANG + 9, 0.13, uvH)); }
  pasang(hijau, permukaan('#8f9673', { map: tekstur('rumput', true, 1, 1, halus), kuat: 2.4, kasar: [1, 0.88] }));

  // ===== lampu lalu lintas, papan arah, dan tiang nama jalan =====
  const k = new Rakit(), diam = [], jalan = [], warnaL = (geo, w) => { const c = new THREE.Color(w), n = geo.attributes.position.count, q = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(q, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(q, 3)); return geo; };
  function lampuLalin(x, z, ry, utama) { // utama = untuk pengendara di jalan utama
    const co = Math.cos(ry), si = Math.sin(ry), di = (dx, dz) => [x + dx * co + dz * si, z - dx * si + dz * co];
    k.tambah('tiang', new THREE.CylinderGeometry(0.06, 0.085, 3.7, 8), x, 1.95, z).siku('beton', 0.4, 0.3, 0.4, x, 0.25, z);
    const [bx, bz] = di(0, 0.16); k.siku('kotakL', 0.4, 1.16, 0.26, bx, 3.35, bz, 0, ry).siku('kotakL', 0.62, 1.38, 0.03, ...((q) => [q[0], 3.35, q[1]])(di(0, 0.03)), 0, ry);
    [['#ff3a2c', 3.7], ['#ffb020', 3.35], ['#35e07a', 3.0]].forEach(([w, y], i) => {
      const [cx, cz] = di(0, 0.3), [tx, tz] = di(0, 0.37); k.tambah('kotakL', new THREE.CylinderGeometry(0.15, 0.15, 0.16, 10, 1, true, -PI / 2, PI).rotateX(PI / 2), tx, y, tz, 0, ry).tambah('gelap', new THREE.CircleGeometry(0.125, 12), cx, y, cz, 0, ry);
      const [lx, lz] = di(0, 0.31), geo = warnaL(new THREE.CircleGeometry(0.12, 12).rotateY(ry).translate(lx, y, lz), w); if (i !== 1) ((i === 0) === utama ? diam : jalan).push(geo);
    });
  }
  for (const a of [-1, 1]) { lampuLalin(a * 9.3, 23.4, 0, true); lampuLalin(a * 11.4, 3.7, 0, true); } // dua di garis henti, dua di seberang
  lampuLalin(-(XS + 5.2), 3.7, -PI / 2, false); lampuLalin(XS + 5.2, Z0 + 1, PI / 2, false);
  const nyalaL = (daftar) => { const m = new THREE.Mesh(mergeGeometries(daftar), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); g.add(m); return m.material.color; }, merahK = nyalaL(diam), hijauK = nyalaL(jalan);

  const papanArah = new THREE.MeshBasicMaterial({ toneMapped: false, color: '#c9c9c9', map: bidang(512, 384, (x, w, h) => {
    x.fillStyle = '#0f6a4a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2f6f1'; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#f7fbf6'; x.textBaseline = 'middle'; x.font = '700 56px "League Spartan", sans-serif';
    const tanda = (cx, cy, putar) => { x.save(); x.translate(cx, cy); x.rotate(putar); x.beginPath(); for (const [p, q] of [[0, -34], [30, 0], [11, 0], [11, 34], [-11, 34], [-11, 0], [-30, 0]]) x.lineTo(p, q); x.fill(); x.restore(); };
    tanda(70, 82, -PI / 2); x.textAlign = 'left'; x.fillText('Pasar Konoha', 124, 86); tanda(70, 192, 0); x.fillText('Balai Warga', 124, 196); x.textAlign = 'right'; x.fillText('Stasiun', w - 124, 306); tanda(w - 70, 302, PI / 2);
  }) });
  for (const x of [13.3, 15.7]) k.tambah('tiang', new THREE.CylinderGeometry(0.05, 0.06, 4.3, 7), x, 2.2, 22.4); k.siku('tiang', 3.5, 2.65, 0.05, 14.5, 3.5, 22.43);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.55), papanArah); m.position.set(14.5, 3.5, 22.47); g.add(m); }
  k.tambah('tiang', new THREE.CylinderGeometry(0.045, 0.055, 3.1, 7), -11.8, 1.6, 22.2).siku('tiang', 2.44, 0.5, 0.04, -11.8, 2.95, 22.23);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 0.42), tulisan('JL. RUKUN WARGA', 512, 92, '#1d4f91', '#ffffff', '700 50px "League Spartan", sans-serif', '#ffffff')); m.position.set(-11.8, 2.95, 22.26); g.add(m); }
  g.add(...k.jadi({ ...B, tiang: std('#4f5a70', 0.42, 0.6), beton: std('#9da2ad', 0.9), kotakL: std('#1b1f27', 0.6, 0.2) }).children.slice());

  // ===== lampu jalan di sepanjang jalan melintang dan genangan cahayanya =====
  const o = new THREE.Object3D(), L = lampuJalan(alat), letak = [21, 47, 73, 99, 125].flatMap((x) => [-1, 1].flatMap((a) => [[a * x, 4.1, PI / 2], [a * (x + 13), Z0 + 0.75, -PI / 2]])).filter(([x]) => Math.abs(x) < UJUNG);
  L.bahanLampu.color.multiplyScalar(1.7);
  for (const [geo, bahan] of [[L.rangka, L.bahanRangka], [L.lampu, L.bahanLampu]]) { const m = new THREE.InstancedMesh(geo, bahan, letak.length); letak.forEach(([x, z, ry], i) => { o.position.set(x, 0.1, z); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); g.add(m); }
  const pendar = [...letak.map(([x, z, ry]) => new THREE.PlaneGeometry(22, 17).rotateX(-PI / 2).translate(x, 0.19, z + Math.sign(ry) * 2.6)), new THREE.PlaneGeometry(30, 22).rotateX(-PI / 2).translate(0, 0.19, 13)];
  const cahaya = new THREE.Mesh(mergeGeometries(pendar), new THREE.MeshBasicMaterial({ map: pijarTex, color: '#ffbd70', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(cahaya);

  // ===== pohon dan gedung di kiri dan kanan Balai Warga =====
  const tanam = [54, 68, 83, 97, 112, 127].flatMap((x, i) => [-1, 1].map((a) => [a * (x + (i % 2) * 2), -3.4 - (i % 3), 0.95 + (i % 3) * 0.12, i * 1.7 + a]));
  for (const [geo, bahan] of [[pohon.batang, pohon.bahanBatang], [pohon.daun, pohon.bahanDaun]]) { const m = new THREE.InstancedMesh(geo, bahan, tanam.length); tanam.forEach(([x, z, u, ry], i) => { o.position.set(x, 0.1, z); o.scale.setScalar(u); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); g.add(m); } o.scale.setScalar(1);
  if (kota) for (const a of [-1, 1]) { const q = new THREE.Group(); q.add(...kota(88, [1])); q.rotation.y = PI / 2; q.position.set(a * 92, 0, TENGAH); g.add(q); } // sisi kanan jalan diputar jadi menghadap jalan melintang

  const lampu = (hijau) => { merahK.setScalar(hijau ? 0.1 : 1.6); hijauK.setScalar(hijau ? 1.6 : 0.1); };
  lampu(false);
  Object.assign(g.userData, { simpang: SIMPANG, henti: 28.6, lampu, lajur: [{ arah: 1, z: (Z1 + 1.7 + TENGAH) / 2, henti: -(XS + 5.3) }, { arah: -1, z: (TENGAH + Z0 - 1.7) / 2, henti: XS + 5.3 }] });
  return g;
}
