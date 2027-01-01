// Bahan dan bentuk bersama untuk semua tanaman (V4). Gambarnya di aset/tekstur: daun_*.webp dan kulit_kayu.webp.
import * as THREE from 'three';

// Angin untuk semua tanaman. Diisi mesin game tiap frame; 0 kalau gerak minim aktif.
export const anginPohon = (alat) => alat.sekali('anginPohon', () => ({ value: 0 }));

// Angka acak yang selalu sama untuk benih yang sama, supaya bentuk pohonnya tidak berubah tiap kali game dibuka
export function acakTetap(benih) {
  let s = benih;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Batang atau dahan melengkung melewati `titik`. jari(t, sudut) = jari-jarinya di t (0 pangkal, 1 ujung).
// Kulit kayunya berdiri mengikuti batang: `keliling` kali memutar, dan `perMeter` kali tiap meter panjangnya.
export function dahan(titik, jari, ruas, sisi, { keliling = 2, perMeter = 0.7 } = {}) {
  const kurva = new THREE.CatmullRomCurve3(titik.map((p) => new THREE.Vector3(...p))), panjang = kurva.getLength();
  const g = new THREE.TubeGeometry(kurva, ruas, 1, sisi, false), { position, normal, uv } = g.attributes, pusat = new THREE.Vector3();
  for (let i = 0; i <= ruas; i++) {
    const t = i / ruas; kurva.getPointAt(t, pusat);
    for (let j = 0; j <= sisi; j++) {
      const k = i * (sisi + 1) + j, r = jari(t, (j / sisi) * Math.PI * 2);
      position.setXYZ(k, pusat.x + normal.getX(k) * r, pusat.y + normal.getY(k) * r, pusat.z + normal.getZ(k) * r);
      uv.setXY(k, (j / sisi) * keliling, t * panjang * perMeter);
    }
  }
  return g;
}

// Tajuk pohon. gumpal = [[x, y, z, lebar, tinggi, dalam, jumlah kartu daun], ...]. Tiap gumpal berisi inti rapat dan kartu daun yang
// menghadap keluar. Cahayanya dihitung dari bentuk tajuk, bukan dari tiap kartu, jadi kelihatan bulat dan lembut.
// kartu = lebar kartu daunnya (meter), inti = kehalusan intinya: 0 = 20 segitiga, 1 = 80 segitiga tiap gumpal.
export function tajuk(gumpal, { benih = 1, kartu = 1.3, inti: halus = 1 } = {}) {
  const acak = acakTetap(benih), titik = [], normal = [], uv = [], warna = [];
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const bawah = Math.min(...gumpal.map((q) => q[1] - q[4])), atas = Math.max(...gumpal.map((q) => q[1] + q[4]));
  const tengah = V(0, bawah + (atas - bawah) * 0.35, 0);
  const taruh = (p, d, u, v, terang, corak) => {
    const n = p.clone().sub(tengah).normalize().multiplyScalar(0.55).addScaledVector(d, 0.75).add(V(0, 0.18, 0)).normalize();
    const naik = Math.min(1, Math.max(0, (p.y - bawah) / (atas - bawah))), c = terang * (0.47 + 0.54 * naik) * (0.92 + 0.22 * d.y); // puncak tajuk sekitar 1,2: lebih dari itu daunnya memutih kena matahari siang
    titik.push(p.x, p.y, p.z); normal.push(n.x, n.y, n.z); uv.push(u, v); warna.push(c * corak[0], c, c * corak[1]);
  };
  gumpal.forEach(([x, y, z, lebar, tinggi, dalam, jumlah], ke) => {
    const pusat = V(x, y, z), jari = V(lebar, tinggi, dalam);
    // inti: tiap sisinya memakai potongan tengah gambar yang penuh daun
    const inti = new THREE.IcosahedronGeometry(1, halus).attributes.position;
    for (let i = 0; i < inti.count; i += 3) {
      const a = acak() * 6.283, cu = 0.42 + acak() * 0.16, cv = 0.42 + acak() * 0.16;
      for (let k = 0; k < 3; k++) {
        const d = V().fromBufferAttribute(inti, i + k), s = a + (k * Math.PI * 2) / 3;
        taruh(pusat.clone().add(d.clone().multiply(jari).multiplyScalar(0.74)), d, cu + Math.cos(s) * 0.17, cv + Math.sin(s) * 0.17, 0.74, [0.96, 0.9]);
      }
    }
    for (let i = 0; i < jumlah; i++) {
      const dy = 1 - (2 * (i + 0.5)) / jumlah, s = i * 2.39996 + ke * 1.7, h = Math.sqrt(1 - dy * dy), d = V(Math.cos(s) * h, dy, Math.sin(s) * h);
      const p = pusat.clone().add(d.clone().multiply(jari).multiplyScalar(0.84 + acak() * 0.12)), arah = d.clone().multiply(V(1 / lebar, 1 / tinggi, 1 / dalam)).normalize().add(V(acak() - 0.5, (acak() - 0.35) * 0.8, acak() - 0.5).multiplyScalar(1.15)).normalize();
      const kanan = V().crossVectors(Math.abs(arah.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), arah).normalize(), naik = V().crossVectors(arah, kanan), putar = (acak() - 0.5) * 1.5;
      const e1 = kanan.clone().multiplyScalar(Math.cos(putar)).addScaledVector(naik, Math.sin(putar)), e2 = V().crossVectors(arah, e1);
      const b = kartu * (0.84 + acak() * 0.32) * 0.5, corak = [0.9 + acak() * 0.26, 0.84 + acak() * 0.2], balik = acak() < 0.5 ? 1 : 0, terang = 0.95 + acak() * 0.16;
      const pojok = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [p.clone().addScaledVector(e1, u * b).addScaledVector(e2, v * b).addScaledVector(arah, -b * 0.42), balik ? (1 - u) / 2 : (1 + u) / 2, (1 + v) / 2]);
      const puncak = p.clone().addScaledVector(arah, b * 0.16);
      for (let k = 0; k < 4; k++) { taruh(puncak, d, 0.5, 0.5, terang, corak); for (const q of [pojok[k], pojok[(k + 1) % 4]]) taruh(q[0], d, q[1], q[2], terang * 0.9, corak); }
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [nama, isi, n] of [['position', titik, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', warna, 3]]) g.setAttribute(nama, new THREE.Float32BufferAttribute(isi, n));
  return g;
}

// Ubah gambar kanvas yang tembus pandang jadi tekstur data. Piksel kosongnya diberi warna daun supaya tepinya tidak bergaris hitam
// saat dilihat dari jauh, dan tidak berbintik di Safari.
export function daunData(w, h, gambar, dasar = [74, 104, 48]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); gambar(x, w, h);
  const d = x.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { const j = ((h - 1 - Math.floor(i / w)) * w + (i % w)) * 4, a = d[j + 3] || 0; for (let k = 0; k < 3; k++) o[i * 4 + k] = a > 24 ? d[j + k] : dasar[k]; o[i * 4 + 3] = a; }
  const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}

// Bahan daun yang bergoyang dan tembus cahaya. gambar = nama di tekstur/daftar.js atau tekstur buatan daunData,
// kuat = seberapa jauh goyangannya, makin tinggi letak daunnya makin jauh.
export function bahanDaun(alat, gambar, warna, kuat = 0.04) {
  const { kusam, tekstur, uTembus, uHalus, mutu } = alat, uAnginPohon = anginPohon(alat);
  let peta = gambar; if (typeof gambar === 'string') { peta = tekstur(gambar, true, 1, 1, 4); peta.wrapS = peta.wrapT = THREE.ClampToEdgeWrapping; }
  const px = peta.image?.width || 512;
  const ubah = (shader) => {
    shader.uniforms.uWindTime = uAnginPohon; shader.uniforms.uTembus = uTembus; shader.uniforms.uHalus = uHalus;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 instPos = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          instPos = instanceMatrix * instPos;
        #endif
        float ph = uWindTime * 1.65 + instPos.x * 0.45 + instPos.z * 0.25 + position.y * 0.85;
        float amp = max(0.0, position.y - 1.5) * ${kuat.toFixed(4)};
        transformed.x += sin(ph) * amp + sin(uWindTime * 3.1 + position.x * 2.3 + position.z * 1.7) * amp * 0.18;
        transformed.z += cos(ph * 0.82) * amp * 0.65;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTembus; uniform float uHalus;')
      // dari jauh daunnya tetap rimbun, tidak menipis karena gambarnya mengecil
      .replace('#include <alphatest_fragment>', `{ vec2 du = vMapUv * ${px.toFixed(1)}; float lod = max(0.0, 0.5 * log2(max(1e-6, max(dot(dFdx(du), dFdx(du)), dot(dFdy(du), dFdy(du)))))); diffuseColor.a *= 1.0 + lod * 0.28; }\n#include <alphatest_fragment>\n  if (uHalus < 0.5) { if (diffuseColor.a < 0.5) discard; diffuseColor.a = 1.0; } // tanpa penghalus tepi, sisi daun dipotong tegas supaya tidak berbintik putih`)
      // arah cahaya mengikuti tajuk, sama untuk sisi depan dan belakang kartu daun
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uTembus * vec3(1.05, 1.0, 0.45);');
  };
  ubah.kuat = `${kuat}_v4`; return kusam(warna, { map: peta, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, alphaToCoverage: mutu !== 'rendah' }, ubah);
}

export const bahanKayu = (alat) => alat.sekali('bahanKayuV4', () => {
  const map = alat.tekstur('kulitKayu', true, 1, 1); return alat.kusam('#cfd0cc', { map, normalMap: alat.timbul(map.image, { kuat: 3.5 }) });
});
