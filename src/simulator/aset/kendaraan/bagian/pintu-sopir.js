// Pintu depan kanan (sisi sopir) yang bisa dibuka, dipakai waktu yang kesenggol turun dari kendaraannya (src/lib/maaf3d.js).
// Di sini cuma data dan isi kabinnya. Daun pintunya dipotong dari kulit bodi oleh src/lib/armada3d.js, jadi selalu pas dengan bodinya.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// W = lebar; z0, z1 = tepi depan dan belakang pintu; y0, y1 = tepi bawah dan atasnya; miring = [[y, z] bawah, [y, z] atas] garis pilar depan
// samping = [[x, y], ...] penampang kabin dari bawah ke atas (setengah kanan); kursi = [x, tinggi pinggul waktu duduk, z]; injak = tinggi pijakan, 0 = langsung ke tanah
// kulit = bagian dari lubang itu yang jadi daun pintu (beberapa kumpulan bidang); sisanya, misalnya kulit bodi yang melintang di dalam kabin, dibuang
// Hasil: { bidang, kulit, engsel, kursi, injak, lantai, lebar, isi }
export function pintuSopir({ Rakit, std, sekali, PI }, { W, z0, z1, y0, y1, miring: [[ya, za], [yb, zb]], samping, kursi, kulit = [[[1, 0, 0, -W * 0.27]]], injak = 0, lantai = y0 - 0.05, dasar = (y0 + y1) * 0.54 }) {
  const s = (zb - za) / (yb - ya), depan = (y) => Math.max(z0, za + s * (y - ya)), k = new Rakit(), D = -0.05, zB = z1 + 0.05;
  const kain = sekali('kabinSopir', () => ({ kabin: std('#39435c', 0.9), jok: std('#5d6885', 0.86), dasbor: std('#252c3f', 0.7), setir: std('#12151f', 0.6) }));
  // dinding kabin yang menghadap ke dalam. Sisi kanannya dibiarkan terbuka, tempat pintunya
  const P = [], segi = (...q) => { for (const [a, b, c] of [[0, 2, 1], [0, 3, 2]]) P.push(...q[a], ...q[b], ...q[c]); }, n = samping.length;
  for (let i = 0; i < n - 1; i++) { const [xa, yA] = samping[i], [xb, yB] = samping[i + 1], fa = depan(yA) + D, fb = depan(yB) + D; segi([-xa, yA, fa], [-xa, yA, zB], [-xb, yB, zB], [-xb, yB, fb]); segi([-xa, yA, fa], [-xb, yB, fb], [xb, yB, fb], [xa, yA, fa]); segi([-xa, yA, zB], [xa, yA, zB], [xb, yB, zB], [-xb, yB, zB]); }
  const [x0, yL] = samping[0], [x1, yT] = samping[n - 1]; segi([-x0, yL, depan(yL) + D], [x0, yL, depan(yL) + D], [x0, yL, zB], [-x0, yL, zB]); segi([-x1, yT, depan(yT) + D], [-x1, yT, zB], [x1, yT, zB], [x1, yT, depan(yT) + D]);
  const dinding = new THREE.BufferGeometry(); dinding.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dinding.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); dinding.computeVertexNormals();
  const [kx, ky, kz] = kursi, yD = ky + 0.3, zD = depan(yD); k.tambah('kabin', dinding);
  for (const a of [-1, 1]) k.kotak('jok', 0.46, 0.14, 0.48, a * kx, ky - 0.17, kz - 0.06).kotak('jok', 0.44, 0.6, 0.12, a * kx, ky + 0.16, kz + 0.2, -0.2).kotak('jok', 0.24, 0.15, 0.08, a * kx, ky + 0.54, kz + 0.28, -0.2);
  k.kotak('dasbor', x0 * 1.86, 0.26, 0.24, 0, yD - 0.08, zD + 0.06).tambah('setir', new THREE.TorusGeometry(0.17, 0.016, 5, 16).rotateX(-0.42), kx, yD + 0.06, zD + 0.27).kotak('setir', 0.3, 0.03, 0.02, kx, yD + 0.06, zD + 0.27, -0.42).kotak('setir', 0.05, 0.05, 0.2, kx, yD, zD + 0.18, 0.5);
  const isi = k.jadi(kain).children[0].geometry; kain.trim ??= std('#454f6b', 0.86);
  return { bidang: [[1, 0, 0, W * 0.3], [0, 0, 1, -z0], [0, 0, -1, z1], [0, 1, 0, -y0], [0, -1, 0, y1], [0, -s, 1, s * ya - za]], kulit, engsel: [W * 0.485, z0], kursi, injak, lantai, lebar: W, dasar, z0, z1, y0, y1, miring: [[ya, za], [yb, zb]], isi, trim: kain.trim.color };
}

