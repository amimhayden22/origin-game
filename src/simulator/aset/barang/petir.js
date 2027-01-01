// ASET (V4): petir energi yang diambil K 1 untuk mengisi sirine. Tinggi sekitar 2,4 m, melayang di atas cincin di aspal.
// Wajib dikembalikan: { g, b, c }. b = petirnya (diputar dan naik-turun oleh mesin game), c = cincin di aspal (membesar dan mengecil).
import * as THREE from 'three';

// Petir bersudut seperti batu permata: tengahnya menonjol, pinggirnya tipis. Warnanya dari kuning terang ke jingga.
function bentukPetir() {
  // tulang = titik yang menonjol di dalam garis luarnya; tiap sisi luar disambung ke titik tulang terdekat
  const luar = [[0.2, 1.0], [-0.52, -0.1], [-0.1, -0.12], [-0.3, -1.0], [0.54, 0.2], [0.1, 0.2], [0.42, 1.0]], tulang = [[0.24, 0.8], [-0.08, 0.06], [0.08, 0.02], [-0.16, -0.68]];
  const dekat = [0, 1, 2, 3, 2, 1, 0], titik = [], warna = [], kuning = [1, 0.78, 0.16], jingga = [1, 0.42, 0.01];
  const depan = (p, z, s, w) => { titik.push(p[0], p[1], z * s); warna.push(...w); };
  const segi = (daftar, s) => { for (const q of s > 0 ? daftar : [...daftar].reverse()) depan(q[0], q[1], s, q[2]); };
  for (const s of [1, -1]) {
    luar.forEach((p, i) => {
      const n = (i + 1) % luar.length, q = luar[n], a = tulang[dekat[i]], b = tulang[dekat[n]], L = [p, 0.055, jingga], R = [q, 0.055, jingga], A = [a, 0.2, kuning], B = [b, 0.2, kuning];
      segi([L, R, A], s); if (a !== b) segi([R, B, A], s);
    });
  }
  luar.forEach((p, i) => { const q = luar[(i + 1) % luar.length], w = [1, 0.3, 0]; for (const [t, z] of [[p, 0.055], [p, -0.055], [q, 0.055], [q, 0.055], [p, -0.055], [q, -0.055]]) depan(t, z, 1, w); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3)); g.computeVertexNormals();
  return g;
}

const bahanBersama = (alat) => alat.sekali('petirV4', () => {
  const { PI, mergeGeometries } = alat;
  // percikan kecil ikut berputar bersama petirnya
  const percik = [[0.55, 0.62, 0.095], [-0.5, 0.45, 0.075], [0.52, -0.42, 0.07], [-0.52, -0.6, 0.09]].map(([x, y, r]) => {
    const g = new THREE.OctahedronGeometry(r, 0).scale(0.6, 1.4, 0.6).translate(x, y, 0); g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [1, 0.86, 0.4]).flat(), 3)); return g;
  });
  // cincin utama, garis tipis di luarnya, dan empat panah ke tengah
  const cincin = [new THREE.RingGeometry(0.95, 1.1, 48), new THREE.RingGeometry(1.17, 1.2, 48), ...[0, 1, 2, 3].map((i) => new THREE.CircleGeometry(0.12, 3).rotateZ(-PI / 2).scale(1, 0.75, 1).translate(0, 0.76, 0).rotateZ((i * PI) / 2))];
  return {
    geoPetir: mergeGeometries([bentukPetir(), ...percik]),
    bahanPetir: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, emissive: '#ffa600', emissiveIntensity: 0.8, roughness: 0.22, metalness: 0.15, flatShading: true }),
    geoCincin: mergeGeometries(cincin).rotateX(-PI / 2),
    bahanCincin: new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }),
  };
});

export default function petir(alat) {
  const { pijar } = alat, { geoPetir, bahanPetir, geoCincin, bahanCincin } = bahanBersama(alat);
  const g = new THREE.Group(), b = new THREE.Mesh(geoPetir, bahanPetir), c = new THREE.Mesh(geoCincin, bahanCincin), p = pijar('#ffc23c', 4.2, 0.5);
  b.position.y = p.position.y = 1.35; c.position.y = 0.06; g.add(b, c, p); return { g, b, c };
}
