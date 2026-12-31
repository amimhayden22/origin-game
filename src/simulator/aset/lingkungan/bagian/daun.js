// Bahan dan bentuk bersama untuk semua tanaman: kulit kayu, dahan, dan tajuk dari lembar-lembar daun.
// Tajuknya bukan bola padat. Puluhan lembar bergambar daun disusun di permukaan gumpalan, dengan arah cahaya mengikuti
// gumpalannya, jadi terlihat rimbun dan lembut walau segitiganya sedikit.
import * as THREE from 'three';

// Angin untuk semua tanaman. Diisi mesin game tiap frame; 0 kalau gerak minim aktif.
export const anginPohon = (alat) => alat.sekali('anginPohon', () => ({ value: 0 }));

// Bahan daun yang bergoyang dan tembus cahaya. kuat = seberapa jauh goyangannya, makin tinggi letak daunnya makin jauh.
export function bahanDaun(alat, warna, lain = {}, kuat = 0.045) {
  const { kusam, uTembus, uHalus, mutu } = alat, uAnginPohon = anginPohon(alat), px = lain.map?.image?.width || 512;
  const ubah = (shader) => {
    shader.uniforms.uWindTime = uAnginPohon; shader.uniforms.uTembus = uTembus; shader.uniforms.uHalus = uHalus;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 instPos = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          instPos = instanceMatrix * instPos;
        #endif
        float ph = uWindTime * 1.65 + instPos.x * 0.45 + instPos.z * 0.25 + position.y * 0.85;
        float amp = max(0.0, position.y - 1.5) * ${kuat.toFixed(4)};
        transformed.x += sin(ph) * amp + sin(uWindTime * 3.1 + position.x * 3.0 + position.z * 2.0) * amp * 0.16;
        transformed.z += cos(ph * 0.82) * amp * 0.65;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTembus; uniform float uHalus;')
      // dari jauh daunnya tetap rimbun, tidak menipis karena gambarnya mengecil
      .replace('#include <alphatest_fragment>', `{ vec2 du = vMapUv * ${px.toFixed(1)}; float lod = max(0.0, 0.5 * log2(max(1e-6, max(dot(dFdx(du), dFdx(du)), dot(dFdy(du), dFdy(du)))))); diffuseColor.a *= 1.0 + lod * 0.28; }\n#include <alphatest_fragment>\n  if (uHalus < 0.5) { if (diffuseColor.a < 0.5) discard; diffuseColor.a = 1.0; } // tanpa penghalus tepi, sisi daun dipotong tegas supaya tidak berbintik putih`)
      // arah cahaya dari gumpalannya, sama untuk sisi depan dan belakang lembar
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uTembus * vec3(1.05, 1.0, 0.45);');
  };
  ubah.kuat = kuat; return kusam(warna, { alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, alphaToCoverage: mutu !== 'rendah', ...lain }, ubah);
}

export const bahanKayu = (alat) => alat.sekali('bahanKayu', () => {
  const { acak, bidang, kusam, timbul } = alat;
  const t = bidang(128, 256, (x, w, h) => {
    x.fillStyle = '#7a6552'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      x.fillStyle = Math.random() < 0.55 ? 'rgba(38,26,19,0.30)' : 'rgba(178,158,134,0.24)';
      x.fillRect(Math.random() * w, Math.random() * h, acak(1, 3.5), acak(10, 48));
    }
    for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(112,124,84,0.20)'; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, acak(5, 16), acak(8, 26), 0, 0, 7); x.fill(); } // lumut
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return kusam('#ffffff', { map: t, normalMap: timbul(t.image, { kuat: 3.5 }) });
});

// Ubah gambar kanvas yang tembus pandang jadi tekstur data. Piksel kosongnya diberi warna daun supaya tepinya tidak bergaris hitam
// saat dilihat dari jauh, dan tidak berbintik di Safari.
export function daunData(w, h, gambar, dasar = [74, 104, 48]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); gambar(x, w, h);
  const d = x.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { const j = ((h - 1 - Math.floor(i / w)) * w + (i % w)) * 4, a = d[j + 3] || 0; for (let k = 0; k < 3; k++) o[i * 4 + k] = a > 24 ? d[j + k] : dasar[k]; o[i * 4 + 3] = a; }
  const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}

