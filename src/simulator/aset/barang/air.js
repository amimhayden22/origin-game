// ASET (V4): semprotan air dari pistol air. Pancurannya menyambung dari moncong sampai ke kepala pejabat: rapat di pangkal, lalu melebar dan pecah jadi tetesan.
// Titik nol di tengah, arah terbangnya +z, panjang aslinya 1,62 m. Mesin game menarik panjangnya lewat scale.z, lalu memanggil:
//   userData.alir(t, jatuh)   t = detik, supaya airnya mengalir; jatuh = seberapa tinggi lengkungannya dalam meter
// Kalau tidak dipanggil, bentuknya tetap utuh dan bisa dilempar seperti barang lain.
import * as THREE from 'three';

const PANJANG = 1.62, RUAS = 30, SISI = 7, TETES = 50;

export default function air(alat) {
  const { PI, sekali } = alat, acak = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  // pusat = [geser x, geser y, letak 0..1 di sepanjang pancuran] tiap tetes; inti pancurannya selalu di tengah
  const { inti, tetes } = sekali('airV4', () => {
    const bentuk = (P, Q, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('pusat', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
    const P = [], Q = [], I = [];
    for (let j = 0; j <= RUAS; j++) {
      const s = j / RUAS, ujung = Math.sin(Math.min(1, (1 - s) / 0.05) * PI * 0.5), r = (0.034 + 0.064 * Math.sin(Math.min(1, s / 0.75) * PI * 0.5) ** 2 * (1 - 0.45 * Math.max(0, (s - 0.75) / 0.25))) * (0.08 + 0.92 * ujung) * (j ? 1 : 0.6);
      for (let i = 0; i < SISI; i++) { const a = (i / SISI) * PI * 2; P.push(Math.cos(a) * r, Math.sin(a) * r, (s - 0.5) * PANJANG); Q.push(0, 0, s); }
      if (j) for (let i = 0; i < SISI; i++) { const k = (i + 1) % SISI, a = (j - 1) * SISI; I.push(a + i, a + k, a + SISI + i, a + k, a + SISI + k, a + SISI + i); }
    }
    const T = [], U = [], K = []; const N = [], dasar = new THREE.IcosahedronGeometry(1, 0).attributes.position;
    for (let n = 0; n < TETES; n++) {
      const s = 0.04 + 0.96 * acak(n, 1) ** 0.75, a = acak(n, 2) * PI * 2, lebar = 0.045 + 0.14 * s * s * (0.3 + 0.7 * acak(n, 3)), r = (0.01 + 0.018 * acak(n, 4) ** 2) * (0.6 + 0.6 * s);
      for (let i = 0; i < dasar.count; i++) { K.push(T.length / 3); N.push(dasar.getX(i), dasar.getY(i), dasar.getZ(i)); T.push(Math.cos(a) * lebar + dasar.getX(i) * r, Math.sin(a) * lebar + dasar.getY(i) * r, (s - 0.5) * PANJANG + dasar.getZ(i) * r * 1.6); U.push(Math.cos(a) * lebar, Math.sin(a) * lebar, s); }
    }
    const butiran = bentuk(T, U, K); butiran.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return { inti: bentuk(P, Q, I), tetes: butiran };
  });

  const seragam = { uAlir: { value: 0 }, uJatuh: { value: 0 }, uTarik: { value: 1 } };
  const cair = (mat, tetesan) => {
    mat.onBeforeCompile = (q) => {
      Object.assign(q.uniforms, seragam);
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pusat; uniform float uAlir, uJatuh, uTarik;').replace('#include <begin_vertex>', `#include <begin_vertex>
        float s = pusat.z;
        ${tetesan
    ? `float maju = fract(s + uAlir * 1.6) - s; s += maju; float asalZ = (pusat.z - 0.5) * ${PANJANG}; transformed.z = asalZ + (transformed.z - asalZ) / uTarik + maju * ${PANJANG}; // ikut mengalir, dan tidak ikut memanjang
        transformed.xy += pusat.xy * ((0.3 + 1.1 * s * s) * (1.0 + 0.25 * sin(uAlir * 9.0 + pusat.x * 60.0)) - 1.0); transformed.y -= 0.1 * s * s * fract(pusat.x * 37.0);`
    : 'float riak = sin(s * 34.0 - uAlir * 42.0 + position.x * 30.0) * 0.5 + sin(s * 71.0 - uAlir * 60.0 + position.y * 40.0) * 0.5; transformed.xy *= 1.0 + riak * (0.12 + 0.34 * s);'}
        transformed.x += sin(s * 7.0 - uAlir * 13.0) * 0.045 * s; transformed.y += sin(s * 5.0 - uAlir * 10.0) * 0.03 * s + uJatuh * 4.0 * s * (1.0 - s);`);
    };
    mat.customProgramCacheKey = () => 'air-v4-' + tetesan; return mat;
  };
  const g = new THREE.Group();
  const batang = new THREE.Mesh(inti, cair(new THREE.MeshPhysicalMaterial({ color: '#7fd0ff', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.78, emissive: '#2b7fc0', emissiveIntensity: 0.35 }), false));
  const butir = new THREE.Mesh(tetes, cair(new THREE.MeshStandardMaterial({ color: '#dff4ff', roughness: 0.08, emissive: '#6fb8e8', emissiveIntensity: 0.4 }), true));
  batang.frustumCulled = butir.frustumCulled = false; g.add(batang, butir); // lengkungannya dihitung di kartu grafis, jadi kotak batasnya tidak bisa dipakai
  g.userData.alir = (t, jatuh = 0) => { seragam.uAlir.value = t % 100; seragam.uJatuh.value = jatuh; seragam.uTarik.value = Math.max(0.05, g.scale.z); };
  return g;
}
