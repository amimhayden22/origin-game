import * as THREE from 'three';

// Bentuk mobil yang melengkung halus. Dimulai dari kotak bersudut bulat (X, Y, Z dalam -1..1, 0..1, -1..1),
// lalu tiap titiknya digeser mengikuti profil samping, lebar, dan lengkung roda. Depan = -z.
const PI = Math.PI;
const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const landai = (a, b, x) => { const t = jepit((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const campur = (a, b, t) => a + (b - a) * t;

// Kurva mulus yang tidak melewati titik-titiknya (kubik monoton)
export function kurva(t) {
  const n = t.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((t[i + 1][1] - t[i][1]) / (t[i + 1][0] - t[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x) => {
    if (x <= t[0][0]) return t[0][1]; if (x >= t[n - 1][0]) return t[n - 1][1];
    let i = 0; while (x > t[i + 1][0]) i++;
    const h = t[i + 1][0] - t[i][0], s = (x - t[i][0]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * t[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * t[i + 1][1] + (s3 - s2) * h * m[i + 1];
  };
}
const rapikan = (a, jarak) => { const s = [...new Set(a.map((v) => +v.toFixed(4)))].sort((x, y) => x - y), o = [s[0]]; for (const v of s) if (v - o[o.length - 1] > jarak) o.push(v); if (o[o.length - 1] !== s[s.length - 1]) o[o.length - 1] = s[s.length - 1]; return o; };
const sudutNodes = (h, r, n) => Array.from({ length: n + 1 }, (_, i) => h - r + r * Math.tan((i / n) * (PI / 4))); // jarak rata setelah dibulatkan

// uk = [W, H, L], r = jari-jari sudut [x, y, z], peta(X, Y, Z) -> [x, y, z], bahan(sisi, X, Y, Z) -> nama bahan
export function cangkang({ uk: [W, H, L], r, peta, bahan, xs = [], ys = [], zs = [], sudut = 4, nx = 6, ny = 4, nz = 14 }) {
  const h = [W / 2, H / 2, L / 2], dalam = h.map((v, i) => v - r[i]);
  const titikKotak = (X, Y, Z) => { // -> koordinat ternormal setelah sudutnya dibulatkan
    const P = [X * h[0], (Y * 2 - 1) * h[1], Z * h[2]], I = P.map((p, i) => (i === 1 && p < 0 ? p : jepit(p, -dalam[i], dalam[i]))), d = P.map((p, i) => (p - I[i]) / r[i]), n = Math.hypot(...d);
    const Q = n > 1e-6 ? I.map((q, i) => q + (d[i] / n) * r[i]) : P; return peta(Q[0] / h[0], (Q[1] / h[1] + 1) / 2, Q[2] / h[2]);
  };
  const rata = (n) => Array.from({ length: n + 1 }, (_, i) => (i / n) * 2 - 1);
  const ax = rapikan([...sudutNodes(1, r[0] / h[0], sudut).flatMap((v) => [v, -v]), ...rata(nx).filter((v) => Math.abs(v) < 1 - r[0] / h[0]), ...xs], 0.012);
  const az = rapikan([...sudutNodes(1, r[2] / h[2], sudut).flatMap((v) => [v, -v]), ...rata(nz).filter((v) => Math.abs(v) < 1 - r[2] / h[2]), ...zs], 0.006);
  const ay = rapikan([0, ...sudutNodes(1, r[1] / h[1], sudut).map((v) => (v + 1) / 2), ...rata(ny).map((v) => (v + 1) / 2).filter((v) => v < 1 - r[1] / H), ...ys], 0.012);
  const pos = [], peta2 = new Map(), tri = new Map();
  const id = (X, Y, Z) => { const k = `${X.toFixed(4)},${Y.toFixed(4)},${Z.toFixed(4)}`; let i = peta2.get(k); if (i === undefined) { i = pos.length / 3; pos.push(...titikKotak(X, Y, Z)); peta2.set(k, i); } return i; };
  const sisi = { depan: [ax, ay, (a, b) => [a, b, -1]], belakang: [ax, ay, (a, b) => [a, b, 1]], kanan: [az, ay, (a, b) => [1, b, a]], kiri: [az, ay, (a, b) => [-1, b, a]], atas: [ax, az, (a, b) => [a, 1, b]] };
  const arah = { depan: [0, 0, -1], belakang: [0, 0, 1], kanan: [1, 0, 0], kiri: [-1, 0, 0], atas: [0, 1, 0] };
  const v = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], silang = (a, b, c) => { const p = b.map((q, i) => q - a[i]), q = c.map((s, i) => s - a[i]); return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; };
  for (const s in sisi) {
    const [A, C, f] = sisi[s], balik = { depan: true, belakang: false, kanan: true, kiri: false, atas: true }[s];
    for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < C.length - 1; j++) {
      const q = [f(A[i], C[j]), f(A[i + 1], C[j]), f(A[i + 1], C[j + 1]), f(A[i], C[j + 1])].map((p) => id(...p)); const [a, b, c, d] = q;
      const n = bahan(s, ...f((A[i] + A[i + 1]) / 2, (C[j] + C[j + 1]) / 2)); if (!n) continue; if (!tri.has(n)) tri.set(n, []); const t = tri.get(n);
      for (const [x, y, z] of [[a, b, c], [a, c, d]]) if (x !== y && y !== z && x !== z) t.push(...(balik ? [x, z, y] : [x, y, z]));
    }
  }
  const normal = new Float32Array(pos.length);
  for (const t of tri.values()) for (let i = 0; i < t.length; i += 3) { const n = silang(v(t[i]), v(t[i + 1]), v(t[i + 2])); for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) normal[t[i + k] * 3 + c] += n[c]; }
  for (let i = 0; i < normal.length; i += 3) { const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1; normal[i] /= l; normal[i + 1] /= l; normal[i + 2] /= l; }
  const geo = {};
  for (const [n, t] of tri) { const p = new Float32Array(t.length * 3), q = new Float32Array(t.length * 3), g = new THREE.BufferGeometry(); t.forEach((i, k) => { for (let c = 0; c < 3; c++) { p[k * 3 + c] = pos[i * 3 + c]; q[k * 3 + c] = normal[i * 3 + c]; } }); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(t.length * 2), 2)); geo[n] = g; }

  // Titik di permukaan. a = posisi sepanjang sisi, b = tinggi (atau Z untuk sisi atas)
  const titik = (s, a, b) => titikKotak(...sisi[s][2](a, b));
  const normalDi = (s, a, b) => { const e = 0.01, n = silang(titik(s, a, b), titik(s, a + (a > 0.98 ? -e : e), b), titik(s, a, b + (b > 0.98 ? -e : e))), l = Math.hypot(...n) || 1, m = n.map((q) => q / l), u = arah[s]; return m[0] * u[0] + m[1] * u[1] + m[2] * u[2] < 0 ? m.map((q) => -q) : m; };
  // Tempelan yang mengikuti lekuk bodi: lampu, lis, garis pintu, livery. b0 dan b1 boleh fungsi dari t (0..1).
  function tempel(s, a0, a1, b0, b1, lepas = 0.006, na = 6, nb = 2) {
    const F = (q) => (typeof q === 'function' ? q : () => q), B0 = F(b0), B1 = F(b1), P = [], N = [], U = [], I = [];
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { const t = i / na, a = campur(a0, a1, t), b = campur(B0(t), B1(t), j / nb), p = titik(s, a, b), n = normalDi(s, a, b); P.push(p[0] + n[0] * lepas, p[1] + n[1] * lepas, p[2] + n[2] * lepas); N.push(...n); U.push(t, j / nb); }
    const S = [P.slice(0, 3), P.slice((nb + 1) * 3, (nb + 1) * 3 + 3), P.slice(3, 6)], c = silang(...S), balik = c[0] * N[0] + c[1] * N[1] + c[2] * N[2] < 0;
    const T = (i) => Math.hypot(...[0, 1, 2].map((c) => P[(i * (nb + 1) + nb) * 3 + c] - P[i * (nb + 1) * 3 + c])), tMaks = Math.max(...Array.from({ length: na + 1 }, (_, i) => T(i)));
    for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { if (T(i) < tMaks * 0.12 || T(i + 1) < tMaks * 0.12) continue; const p = i * (nb + 1) + j, q = p + nb + 1; // bagian yang terpotong lengkung roda dilewati
      I.push(...(balik ? [p, q + 1, q, p, p + 1, q + 1] : [p, q, q + 1, p, q + 1, p + 1])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  }
  return { geo, titik, tempel };
}

// Bodi + kabin + roda. o berisi ukuran dan profil; k adalah Rakit dari totot3d.js.
export function mobilHalus(k, o) {
  const { L, W, T, roda: [zd, zb], R = 0.34, atas, bawah = [[-L / 2, 0.3], [-L / 2 + 0.4, 0.23], [L / 2 - 0.4, 0.23], [L / 2, 0.32]], lebarZ = [[-1, 0.93], [-0.6, 0.985], [0, 1], [0.6, 0.99], [1, 0.95]], lebarY = [[0, 0.93], [0.25, 0.985], [0.5, 1], [0.78, 0.985], [1, 0.95]], busur = [0.2, 0.13], condong = [0.12, 0.05], mahkota = 0.04, sudut = [0.17, 0.11, 0.3], rinci = false, kabin, jari = 5, atapKaca = false, pilarB = [0.04] } = o;
  const p = L / 2, fA = kurva(atas), fB = kurva(bawah), fZ = kurva(lebarZ), fY = kurva(lebarY), RA = R + 0.065, H = 0.72;
  const bodi = cangkang({
    uk: [W, H, L], r: sudut, sudut: rinci ? 4 : 2, nx: rinci ? 6 : 4, ny: rinci ? 5 : 3, nz: rinci ? 16 : 6,
    zs: [zd, zb].flatMap((z) => Array.from({ length: (rinci ? 11 : 6) + 1 }, (_, i) => (z + RA * Math.cos((i / (rinci ? 11 : 6)) * PI) * 1.001) / p)),
    peta: (X, Y, Z) => {
      const ax = Math.abs(X), z0 = Z * p, ujung = Z < 0 ? landai(0.45, 1, -Z) : -landai(0.45, 1, Z), i = Z < 0 ? 0 : 1;
      const z = z0 + ujung * (busur[i] * Math.pow(ax, 2.6) + condong[i] * Y * Y), dasar = fB(z0), puncak = fA(z0) + mahkota * (1 - X * X);
      let y = campur(dasar, puncak, Y), x = X * (W / 2) * fZ(Z) * fY(Y);
      if (ax > 0.7) for (const w of [zd, zb]) { const d = z - w; if (Math.abs(d) < RA) { const ya = R + Math.sqrt(RA * RA - d * d); if (y < ya) y = ya; const dekat = 1 - landai(0, 0.09, y - ya); x += Math.sign(X) * 0.018 * dekat; } }
      return [x, y, z];
    },
    bahan: () => 'cat',
  });
  for (const n in bodi.geo) k.tambah(n, bodi.geo[n]);

  // kabin: kaca, pilar, dan atap
  const { dasar = 0.94, kacaD, kacaB, wb = 0.86, wa = 0.66, lengkung = 0.05 } = kabin;
  const ruang = cangkang({
    uk: [W, 0.6, 2.4], r: [0.16, 0.13, 0.26], sudut: rinci ? 3 : 1, nx: rinci ? 5 : 2, ny: rinci ? 4 : 1, nz: rinci ? 9 : 4, xs: [-0.88, 0.88], ys: [0.05, 0.12, 0.86], zs: [-0.86, 0.86, ...pilarB.flatMap((z) => [z - 0.035, z + 0.035])],
    peta: (X, Y, Z) => {
      const e = Math.pow(Y, 0.92), a = campur(kacaD[0], kacaD[1], e), b = campur(kacaB[0], kacaB[1], e), t = (Z + 1) / 2, z = campur(a, b, t) + (Z < 0 ? 1 : -1) * 0.13 * Math.pow(Math.abs(X), 2.4) * landai(0.3, 1, Math.abs(Z));
      const puncak = T - lengkung * Math.pow(Math.abs(Z - 0.05), 2.2) - 0.035 * X * X; return [X * (W / 2) * campur(wb, wa, Math.pow(Y, 1.25)) * (1 - 0.06 * Z * Z), dasar - 0.05 + (puncak - dasar + 0.05) * Y, z];
    },
    bahan: (s, X, Y, Z) => {
      if (s === 'atas') return atapKaca && Math.abs(X) < 0.7 && Math.abs(Z) < 0.7 ? 'kacaAtap' : 'cat';
      if (s === 'depan' || s === 'belakang') return Math.abs(X) < 0.88 && Y < 0.9 ? 'kaca' : 'cat';
      if (Y > 0.86) return 'cat'; if (Y < 0.12 && Y > 0.05) return rinci ? 'krom' : 'gelap'; if (Math.abs(Z) > 0.86) return 'cat';
      return pilarB.some((z) => Math.abs(Z - z) < 0.035) ? 'gelap' : 'kaca';
    },
  });
  for (const n in ruang.geo) k.tambah(n, ruang.geo[n]);

  // ruang roda, kolong, dan roda
  for (const z of [zd, zb]) k.tambah('sarung', new THREE.CylinderGeometry(RA + 0.02, RA + 0.02, W - 0.56, rinci ? 14 : 8, 1, false, 0, PI), 0, R - 0.02, z, 0, 0, PI / 2);
  k.kotak('gelap', W * 0.68, 0.2, L * 0.93, 0, 0.32, 0).kotak('gelap', W * 0.9, 0.14, zb - zd - RA * 2, 0, 0.27, (zb + zd) / 2);
  for (const a of [-1, 1]) for (const z of [zd, zb]) rodaHalus(k, R, 0.23, a * (W / 2 - 0.115), z, jari, rinci);
  return { bodi, ruang, z: (m) => m / p };
}

const cakram = new Map();
export function rodaHalus(k, r, t, x, z, jari = 5, rinci = false) {
  const sisi = x >= 0 ? 1 : -1, seg = rinci ? 24 : 12, kunci = `${r}|${t}|${seg}`;
  if (!cakram.has(kunci)) {
    const V = (a) => a.map(([q, y]) => new THREE.Vector2(q, y));
    const putar = (g) => g.rotateZ(-PI / 2); // sumbu y menjadi +x (arah luar)
    cakram.set(kunci, {
      ban: putar(new THREE.LatheGeometry(V(rinci ? [[r * 0.94, -t / 2], [r, -t * 0.34], [r, t * 0.34], [r * 0.93, t / 2], [r * 0.72, t / 2], [r * 0.7, t * 0.46]] : [[r * 0.95, -t / 2], [r, t * 0.3], [r * 0.93, t / 2], [r * 0.7, t * 0.48]]), seg)),
      bibir: putar(new THREE.LatheGeometry(V([[r * 0.7, t * 0.47], [r * 0.64, t * 0.36]]), seg)),
      ceruk: putar(new THREE.LatheGeometry(V(rinci ? [[r * 0.65, t * 0.37], [r * 0.62, t * 0.06], [0.001, t * 0.04]] : [[r * 0.65, t * 0.3], [0.001, t * 0.12]]), seg)),
      rem: putar(new THREE.CylinderGeometry(r * 0.44, r * 0.44, 0.02, seg).translate(0, t * 0.09, 0)),
      poros: putar(new THREE.CylinderGeometry(r * 0.13, r * 0.16, 0.05, 12).translate(0, t * 0.36, 0)),
    });
  }
  const c = cakram.get(kunci), ry = sisi > 0 ? 0 : PI;
  k.tambah('ban', c.ban, x, r, z, 0, ry, 0).tambah('krom', c.bibir, x, r, z, 0, ry, 0).tambah('sarung', c.ceruk, x, r, z, 0, ry, 0);
  if (rinci) k.tambah('grille', c.rem, x, r, z, 0, ry, 0).tambah('velg', c.poros, x, r, z, 0, ry, 0);
  const pj = r * 0.56; // jari-jari velg, sedikit cekung ke dalam
  for (let i = 0; i < jari; i++) { const a = (i / jari) * PI * 2 + 0.3; for (const g of rinci ? [-0.09, 0.09] : [0]) { const s = a + g; k.kotak('velg', 0.026, pj, rinci ? 0.024 : 0.055, x + sisi * t * 0.35, r + Math.cos(s) * r * 0.38, z + Math.sin(s) * r * 0.38, s, 0, 0); } }
}
