// Memotong bentuk dengan bidang datar. Dipakai untuk mengambil daun pintu dari kulit bodi, jadi pintunya pas dengan bodinya.
import * as THREE from 'three';

// bidang = [[a, b, c, d], ...]: bagian yang disimpan adalah yang a*x + b*y + c*z + d >= 0 untuk semua bidang. Hasilnya null kalau kosong.
export function potong(geo, bidang) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array, P = [], N = [];
  for (let i = 0; i < p.length; i += 9) {
    let segi = [0, 3, 6].map((k) => [p[i + k], p[i + k + 1], p[i + k + 2], n[i + k], n[i + k + 1], n[i + k + 2]]);
    for (const [a, b, c, d] of bidang) {
      const jarak = (q) => a * q[0] + b * q[1] + c * q[2] + d, hasil = [];
      segi.forEach((q, j) => {
        const r = segi[(j + 1) % segi.length], jq = jarak(q), jr = jarak(r); if (jq >= 0) hasil.push(q);
        if (jq >= 0 !== jr >= 0) { const t = jq / (jq - jr); hasil.push(q.map((v, m) => v + (r[m] - v) * t)); }
      });
      segi = hasil; if (segi.length < 3) break;
    }
    for (let j = 1; j < segi.length - 1; j++) for (const q of [segi[0], segi[j], segi[j + 1]]) { P.push(q[0], q[1], q[2]); N.push(q[3], q[4], q[5]); }
  }
  if (!P.length) return null;
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return h;
}

// Sisi dalamnya: bentuk yang sama digeser ke dalam sejauh `tebal` (ke arah -x) dan dibalik, supaya kelihatan dari dalam mobil
export function sisiDalam(geo, tebal) {
  const g = geo.clone(), p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) for (let c = 0; c < 3; c++) { [p[i + 3 + c], p[i + 6 + c]] = [p[i + 6 + c], p[i + 3 + c]]; [n[i + 3 + c], n[i + 6 + c]] = [n[i + 6 + c], n[i + 3 + c]]; }
  for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g.translate(-tebal, 0, 0);
}

// Seperti potong(), tapi kedua belahannya disimpan: [di dalam semua bidang, sisanya]. Semua data per titik (warna, uv, kasar) ikut terbawa. null kalau kosong.
export function belah(geo, bidang) {
  const g = geo.index ? geo.toNonIndexed() : geo, nama = Object.keys(g.attributes), A = nama.map((n) => g.attributes[n]), lebar = A.reduce((a, q) => a + q.itemSize, 0), iP = nama.indexOf('position'), pos = A[iP].array;
  const mulai = A.slice(0, iP).reduce((a, q) => a + q.itemSize, 0), n = pos.length / 3, hasil = [[], []], titik = (i) => { const t = []; for (const q of A) for (let c = 0; c < q.itemSize; c++) t.push(q.array[i * q.itemSize + c]); return t; };
  const jarak = ([a, b, c, d], q) => a * q[mulai] + b * q[mulai + 1] + c * q[mulai + 2] + d, kipas = (segi, ke) => { for (let j = 1; j < segi.length - 1; j++) ke.push(segi[0], segi[j], segi[j + 1]); };
  const iris = (segi, b) => { // [di dalam, di luar] satu bidang
    const dalam = [], luar = []; segi.forEach((q, j) => {
      const r = segi[(j + 1) % segi.length], jq = jarak(b, q), jr = jarak(b, r); (jq >= 0 ? dalam : luar).push(q);
      if (jq >= 0 !== jr >= 0) { const t = jq / (jq - jr), p = q.map((v, m) => v + (r[m] - v) * t); dalam.push(p); luar.push(p); }
    }); return [dalam, luar];
  };
  for (let i = 0; i < n; i += 3) {
    let segi = [titik(i), titik(i + 1), titik(i + 2)]; if (bidang.some((b) => segi.every((q) => jarak(b, q) < 0))) { hasil[1].push(...segi); continue; }
    for (const b of bidang) { const [dalam, luar] = iris(segi, b); if (luar.length > 2) kipas(luar, hasil[1]); segi = dalam; if (segi.length < 3) break; }
    if (segi.length > 2) kipas(segi, hasil[0]);
  }
  return hasil.map((isi) => {
    if (!isi.length) return null; const h = new THREE.BufferGeometry(); let geser = 0;
    nama.forEach((x, j) => { const w = A[j].itemSize, b = new Float32Array(isi.length * w); isi.forEach((q, m) => { for (let c = 0; c < w; c++) b[m * w + c] = q[geser + c]; }); h.setAttribute(x, new THREE.BufferAttribute(b, w)); geser += w; });
    return h;
  });
}
