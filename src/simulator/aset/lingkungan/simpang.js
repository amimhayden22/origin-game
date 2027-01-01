// ASET (V4): persimpangan di tengah perjalanan (perempatan atau pertigaan belok kanan/kiri) lengkap dengan lampu lalu lintas, marka, papan arah, dan jalan melintang.
// Panjang sepanjang jalan utama = POTONG (60 m), dari z = -30 sampai z = +30, sehingga bisa menggantikan tepat satu potongan jalan.
// Wajib di userData:
//   jenis      'perempatan' | 'pertigaan-kanan' | 'pertigaan-kiri'
//   henti      jarak tengah K 1 ke pusat simpang saat menunggu di garis henti (meter)
//   lampu      fungsi('merah' | 'kuning' | 'hijau') mengganti warna lampu lalu lintas jalan utama dan jalan melintang
//   titikWarga daftar titik [x, z, arahHadap] tempat warga berdiri di sudut simpang
import * as THREE from 'three';
import buatKerb from './kerb.js';
import lampuJalan from './lampu-jalan.js';
import pohonTrembesi from './pohon-trembesi.js';

const UJUNG = 96, SUDUT = 4.2;

export default function simpangJalan(alat, {
  jenis = 'perempatan',
  kota = null,
  pohon = pohonTrembesi(alat),
  lampu: lampuAset = null,
  namaJalan = 'JL. SUDIRMAN',
  arahKiri = 'Pasar Baru',
  arahKanan = 'Terminal',
  arahLurus = 'Balai Warga',
} = {}) {
  const { PI, UKURAN: { BAHU, POTONG }, Rakit, B, std, bidang, mergeGeometries, permukaan, tekstur, tulisan, pijarTex, mutu } = alat;
  const g = new THREE.Group();
  const M = POTONG / 2; // 30 m
  const cabangKiri = jenis === 'perempatan' || jenis === 'pertigaan-kiri';
  const cabangKanan = jenis === 'perempatan' || jenis === 'pertigaan-kanan';
  const XS = BAHU + SUDUT;
  const halus = mutu === 'tinggi' ? 8 : 4;

  const pasang = (geo, bahan) => {
    const valid = geo.filter(Boolean);
    if (!valid.length) return null;
    const m = new THREE.Mesh(mergeGeometries(valid.map((q) => (q.index ? q.toNonIndexed() : q))), bahan);
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const datar = (x0, x1, z0, z1, y, petaUv) => {
    const q = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const p = q.attributes.position;
    for (let i = 0; i < p.count; i++) q.attributes.uv.setXY(i, ...petaUv(p.getX(i), p.getZ(i)));
    return q;
  };

  // ===== aspal jalan utama & jalan cabang =====
  const aspal = [];
  const lembar = (x0, x1, z0, z1, nx, nz) => {
    for (let j = 0; j < nz; j++) {
      const za = z0 + ((z1 - z0) * j) / nz, zb = z0 + ((z1 - z0) * (j + 1)) / nz, balik = j % 2;
      for (let i = 0; i < nx; i++) {
        const xa = x0 + ((x1 - x0) * i) / nx, xb = x0 + ((x1 - x0) * (i + 1)) / nx;
        aspal.push(datar(xa, xb, za, zb, 0.025, (x, z) => {
          const t = (z - za) / (zb - za);
          return [0.395 + 0.21 * (balik ? 1 - t : t), x / 20 + j * 0.37];
        }));
      }
    }
  };
  // jalan utama -30..30 (lebarnya ditambah sampai XS di persimpangan supaya menutup sudut melingkar)
  lembar(-BAHU, BAHU, -M, -XS, 1, 2);
  lembar(-BAHU, BAHU, XS, M, 1, 2);
  const xMinInt = cabangKiri ? -UJUNG : -BAHU;
  const xMaxInt = cabangKanan ? UJUNG : BAHU;
  lembar(xMinInt, xMaxInt, -XS, XS, 4, 2);

  const bahanAspal = permukaan('#ffffff', { map: tekstur('aspal', true, 1, 1, halus), kuat: 1.6, kasar: [0.98, 0.72] });
  bahanAspal.envMapIntensity = 0.55;
  bahanAspal.color.setRGB(0.81, 0.79, 0.78);
  bahanAspal.userData.ringan?.color.setRGB(0.81, 0.79, 0.78);
  pasang(aspal, bahanAspal);

  // ===== marka jalan: garis tepi, lajur, zebra cross, garis henti, panah belok =====
  const marka = [];
  const cat = (x0, x1, z0, z1) => marka.push(datar(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), 0.038, () => [0, 0]));
  // garis tepi & lajur utama sebelum dan sesudah persimpangan
  for (const [z0, z1] of [[-M, -13.6], [13.6, M]]) {
    for (const a of [-1, 1]) cat(a * 5.45 - 0.06, a * 5.45 + 0.06, z0, z1);
    for (const lx of [-1.82, 1.82]) for (let z = z0 + 1; z < z1 - 1; z += 6) cat(lx - 0.055, lx + 0.055, z, Math.min(z1, z + 3));
  }
  // zebra cross & garis henti jalan utama
  for (let x = -6.1; x <= 6.11; x += 1.05) {
    cat(x - 0.27, x + 0.27, 10.2, 12.8);
    cat(x - 0.27, x + 0.27, -12.8, -10.2);
  }
  cat(-5.45, 5.45, 13.5, 13.95);

  // panah di tiap lajur jalan utama
  const panah = (x, zPos, titik) => {
    const s = new THREE.Shape(titik.map(([p, q]) => new THREE.Vector2(p, q)));
    marka.push(new THREE.ShapeGeometry(s).rotateX(-PI / 2).translate(x, 0.038, zPos));
  };
  const lurus = [[-0.09, 0], [0.09, 0], [0.09, 2.2], [0.36, 2.2], [0, 3.5], [-0.36, 2.2], [-0.09, 2.2]];
  const belok = (a) => [[-0.09, 0], [0.09, 0], [0.09, 1.9], [0.42, 1.9], [0.42, 1.55], [1.05, 2.05], [0.42, 2.55], [0.42, 2.2], [-0.09, 2.2]].map(([p, q]) => [p * a, q]);
  panah(0, 21.5, lurus);
  panah(-3.63, 21.5, cabangKiri ? belok(-1) : lurus);
  panah(3.63, 21.5, cabangKanan ? belok(1).reverse() : lurus);

  // marka jalan cabang melintang
  for (const a of [-1, 1]) {
    if ((a < 0 && !cabangKiri) || (a > 0 && !cabangKanan)) continue;
    for (let z = -BAHU + 1.0; z < BAHU - 0.5; z += 1.05) cat(a * (XS - 1.2), a * (XS + 1.5), z - 0.27, z + 0.27);
    const [zA, zB] = a > 0 ? [-BAHU + 1.5, -0.25] : [0.25, BAHU - 1.5];
    cat(a * (XS + 2.2), a * (XS + 2.6), zA, zB);
    for (const z of [-BAHU + 1.6, BAHU - 1.6]) cat(a * (XS + 2.2), a * UJUNG, z - 0.065, z + 0.065);
    for (let x = XS + 4; x < UJUNG; x += 8) cat(a * x, a * (x + 4), -0.06, 0.06);
  }
  pasang(marka, std('#b6b4aa', 0.82, 0, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }));

  // ===== kerb =====
  const kerbG = [], PROFIL = [[-0.02, -0.075, 0], [-0.02, 0.11, 0.26], [0.04, 0.175, 0.45], [0.18, 0.175, 0.72], [0.18, -0.075, 1]];
  const tarik = (garis) => {
    const P = [], U = []; let jarak = 0;
    const titik = garis.map(([x, z, nx, nz], i) => {
      if (i) jarak += Math.hypot(x - garis[i - 1][0], z - garis[i - 1][1]);
      return { v: jarak / 2, sisi: PROFIL.map(([d, y]) => [x + nx * d, y > 0 ? y : y, z + nz * d]) };
    });
    for (let i = 1; i < titik.length; i++) for (let k = 1; k < PROFIL.length; k++) for (const [n, m] of [[i - 1, k - 1], [i, k - 1], [i, k], [i - 1, k - 1], [i, k], [i - 1, k]]) {
      P.push(...titik[n].sisi[m]); U.push(PROFIL[m][2], titik[n].v);
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.computeVertexNormals();
    return q;
  };
  const RUAS = 8;
  const busurPojok = (a, sz) => Array.from({ length: RUAS + 1 }, (_, i) => {
    const s = (i / RUAS) * (PI / 2), nx = Math.sin(s), nz = Math.cos(s);
    return [a * (XS - SUDUT * nx), sz * (XS - SUDUT * nz), a * nx, sz * nz];
  });
  const balik = (daftar) => [...daftar].reverse();
  for (const a of [-1, 1]) {
    const punyaCabang = a < 0 ? cabangKiri : cabangKanan;
    if (!punyaCabang) {
      const garis = [[a * BAHU, -M, a, 0], [a * BAHU, M, a, 0]];
      kerbG.push(tarik(a > 0 ? balik(garis) : garis));
    } else {
      const depan = [[a * BAHU, -M, a, 0], ...busurPojok(a, -1), [a * UJUNG, -BAHU, 0, -1]];
      const belakang = [[a * UJUNG, BAHU, 0, 1], ...balik(busurPojok(a, 1)), [a * BAHU, M, a, 0]];
      kerbG.push(tarik(a > 0 ? balik(depan) : depan), tarik(a > 0 ? balik(belakang) : belakang));
    }
  }
  const kerbM = pasang(kerbG, buatKerb(alat).bahan);
  if (kerbM) kerbM.name = 'kerb';

  // ===== trotoar & rumput =====
  const trotoar = [], uvT = (x, z) => [x / 3.4, z / 3.4];
  const hijau = [], uvH = (x, z) => [x / 4, z / 4];
  const T_LEBAR = 3.4, H_LEBAR = 4.9;
  for (const a of [-1, 1]) {
    const punyaCabang = a < 0 ? cabangKiri : cabangKanan;
    const urut = (p, q) => (p < q ? [p, q] : [q, p]);
    if (!punyaCabang) {
      trotoar.push(datar(...urut(a * BAHU, a * (BAHU + T_LEBAR)), -M, M, 0.16, uvT));
      hijau.push(datar(...urut(a * (BAHU + T_LEBAR), a * (BAHU + T_LEBAR + H_LEBAR)), -M, M, 0.13, uvH));
    } else {
      for (const sz of [-1, 1]) {
        const tepi = busurPojok(a, sz).map(([x, z, nx, nz]) => [x + nx * 0.17, z + nz * 0.17]);
        const ujungZ = sz * M, cabangZ = sz * (BAHU + 0.17), cabangLuarZ = sz * (BAHU + T_LEBAR);
        const pts = [
          [a * (BAHU + T_LEBAR), ujungZ],
          [a * (BAHU + 0.17), ujungZ],
          ...(sz < 0 ? tepi : balik(tepi)),
          [a * UJUNG, cabangZ],
          [a * UJUNG, cabangLuarZ],
          [a * (BAHU + T_LEBAR), cabangLuarZ],
        ];
        const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
        const q = new THREE.ShapeGeometry(shape).rotateX(-PI / 2).translate(0, 0.16, 0);
        const p = q.attributes.position;
        for (let i = 0; i < p.count; i++) q.attributes.uv.setXY(i, ...uvT(p.getX(i), p.getZ(i)));
        trotoar.push(q);
        // jalur hijau di belakang trotoar pada keempat kuadran sudut
        const [zA, zB] = urut(sz * (BAHU + T_LEBAR), sz * M);
        hijau.push(datar(...urut(a * (BAHU + T_LEBAR), a * (BAHU + T_LEBAR + H_LEBAR)), zA, zB, 0.13, uvH));
        hijau.push(datar(...urut(a * (BAHU + T_LEBAR + H_LEBAR), a * UJUNG), ...urut(sz * (BAHU + T_LEBAR), sz * (BAHU + T_LEBAR + H_LEBAR)), 0.13, uvH));
      }
    }
  }
  pasang(trotoar, permukaan('#c4c5cc', { map: tekstur('trotoar', true, 1, 1, halus), kuat: 2.6, kasar: [0.98, 0.62] }));
  pasang(hijau, permukaan('#8f9673', { map: tekstur('rumput', true, 1, 1, halus), kuat: 2.4, kasar: [1, 0.88] }));

  // ===== lampu lalu lintas, tiang kantilever, papan arah, nama jalan =====
  const k = new Rakit();
  const lensaMerah = [], lensaKuning = [], lensaHijau = [];
  const lensaMelintangM = [], lensaMelintangH = [];
  const warnaL = (geo, w) => {
    const c = new THREE.Color(w), n = geo.attributes.position.count, q = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(q, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(q, 3));
    return geo;
  };
  function kotakLampu(x, y, z, ry, utama) {
    const co = Math.cos(ry), si = Math.sin(ry), di = (dx, dz) => [x + dx * co + dz * si, z - dx * si + dz * co];
    const [bx, bz] = di(0, 0.16);
    k.siku('kotakL', 0.44, 1.24, 0.28, bx, y, bz, 0, ry).siku('kotakL', 0.66, 1.44, 0.03, ...((q) => [q[0], y, q[1]])(di(0, 0.03)), 0, ry);
    [['#ff3a2c', 0.36, 0], ['#ffb020', 0, 1], ['#35e07a', -0.36, 2]].forEach(([w, dy, idx]) => {
      const [cx, cz] = di(0, 0.31), [tx, tz] = di(0, 0.39);
      k.tambah('kotakL', new THREE.CylinderGeometry(0.16, 0.16, 0.18, 10, 1, true, -PI / 2, PI).rotateX(PI / 2), tx, y + dy, tz, 0, ry)
        .tambah('gelap', new THREE.CircleGeometry(0.13, 12), cx, y + dy, cz, 0, ry);
      const [lx, lz] = di(0, 0.32), geo = warnaL(new THREE.CircleGeometry(0.125, 12).rotateY(ry).translate(lx, y + dy, lz), w);
      if (utama) (idx === 0 ? lensaMerah : idx === 1 ? lensaKuning : lensaHijau).push(geo);
      else if (idx !== 1) (idx === 0 ? lensaMelintangM : lensaMelintangH).push(geo);
    });
  }
  function tiangLampu(x, z, ry, utama) {
    k.tambah('tiang', new THREE.CylinderGeometry(0.065, 0.09, 3.8, 8), x, 2.0, z).siku('beton', 0.42, 0.32, 0.42, x, 0.25, z);
    kotakLampu(x, 3.45, z, ry, utama);
  }
  // Tiang kantilever tinggi di sudut kanan garis henti (menjorok ke atas jalan agar jelas terlihat kamera)
  k.tambah('tiang', new THREE.CylinderGeometry(0.09, 0.12, 5.6, 8), 8.6, 2.9, 13.0)
    .siku('beton', 0.52, 0.38, 0.52, 8.6, 0.28, 13.0)
    .siku('tiang', 5.2, 0.14, 0.14, 6.0, 5.55, 13.0);
  kotakLampu(4.1, 5.05, 13.0, 0, true);
  // Tiang sudut dekat kiri & dua tiang di seberang persimpangan
  tiangLampu(-8.4, 13.0, 0, true);
  tiangLampu(-8.6, -11.8, 0, true);
  tiangLampu(8.6, -11.8, 0, true);
  // Tiang untuk jalan melintang
  if (cabangKiri) tiangLampu(-XS - 1.2, -BAHU - 1.1, -PI / 2, false);
  if (cabangKanan) tiangLampu(XS + 1.2, BAHU + 1.1, PI / 2, false);

  const nyalaL = (daftar, def) => {
    if (!daftar.length) return new THREE.Color();
    const m = new THREE.Mesh(mergeGeometries(daftar), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    g.add(m);
    m.material.color.setScalar(def);
    return m.material.color;
  };
  const cMerah = nyalaL(lensaMerah, 1.8), cKuning = nyalaL(lensaKuning, 0.1), cHijau = nyalaL(lensaHijau, 0.1);
  const cMelM = nyalaL(lensaMelintangM, 0.1), cMelH = nyalaL(lensaMelintangH, 1.6);

  // Papan petunjuk arah hijau & papan nama jalan
  const papanArah = new THREE.MeshBasicMaterial({
    toneMapped: false, color: '#cfcfcf',
    map: bidang(512, 384, (x, w, h) => {
      x.fillStyle = '#0f6a4a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2f6f1'; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24);
      x.fillStyle = '#f7fbf6'; x.textBaseline = 'middle'; x.font = '700 50px "League Spartan", sans-serif';
      const tanda = (cx, cy, putar) => {
        x.save(); x.translate(cx, cy); x.rotate(putar); x.beginPath();
        for (const [p, q] of [[0, -30], [26, 0], [10, 0], [10, 30], [-10, 30], [-10, 0], [-26, 0]]) x.lineTo(p, q);
        x.fill(); x.restore();
      };
      let yBaris = 88;
      if (cabangKiri) { tanda(66, yBaris, -PI / 2); x.textAlign = 'left'; x.fillText(arahKiri, 116, yBaris + 4); yBaris += 104; }
      tanda(66, yBaris, 0); x.textAlign = 'left'; x.fillText(arahLurus, 116, yBaris + 4); yBaris += 104;
      if (cabangKanan) { x.textAlign = 'right'; x.fillText(arahKanan, w - 116, yBaris + 4); tanda(w - 66, yBaris, PI / 2); }
    }),
  });
  for (const x of [9.6, 11.4]) k.tambah('tiang', new THREE.CylinderGeometry(0.05, 0.06, 4.1, 7), x, 2.1, 16.5);
  k.siku('tiang', 3.1, 2.35, 0.05, 10.5, 3.3, 16.53);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.25), papanArah); m.position.set(10.5, 3.3, 16.57); g.add(m); }

  k.tambah('tiang', new THREE.CylinderGeometry(0.045, 0.055, 3.0, 7), -9.4, 1.55, 15.8).siku('tiang', 2.24, 0.46, 0.04, -9.4, 2.85, 15.83);
  {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 0.38), tulisan(namaJalan, 512, 92, '#1d4f91', '#ffffff', '700 48px "League Spartan", sans-serif', '#ffffff'));
    m.position.set(-9.4, 2.85, 15.86);
    g.add(m);
  }
  g.add(...k.jadi({ ...B, tiang: std('#4f5a70', 0.42, 0.6), beton: std('#9da2ad', 0.9), kotakL: std('#1b1f27', 0.6, 0.2) }).children.slice());

  // ===== lampu jalan & pohon & gedung kota =====
  const o = new THREE.Object3D(), L = lampuAset ?? lampuJalan(alat);
  const letak = [[BAHU + 0.7, -21, 0], [-BAHU - 0.7, -21, PI], [BAHU + 0.7, 21, 0], [-BAHU - 0.7, 21, PI]];
  for (const a of [-1, 1]) {
    if ((a < 0 && !cabangKiri) || (a > 0 && !cabangKanan)) continue;
    for (const x of [24, 52, 80]) letak.push([a * x, -BAHU - 0.75, -PI / 2], [a * x, BAHU + 0.75, PI / 2]);
  }
  for (const [geo, bahan] of [[L.rangka, L.bahanRangka], [L.lampu, L.bahanLampu]]) {
    const m = new THREE.InstancedMesh(geo, bahan, letak.length);
    letak.forEach(([x, z, ry], i) => { o.position.set(x, 0.1, z); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.computeBoundingSphere(); g.add(m);
  }
  const pendar = letak.map(([x, z, ry]) => new THREE.PlaneGeometry(18, 15).rotateX(-PI / 2).translate(x - Math.cos(ry) * 1.6, 0.19, z + Math.sin(ry) * 1.6));
  g.add(new THREE.Mesh(mergeGeometries(pendar), new THREE.MeshBasicMaterial({ map: pijarTex, color: '#ffbd70', transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false })));

  const tanam = [];
  for (const a of [-1, 1]) {
    const punyaCabang = a < 0 ? cabangKiri : cabangKanan;
    for (const z of [-24, -15, 16, 24]) tanam.push([a * (BAHU + 5.3), z, 0.96, (a + z) * 0.7]);
    if (!punyaCabang) tanam.push([a * (BAHU + 5.3), -4, 1.02, a * 1.2], [a * (BAHU + 5.3), 5, 0.94, a * 2.4]);
    else for (const x of [26, 44, 62]) for (const z of [-BAHU - 5.2, BAHU + 5.2]) tanam.push([a * x, z, 0.95, x * 0.3 + z]);
  }
  for (const [geo, bahan] of [[pohon.batang, pohon.bahanBatang], [pohon.daun, pohon.bahanDaun]]) {
    const m = new THREE.InstancedMesh(geo, bahan, tanam.length);
    tanam.forEach(([x, z, u, ry], i) => { o.position.set(x, 0.1, z); o.scale.setScalar(u); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.computeBoundingSphere(); g.add(m);
  }
  o.scale.setScalar(1);

  if (kota) {
    for (const a of [-1, 1]) {
      const punyaCabang = a < 0 ? cabangKiri : cabangKanan;
      if (!punyaCabang) g.add(...kota(POTONG, [a]));
      else {
        for (const zPusat of [-21.5, 21.5]) {
          const q = new THREE.Group(); q.add(...kota(16, [a])); q.position.z = zPusat; g.add(q);
        }
        const qCabang = new THREE.Group(); qCabang.add(...kota(64, [-1, 1])); qCabang.rotation.y = PI / 2; qCabang.position.x = a * 58; g.add(qCabang);
      }
    }
  }

  // ===== titik warga di sudut simpang (diisi mesin game supaya bisa dipakai ulang antar simpang) =====
  const titikWarga = [
    [-8.6, 10.6, 1],
    [-9.2, 12.2, 1],
    [8.6, 10.8, -1],
    [9.3, 12.4, -1],
  ];

  const lampu = (status) => {
    const merah = status === 'merah', kuning = status === 'kuning', hijau = status === 'hijau';
    cMerah.setScalar(merah ? 1.85 : 0.08);
    cKuning.setScalar(kuning ? 1.85 : 0.08);
    cHijau.setScalar(hijau ? 1.85 : 0.08);
    cMelM.setScalar(merah ? 0.08 : 1.75);
    cMelH.setScalar(merah ? 1.75 : 0.08);
  };
  lampu('merah');

  Object.assign(g.userData, {
    jenis,
    cabangKiri,
    cabangKanan,
    henti: 22.8, // jarak tengah K 1 ke pusat simpang agar motor patwal berhenti tepat di garis henti (z = 13.6)
    lampu,
    titikWarga,
  });
  return g;
}
