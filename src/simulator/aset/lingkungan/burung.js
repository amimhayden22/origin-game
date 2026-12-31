// ASET: kawanan burung di langit siang dan senja, satu kali gambar untuk semuanya. Kepak sayapnya dihitung di kartu grafis.
// Mengembalikan { mesh, un }. Mesin game mengisi un.uT (waktu) dan un.uTampak (0..1, hilang saat malam dan hujan).
import * as THREE from 'three';

export default function burung() {
  const N = 16, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(N * 4);
  // dua sayap yang masing-masing patah di tengah, menghadap ke arah terbang (+x)
  g.setAttribute('position', new THREE.Float32BufferAttribute([0.16, 0, 0, -0.14, 0, 0, 0.02, 0, 0.42, -0.14, 0, 0, -0.12, 0, 0.44, 0.02, 0, 0.42, 0.02, 0, 0.42, -0.12, 0, 0.44, -0.2, 0, 0.92, 0.16, 0, 0, 0.02, 0, -0.42, -0.14, 0, 0, -0.14, 0, 0, 0.02, 0, -0.42, -0.12, 0, -0.44, 0.02, 0, -0.42, -0.2, 0, -0.92, -0.12, 0, -0.44], 3));
  for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1, b = Math.ceil(i / 2); a.set([-b * 2.1 + Math.random() * 0.9, s * b * 1.25 + Math.random() * 0.7, Math.random() * 6.28, Math.random() * 1.6], i * 4); } // terbang membentuk huruf V
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); const un = { uT: { value: 0 }, uTampak: { value: 1 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: un,
    vertexShader: `attribute vec4 aS; uniform float uT; void main() { float lintas = mod(uT * 5.5, 260.0) - 130.0, k = sin(uT * 7.0 + aS.z), sy = abs(position.z); vec3 p = position * 1.5; p.y += k * sy * 0.75 + max(0.0, sy - 0.42) * k * 0.5;
      vec3 q = vec3(lintas + aS.x * 1.5, 47.0 + aS.w + sin(uT * 0.7 + aS.z) * 0.6, -175.0 + aS.y * 1.5 + lintas * 0.12); gl_Position = projectionMatrix * viewMatrix * vec4(q + p, 1.0); }`,
    fragmentShader: `uniform float uTampak; void main() { gl_FragColor = vec4(0.10, 0.11, 0.15, 0.85 * uTampak); }` }));
  mesh.frustumCulled = false; return { mesh, un };
}