// Satu lembar berisi puluhan daun yang tumbuh dari beberapa ranting. Pojok kiri bawahnya padat, dipakai isi tajuk.
export const teksturDaun = (alat) => alat.sekali('teksturDaun', () => {
  const { PI, acak } = alat, U = 512;
  return daunData(U, U, (x) => {
    const helai = (px, py, a, p, terang) => {
      const l = p * acak(0.36, 0.5), hj = 92 + 58 * terang + acak(-12, 12); x.save(); x.translate(px, py); x.rotate(a);
      x.fillStyle = `rgb(${(hj * (0.62 + 0.16 * terang)) | 0},${hj | 0},${(hj * acak(0.32, 0.44)) | 0})`;
      x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(p * 0.25, -l * 0.75, p * 0.7, -l * 0.6, p, 0); x.bezierCurveTo(p * 0.7, l * 0.6, p * 0.25, l * 0.75, 0, 0); x.fill();
      x.strokeStyle = `rgba(214,226,150,${0.16 + 0.2 * terang})`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(p * 0.08, 0); x.lineTo(p * 0.9, 0); x.stroke(); x.restore();
    };
    for (let lapis = 0; lapis < 4; lapis++) for (let r = 0; r < 11; r++) {
      const a = (r / 11) * PI * 2 + acak(-0.3, 0.3) + lapis * 0.4, pj = U * acak(0.27, 0.43) * (1 - lapis * 0.13), bengkok = acak(-0.5, 0.5);
      if (!lapis) { x.strokeStyle = '#5b4a32'; x.lineWidth = 3; x.beginPath(); x.moveTo(U / 2, U / 2); x.lineTo(U / 2 + Math.cos(a) * pj * 0.9, U / 2 + Math.sin(a) * pj * 0.9); x.stroke(); }
      for (let i = 1; i <= 7; i++) { const t = i / 7, b = a + bengkok * t, px = U / 2 + Math.cos(b) * pj * t, py = U / 2 + Math.sin(b) * pj * t; for (const s of [-1, 1]) helai(px, py, b + s * acak(0.5, 1.15), acak(30, 50) * (1 - t * 0.22), Math.min(1, Math.max(0, lapis / 3 + acak(-0.25, 0.25)))); }
    }
    x.fillStyle = 'rgb(58,82,36)'; x.fillRect(0, U - 26, 26, 26);
  });
});

// Batang atau dahan yang melengkung dan meruncing lewat titik-titik [x, y, z]
export function dahan(titik, r0, r1, sisi = 7) {
  const k = new THREE.CatmullRomCurve3(titik.map((t) => new THREE.Vector3(...t))), n = Math.max(2, (titik.length - 1) * 2), g = new THREE.TubeGeometry(k, n, 1, sisi, false), p = g.attributes.position, u = g.attributes.uv, q = new THREE.Vector3(), c = new THREE.Vector3(), pj = k.getLength();
  for (let i = 0; i <= n; i++) { k.getPointAt(i / n, c); const r = r0 + (r1 - r0) * (i / n); for (let j = 0; j <= sisi; j++) { const v = i * (sisi + 1) + j; q.fromBufferAttribute(p, v).sub(c).multiplyScalar(r).add(c); p.setXYZ(v, q.x, q.y, q.z); u.setXY(v, (j / sisi) * 2, (i / n) * pj * 0.5); } }
  return g;
}

// gumpal = daftar [x, y, z, rx, ry, rz]; lembar = jumlah lembar daun per gumpal; ukuran = lebar lembarnya (meter)
export function tajuk({ PI, acak, gabungGeo }, gumpal, { lembar = 22, ukuran = 1.5, isi = 0.62 } = {}) {
  const P = [], N = [], U = [], C = [], I = [], geo = [];
  let bawah = 1e9, puncak = -1e9; for (const [, y, , , ry] of gumpal) { bawah = Math.min(bawah, y - ry); puncak = Math.max(puncak, y + ry); }
  const pusat = new THREE.Vector3(); gumpal.forEach(([x, y, z]) => pusat.add(new THREE.Vector3(x, y, z))); pusat.divideScalar(gumpal.length);
  const n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), h = new THREE.Vector3();
  gumpal.forEach(([cx, cy, cz, rx, ry, rz], g) => {
    for (let i = 0; i < lembar; i++) {
      const y = 1 - ((i + 0.5) / lembar) * 1.72, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + g * 1.3; n.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const dalam = acak(0.72, 1); p.set(cx + n.x * rx * dalam, cy + n.y * ry * dalam, cz + n.z * rz * dalam);
      n.x += acak(-0.55, 0.55); n.y += acak(-0.1, 0.7); n.z += acak(-0.55, 0.55); n.normalize(); // sebagian lembar miring, supaya tepinya tidak rata
      t.set(acak(-1, 1), acak(-1, 1), acak(-1, 1)).cross(n).normalize(); b.crossVectors(n, t); const s = ukuran * acak(0.8, 1.2) * 0.5, v = P.length / 3;
      for (const [ku, kv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        q.copy(p).addScaledVector(t, ku * s).addScaledVector(b, kv * s); P.push(q.x, q.y, q.z); U.push(0.527 + ku * 0.472, 0.527 + kv * 0.472); /* pojok padatnya dilewati */
        h.copy(q).sub(pusat); h.y = h.y * 1.5 + 0.35; h.normalize(); N.push(h.x, h.y, h.z);
        const tg = Math.min(1, Math.max(0, (q.y - bawah) / (puncak - bawah))), c = 0.5 + 0.62 * tg * tg; C.push(c * (0.96 + 0.08 * tg), c, c * 0.92);
      }
      I.push(v, v + 1, v + 2, v, v + 2, v + 3);
    }
    if (isi) { // isi tajuk: bola kasar yang gelap, supaya langit tidak tembus di tengahnya
      const d = new THREE.IcosahedronGeometry(1, 0).scale(rx * isi, ry * isi, rz * isi).translate(cx, cy, cz), m = d.attributes.position.count, w = new Float32Array(m * 3).fill(0.55);
      for (let i = 0; i < m; i++) d.attributes.uv.setXY(i, 0.02, 0.02); d.setAttribute('color', new THREE.BufferAttribute(w, 3)); geo.push(d);
    }
  });
  const g = new THREE.BufferGeometry(); for (const [k, d, u] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, u)); g.setIndex(I);
  return gabungGeo([g, ...geo]);
}
