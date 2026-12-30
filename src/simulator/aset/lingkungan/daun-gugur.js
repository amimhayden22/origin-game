// ASET: daun gugur. Sebagian rebah di trotoar dan pinggir aspal, sebagian melayang turun dari pohon.
// Wajib dikembalikan: { daun, bahan, jatuh }. daun = satu lembar kecil rebah di y = 0, disebar mesin game (InstancedMesh, warnanya beragam).
// jatuh = { mesh, un } daun yang melayang, geraknya dihitung di kartu grafis dari un.uT (waktu) dan un.uZ (jarak yang sudah ditempuh).
import * as THREE from 'three';
import { daunData } from './bagian/daun.js';

const N = 46;
export default function daunGugur(alat) {
  const { acak, kusam, uSekitar } = alat;
  // satu helai daun meruncing dengan tulang tengah, digambar putih supaya bisa diwarnai per helai
  const peta = daunData(64, 64, (x) => {
    x.fillStyle = 'rgb(214,206,180)'; x.beginPath(); x.moveTo(4, 32); x.bezierCurveTo(18, 6, 44, 8, 60, 32); x.bezierCurveTo(44, 56, 18, 58, 4, 32); x.fill();
    x.strokeStyle = 'rgb(150,132,100)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(2, 32); x.lineTo(58, 32); for (const t of [18, 30, 42]) { x.moveTo(t, 32); x.lineTo(t + 9, 18); x.moveTo(t, 32); x.lineTo(t + 9, 46); } x.stroke();
  }, [190, 180, 150]);
  const daun = new THREE.PlaneGeometry(0.2, 0.15, 2, 1).rotateX(-Math.PI / 2), p = daun.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.abs(p.getX(i)) * 0.22); // ujungnya sedikit terangkat
  const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(N * 4); g.index = daun.index; g.setAttribute('position', daun.attributes.position); g.setAttribute('uv', daun.attributes.uv); for (let i = 0; i < a.length; i++) a[i] = Math.random();
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); const un = { uT: { value: 0 }, uZ: { value: 0 }, peta: { value: peta }, uSekitar, uTerang: { value: 1 } };
  const jatuh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: un,
    vertexShader: `attribute vec4 aS; uniform float uT, uZ; varying vec2 v; varying vec3 vW;
      void main() { float t = uT * (0.10 + aS.w * 0.07) + aS.x, naik = 1.0 - fract(t); float sisi = aS.y < 0.5 ? -1.0 : 1.0;
        vec3 q = vec3(sisi * (5.2 + fract(aS.y * 7.3) * 7.0) + sin(uT * 0.9 + aS.z * 30.0) * 0.9, naik * 6.4 + 0.1, mod(aS.z * 58.0 + uZ, 58.0) - 48.0);
        float a = uT * (1.6 + aS.w * 2.0) + aS.x * 20.0; vec3 p = position * 1.15; p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz; p.xz = mat2(cos(a * 0.7), sin(a * 0.7), -sin(a * 0.7), cos(a * 0.7)) * p.xz;
        v = uv; vW = mix(vec3(0.78, 0.52, 0.16), vec3(0.48, 0.56, 0.18), step(0.6, aS.w)) * (0.8 + 0.4 * aS.x); gl_Position = projectionMatrix * viewMatrix * vec4(q + p, 1.0); }`,
    fragmentShader: `uniform sampler2D peta; uniform float uTerang; varying vec2 v; varying vec3 vW; void main() { vec4 c = texture2D(peta, v); if (c.a < 0.45) discard; gl_FragColor = vec4(vW * c.rgb * uTerang, 1.0); }` }));
  jatuh.frustumCulled = false;
  return { daun, bahan: kusam('#ffffff', { map: peta, alphaTest: 0.45, side: THREE.DoubleSide }), jatuh: { mesh: jatuh, un } };
}