// Ukuran pintu mobil dari ukuran kabinnya (lihat bodiMobil di bodi.js)
export function pintuMobil(alat, { W, T, pintu: [z0, z1], y0, kursi, kabin: { dasar, kacaD, kacaB, wb, wa } }) {
  const campur = (a, b, t) => a + (b - a) * t, yDi = (Y) => dasar - 0.05 + (T - dasar + 0.02) * Y, pilar = (Y) => { const e = Y ** 0.92; return campur(campur(kacaD[0], kacaD[1], e), campur(kacaB[0], kacaB[1], e), 0.065) + 0.14; }, lebarDi = (Y) => (W / 2) * campur(wb, wa, Y ** 1.25), m = ((wb - wa) * W * 0.5) / (T - dasar), sisi = lebarDi(0);
  return pintuSopir(alat, { W, z0, z1, y0, y1: yDi(0.88), dasar, miring: [[yDi(0.06), pilar(0.06)], [yDi(0.88), pilar(0.88)]], samping: [[W * 0.45, y0 - 0.02], [W * 0.475, dasar - 0.1], [lebarDi(0.05) - 0.015, dasar], [lebarDi(0.87) - 0.03, yDi(0.89)]], kursi,
    kulit: [[[0, -1, 0, dasar + 0.03], [1, 0, 0, 0.03 - sisi]], [[0, 1, 0, -dasar - 0.03], [1, m, 0, 0.09 - sisi - m * dasar]]] });
}

// Rincian panel dalam pintu bawah (sandaran tangan, tuas krom, kantong pintu, speaker, lis pelipit & ketebalan bingkai bawah)
function detailPanelDalam(P, xLuar, xKacaBawah, contoh) {
  const { z0, z1, y0, dasar } = P;
  const xIn = xLuar - 0.042, tBawah = Math.max(0.28, dasar - y0), zm = (z0 + z1) / 2, pj = z1 - z0;
  const r = new THREE.Group();
  const bahan = {
    bingkai: new THREE.MeshStandardMaterial({ color: '#1b202e', roughness: 0.62, metalness: 0.25 }),
    panel: new THREE.MeshStandardMaterial({ color: '#4d5875', roughness: 0.88, metalness: 0 }),
    sandaran: new THREE.MeshStandardMaterial({ color: '#272e40', roughness: 0.72, metalness: 0.05 }),
    krom: new THREE.MeshStandardMaterial({ color: '#d8e0ee', roughness: 0.18, metalness: 0.9 }),
    speaker: new THREE.MeshStandardMaterial({ color: '#141822', roughness: 0.85, metalness: 0.1 }),
  };
  const tambah = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); r.add(m);
  };
  const tebalX = Math.max(0.036, xLuar - xIn + 0.004), xMid = (xLuar + xIn) * 0.5;
  // bingkai ketebalan pintu bawah & pelipit karet di pangkal kaca jendela
  tambah(new THREE.BoxGeometry(tebalX, tBawah, 0.026), bahan.bingkai, xMid, y0 + tBawah * 0.5, z0 + 0.015);
  tambah(new THREE.BoxGeometry(tebalX, tBawah, 0.026), bahan.bingkai, xMid, y0 + tBawah * 0.5, z1 - 0.015);
  tambah(new THREE.BoxGeometry(tebalX, 0.026, pj - 0.02), bahan.bingkai, xMid, y0 + 0.015, zm);
  const xPelipit = Math.min(xMid, xKacaBawah) - 0.01;
  tambah(new THREE.BoxGeometry(Math.max(0.036, xLuar - xKacaBawah + 0.032), 0.034, Math.max(0.25, pj - 0.08)), bahan.bingkai, xPelipit, dasar - 0.018, zm);

  // panel kain/kulit tengah pintu, sandaran tangan, tuas buka pintu krom, kantong peta & speaker
  tambah(new THREE.BoxGeometry(0.018, tBawah * 0.42, pj * 0.78), bahan.panel, xIn - 0.008, y0 + tBawah * 0.62, zm);
  tambah(new THREE.BoxGeometry(0.048, 0.052, pj * 0.46), bahan.sandaran, xIn - 0.024, y0 + tBawah * 0.46, zm - pj * 0.04);
  tambah(new THREE.BoxGeometry(0.016, 0.012, pj * 0.42), bahan.krom, xIn - 0.046, y0 + tBawah * 0.485, zm - pj * 0.04);
  tambah(new THREE.BoxGeometry(0.022, 0.052, 0.13), bahan.bingkai, xIn - 0.012, y0 + tBawah * 0.76, z1 - 0.17);
  tambah(new THREE.BoxGeometry(0.016, 0.022, 0.085), bahan.krom, xIn - 0.022, y0 + tBawah * 0.76, z1 - 0.175);
  tambah(new THREE.BoxGeometry(0.034, tBawah * 0.24, pj * 0.42), bahan.sandaran, xIn - 0.016, y0 + tBawah * 0.17, zm + pj * 0.12);
  tambah(new THREE.CylinderGeometry(0.072, 0.072, 0.016, 12).rotateZ(Math.PI / 2), bahan.speaker, xIn - 0.01, y0 + tBawah * 0.21, z0 + 0.19);
  tambah(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10).rotateZ(Math.PI / 2), bahan.bingkai, xIn - 0.011, y0 + tBawah * 0.21, z0 + 0.19);

  r.updateMatrixWorld(true);
  const bagian = [];
  for (const m of r.children) {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    const n = g.attributes.position.count, h = new THREE.BufferGeometry(), c = m.material.color;
    for (const [nama, a] of Object.entries(contoh.attributes)) {
      const w = a.itemSize, b = new Float32Array(n * w);
      if (nama === 'position' || nama === 'normal') b.set(g.attributes[nama].array);
      else if (nama === 'color') for (let i = 0; i < n; i++) { b[i * 3] = c.r; b[i * 3 + 1] = c.g; b[i * 3 + 2] = c.b; }
      else if (nama === 'aKL') for (let i = 0; i < n; i++) { b[i * 2] = m.material.roughness; b[i * 2 + 1] = m.material.metalness; }
      h.setAttribute(nama, new THREE.BufferAttribute(b, w));
    }
    bagian.push(h); g.dispose();
  }
  return bagian;
}

// Tutup tepi keliling kaca & bingkai atas agar daun pintu dan kacanya menyatu kedap tanpa rangka terpisah
function tutupTepiAtas(segmenAtas, contoh) {
  const sisiMap = new Map();
  const kunci = (x, y, z) => `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
  for (const { p0, p1, p2, off } of segmenAtas) {
    for (const [a, b] of [[p0, p1], [p1, p2], [p2, p0]]) {
      const ka = kunci(...a), kb = kunci(...b), edgeK = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      if (sisiMap.has(edgeK)) sisiMap.delete(edgeK);
      else sisiMap.set(edgeK, { a, b, off });
    }
  }
  if (!sisiMap.size) return null;
  const P = [], N = [];
  const tambahSegi = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    P.push(...a, ...b, ...c);
    N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  };
  for (const { a, b, off } of sisiMap.values()) {
    const ai = [a[0] - off, a[1], a[2]], bi = [b[0] - off, b[1], b[2]];
    tambahSegi(a, bi, b);
    tambahSegi(a, ai, bi);
  }
  const h = new THREE.BufferGeometry(), n = P.length / 3, c = new THREE.Color('#1b202e');
  for (const [nama, a] of Object.entries(contoh.attributes)) {
    const w = a.itemSize, buf = new Float32Array(n * w);
    if (nama === 'position') buf.set(P);
    else if (nama === 'normal') buf.set(N);
    else if (nama === 'color') for (let i = 0; i < n; i++) { buf[i * 3] = c.r; buf[i * 3 + 1] = c.g; buf[i * 3 + 2] = c.b; }
    else if (nama === 'aKL') for (let i = 0; i < n; i++) { buf[i * 2] = 0.58; buf[i * 2 + 1] = 0.25; }
    h.setAttribute(nama, new THREE.BufferAttribute(buf, w));
  }
  return h;
}

// Sisi dalam daun pintunya: kaca tetap kaca gelap mengilap menyatu dengan bingkai atas, bodi bawah jadi pelapis trim interior + detail gagang/sandaran
export function lapisDalam(daun, contoh, warna, tebal = 0.042, P = null) {
  const dasar = P?.dasar ?? 1.0, batasSpion = (P?.lebar ?? 2.2) * 0.505, kacaC = new THREE.Color('#121a2d'), bingkaiC = new THREE.Color('#1b202e');
  let xLuar = -1e9, xKacaBawah = -1e9;
  const segmenAtas = [];
  const potongan = daun.map((g) => {
    const p = g.attributes.position.array, n = p.length / 3, h = new THREE.BufferGeometry(), balik = (i) => (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i);
    const aklAsal = g.attributes.aKL?.array, colAsal = g.attributes.color?.array;
    const jenisTri = new Uint8Array(n / 3); // 0 = bodi bawah (trim), 1 = kaca jendela, 2 = bingkai atas, 3 = spion (abaikan ketebalan besar)
    for (let t = 0; t < n / 3; t++) {
      const i0 = t * 3, ym = (p[i0 * 3 + 1] + p[(i0 + 1) * 3 + 1] + p[(i0 + 2) * 3 + 1]) / 3;
      const xm = (p[i0 * 3] + p[(i0 + 1) * 3] + p[(i0 + 2) * 3]) / 3;
      if (xm > batasSpion) { jenisTri[t] = 3; continue; }
      const r = aklAsal ? aklAsal[i0 * 2] : 0.3, met = aklAsal ? aklAsal[i0 * 2 + 1] : 0.3;
      const adalahKaca = !!aklAsal && r < 0.16 && met > 0.45 && ym >= dasar - 0.06;
      if (adalahKaca) {
        jenisTri[t] = 1;
        if (ym < dasar + 0.12) xKacaBawah = Math.max(xKacaBawah, xm);
        segmenAtas.push({
          p0: [p[i0 * 3], p[i0 * 3 + 1], p[i0 * 3 + 2]],
          p1: [p[(i0 + 1) * 3], p[(i0 + 1) * 3 + 1], p[(i0 + 1) * 3 + 2]],
          p2: [p[(i0 + 2) * 3], p[(i0 + 2) * 3 + 1], p[(i0 + 2) * 3 + 2]],
          off: 0.018,
        });
      } else if (ym >= dasar - 0.02) {
        jenisTri[t] = 2;
        segmenAtas.push({
          p0: [p[i0 * 3], p[i0 * 3 + 1], p[i0 * 3 + 2]],
          p1: [p[(i0 + 1) * 3], p[(i0 + 1) * 3 + 1], p[(i0 + 1) * 3 + 2]],
          p2: [p[(i0 + 2) * 3], p[(i0 + 2) * 3 + 1], p[(i0 + 2) * 3 + 2]],
          off: 0.024,
        });
      } else {
        jenisTri[t] = 0;
        xLuar = Math.max(xLuar, xm);
      }
    }
    for (const [nama, a] of Object.entries(contoh.attributes)) {
      const w = a.itemSize, asal = g.attributes[nama]?.array, b = new Float32Array(n * w);
      for (let i = 0; i < n; i++) {
        const j = jenisTri[(i / 3) | 0], off = j === 3 ? 0.005 : j === 1 ? 0.018 : j === 2 ? 0.024 : tebal;
        const idx = balik(i);
        for (let c = 0; c < w; c++) {
          if (nama === 'position') b[i * w + c] = asal[idx * 3 + c] - (c ? 0 : off);
          else if (nama === 'normal') b[i * w + c] = -asal[idx * 3 + c];
          else if (nama === 'color') {
            if (j === 1) b[i * w + c] = colAsal ? colAsal[idx * 3 + c] : [kacaC.r, kacaC.g, kacaC.b][c];
            else if (j === 2 || j === 3) b[i * w + c] = [bingkaiC.r, bingkaiC.g, bingkaiC.b][c];
            else b[i * w + c] = [warna.r, warna.g, warna.b][c];
          } else if (nama === 'aKL') {
            if (j === 1) b[i * w + c] = aklAsal ? aklAsal[idx * 2 + c] : (c ? 0.72 : 0.07);
            else if (j === 2 || j === 3) b[i * w + c] = c ? 0.25 : 0.58;
            else b[i * w + c] = c ? 0 : 0.86;
          } else b[i * w + c] = 0;
        }
      }
      h.setAttribute(nama, new THREE.BufferAttribute(b, w));
    }
    return h;
  });
  const tepiAtas = tutupTepiAtas(segmenAtas, contoh);
  if (tepiAtas) potongan.push(tepiAtas);
  if (P && xLuar > -1e8) {
    if (xKacaBawah < -1e8) xKacaBawah = xLuar - 0.06;
    potongan.push(...detailPanelDalam(P, xLuar, xKacaBawah, contoh));
  }
  return potongan.length > 1 ? mergeGeometries(potongan) : potongan[0];
}
