import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buatKota } from './gedung3d.js';
import { bantu } from './tempo.js';
import { mobilHalus } from './mobil3d.js';
import { bahanJalan, bahanSorotKabut, buatCermin, buatDebu, buatHujan, buatKilau, buatLensa } from './efek3d.js';
import uAspal from '../assets/jalan/aspal.webp';
import uAspalData from '../assets/jalan/aspal_data.webp';
import uTrotoar from '../assets/jalan/trotoar.webp';
import uRumput from '../assets/jalan/rumput.webp';
import uDinding from '../assets/jalan/dinding.webp';

// Panggung 3D untuk Simulator Pejabat Konoha. Hanya menggambar; semua aturan main ada di totot.js.
// Posisi dari totot.js (piksel) diubah ke meter: x / 15.5, y / 10. Maju = -z.
const kX = (x) => (x - 120) / 15.5, kZ = (y) => (y - 218) / 10;
const JALAN = 5.45, BAHU = 7.2, POTONG = 60, JUMLAH = 5;
const PI = Math.PI;

const bidang = (w, h, gambar) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; gambar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const acak = (a, b) => a + Math.random() * (b - a);
const pilih = (a) => a[(Math.random() * a.length) | 0];

// Gabungkan beberapa geometri secara aman (normalisasi non-indexed dan atribut seragam)
function gabungGeo(daftar, pakaiUV = true) {
  const norm = daftar.map((geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!pakaiUV && g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  });
  const hasil = mergeGeometries(norm, false);
  norm.forEach((g) => g.dispose());
  return hasil;
}

// Satu bahan untuk banyak bagian: warna dari titik, kasar dan logam dari atribut aKL.
const BAHAN = {};
function siapkanBahan() {
  BAHAN.polos = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  BAHAN.polos.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aKL; varying vec2 vKL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKL = aKL;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vKL;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vKL.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vKL.y;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\n  radiance *= abs(vKL.x - 0.09) < 0.004 ? 0.42 : 1.0; // cat hitam K 1 tetap pekat\n#endif');
  };
  BAHAN.lampu = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
}
function warnai(g, c, kasar, logam) {
  const n = g.attributes.position.count, w = new Float32Array(n * 3), k = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { w[i * 3] = c.r; w[i * 3 + 1] = c.g; w[i * 3 + 2] = c.b; k[i * 2] = kasar; k[i * 2 + 1] = logam; }
  g.setAttribute('color', new THREE.BufferAttribute(w, 3)); g.setAttribute('aKL', new THREE.BufferAttribute(k, 2)); return g;
}
// Gabungkan semua mesh di dalam grup jadi satu, kecuali yang menyala dan grup di `kecuali`.
function padatkan(grup, kecuali = []) {
  const geo = [], buang = []; grup.updateMatrixWorld(true); const balik = grup.matrixWorld.clone().invert();
  (function susuri(n) { for (const a of n.children) { if (kecuali.includes(a)) continue; if (a.isMesh && a.material.isMeshStandardMaterial) { const g = a.geometry.index ? a.geometry.toNonIndexed() : a.geometry.clone(); g.deleteAttribute('uv'); g.applyMatrix4(balik.clone().multiply(a.matrixWorld)); geo.push(warnai(g, a.material.color, a.material.roughness, a.material.metalness)); buang.push(a); } susuri(a); } })(grup);
  buang.forEach((a) => a.parent.remove(a)); if (geo.length) grup.add(new THREE.Mesh(mergeGeometries(geo), BAHAN.polos));
}

// Kumpulkan bentuk per bahan lalu gabungkan, supaya satu kendaraan cuma beberapa draw call.
class Rakit {
  constructor() { this.m = new Map(); }
  tambah(bahan, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    if (!this.m.has(bahan)) this.m.set(bahan, []);
    this.m.get(bahan).push(g); return this;
  }
  kotak(bahan, w, h, d, x, y, z, rx, ry, rz) { return this.tambah(bahan, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  roda(r, t, x, z, mewah = false) {
    const sisi = x >= 0 ? 1 : -1;
    this.tambah('ban', new THREE.CylinderGeometry(r, r, t, 20), x, r, z, 0, 0, PI / 2)
      .tambah('gelap', new THREE.CylinderGeometry(r * 0.68, r * 0.68, t + 0.015, 16), x, r, z, 0, 0, PI / 2)
      .tambah('velg', new THREE.CylinderGeometry(r * 0.62, r * 0.62, t + 0.025, 16), x, r, z, 0, 0, PI / 2)
      .tambah('gelap', new THREE.CylinderGeometry(r * 0.50, r * 0.50, t + 0.032, 12), x, r, z, 0, 0, PI / 2)
      .tambah('krom', new THREE.CylinderGeometry(r * 0.16, r * 0.16, t + 0.045, 10), x, r, z, 0, 0, PI / 2);
    // Palang velg modern (5 palang untuk mobil mewah/patwal, 3 palang silang untuk NPC)
    const nPalang = mewah ? 5 : 3;
    const xOut = x + sisi * (t * 0.5 + 0.012);
    for (let i = 0; i < nPalang; i++) {
      const ang = (i / nPalang) * PI;
      this.kotak(mewah ? 'krom' : 'velg', 0.022, r * 1.12, mewah ? 0.038 : 0.048, xOut, r, z, ang, 0, 0);
    }
    return this;
  }
  // profil samping [depan, tinggi] ditarik selebar w
  profil(bahan, titik, w, bevel = 0.07) {
    const s = new THREE.Shape(titik.map(([a, b]) => new THREE.Vector2(a, b)));
    const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
    g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(PI / 2);
    return this.tambah(bahan, g);
  }
  jadi(bahan) {
    // Semua bahan polos digabung jadi satu mesh (warna, kasar, logam disimpan per titik), semua lampu jadi satu mesh lain.
    const o = new THREE.Group(), polos = [], lampu = [];
    for (const [n, l] of this.m) {
      const b = bahan[n], g = mergeGeometries(l), khusus = b.isMeshPhysicalMaterial || b.side === THREE.DoubleSide || (b.emissive && b.emissive.getHex());
      if (khusus) { o.add(new THREE.Mesh(g, b)); continue; }
      warnai(g, b.color, b.roughness ?? 1, b.metalness ?? 0); (b.isMeshBasicMaterial ? lampu : polos).push(g);
    }
    if (polos.length) o.add(new THREE.Mesh(mergeGeometries(polos), BAHAN.polos));
    if (lampu.length) o.add(new THREE.Mesh(mergeGeometries(lampu), BAHAN.lampu));
    return o;
  }
}

// Gambar tekstur dimuat dulu sebelum panggung dibuat, supaya jalan tidak sempat tampil hitam
export async function muatTekstur() {
  const hasil = {}; await Promise.all(Object.entries({ aspal: uAspal, data: uAspalData, trotoar: uTrotoar, rumput: uRumput, dinding: uDinding }).map(async ([n, u]) => { const i = new Image(); await new Promise((ya, gagal) => { i.onload = ya; i.onerror = () => gagal(new Error('tekstur ' + n)); i.src = u; }); hasil[n] = i; })); return hasil;
}

export function buatPanggung(canvas, { gambar: citra, mutu = 'lancar', saatTurun } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  siapkanBahan(); r.shadowMap.type = THREE.PCFShadowMap;
  const tekstur = (n, warna, ax, ay, aniso = 8) => { const t = new THREE.Texture(citra[n]); t.colorSpace = warna ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(ax, ay); t.anisotropy = Math.min(aniso, r.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  const adegan = new THREE.Scene(), kam = new THREE.PerspectiveCamera(58, 1, 0.3, 420);
  adegan.fog = new THREE.Fog('#a86878', 55, 262);

  // ===== langit senja, matahari menyilaukan tanpa tepi tegas, dan awan tipis tersinari dari bawah =====
  const arahSurya = new THREE.Vector3(0.08, 0.065, -1.0).normalize();
  const arahBulan = new THREE.Vector3(0.03, 0.02, -1.0).normalize();
  // 0 = senja, 1 = malam; dipakai bersama oleh langit, gedung, dan cahaya
  const uMendung = { value: 0 }, uMalam = { value: 0 }, uKabut = { value: new THREE.Vector3(0.659, 0.408, 0.471) };
  const buatBahanLangit = (denganAwan = true) => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: arahSurya }, uMoonDir: { value: arahBulan }, uMalam, uKabut, uMendung,
      uTime: { value: 0 },
      uClouds: { value: denganAwan ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform float uMendung; uniform float uMalam; uniform vec3 uKabut;
      uniform float uTime;
      uniform float uClouds;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec2(13.7, 7.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float y = clamp(d.y, 0.0, 1.0);
        float sunDot = max(dot(d, uSunDir), 0.0);

        // gradasi vertikal langit senja Jakarta (~17.45)
        vec3 cHorizon = vec3(0.82, 0.47, 0.45);
        vec3 cLow     = vec3(0.86, 0.45, 0.36);
        vec3 cPink    = vec3(0.67, 0.34, 0.48);
        vec3 cPurple  = vec3(0.28, 0.23, 0.46);
        vec3 cIndigo  = vec3(0.11, 0.15, 0.33);
        vec3 cZenith  = vec3(0.04, 0.06, 0.16);

        vec3 col = mix(cHorizon, cLow, smoothstep(0.0, 0.07, y));
        col = mix(col, cPink, smoothstep(0.07, 0.19, y));
        col = mix(col, cPurple, smoothstep(0.19, 0.36, y));
        col = mix(col, cIndigo, smoothstep(0.36, 0.62, y));
        col = mix(col, cZenith, smoothstep(0.62, 1.0, y));

        // pendar hangat melebar di sisi matahari
        float warmBand = pow(sunDot, 3.0) * exp(-y * 3.8);
        col += vec3(0.75, 0.34, 0.12) * warmBand * 0.72;

        // matahari rendah menyilaukan di tengah, memudar halus tanpa tepi keras
        float sunGlow = pow(sunDot, 16.0) * 0.42 + pow(sunDot, 95.0) * 0.95;
        float sunCore = pow(sunDot, 750.0) * 3.6;
        col += vec3(1.0, 0.56, 0.28) * sunGlow;
        col += vec3(1.0, 0.94, 0.84) * sunCore;

        // awan tipis tersinari dari bawah
        if (uClouds > 0.5 && d.y > 0.015) {
          vec2 uv = d.xz / (d.y + 0.16);
          vec2 drift = vec2(uTime * 0.008, uTime * 0.003);
          float c1 = fbm(uv * 0.55 + drift);
          float c2 = fbm(uv * 1.35 - drift * 0.6 + vec2(4.2, 1.8));
          float cloud = smoothstep(0.47, 0.78, c1 * 0.72 + c2 * 0.35);
          float fade = smoothstep(0.015, 0.14, d.y) * (1.0 - smoothstep(0.55, 0.92, d.y));
          cloud *= fade * 0.62;

          vec3 cloudDark = vec3(0.24, 0.19, 0.35);
          vec3 cloudPink = vec3(0.88, 0.47, 0.44);
          vec3 cloudGold = vec3(1.0, 0.74, 0.46);
          vec3 cloudLit = mix(cloudPink, cloudGold, pow(sunDot, 2.5));
          vec3 cloudCol = mix(cloudDark, cloudLit, smoothstep(0.35, 0.75, c2) * 0.7 + pow(sunDot, 3.0) * 0.35);
          col = mix(col, cloudCol, cloud);
        }

        // malam: langit biru tua, bintang, dan bulan besar dengan bercak kawah
        if (uMalam > 0.001) {
          vec3 mlm = mix(vec3(0.20, 0.17, 0.30), vec3(0.055, 0.075, 0.18), smoothstep(0.0, 0.22, y));
          mlm = mix(mlm, vec3(0.012, 0.02, 0.06), smoothstep(0.2, 0.85, y));
          vec2 sb = vec2(atan(d.x, -d.z), d.y) * 130.0; vec2 si = floor(sb); float sh = hash(si);
          vec2 sp = fract(sb) - vec2(0.3 + 0.4 * hash(si + 3.0), 0.3 + 0.4 * hash(si + 9.0));
          float bintang = step(0.93, sh) * smoothstep(0.16, 0.0, length(sp)) * (0.55 + 0.45 * sin(uTime * 2.0 + sh * 90.0));
          mlm += vec3(0.85, 0.9, 1.0) * bintang * smoothstep(0.03, 0.14, y) * uClouds;
          float md = max(dot(d, uMoonDir), 0.0);
          mlm += vec3(0.42, 0.52, 0.8) * (pow(md, 60.0) * 0.16 + pow(md, 700.0) * 0.34);
          vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir)); vec2 mp = vec2(dot(d, mx), dot(d, cross(uMoonDir, mx))) / 0.036; float ml = length(mp);
          if (md > 0.5 && ml < 1.1) {
            float kawah = smoothstep(0.42, 0.7, fbm(mp * 1.9 + 4.0)) * 0.3 + smoothstep(0.5, 0.75, fbm(mp * 5.0 + 1.0)) * 0.1;
            vec3 bln = vec3(1.0, 0.97, 0.88) * (1.0 - kawah) * mix(0.8, 1.0, sqrt(max(0.0, 1.0 - ml * ml)));
            mlm = mix(mlm, bln, 1.0 - smoothstep(0.95, 1.02, ml));
          }
          if (uClouds > 0.5 && d.y > 0.015) { // awan tipis keperakan dekat bulan
            vec2 uv = d.xz / (d.y + 0.16); float c = smoothstep(0.5, 0.85, fbm(uv * 0.7 + vec2(uTime * 0.008, 2.0)));
            mlm = mix(mlm, vec3(0.12, 0.14, 0.25) + vec3(0.4, 0.45, 0.6) * pow(md, 40.0) * 0.5, c * 0.45 * smoothstep(0.015, 0.14, d.y));
          }
          col = mix(col, mlm, smoothstep(0.1, 0.95, uMalam));
        }

        // mendung menutup matahari, bulan, dan bintang saat hujan
        if (uMendung > 0.003) { vec2 um = d.xz / (max(d.y, 0.0) + 0.22); float gm = fbm(um * 0.9 + vec2(uTime * 0.03, 0.0)); vec3 awm = mix(vec3(0.40, 0.36, 0.42), vec3(0.075, 0.085, 0.13), uMalam) * (0.72 + 0.6 * gm); col = mix(col, awm, uMendung * 0.94); }

        // menyatu halus dengan warna kabut di bawah cakrawala
        vec3 cFog = uKabut;
        col = mix(cFog, col, smoothstep(-0.04, 0.055, d.y));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const bahanLangit = buatBahanLangit(true);
  const langit = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 20), bahanLangit);
  adegan.add(langit);

  // Gambar pendar, sorot lampu, dan bayangan dihitung langsung sebagai data, bukan lewat kanvas 2D:
  // di Safari iPhone hasil kanvas transparan bisa berbintik, dan efek blur-nya tidak didukung.
  const alfaTex = (w, h, f) => {
    const d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(255 * Math.min(1, Math.max(0, f((i + 0.5) / w, (j + 0.5) / h)))); }
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  };
  const landai = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pijarTex = alfaTex(128, 128, (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2; return r >= 1 ? 0 : r < 0.25 ? 1 - r * 2.2 : 0.45 * (1 - (r - 0.25) / 0.75); });
  const pijar = (warna, ukuran, op = 1, kabut = true) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: pijarTex, color: warna, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: kabut })); p.scale.setScalar(ukuran); return p; };

  // pantulan cat mobil & kaca gedung: ruang kecil berisi langit yang sama, dipotret ulang sedikit demi sedikit saat hari makin gelap
  const pm = new THREE.PMREMGenerator(r), ruang = new THREE.Scene(), panelR = [];
  ruang.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), buatBahanLangit(false)));
  for (const [w, h, d, x, y, z, c, k] of [[8, 0.5, 30, 0, 18, 0, '#b8ccff', 4.5], [0.5, 8, 24, -22, 8, 0, '#9db4ff', 2.4], [0.5, 8, 24, 22, 8, 0, '#ffa97a', 3.2]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); ruang.add(m); panelR.push({ m, senja: new THREE.Color(c).multiplyScalar(k), malam: new THREE.Color(y > 12 ? '#8fa6e0' : '#ffc890').multiplyScalar(k * (y > 12 ? 0.1 : 0.4)) });
  }
  // Senja dan malam dipotret sekali saat memuat, lalu dicampur di GPU. (Memotret ulang di tengah permainan bikin tersendat.)
  let potret = [], campur = null, sisiC = 0, mC = 0;
  const layarC = new THREE.Scene(), kamC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bahanC = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, m: { value: 0 }, sisi: { value: 0 }, lod: { value: 0 } },
    vertexShader: 'varying vec2 u; void main() { u = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform samplerCube a, b; uniform float m, lod; uniform int sisi; varying vec2 u;
      void main() {
        vec3 d = sisi == 0 ? vec3(1.0, -u.y, -u.x) : sisi == 1 ? vec3(-1.0, -u.y, u.x) : sisi == 2 ? vec3(u.x, 1.0, u.y) : sisi == 3 ? vec3(u.x, -1.0, -u.y) : sisi == 4 ? vec3(u.x, -u.y, 1.0) : vec3(-u.x, -u.y, -1.0);
        gl_FragColor = mix(textureLod(a, d, lod), textureLod(b, d, lod), m);
      }`,
  });
  { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bahanC); q.frustumCulled = false; layarC.add(q); }
  function siapkanPantulan(atur) {
    potret = [0, 1, 0].map((m) => { atur(m); for (const p of panelR) p.m.material.color.lerpColors(p.senja, p.malam, m); return pm.fromScene(ruang, 0.03, 0.1, 100, { size: 128 }); });
    campur = potret[2]; bahanC.uniforms.a.value = potret[0].texture; bahanC.uniforms.b.value = potret[1].texture; adegan.environment = campur.texture; atur(0);
  }
  function potretPantulan() { // satu sisi kubus per frame, jadi hampir tidak terasa
    if (!campur || (sisiC === 0 && Math.abs(uMalam.value - mC) < 0.004)) return;
    if (sisiC === 0) mC = uMalam.value;
    const un = bahanC.uniforms, bersih = r.autoClear; un.m.value = mC; un.sisi.value = sisiC; r.autoClear = false;
    campur.texture.mipmaps.forEach((_, lod) => { un.lod.value = lod; r.setRenderTarget(campur, sisiC, lod); r.render(layarC, kamC); });
    r.setRenderTarget(null); r.autoClear = bersih; sisiC = (sisiC + 1) % 6;
  }
  adegan.environmentIntensity = 0.85;
  const hemi = new THREE.HemisphereLight('#8ea4e8', '#453042', 0.95); adegan.add(hemi);
  const atas = new THREE.DirectionalLight('#ffb87a', 2.1);
  atas.position.set(16, 9, -60); atas.target.position.set(0, 0, -10);
  { const c = atas.shadow; c.mapSize.set(2048, 2048); Object.assign(c.camera, { left: -19, right: 19, top: 24, bottom: -20, near: 1, far: 150 }); c.bias = -0.0005; c.normalBias = 0.035; c.radius = 3; }
  adegan.add(atas, atas.target); r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false;
  const beriBayang = (g) => g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.material.isMeshBasicMaterial) m.castShadow = m.receiveShadow = true; });

  const std = (color, roughness = 0.6, metalness = 0, lain = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...lain });
  // Bahan kusam yang ringan (daun, kayu, trotoar, rumput): tanpa pantulan, cahaya sekitarnya cukup satu warna
  const uSekitar = { value: new THREE.Color() };
  const kusam = (color, lain = {}, tambahan) => { const m = new THREE.MeshLambertMaterial({ color, ...lain }); m.onBeforeCompile = (s) => { s.uniforms.uSekitar = uSekitar; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSekitar;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uSekitar;'); tambahan?.(s); }; if (tambahan) m.customProgramCacheKey = () => 'daun' + tambahan.kuat; return m; };
  const nyala = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const B = {
    ban: std('#12141c', 0.92),
    velg: std('#d6deec', 0.24, 0.92),
    kaca: std('#090e1e', 0.05, 0.78, { envMapIntensity: 1.55 }),
    kacaAtap: std('#060914', 0.04, 0.85, { envMapIntensity: 1.7 }),
    gelap: std('#151926', 0.58, 0.28),
    grille: std('#0d1018', 0.42, 0.65),
    krom: std('#eef3fc', 0.12, 1.0, { envMapIntensity: 1.4 }),
    ekor: nyala('#ff2636'),
    ekorBar: nyala('#ff1a2c'),
    depan: nyala('#fff7e6'),
    drl: nyala('#eaf4ff'),
    sein: nyala('#ffae2b'),
    putih: std('#f3f5fb', 0.26, 0.16),
    putihMewah: std('#f5f7fc', 0.16, 0.2),
    biru: std('#1f4ec2', 0.26, 0.32),
    biruPol: std('#15368a', 0.22, 0.42),
    hitam: std('#0a0e1c', 0.09, 0.66),
    kulit: std('#d39a72', 0.8), celana: std('#232a45', 0.8), jaket: std('#e8743a', 0.8), jaketP: std('#1f2f5c', 0.72),
    rompiP: std('#d6ee36', 0.55, 0.05, { emissive: '#6f8214', emissiveIntensity: 0.25 }),
    kuningPol: std('#e2f038', 0.4, 0.1, { emissive: '#6a7812', emissiveIntensity: 0.25 }),
    sarung: std('#181c28', 0.85), sepatu: std('#14161e', 0.78), helm: std('#f3f5fb', 0.22, 0.08), helmWarga: std('#262c3d', 0.28, 0.1),
    aspal: std('#5b6480', 0.9), merah: std('#e23b45', 0.7, 0, { side: THREE.DoubleSide }), kain: std('#ffffff', 0.7, 0, { side: THREE.DoubleSide }),
  };
  const cat = (w) => ({ ...B, cat: std(w, 0.22, 0.42, { envMapIntensity: 1.15 }) });

  const bayangTex = alfaTex(64, 128, (u, v) => landai(0.04, 0.38, u) * landai(0.04, 0.38, 1 - u) * landai(0.03, 0.22, v) * landai(0.03, 0.22, 1 - v));
  const bayang = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.75, d * 1.32), new THREE.MeshBasicMaterial({ map: bayangTex, transparent: true, opacity: 0.6, depthWrite: false, color: '#05070f' })); m.rotation.x = -PI / 2; m.position.y = 0.02; return m; };
  const tulisan = (t, w, h, latar, warna, font, bingkai) => new THREE.MeshBasicMaterial({ toneMapped: false, color: '#d6d6d6', // sedikit diredupkan supaya tulisannya tidak pudar kena pendar
    map: bidang(w, h, (x) => { x.fillStyle = latar; x.fillRect(0, 0, w, h); if (bingkai) { x.strokeStyle = bingkai; x.lineWidth = h * 0.07; x.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14); } x.fillStyle = warna; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h * 0.54); }) });

  // ===== 1. MOBIL PEJABAT: sedan panjang mewah, bodi melengkung (lihat mobil3d.js) =====
  const alis = (a, b, c) => (t) => a + (b - a) * t + c * Math.sin(t * PI);
  // Lubang atap K 1 (tempat pejabat dada dada): kotak bersudut bulat, tengahnya di z = LUBANG.z. Lubangnya sungguhan: bagian atap di dalamnya tidak digambar.
  const LUBANG = { z: 0.3, x: 0.31, p: 0.29, r: 0.07 }, tinggiAtap = (x, z) => 1.479 - 0.13 * (z - 0.42) ** 2 - 0.08 * x * x, uBuka = { value: 0 };
  function bingkaiAtap(tebal, tinggi) {
    const kotakBulat = (T, x, z, q) => { const s = new T(); s.moveTo(-x + q, -z); s.lineTo(x - q, -z); s.quadraticCurveTo(x, -z, x, -z + q); s.lineTo(x, z - q); s.quadraticCurveTo(x, z, x - q, z); s.lineTo(-x + q, z); s.quadraticCurveTo(-x, z, -x, z - q); s.lineTo(-x, -z + q); s.quadraticCurveTo(-x, -z, -x + q, -z); return s; };
    const luar = new THREE.Shape(kotakBulat(THREE.Shape, LUBANG.x + tebal, LUBANG.p + tebal, LUBANG.r + tebal).getSpacedPoints(72)); luar.holes.push(new THREE.Path(kotakBulat(THREE.Path, LUBANG.x - 0.004, LUBANG.p - 0.004, LUBANG.r).getSpacedPoints(72)));
    const q = new THREE.ExtrudeGeometry(luar, { depth: tinggi, bevelEnabled: false }).rotateX(-PI / 2).translate(0, 0, LUBANG.z), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + tinggiAtap(a.getX(i), a.getZ(i)) - 0.006); q.computeVertexNormals(); return q;
  }
  function mobilPejabat() {
    const L = 5.26, W = 1.98, T = 1.48, p = L / 2, k = new Rakit();
    const { bodi, z } = mobilHalus(k, {
      L, W, T, roda: [-1.66, 1.56], R: 0.36, rinci: true, jari: 10, atapKaca: true, pilarB: [-0.02],
      atas: [[-p, 0.80], [-2.3, 0.885], [-1.6, 0.95], [-0.95, 0.985], [0.4, 0.985], [1.4, 1.0], [2.15, 0.985], [p, 0.93]],
      kabin: { dasar: 0.965, kacaD: [-1.12, -0.24], kacaB: [2.02, 1.02], wb: 0.87, wa: 0.66 },
    });
    // wajah: grille krom berbilah, lampu LED, dan celah udara bawah
    k.tambah('krom', bodi.tempel('depan', -0.33, 0.33, 0.30, alis(0.80, 0.80, 0.03), 0.008, 12, 3)).tambah('grille', bodi.tempel('depan', -0.305, 0.305, 0.33, alis(0.765, 0.765, 0.03), 0.014, 12, 3));
    for (let i = -6; i <= 6; i++) k.tambah('krom', bodi.tempel('depan', i * 0.045 - 0.006, i * 0.045 + 0.006, 0.335, 0.775, 0.026, 1, 2));
    k.tambah('gelap', bodi.tempel('depan', -0.80, 0.80, 0.04, 0.20, 0.006, 14, 1)).tambah('krom', bodi.tempel('depan', -0.82, 0.82, 0.005, 0.035, 0.014, 14, 1));
    k.tambah('krom', new THREE.CylinderGeometry(0.010, 0.02, 0.07, 8), 0, 0.90, -p + 0.26).tambah('krom', new THREE.TorusGeometry(0.03, 0.006, 6, 14), 0, 0.965, -p + 0.26);
    // buntut: lampu LED selebar mobil, lis krom, knalpot
    k.tambah('sarung', bodi.tempel('belakang', -0.97, 0.97, 0.60, alis(0.79, 0.79, 0.03), 0.006, 24, 2)).tambah('ekorBar', bodi.tempel('belakang', -0.62, 0.62, 0.715, 0.745, 0.014, 14, 1)).tambah('krom', bodi.tempel('belakang', -0.9, 0.9, 0.835, 0.855, 0.012, 20, 1));
    k.tambah('gelap', bodi.tempel('belakang', -0.86, 0.86, 0.0, 0.17, 0.008, 14, 1)).tambah('krom', bodi.tempel('belakang', -0.88, 0.88, 0.175, 0.195, 0.014, 14, 1));
    for (const a of [-1, 1]) {
      const s = a > 0 ? 'kanan' : 'kiri';
      k.tambah('sarung', bodi.tempel('depan', a * 0.42, a * 0.97, alis(0.56, 0.60, -0.02), alis(0.755, 0.80, 0.03), 0.007, 10, 2));
      for (const [x0, x1] of [[0.46, 0.62], [0.66, 0.82]]) k.tambah('depan', bodi.tempel('depan', a * x0, a * x1, 0.60, 0.695, 0.014, 4, 1));
      k.tambah('drl', bodi.tempel('depan', a * 0.43, a * 0.96, alis(0.735, 0.775, 0.028), alis(0.76, 0.80, 0.028), 0.016, 10, 1));
      k.tambah('ekor', bodi.tempel('belakang', a * 0.56, a * 0.95, 0.63, 0.70, 0.013, 8, 1)).tambah('ekor', bodi.tempel('belakang', a * 0.60, a * 0.95, 0.715, 0.775, 0.013, 8, 1)).tambah('ekor', bodi.tempel(s, z(p - 0.34), 0.955, 0.66, 0.76, 0.008, 4, 1));
      k.tambah('krom', bodi.tempel('belakang', a * 0.46, a * 0.72, 0.05, 0.14, 0.016, 4, 1)).tambah('sarung', bodi.tempel('belakang', a * 0.48, a * 0.70, 0.065, 0.125, 0.022, 4, 1));
      // garis pintu, gagang, lis bawah
      for (const m of [-0.98, 0.12, 1.16]) k.tambah('sarung', bodi.tempel(s, z(m) - 0.0022, z(m) + 0.0022, 0.14, 0.97, 0.004, 1, 8));
      k.tambah('krom', bodi.tempel(s, z(-1.2), z(1.1), 0.075, 0.105, 0.008, 16, 1));
      for (const m of [-0.14, 0.94]) k.tambah('krom', bodi.tempel(s, z(m - 0.11), z(m + 0.11), 0.80, 0.83, 0.02, 3, 1));
      // spion
      k.tambah('cat', new THREE.SphereGeometry(1, 14, 10).scale(0.125, 0.075, 0.095), a * (W / 2 + 0.07), 1.06, -0.72).kotak('gelap', 0.14, 0.03, 0.07, a * (W / 2 - 0.05), 1.0, -0.70).kotak('sein', 0.13, 0.014, 0.02, a * (W / 2 + 0.09), 1.055, -0.812);
      // tiang bendera
      k.tambah('krom', new THREE.CylinderGeometry(0.011, 0.014, 0.66, 8), a * 0.84, 1.14, -2.06).tambah('krom', new THREE.SphereGeometry(0.024, 8, 6), a * 0.84, 1.47, -2.06);
    }
    k.kotak('cat', 0.045, 0.07, 0.2, 0, T + 0.02, 0.9, -0.25);
    const zP = bodi.titik('belakang', 0, 0.5)[2]; k.kotak('krom', 0.98, 0.35, 0.04, 0, 0.565, zP + 0.02);
    k.tambah('gelap', bingkaiAtap(0.028, 0.02));
    const g = k.jadi({ ...B, cat: B.hitam });
    g.children[0].material = BAHAN.polos.clone(); g.children[0].material.onBeforeCompile = (q) => {
      BAHAN.polos.onBeforeCompile(q); q.uniforms.uBuka = uBuka;
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAtap;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAtap = position;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBuka; varying vec3 vAtap;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uBuka > 0.0 && vAtap.y > 1.3 && vAtap.y < 1.49 && vAtap.z < ${(LUBANG.z - LUBANG.p).toFixed(3)} + ${(LUBANG.p * 2).toFixed(3)} * uBuka) { vec2 qa = abs(vAtap.xz - vec2(0.0, ${LUBANG.z.toFixed(3)})) - vec2(${LUBANG.x.toFixed(3)}, ${LUBANG.p.toFixed(3)}) + ${LUBANG.r.toFixed(3)}; if (length(max(qa, 0.0)) < ${LUBANG.r.toFixed(3)}) discard; }`);
    }; g.children[0].material.customProgramCacheKey = () => 'k1-atap';
    const plat = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.31), tulisan('K 1', 368, 128, '#f6f1d9', '#10162e', '700 104px "League Spartan", sans-serif', '#10162e')); plat.position.set(0, 0.565, zP + 0.047);
    g.add(plat, bayang(W, L)); return g;
  }

  // ===== 2. MOBIL POLISI PENGAWAL =====
  function mobilPatwal() {
    const L = 4.92, W = 1.92, T = 1.50, p = L / 2, k = new Rakit();
    const { bodi, z } = mobilHalus(k, {
      L, W, T, roda: [-1.53, 1.48], R: 0.35, rinci: true, jari: 5, pilarB: [0],
      atas: [[-p, 0.78], [-2.15, 0.88], [-1.5, 0.95], [-0.9, 0.985], [0.4, 0.985], [1.4, 1.02], [2.0, 1.02], [p, 0.97]], busur: [0.22, 0.14], condong: [0.14, 0.04],
      kabin: { dasar: 0.965, kacaD: [-1.08, -0.26], kacaB: [1.82, 0.88], wb: 0.87, wa: 0.67 },
    });
    k.tambah('krom', bodi.tempel('depan', -0.40, 0.40, 0.38, alis(0.74, 0.74, 0.03), 0.008, 12, 2)).tambah('grille', bodi.tempel('depan', -0.38, 0.38, 0.41, alis(0.71, 0.71, 0.03), 0.014, 12, 2)).tambah('gelap', bodi.tempel('depan', -0.82, 0.82, 0.03, 0.24, 0.006, 14, 1));
    for (const b of [0.49, 0.57, 0.65]) k.tambah('velg', bodi.tempel('depan', -0.37, 0.37, b, b + 0.015, 0.022, 10, 1));
    k.tambah('gelap', bodi.tempel('belakang', -0.86, 0.86, 0, 0.2, 0.008, 14, 1)).tambah('gelap', bodi.tempel('atas', -0.86, 0.86, 0.955, 0.985, 0.03, 12, 1));
    k.tambah('sarung', bodi.tempel('belakang', -0.97, 0.97, 0.62, 0.80, 0.006, 24, 2)).tambah('biruPol', bodi.tempel('belakang', -0.98, 0.98, 0.30, 0.56, 0.007, 24, 2)).tambah('kuningPol', bodi.tempel('belakang', -0.98, 0.98, 0.235, 0.29, 0.008, 24, 1));
    // livery: kap mesin biru, sisi biru dengan strip kuning
    k.tambah('biruPol', bodi.tempel('atas', -0.80, 0.80, z(-2.2), z(-1.32), 0.005, 12, 6)).tambah('kuningPol', bodi.tempel('atas', -0.80, 0.80, z(-1.30), z(-1.20), 0.006, 12, 1));
    k.kotak('gelap', 1.30, 0.05, 0.30, 0, T + 0.03, 0.08).kotak('gelap', 0.24, 0.09, 0.22, 0, T + 0.10, 0.08).kotak('gelap', 0.045, 0.07, 0.18, 0, T + 0.02, 0.8, -0.25);
    const zP = bodi.titik('belakang', 0, 0.45)[2], sisiTeks = [];
    for (const a of [-1, 1]) {
      const s = a > 0 ? 'kanan' : 'kiri';
      for (const [m0, m1] of [[-0.92, z(-1.53 - 0.58)], [z(-1.53 + 0.44), z(1.48 - 0.44)], [z(1.48 + 0.60), 0.95]]) k.tambah('biruPol', bodi.tempel(s, m0, m1, 0.44, 0.68, 0.006, 14, 2)).tambah('kuningPol', bodi.tempel(s, m0, m1, 0.375, 0.43, 0.007, 14, 1));
      sisiTeks.push(bodi.tempel(s, a > 0 ? z(0.95) : z(-0.75), a > 0 ? z(-0.75) : z(0.95), 0.46, 0.67, 0.012, 8, 1));
      k.tambah('sarung', bodi.tempel('depan', a * 0.46, a * 0.97, alis(0.54, 0.60, -0.02), alis(0.72, 0.80, 0.03), 0.007, 10, 2));
      for (const [x0, x1] of [[0.50, 0.64], [0.68, 0.82]]) k.tambah('depan', bodi.tempel('depan', a * x0, a * x1, 0.585, 0.685, 0.014, 4, 1));
      k.tambah('drl', bodi.tempel('depan', a * 0.47, a * 0.96, alis(0.70, 0.775, 0.028), alis(0.72, 0.80, 0.028), 0.016, 10, 1));
      k.tambah('ekor', bodi.tempel('belakang', a * 0.40, a * 0.95, 0.65, 0.765, 0.013, 10, 1)).tambah('ekor', bodi.tempel(s, z(p - 0.32), 0.955, 0.66, 0.76, 0.012, 4, 1)).tambah('krom', bodi.tempel('belakang', a * 0.52, a * 0.70, 0.05, 0.14, 0.016, 4, 1));
      for (const m of [-0.92, 0.12, 1.08]) k.tambah('sarung', bodi.tempel(s, z(m) - 0.0022, z(m) + 0.0022, 0.14, 0.97, 0.009, 1, 8));
      for (const m of [-0.14, 0.86]) k.tambah('gelap', bodi.tempel(s, z(m - 0.1), z(m + 0.1), 0.80, 0.83, 0.02, 3, 1));
      k.tambah('gelap', new THREE.SphereGeometry(1, 14, 10).scale(0.12, 0.075, 0.09), a * (W / 2 + 0.07), 1.06, -0.70).kotak('gelap', 0.14, 0.03, 0.07, a * (W / 2 - 0.05), 1.0, -0.68);
    }
    const g = k.jadi({ ...B, cat: B.putihMewah }), teks = tulisan('PATWAL', 384, 88, '#15368a', '#f5f7fc', '700 62px "League Spartan", sans-serif', '#15368a');
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 0.17), teks); t.position.set(0, 0.55, zP + 0.03);
    g.add(t, new THREE.Mesh(gabungGeo(sisiTeks), teks), bayang(W, L)); return g;
  }

  // ===== 3. MOBIL WARGA =====
  function lampuWarga(k, bodi, z, p, { bd = 0.62, bb = 0.68 } = {}) {
    for (const a of [-1, 1]) {
      const s = a > 0 ? 'kanan' : 'kiri';
      k.tambah('sarung', bodi.tempel('depan', a * 0.48, a * 0.95, bd - 0.07, alis(bd + 0.09, bd + 0.14, 0), 0.006, 5, 1)).tambah('depan', bodi.tempel('depan', a * 0.54, a * 0.80, bd - 0.03, bd + 0.06, 0.013, 3, 1)).tambah('drl', bodi.tempel('depan', a * 0.49, a * 0.94, alis(bd + 0.065, bd + 0.115, 0), alis(bd + 0.09, bd + 0.14, 0), 0.014, 5, 1));
      k.tambah('ekor', bodi.tempel('belakang', a * 0.50, a * 0.95, bb - 0.05, alis(bb + 0.06, bb + 0.09, 0), 0.010, 5, 1)).tambah('sarung', bodi.tempel(s, z(0.1) - 0.003, z(0.1) + 0.003, 0.14, 0.97, 0.004, 1, 4));
    }
  }
  function sedan(bahan, { L = 4.5, W = 1.84, T = 1.46 } = {}) {
    const p = L / 2, k = new Rakit();
    const { bodi, z } = mobilHalus(k, { L, W, T, roda: [-p * 0.62, p * 0.60], R: 0.34, jari: 6, atas: [[-p, 0.74], [-p * 0.86, 0.86], [-p * 0.6, 0.93], [-p * 0.4, 0.955], [p * 0.4, 0.955], [p * 0.8, 0.98], [p, 0.93]], busur: [0.22, 0.14], kabin: { dasar: 0.935, kacaD: [-p * 0.52, -p * 0.12], kacaB: [p * 0.80, p * 0.36], wb: 0.86, wa: 0.66 } });
    lampuWarga(k, bodi, z, p); k.tambah('grille', bodi.tempel('depan', -0.44, 0.44, 0.46, 0.66, 0.008, 6, 1)).tambah('gelap', bodi.tempel('depan', -0.8, 0.8, 0.03, 0.22, 0.006, 8, 1)).tambah('gelap', bodi.tempel('belakang', -0.84, 0.84, 0, 0.2, 0.008, 8, 1)).tambah('putih', bodi.tempel('belakang', -0.29, 0.29, 0.36, 0.56, 0.014, 2, 1));
    for (const a of [-1, 1]) k.tambah('cat', new THREE.SphereGeometry(1, 8, 6).scale(0.11, 0.07, 0.085), a * (W / 2 + 0.05), 1.02, -p * 0.30);
    const g = k.jadi(bahan); g.add(bayang(W, L)); return g;
  }
  function suv(bahan, { L = 4.65, W = 1.90, T = 1.78 } = {}) {
    const p = L / 2, k = new Rakit();
    const { bodi, z } = mobilHalus(k, { L, W, T, roda: [-p * 0.61, p * 0.59], R: 0.38, jari: 5, atas: [[-p, 0.90], [-p * 0.86, 1.02], [-p * 0.55, 1.07], [p * 0.8, 1.08], [p, 1.06]], bawah: [[-p, 0.38], [-p + 0.4, 0.30], [p - 0.4, 0.30], [p, 0.40]], busur: [0.18, 0.10], condong: [0.08, 0.02], pilarB: [-0.18, 0.42], kabin: { dasar: 1.05, kacaD: [-p * 0.58, -p * 0.28], kacaB: [p * 0.985, p * 0.84], wb: 0.88, wa: 0.72, lengkung: 0.04 } });
    lampuWarga(k, bodi, z, p, { bd: 0.68, bb: 0.80 }); k.tambah('grille', bodi.tempel('depan', -0.46, 0.46, 0.44, 0.74, 0.008, 6, 1)).tambah('krom', bodi.tempel('depan', -0.46, 0.46, 0.58, 0.61, 0.016, 6, 1)).tambah('gelap', bodi.tempel('depan', -0.84, 0.84, 0, 0.22, 0.006, 8, 1)).tambah('gelap', bodi.tempel('belakang', -0.88, 0.88, 0, 0.24, 0.008, 8, 1)).tambah('putih', bodi.tempel('belakang', -0.29, 0.29, 0.42, 0.62, 0.014, 2, 1));
    for (const a of [-1, 1]) { k.tambah('cat', new THREE.SphereGeometry(1, 8, 6).scale(0.12, 0.085, 0.09), a * (W / 2 + 0.05), 1.18, -p * 0.36).kotak('krom', 0.03, 0.03, L * 0.30, a * W * 0.31, T + 0.005, 0.25); }
    const g = k.jadi(bahan); g.add(bayang(W, L)); return g;
  }
  function angkot(w) {
    const L = 4.2, W = 1.75, T = 1.95, p = L / 2, k = new Rakit();
    const { bodi, z } = mobilHalus(k, { L, W, T, roda: [-1.3, 1.3], R: 0.31, jari: 6, atas: [[-p, 0.90], [-p * 0.92, 0.98], [-p * 0.8, 1.04], [p, 1.08]], bawah: [[-p, 0.34], [-p + 0.3, 0.28], [p, 0.32]], busur: [0.13, 0.05], condong: [0.10, 0.0], sudut: [0.12, 0.08, 0.2], pilarB: [-0.42, 0.12, 0.62], kabin: { dasar: 1.05, kacaD: [-p * 0.94, -p * 0.62], kacaB: [p * 0.99, p * 0.965], wb: 0.95, wa: 0.84, lengkung: 0.03 } });
    lampuWarga(k, bodi, z, p, { bd: 0.60, bb: 0.80 }); k.tambah('grille', bodi.tempel('depan', -0.42, 0.42, 0.50, 0.66, 0.008, 6, 1)).tambah('gelap', bodi.tempel('depan', -0.88, 0.88, 0, 0.2, 0.01, 8, 1)).tambah('gelap', bodi.tempel('belakang', -0.92, 0.92, 0, 0.2, 0.01, 8, 1)).tambah('putih', bodi.tempel('belakang', -0.26, 0.26, 0.34, 0.52, 0.012, 2, 1));
    for (const a of [-1, 1]) k.tambah('putih', bodi.tempel(a > 0 ? 'kanan' : 'kiri', -0.93, 0.95, 0.70, 0.84, 0.006, 14, 1)).kotak('gelap', 0.13, 0.15, 0.08, a * (W / 2 + 0.08), 1.32, -p * 0.72);
    const g = k.jadi(cat(w)); g.add(bayang(W, 4.2)); return g;
  }
  const bakTeks = ['SABAR YA BOS', 'PELAN ASAL SAMPAI', 'JANGAN DISALIP'].map((t) => tulisan(t, 512, 160, '#f0c24b', '#151e3f', '700 44px "League Spartan", sans-serif', '#151e3f'));
  function truk(w) {
    const k = new Rakit();
    k.profil('cat', [[1.7, 0.5], [1.7, 2.3], [1.85, 2.4], [2.9, 2.4], [3.3, 1.5], [3.35, 0.5]], 2.05);
    k.kotak('grille', 1.4, 0.42, 0.08, 0, 1.15, -3.38);
    k.kotak('kaca', 1.8, 0.75, 0.05, 0, 1.95, -3.2, -0.42).kotak('gelap', 1.9, 0.25, 6.4, 0, 0.6, 0.1);
    k.kotak('aspal', 2.25, 1.9, 4.8, 0, 1.75, 0.95);
    for (let i = 0; i < 7; i++) for (const a of [-1, 1]) k.kotak('gelap', 0.05, 1.8, 0.08, a * 1.14, 1.75, -1.2 + i * 0.72);
    k.kotak('gelap', 2.2, 0.16, 0.12, 0, 0.72, 3.38);
    for (const a of [-1, 1]) { k.kotak('ekor', 0.34, 0.16, 0.08, a * 0.9, 0.74, 3.44).kotak('depan', 0.3, 0.2, 0.08, a * 0.75, 0.9, -3.42); for (const z of [-2.5, 1.7, 2.6]) k.roda(0.46, 0.34, a * 0.92, z); }
    const g = k.jadi(cat(w)); const t = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.61), pilih(bakTeks)); t.position.set(0, 1.55, 3.37); g.add(t, bayang(2.2, 6.8)); return g;
  }

  // Geometri bersama untuk lengan artikulasi pengendara patwal (melambai menyuruh minggir)
  const G_LENGAN = {
    atas: new THREE.CapsuleGeometry(0.058, 0.23, 4, 8).translate(0, -0.16, 0),
    bawah: new THREE.CapsuleGeometry(0.048, 0.22, 4, 8).translate(0, -0.15, 0),
    tangan: new THREE.BoxGeometry(0.075, 0.11, 0.055).translate(0, -0.31, 0),
  };

  // Pengendara motor anatomis lebih realistis (torso proporsional, bahu, rompi patwal, helm ber-visor, sarung tangan, sepatu boots)
  function motor(polisi, w = '#d8424f', sisiLambai = 0) {
    const k = new Rakit(), jk = polisi ? 'jaketP' : 'jaket', hlm = polisi ? 'helm' : 'helmWarga';
    k.roda(0.31, 0.13, 0, -0.68).roda(0.31, 0.15, 0, 0.66);
    k.profil('cat', [[-0.95, 0.72], [-0.85, 0.88], [-0.1, 0.78], [0.35, 0.98], [0.62, 0.9], [0.5, 0.45], [-0.4, 0.38]], polisi ? 0.42 : 0.3, 0.05);
    k.kotak('gelap', 0.3, 0.1, 0.75, 0, 0.88, 0.32).kotak('gelap', 0.72, 0.05, 0.06, 0, 1.08, -0.42).kotak('ekor', 0.22, 0.1, 0.06, 0, 0.78, 0.98).kotak('depan', 0.2, 0.16, 0.08, 0, 0.92, -0.66);
    if (polisi) {
      k.kotak('kaca', 0.46, 0.42, 0.04, 0, 1.22, -0.56, -0.4);
      for (const a of [-1, 1]) k.kotak('putih', 0.26, 0.4, 0.56, a * 0.36, 0.7, 0.6).kotak('biru', 0.27, 0.09, 0.57, a * 0.36, 0.72, 0.6);
    }

    // Pinggul, pinggang, dada, dan bahu
    k.kotak('celana', 0.32, 0.14, 0.24, 0, 0.97, 0.24);
    k.kotak(jk, 0.34, 0.24, 0.21, 0, 1.15, 0.21, -0.2);
    k.kotak(jk, 0.42, 0.28, 0.23, 0, 1.37, 0.16, -0.22);
    for (const a of [-1, 1]) k.tambah(jk, new THREE.SphereGeometry(0.085, 10, 8), a * 0.23, 1.44, 0.15);

    // Rompi reflektif polisi patwal + sabuk
    if (polisi) {
      k.kotak('rompiP', 0.435, 0.32, 0.245, 0, 1.31, 0.17, -0.21);
      k.kotak('putih', 0.442, 0.045, 0.25, 0, 1.22, 0.18, -0.21);
      k.kotak('putih', 0.442, 0.045, 0.25, 0, 1.36, 0.15, -0.21);
      k.kotak('sarung', 0.36, 0.06, 0.24, 0, 1.05, 0.22, -0.15);
    }

    // Leher + Helm realistis dengan visor & pelindung dagu
    k.tambah('kulit', new THREE.CylinderGeometry(0.065, 0.075, 0.11, 8), 0, 1.56, 0.11, -0.12);
    k.tambah(hlm, new THREE.SphereGeometry(0.165, 16, 12), 0, 1.74, 0.09);
    k.kotak(hlm, 0.23, 0.11, 0.16, 0, 1.65, 0.03, 0.18);
    k.kotak('kaca', 0.27, 0.105, 0.12, 0, 1.74, -0.04, -0.05);
    if (polisi) k.kotak('biru', 0.06, 0.19, 0.33, 0, 1.81, 0.09);

    // Kaki (paha, lutut, betis, sepatu boots)
    for (const a of [-1, 1]) {
      k.tambah('celana', new THREE.CapsuleGeometry(0.078, 0.32, 4, 8), a * 0.19, 0.89, 0.04, 1.25, a * 0.1, 0)
        .tambah('celana', new THREE.SphereGeometry(0.075, 8, 6), a * 0.22, 0.77, -0.14)
        .tambah('celana', new THREE.CapsuleGeometry(0.064, 0.33, 4, 8), a * 0.22, 0.56, -0.11, -0.22)
        .kotak('sepatu', 0.1, 0.09, 0.24, a * 0.22, 0.37, -0.13);
    }

    // Lengan statis (kecuali sisi yang dipakai melambai pada patwal)
    for (const a of [-1, 1]) {
      if (polisi && a === sisiLambai) continue;
      k.tambah(jk, new THREE.CapsuleGeometry(0.058, 0.24, 4, 8), a * 0.26, 1.32, -0.02, 0.82, 0, a * 0.12)
        .tambah(jk, new THREE.CapsuleGeometry(0.048, 0.24, 4, 8), a * 0.3, 1.16, -0.26, 1.22, 0, -a * 0.06)
        .kotak('sarung', 0.075, 0.075, 0.1, a * 0.32, 1.08, -0.42);
    }

    const g = k.jadi(cat(w));
    g.add(bayang(0.6, 2));

    if (polisi && sisiLambai !== 0) {
      const bahu = new THREE.Group();
      bahu.position.set(sisiLambai * 0.24, 1.44, 0.14);
      const lenganAtas = new THREE.Mesh(G_LENGAN.atas, B[jk]);
      const siku = new THREE.Group();
      siku.position.set(0, -0.32, 0);
      const lenganBawah = new THREE.Mesh(G_LENGAN.bawah, B[jk]);
      const tangan = new THREE.Mesh(G_LENGAN.tangan, B.sarung);
      siku.add(lenganBawah, tangan);
      bahu.add(lenganAtas, siku);
      g.add(bahu);
      g.userData.bahu = bahu;
      g.userData.siku = siku;
      g.userData.sisi = sisiLambai;
    }

    return g;
  }

  // ===== iring-iringan =====
  const lampu = [];
  const strobo = (induk, x, y, z, w, warna, fase, ukuran) => {
    const m = new THREE.Mesh(w > 0.4 ? new THREE.CapsuleGeometry(0.06, w - 0.12, 4, 12).rotateZ(PI / 2).scale(1, 1, 1.8) : new THREE.BoxGeometry(w, 0.07, 0.05), new THREE.MeshBasicMaterial({ color: warna, toneMapped: false })); m.position.set(x, y, z);
    const p = pijar(warna, ukuran, 0); p.position.set(x, y + 0.04, z); induk.add(m, p); lampu.push({ m, p, warna: new THREE.Color(warna), fase });
  };
  const vip = mobilPejabat();
  const bendera = [-1, 1].map((a) => {
    const g = new THREE.Group(); g.position.set(a * 0.84, 1.34, -2.06);
    const geo = new THREE.PlaneGeometry(0.42, 0.13, 6, 1); geo.rotateY(-PI / 2); geo.translate(0, 0, 0.21);
    const m = new THREE.Mesh(geo, B.merah), p = new THREE.Mesh(geo, B.kain); m.position.y = 0.065; p.position.y = -0.065; g.add(m, p); vip.add(g); return g;
  });
  const kawal = mobilPatwal();
  // Lightbar atap + strobo grille depan modern untuk mobil patwal
  strobo(kawal, -0.42, 1.61, 0.08, 0.56, '#ff2f45', 0, 3.6);
  strobo(kawal, 0.42, 1.61, 0.08, 0.56, '#2f7bff', 1, 3.6);
  strobo(kawal, -0.26, 0.62, -2.50, 0.18, '#ff2f45', 1, 0.42);
  strobo(kawal, 0.26, 0.62, -2.50, 0.18, '#2f7bff', 0, 0.42);

  const patwal = [0, 1].map((i) => { const m = motor(true, '#f3f5fb', i ? 1 : -1); strobo(m, 0, 1.12, 0.95, 0.3, i ? '#2f7bff' : '#ff2f45', i, 2.4); return m; });
  adegan.add(vip, kawal, ...patwal); [vip, kawal, ...patwal].forEach(beriBayang);

  // sorot lampu depan di aspal
  const sorotTex = alfaTex(128, 256, (u, v) => { const lebarS = 0.16 + 0.34 * v, x = Math.abs(u - 0.5) / lebarS; return 0.95 * (1 - landai(0.45, 1, x)) * Math.pow(1 - v, 1.7) * landai(0, 0.04, v); });
  const bahanSorot = new THREE.MeshBasicMaterial({ map: sorotTex, color: '#fff2d6', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), bahanSorotNpc = bahanSorot.clone(), bahanEkor = new THREE.SpriteMaterial({ map: pijarTex, color: '#ff3040', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const sorot = new THREE.Mesh(new THREE.PlaneGeometry(6, 15), bahanSorot); sorot.rotation.x = -PI / 2; sorot.position.set(0, 0.035, -10); vip.add(sorot);
  const cahaya = new THREE.PointLight('#ff2f45', 0, 26, 1.6), cM = new THREE.Color('#ff2f45'), cB = new THREE.Color('#2f7bff'); adegan.add(cahaya);
  const genang = ['#ff2f45', '#2f7bff'].map((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(15, 20), new THREE.MeshBasicMaterial({ map: pijarTex, color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(i ? 3 : -3, 0.04, 0); adegan.add(m); return m; });

  // ===== jalan dan kota =====
  const uGulir = { value: 0 }, jalanB = bahanJalan({ aspal: tekstur('aspal', true, 1, 1, mutu === 'tinggi' ? 16 : 2), data: tekstur('data', false, 1, 1, mutu === 'tinggi' ? 8 : 1) }, uGulir, uMalam);
  const jalan = new THREE.Mesh(new THREE.PlaneGeometry(BAHU * 2, 300), jalanB.bahan); jalan.rotation.x = -PI / 2; jalan.position.z = -125; jalan.receiveShadow = true; adegan.add(jalan);
  // kilau lampu di aspal basah (mode Lancar) atau pantulan cermin sungguhan (mode Tinggi)
  const kilau = buatKilau(72, jalanB.un); adegan.add(kilau.mesh);
  const hujan = buatHujan(); adegan.add(hujan.mesh); let hujanK = 0, basahK = 0, mendungL = -1;
  const tanah = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), kusam('#39445a')); tanah.rotation.x = -PI / 2; tanah.position.set(0, -0.06, -120); adegan.add(tanah);

  // ===== gedung: lihat gedung3d.js =====
  const isiKota = buatKota(BAHU + 15.5, uMalam, tekstur('dinding', false, 1, 1, 1));

  // ===== POHON TROPIS REALISTIS (Trembesi, Angsana, Palem + goyangan angin, InstancedMesh) =====
  const uAnginPohon = { value: 0 };
  const daun = (warna, lain, kuat = 0.045) => {
    const goyang = (shader) => {
      shader.uniforms.uWindTime = uAnginPohon;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 instPos = vec4(0.0, 0.0, 0.0, 1.0);
          #ifdef USE_INSTANCING
            instPos = instanceMatrix * instPos;
          #endif
          float ph = uWindTime * 1.65 + instPos.x * 0.45 + instPos.z * 0.25 + position.y * 0.85;
          float amp = max(0.0, position.y - 1.5) * ${kuat.toFixed(4)};
          transformed.x += sin(ph) * amp;
          transformed.z += cos(ph * 0.82) * amp * 0.65;`);
    };
    goyang.kuat = kuat; return kusam(warna, lain, goyang);
  };

  const kulitKayuTex = bidang(128, 256, (x, w, h) => {
    x.fillStyle = '#4f3b2f'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      x.fillStyle = Math.random() < 0.5 ? 'rgba(25,16,12,0.38)' : 'rgba(128,104,84,0.22)';
      x.fillRect(Math.random() * w, Math.random() * h, acak(1.5, 4), acak(18, 55));
    }
  });
  kulitKayuTex.wrapS = kulitKayuTex.wrapT = THREE.RepeatWrapping;

  const kulitPalemTex = bidang(128, 256, (x, w, h) => {
    x.fillStyle = '#6c5a4a'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) {
      x.fillStyle = 'rgba(30,22,16,0.42)'; x.fillRect(0, y, w, 3);
      x.fillStyle = 'rgba(165,145,120,0.18)'; x.fillRect(0, y + 3, w, 2);
    }
  });
  kulitPalemTex.wrapS = kulitPalemTex.wrapT = THREE.RepeatWrapping;

  const daunTex = bidang(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * PI * 2, rad = Math.pow(Math.random(), 0.65) * 95;
      const cx = w / 2 + Math.cos(a) * rad, cy = h / 2 + Math.sin(a) * rad;
      x.save(); x.translate(cx, cy); x.rotate(Math.random() * PI);
      x.fillStyle = pilih(['#2c5d3f', '#387049', '#254d35', '#447d50']);
      x.beginPath(); x.ellipse(0, 0, acak(12, 24), acak(6, 13), 0, 0, PI * 2); x.fill();
      x.restore();
    }
  });

  const bahanKayu = kusam('#ffffff', { map: kulitKayuTex });
  const bahanKayuPalem = kusam('#ffffff', { map: kulitPalemTex });
  const bahanDaunTrembesi = daun('#47784f', { map: daunTex, alphaTest: 0.42, side: THREE.DoubleSide }, 0.038);
  const bahanDaunAngsana = daun('#538756', { map: daunTex, alphaTest: 0.42, side: THREE.DoubleSide }, 0.044);
  const bahanDaunPalem = daun('#3c7247', { side: THREE.DoubleSide }, 0.058);

  function rumpunOrganik(cx, cy, cz, rx, ry, rz, jumlah = 5) {
    const out = [];
    for (let i = 0; i < jumlah; i++) {
      const g = new THREE.DodecahedronGeometry(1, 1);
      const pos = g.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const vx = pos.getX(v), vy = pos.getY(v), vz = pos.getZ(v);
        const n = 0.78 + 0.34 * Math.sin(vx * 4.7 + i * 2.1) * Math.cos(vy * 5.3 - vz * 4.1);
        pos.setXYZ(v, vx * n, vy * n, vz * n);
      }
      g.computeVertexNormals();
      const ang = (i / jumlah) * PI * 2 + 0.3;
      const dist = i === 0 ? 0 : 0.48;
      g.scale(rx * (i === 0 ? 0.85 : 0.62), ry * (i === 0 ? 0.82 : 0.58), rz * (i === 0 ? 0.85 : 0.62));
      g.translate(cx + Math.cos(ang) * rx * dist, cy + (i === 0 ? ry * 0.25 : (i % 2 ? -0.1 : 0.12)), cz + Math.sin(ang) * rz * dist);
      out.push(g);
    }
    return out;
  }

  function buatModelPohon() {
    const btT = [new THREE.CylinderGeometry(0.24, 0.38, 3.2, 7).translate(0, 1.6, 0)];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.4;
      const c = new THREE.CylinderGeometry(0.09, 0.19, 2.5, 6);
      c.translate(0, 1.25, 0); c.rotateZ(0.62); c.rotateY(a); c.translate(0, 2.85, 0);
      btT.push(c);
    }
    const dnT = [
      ...rumpunOrganik(0, 5.2, 0, 2.7, 1.05, 2.7, 6),
      ...rumpunOrganik(0.8, 4.7, 0.6, 1.6, 0.75, 1.6, 4),
      ...rumpunOrganik(-0.9, 4.8, -0.5, 1.6, 0.75, 1.6, 4),
    ];

    const btA = [new THREE.CylinderGeometry(0.18, 0.28, 3.8, 7).translate(0, 1.9, 0)];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + 0.2;
      const c = new THREE.CylinderGeometry(0.07, 0.14, 2.2, 6);
      c.translate(0, 1.1, 0); c.rotateZ(0.42); c.rotateY(a); c.translate(0, 3.4, 0);
      btA.push(c);
    }
    const dnA = [
      ...rumpunOrganik(0, 6.2, 0, 2.0, 1.35, 2.0, 5),
      ...rumpunOrganik(0.6, 5.0, -0.5, 1.5, 0.95, 1.5, 4),
      ...rumpunOrganik(-0.6, 5.2, 0.5, 1.4, 0.9, 1.4, 4),
    ];

    const btP = [];
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.CylinderGeometry(0.16 - s * 0.015, 0.19 - s * 0.015, 1.52, 7);
      seg.rotateZ(-s * 0.063);
      seg.translate(s * s * 0.045, 0.75 + s * 1.42, 0);
      btP.push(seg);
    }
    const dnP = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2;
      const pelepah = new THREE.PlaneGeometry(0.75, 2.6, 2, 5);
      const pos = pelepah.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const px = pos.getX(v), py = pos.getY(v) + 1.3;
        const t = py / 2.6;
        const lebarD = Math.sin(t * PI) * (1.0 - t * 0.25);
        const lengkung = -t * t * 1.15;
        pos.setXYZ(v, px * lebarD, py * 0.55 + lengkung, -py * 0.85);
      }
      pelepah.computeVertexNormals();
      pelepah.rotateX(-0.2 + (i % 2) * 0.22);
      pelepah.rotateY(a);
      pelepah.translate(0.72, 7.1, 0);
      dnP.push(pelepah);
    }

    return {
      trembesi: { bt: gabungGeo(btT), dn: gabungGeo(dnT) },
      angsana: { bt: gabungGeo(btA), dn: gabungGeo(dnA) },
      palem: { bt: gabungGeo(btP), dn: gabungGeo(dnP) },
    };
  }
  const M_POHON = buatModelPohon();

  // ===== NPC PEJALAN KAKI DI TROTOAR (Memfoto, Acuh, Jalan Sambil Dengerin Musik) =====
  const G_NPC = {
    torso: new THREE.BoxGeometry(0.36, 0.52, 0.2),
    pinggul: new THREE.BoxGeometry(0.32, 0.14, 0.19),
    leher: new THREE.CylinderGeometry(0.055, 0.062, 0.09, 8),
    kepala: new THREE.SphereGeometry(0.115, 12, 10),
    rambut: new THREE.SphereGeometry(0.122, 10, 8, 0, PI * 2, 0, PI * 0.62),
    kaki: new THREE.CapsuleGeometry(0.058, 0.62, 3, 6).translate(0, -0.37, 0),
    sepatu: new THREE.BoxGeometry(0.095, 0.08, 0.2).translate(0, -0.74, -0.04),
    lengan: new THREE.CapsuleGeometry(0.045, 0.44, 3, 6).translate(0, -0.26, 0),
    tangan: new THREE.SphereGeometry(0.044, 6, 6).translate(0, -0.52, 0),
    hp: new THREE.BoxGeometry(0.09, 0.16, 0.018),
    layarHp: new THREE.PlaneGeometry(0.075, 0.135),
    headband: new THREE.TorusGeometry(0.125, 0.016, 6, 14, PI),
    earcup: new THREE.CylinderGeometry(0.048, 0.048, 0.032, 10).rotateZ(PI / 2),
  };
  const M_NPC = {
    kulit: ['#d8a47f', '#be845b', '#e5ba9a'].map((c) => std(c, 0.82)),
    baju: ['#3b6ea5', '#d24d57', '#e6a73c', '#45896b', '#e4e7f0', '#6d5bd0', '#c46d4e', '#2d3b55'].map((c) => std(c, 0.85)),
    celana: ['#202636', '#3a4661', '#4b433b', '#1b1f2b'].map((c) => std(c, 0.88)),
    rambut: ['#191820', '#382720', '#7e4352', '#263f54'].map((c) => std(c, 0.85)),
    hp: std('#181c26', 0.35, 0.5),
    layar: nyala('#bfe6ff'),
    headphone: std('#1c202c', 0.45, 0.2),
    headphoneAksen: ['#e84a5f', '#3da5ff', '#f5b841'].map((c) => std(c, 0.35, 0.3)),
  };

  const npcTrotoar = [];
  function buatNpcTrotoar(peran, sisiJalan, zAwal) {
    const g = new THREE.Group();
    const kulitM = pilih(M_NPC.kulit);
    const bajuM = pilih(M_NPC.baju);
    const celanaM = pilih(M_NPC.celana);
    const rambutM = pilih(M_NPC.rambut);

    const pinggul = new THREE.Mesh(G_NPC.pinggul, celanaM); pinggul.position.y = 0.82;
    const badan = new THREE.Group(); badan.position.y = 0.88;
    const torso = new THREE.Mesh(G_NPC.torso, bajuM); torso.position.y = 0.26;
    const leher = new THREE.Mesh(G_NPC.leher, kulitM); leher.position.y = 0.56;

    const kepalaG = new THREE.Group(); kepalaG.position.y = 0.69;
    const kepala = new THREE.Mesh(G_NPC.kepala, kulitM);
    const rambut = new THREE.Mesh(G_NPC.rambut, rambutM); rambut.position.y = 0.015;
    kepalaG.add(kepala, rambut);

    if (peran === 'musik') {
      const band = new THREE.Mesh(G_NPC.headband, M_NPC.headphone);
      band.position.y = 0.02;
      const aksen = pilih(M_NPC.headphoneAksen);
      const cupL = new THREE.Mesh(G_NPC.earcup, aksen); cupL.position.set(-0.125, 0.01, 0);
      const cupR = new THREE.Mesh(G_NPC.earcup, aksen); cupR.position.set(0.125, 0.01, 0);
      kepalaG.add(band, cupL, cupR);
    }

    badan.add(torso, leher, kepalaG);

    const buatKaki = (sx) => {
      const kg = new THREE.Group(); kg.position.set(sx * 0.095, 0.78, 0);
      kg.add(new THREE.Mesh(G_NPC.kaki, celanaM), new THREE.Mesh(G_NPC.sepatu, B.sepatu));
      return kg;
    };
    const kakiL = buatKaki(-1), kakiR = buatKaki(1);

    const buatLengan = (sx) => {
      const lg = new THREE.Group(); lg.position.set(sx * 0.22, 0.48, 0);
      lg.add(new THREE.Mesh(G_NPC.lengan, bajuM), new THREE.Mesh(G_NPC.tangan, kulitM));
      return lg;
    };
    const lenganL = buatLengan(-1), lenganR = buatLengan(1);
    badan.add(lenganL, lenganR);

    let kilat = null;
    if (peran === 'foto') {
      lenganL.rotation.set(1.25, 0, 0.24);
      lenganR.rotation.set(1.25, 0, -0.24);
      const hp = new THREE.Mesh(G_NPC.hp, M_NPC.hp);
      hp.position.set(0, 0.56, -0.46);
      const layar = new THREE.Mesh(G_NPC.layarHp, M_NPC.layar);
      layar.position.set(0, 0.56, -0.449);
      kilat = pijar('#ffffff', 1.35, 0, true);
      kilat.position.set(0, 0.58, -0.5);
      badan.add(hp, layar, kilat);
    } else if (peran === 'acuh') {
      if (Math.random() < 0.55) {
        lenganL.rotation.set(0.55, 0, 0.22);
        lenganR.rotation.set(0.55, 0, -0.22);
        kepalaG.rotation.x = -0.35;
        const hp = new THREE.Mesh(G_NPC.hp, M_NPC.hp);
        hp.position.set(0, 0.24, -0.34); hp.rotation.x = -0.65;
        const layar = new THREE.Mesh(G_NPC.layarHp, M_NPC.layar);
        layar.position.set(0, 0.248, -0.332); layar.rotation.x = -0.65;
        badan.add(hp, layar);
      } else {
        lenganL.rotation.set(0.2, 0, 0.12);
        lenganR.rotation.set(0.2, 0, -0.12);
      }
    }

    g.add(pinggul, badan, kakiL, kakiR);
    const skala = acak(0.94, 1.06);
    g.scale.setScalar(skala);

    // ringkas: bagian yang tidak bergerak sendiri-sendiri jadi satu mesh
    if (peran === 'musik') { for (const b of [kepalaG, kakiL, kakiR, lenganL, lenganR]) padatkan(b); padatkan(badan, [kepalaG, lenganL, lenganR]); } else { padatkan(badan); padatkan(g, [badan]); }

    const xPos = peran === 'foto'
      ? sisiJalan * acak(BAHU + 0.65, BAHU + 1.45)
      : sisiJalan * acak(BAHU + 1.35, BAHU + 2.75);
    g.position.set(xPos, 0.16, zAwal);

    const arahJalan = pilih([-1, 1]);
    if (peran === 'foto') {
      g.rotation.y = (sisiJalan > 0 ? PI / 2 : -PI / 2) + acak(-0.22, 0.22);
    } else if (peran === 'acuh') {
      g.rotation.y = (sisiJalan > 0 ? -PI / 2 : PI / 2) + acak(-0.7, 0.7);
    } else {
      g.rotation.y = arahJalan > 0 ? PI : 0;
    }

    const info = {
      g, badan, kepalaG, kakiL, kakiR, lenganL, lenganR, kilat,
      peran, arahJalan, kecepatan: acak(1.05, 1.45),
      fase: acak(0, PI * 2), ryDasar: g.rotation.y,
    };
    npcTrotoar.push(info);
    return g;
  }

  // ===== akhir permainan: pejabat turun, warga berkumpul mengelilinginya =====
  const PUSAT_Z = -6; // titik kumpul, di depan mobil K 1
  function orang({ baju, celana, kulit, rambut, tambahan }) {
    const g = new THREE.Group(), badan = new THREE.Group(), M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
    badan.add(M(G_NPC.pinggul, celana, 0, 0.82, 0), M(G_NPC.torso, baju, 0, 1.14, 0), M(G_NPC.leher, kulit, 0, 1.44, 0), M(G_NPC.kepala, kulit, 0, 1.57, 0));
    if (rambut) badan.add(M(G_NPC.rambut, rambut, 0, 1.585, 0));
    tambahan?.(badan, M); padatkan(badan);
    const anggota = (x, y, a, b) => { const q = new THREE.Group(); q.position.set(x, y, 0); q.add(new THREE.Mesh(...a), new THREE.Mesh(...b)); padatkan(q); return q; };
    const kaki = [-1, 1].map((a) => anggota(a * 0.095, 0.78, [G_NPC.kaki, celana], [G_NPC.sepatu, B.sepatu])), tangan = [-1, 1].map((a) => anggota(a * 0.22, 1.36, [G_NPC.lengan, baju], [G_NPC.tangan, kulit]));
    badan.add(...tangan); g.add(badan, ...kaki); return { g, badan, kaki, tangan };
  }
  const demo = new THREE.Group(); demo.visible = false; adegan.add(demo);
  const jas = std('#1d2540', 0.6), seragam = { baju: jas, celana: jas, kulit: M_NPC.kulit[0], tambahan: (b, M) => b.add(
    M(new THREE.BoxGeometry(0.13, 0.36, 0.02), std('#f4f6fb', 0.7), 0, 1.2, -0.101), M(new THREE.BoxGeometry(0.05, 0.3, 0.02), std('#c93645', 0.6), 0, 1.19, -0.113),
    M(new THREE.CylinderGeometry(0.118, 0.124, 0.12, 18), std('#0c0e16', 0.9), 0, 1.665, 0), M(new THREE.BoxGeometry(0.04, 0.03, 0.01), std('#ffd45e', 0.3, 0.8), 0.1, 1.27, -0.104)) }, pejabat = orang(seragam);
  pejabat.g.scale.setScalar(1.12); demo.add(pejabat.g);
  const pintu = new THREE.Group(); { const k = new Rakit(); k.kotak('hitam', 0.06, 0.56, 1.05, 0, 0.7, 0.52).kotak('kaca', 0.04, 0.36, 0.9, 0.02, 1.14, 0.5).kotak('krom', 0.02, 0.03, 0.2, -0.04, 0.86, 0.85); pintu.add(k.jadi(B)); } pintu.position.set(0.99, 0, -0.5); pintu.visible = false; vip.add(pintu);
  const tulisPoster = (baris) => new THREE.MeshBasicMaterial({ color: '#d2d2d2', side: THREE.DoubleSide, toneMapped: false, map: bidang(384, 224, (x, w, h) => { x.fillStyle = '#fdfbf3'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c93645'; x.lineWidth = 10; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#151e3f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 56px "League Spartan", sans-serif'; baris.forEach((b, i) => x.fillText(b, w / 2, h / 2 + 5 + (i - (baris.length - 1) / 2) * 64)); }) });
  const POSTER = { GAMEOVER: [['JALAN MILIK', 'RAKYAT'], ['ANTRE DONG,', 'PAK!'], ['STOP', 'TOT TOT'], ['DENGERIN', 'KAMI']], SAMPAI: [['SELAMAT', 'DATANG'], ['TERIMA', 'KASIH, PAK'], ['PEJABAT', 'SANTUN'], ['JALAN', 'BERSAMA']] };
  for (const k in POSTER) POSTER[k] = POSTER[k].map(tulisPoster);
  const geoPoster = new THREE.PlaneGeometry(1.2, 0.7), geoGagang = new THREE.CylinderGeometry(0.02, 0.02, 1.1, 6), bahanGagang = std('#a77b4d', 0.9);
  const warga = Array.from({ length: 22 }, (_, i) => {
    const w = orang({ baju: M_NPC.baju[i % M_NPC.baju.length], celana: pilih(M_NPC.celana), kulit: pilih(M_NPC.kulit), rambut: pilih(M_NPC.rambut) });
    w.g.scale.setScalar(acak(0.95, 1.08));
    // melingkar dua baris; sisi yang menghadap kamera dibiarkan terbuka supaya pejabatnya kelihatan
    const luar = i >= 9, n = luar ? 13 : 9, j = luar ? i - 9 : i, buka = luar ? 0.62 : 0.72, sudut = 0.42 + buka + (j / (n - 1)) * (PI * 2 - buka * 2), rad = (luar ? 3.35 : 2.05) + acak(-0.15, 0.2);
    w.tx = Math.sin(sudut) * rad; w.tz = Math.cos(sudut) * rad; w.fase = acak(0, 6); w.tunda = acak(0, 1.1) + (luar ? 0.5 : 0);
    if (luar && j % 3 === 1) { // pembawa poster
      w.poster = new THREE.Group(); const gagang = new THREE.Mesh(geoGagang, bahanGagang), kertas = new THREE.Mesh(geoPoster, POSTER.GAMEOVER[0]); gagang.position.y = 2; kertas.position.y = 2.75; w.poster.add(gagang, kertas); w.kertas = kertas; w.nomor = ((j - 1) / 3) | 0; demo.add(w.poster);
    }
    demo.add(w.g); return w;
  });
  const bayangOrang = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.95).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: pijarTex, color: '#05070f', transparent: true, opacity: 0.55, depthWrite: false }), warga.length + 1); bayangOrang.frustumCulled = false; demo.add(bayangOrang);
  // ===== dada dada: pejabat berdiri di atap K 1, dan "asasin" bersenjata telur, tomat, sandal, atau pistol air =====
  // Badannya bersendi (pinggang, leher, bahu, siku, pergelangan) dan digerakkan pegas, supaya luwes dan tidak seperti boneka.
  // isi lubang: plafon terang setebal atap, dinding kabin, dan lantai gelap. Kaca atapnya bergeser ke belakang.
  const bukaan = new THREE.Group(), kacaGeser = new THREE.Group(); {
    const k = new Rakit(), { x, p, z } = LUBANG, X = x + 0.02, P = p + 0.02, sisi = (bahan, y0, y1) => { const t = y1 - y0, y = (y0 + y1) / 2; k.tambah(bahan, new THREE.PlaneGeometry(X * 2, t), 0, y, z - P).tambah(bahan, new THREE.PlaneGeometry(X * 2, t), 0, y, z + P, 0, PI).tambah(bahan, new THREE.PlaneGeometry(P * 2, t), -X, y, z, 0, PI / 2).tambah(bahan, new THREE.PlaneGeometry(P * 2, t), X, y, z, 0, -PI / 2); };
    const warna = { plafon: std('#d9c7ae', 0.9), kulit: std('#5b4032', 0.8), lantai: std('#171210', 1), kaca: std('#0b1424', 0.08, 0.6), lis: std('#8d95a5', 0.3, 0.8) };
    sisi('plafon', 1.4, 1.472); sisi('kulit', 1.04, 1.4); k.tambah('lantai', new THREE.PlaneGeometry(X * 2, P * 2), 0, 1.045, z, -PI / 2); bukaan.add(k.jadi(warna));
    const q = new THREE.BoxGeometry(0.6, 0.014, 0.15, 8, 1, 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) - 0.08 * a.getX(i) ** 2); kacaGeser.add(new Rakit().tambah('kaca', q).kotak('lis', 0.58, 0.01, 0.012, 0, 0.003, -0.078).jadi(warna)); bukaan.add(kacaGeser);
  }
  bukaan.visible = false; vip.add(bukaan);
  const diAtap = (() => {
    const kulit = seragam.kulit, putih = std('#f4f6fb', 0.7), peci = std('#0c0e16', 0.9), M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
    const sendi = (induk, x, y, z, ...bentuk) => { const q = new THREE.Group(), isi = new THREE.Group(); q.position.set(x, y, z); isi.add(...bentuk); padatkan(isi); q.add(isi); induk.add(q); return q; };
    const g = new THREE.Group(), profil = [[0.15, -0.02], [0.152, 0.02], [0.17, 0.16], [0.186, 0.32], [0.18, 0.41], [0.135, 0.475], [0.07, 0.515], [0, 0.52]].map(([a, b]) => new THREE.Vector2(a, b));
    const badan = sendi(g, 0, 0, 0, M(new THREE.LatheGeometry(profil, 20).scale(1.08, 1, 0.66), jas), M(new THREE.CylinderGeometry(0.152, 0.158, 0.46, 20).scale(1.08, 1, 0.66), std('#141b33', 0.8), 0, -0.24, 0), ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.072, 12, 10), jas, a * 0.185, 0.41, 0)),
      M(new THREE.CylinderGeometry(0.064, 0.074, 0.05, 14), putih, 0, 0.525, 0), M(new THREE.CylinderGeometry(0.052, 0.056, 0.1, 12), kulit, 0, 0.565, 0),
      M(new THREE.BoxGeometry(0.11, 0.2, 0.02).rotateX(0.05), putih, 0, 0.37, -0.115), M(new THREE.BoxGeometry(0.042, 0.24, 0.02).rotateX(0.03), std('#c93645', 0.6), 0, 0.33, -0.125), M(new THREE.BoxGeometry(0.04, 0.03, 0.01), std('#ffd45e', 0.3, 0.8), 0.09, 0.36, -0.115));
    const kepala = sendi(badan, 0, 0.6, 0, M(new THREE.SphereGeometry(0.115, 18, 14).scale(0.94, 1.12, 1), kulit, 0, 0.1, 0), ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.026, 8, 6).scale(0.6, 1.2, 1), kulit, a * 0.11, 0.09, 0.008)),
      M(new THREE.SphereGeometry(0.119, 16, 10, 0, PI, PI * 0.28, PI * 0.36).scale(0.95, 1.08, 1), std('#17181f', 0.95), 0, 0.105, 0.003), M(new THREE.SphereGeometry(0.02, 8, 6).scale(0.8, 1, 1.2), kulit, 0, 0.09, -0.118), ...[-1, 1].map((a) => M(new THREE.SphereGeometry(0.0105, 8, 6), peci, a * 0.04, 0.115, -0.101)), M(new THREE.BoxGeometry(0.05, 0.009, 0.01), std('#8a3b34', 0.8), 0, 0.045, -0.108),
      M(new THREE.CylinderGeometry(0.108, 0.116, 0.105, 24).scale(1, 1, 1.1), peci, 0, 0.21, 0));
    const lengan = [-1, 1].map((a) => {
      const bahu = sendi(badan, a * 0.2, 0.405, 0, M(new THREE.CapsuleGeometry(0.05, 0.19, 5, 12).translate(0, -0.13, 0), jas)), siku = sendi(bahu, 0, -0.265, 0, M(new THREE.CapsuleGeometry(0.044, 0.15, 5, 12).translate(0, -0.1, 0), jas), M(new THREE.CylinderGeometry(0.04, 0.042, 0.03, 12), putih, 0, -0.215, 0));
      const telapak = sendi(siku, 0, -0.235, 0, M(new THREE.CapsuleGeometry(0.04, 0.03, 4, 10).scale(1, 1, 0.5), kulit, 0, -0.045, 0), ...[-1.5, -0.5, 0.5, 1.5].map((k) => M(new THREE.CapsuleGeometry(0.0105, 0.055, 3, 6).rotateZ(k * 0.09), kulit, k * 0.021, -0.115 + Math.abs(k) * 0.005, 0)), M(new THREE.CapsuleGeometry(0.012, 0.035, 3, 6).rotateZ(-a * 0.8), kulit, -a * 0.052, -0.055, 0));
      telapak.scale.setScalar(1.25); return { bahu, siku, telapak };
    });
    g.scale.setScalar(1.25); g.position.z = LUBANG.z; g.visible = false; vip.add(g); return { g, badan, kepala, lengan };
  })();
  const WARNA_SENJATA = { telur: '#fff1c9', tomat: '#e0302f', sandal: '#3da5ff', air: '#9fdcff' };
  function senjata(jenis) {
    const g = new THREE.Group(), M = (geo, c, x = 0, y = 0, z = 0, kasar = 0.5) => { const m = new THREE.Mesh(geo, std(c, kasar)); m.position.set(x, y, z); g.add(m); };
    if (jenis === 'telur') M(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.3, 1), '#fff4dc');
    else if (jenis === 'tomat') { M(new THREE.SphereGeometry(0.2, 14, 10).scale(1, 0.86, 1), '#e0302f', 0, 0, 0, 0.3); M(new THREE.ConeGeometry(0.1, 0.07, 5), '#3d8b4a', 0, 0.18, 0); }
    else if (jenis === 'sandal') { M(new THREE.CapsuleGeometry(0.13, 0.32, 4, 12).rotateX(PI / 2).scale(1, 0.34, 1), '#f4f6fb'); M(new THREE.CapsuleGeometry(0.115, 0.3, 4, 12).rotateX(PI / 2).scale(1, 0.34, 1), '#3da5ff', 0, 0.03, 0); for (const a of [-1, 1]) M(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 6).rotateX(PI / 2 - 0.35).rotateY(a * 0.42), '#1f4ec2', a * 0.055, 0.09, -0.02); }
    else M(new THREE.CapsuleGeometry(0.06, 1.5, 4, 8).rotateX(PI / 2), '#9fdcff', 0, 0, 0, 0.1);
    padatkan(g); return g;
  }
  const peluru = Object.fromEntries(Object.keys(WARNA_SENJATA).map((n) => { const m = senjata(n); m.visible = false; adegan.add(m); return [n, m]; }));
  const asasin = orang({ baju: std('#5a4691', 0.8), celana: M_NPC.celana[0], kulit: M_NPC.kulit[1], tambahan: (b, M) => b.add(
    M(new THREE.SphereGeometry(0.15, 14, 10), std('#4a3a7a', 0.85), 0, 1.595, 0.035), M(new THREE.BoxGeometry(0.2, 0.055, 0.03), std('#0b0d14', 0.15, 0.4), 0, 1.6, -0.112), M(new THREE.BoxGeometry(0.19, 0.09, 0.05), std('#e23b45', 0.7), 0, 1.515, -0.1)) });
  asasin.g.scale.setScalar(1.5); const pistol = new THREE.Group(); { const M = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, std(c, 0.4)); m.position.set(x, y, z); pistol.add(m); }; M(new THREE.BoxGeometry(0.07, 0.34, 0.1), '#35c46a', 0, -0.68, 0); M(new THREE.BoxGeometry(0.06, 0.1, 0.16), '#35c46a', 0, -0.55, 0.09); M(new THREE.SphereGeometry(0.085, 10, 8), '#ff9a2e', 0, -0.62, -0.1); padatkan(pistol); } asasin.tangan[1].add(pistol);
  const pertanda = pijar('#ff4d5e', 3.4, 0.55), tapak = new THREE.Mesh(geoTapak(), new THREE.MeshBasicMaterial({ color: '#ff5a68', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); pertanda.position.y = 1.2; tapak.position.y = 0.05; asasin.g.add(pertanda, tapak); asasin.g.visible = false; adegan.add(asasin.g);
  function geoTapak() { return new THREE.RingGeometry(0.62, 0.78, 32).rotateX(-PI / 2); }
  const PERCIK = 18, percik = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 0), std('#ffffff', 0.5), PERCIK), butir = Array.from({ length: PERCIK }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() })); percik.frustumCulled = false; percik.visible = false; adegan.add(percik);
  // belepotan di peci dan bahu, lengkap dengan lelehannya
  const noda = std('#ffffff', 0.35), kuning = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8).scale(1, 0.7, 1), std('#ffc23a', 0.3)), nodaPeci = new THREE.Mesh(mergeGeometries([new THREE.SphereGeometry(0.1, 14, 8).scale(1, 0.32, 1).translate(0.02, 0.275, 0), ...[0.3, 1.3, 2.4, 3.3, 4.4, 5.5].map((a, i) => new THREE.CapsuleGeometry(0.018, 0.05 + (i % 3) * 0.03, 3, 6).translate(Math.sin(a) * 0.118, 0.245 - (i % 3) * 0.014, Math.cos(a) * 0.118))]), noda), nodaBahu = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8).scale(1, 0.4, 0.9), noda);
  kuning.position.set(0.03, 0.315, 0.01); nodaBahu.position.set(0, 0.465, 0.02); diAtap.kepala.add(nodaPeci, kuning); diAtap.badan.add(nodaBahu); const sandalNoda = senjata('sandal'); sandalNoda.position.set(0, 0.31, 0); sandalNoda.rotation.y = 0.7; diAtap.kepala.add(sandalNoda);
  beriBayang(diAtap.g); beriBayang(asasin.g);
  // pegas teredam: geraknya mulai dan berhenti pelan, dan boleh berubah arah di tengah jalan tanpa loncat
  const pegas = () => ({ x: 0, v: 0 }), ayunkan = (o, ke, cepat, redam, dt) => { for (let sisa = dt; sisa > 0; sisa -= 1 / 120) { const h = Math.min(sisa, 1 / 120); o.v += (cepat * cepat * (ke - o.x) - 2 * redam * cepat * o.v) * h; o.x += o.v * h; } return o.x; };
  const gNaik = pegas(), gToleh = pegas(), gKepala = pegas(), gTangan = pegas(), gKaget = pegas(), gMiring = pegas(), gAtap = pegas(), antara = (a, b, t) => a + (b - a) * t;
  let naikA = 0, lamaDada = 0, arahDada = 1, arahLempar = 1, kenaLalu = 0, percikT = 0; const pL = new THREE.Vector3(), pK = new THREE.Vector3();
  function gambarDada(s, dtDetik, halus, vx) {
    // pejabat di atap: atapnya terbuka, dia berdiri sambil menegakkan badan, lalu menyapa satu sisi dan menoleh pelan ke sisi lain
    const berdiri = s.dada > 0; if (berdiri && lamaDada === 0) arahDada = -arahDada; lamaDada = berdiri ? lamaDada + dtDetik : 0;
    if (s.asasin) arahLempar = s.asasin.sisi;
    const n = ayunkan(gNaik, berdiri ? 1 : 0, berdiri ? 7.5 : 12, berdiri ? 0.82 : 1, dtDetik); naikA = Math.min(1, Math.max(0, n)); const buka = ayunkan(gAtap, berdiri || n > 0.12 ? 1 : 0, 14, 1, dtDetik), tampak = berdiri || n > 0.015 || buka > 0.01; diAtap.g.visible = bukaan.visible = tampak;
    if (tampak) {
      const kena = !!s.noda && berdiri, sapu = Math.cos(PI * mulus((lamaDada - 0.45) / 2.1)), t = ayunkan(gToleh, kena ? arahLempar * 0.75 : berdiri ? arahDada * sapu * 0.72 : 0, kena ? 8 : 3.6, 1, dtDetik), kp = ayunkan(gKepala, kena ? arahLempar * 0.45 : berdiri ? arahDada * sapu * 0.78 : 0, kena ? 9 : 4.6, 1, dtDetik);
      const L = ayunkan(gTangan, berdiri && n > 0.5 ? 1 : 0, berdiri ? 7 : 16, berdiri ? 0.8 : 1, dtDetik), K = ayunkan(gKaget, kena || (s.noda && !berdiri) ? 1 : 0, 13, tenang ? 1 : 0.55, dtDetik), m = ayunkan(gMiring, Math.max(-0.2, Math.min(0.2, vx * 1.6)), 6, 0.45, dtDetik), jongkok = 1 - naikA;
      diAtap.g.position.y = antara(0.2, 1.52, n) + (tenang ? 0 : Math.sin(wk * 2.3) * 0.006);
      diAtap.g.rotation.z = m; diAtap.badan.rotation.set(-0.5 * jongkok - 0.05 + 0.3 * K, t, 0); // minus = condong ke depan
      const w = wk * (tenang ? 5 : 10.5), lambai = Math.sin(w) * L * (1 - Math.min(1, K)), angguk = Math.max(0, Math.sin(lamaDada * 2.6 - 0.8)) * 0.12 * L;
      diAtap.kepala.rotation.set(0.42 * jongkok - angguk + 0.18 * K, kp + (tenang ? 0 : Math.sin(wk * 24) * 0.07 * K), lambai * 0.03 - t * 0.12);
      const [kiri, kanan] = diAtap.lengan, k1 = Math.min(1, Math.max(0, K)), sendikan = (q, x, z) => q.rotation.set(x, 0, z);
      // tangan kanan: siku terangkat, yang melambai lengan bawahnya; telapak menyusul sedikit terlambat
      sendikan(kanan.bahu, antara(antara(0.35, 0.22, L), 1.75, k1), antara(antara(0.06, 1.95, L) + lambai * 0.07, -0.12, k1)); sendikan(kanan.siku, antara(antara(1.9, 0.05, L), 1.45, k1), antara(antara(0, 1.05, L) + lambai * 0.36, -0.35, k1)); sendikan(kanan.telapak, 0, Math.sin(w - 0.9) * 0.24 * L * (1 - k1));
      // tangan kiri: bertumpu di tepi atap
      sendikan(kiri.bahu, antara(antara(0.35, 0.12, L), 1.75, k1), antara(antara(-0.06, -0.62, L), 0.12, k1)); sendikan(kiri.siku, antara(antara(1.9, 0.1, L), 1.45, k1), antara(antara(0, 0.42, L), 0.35, k1)); sendikan(kiri.telapak, antara(0, 0.9 * L, 1 - k1), 0);
      const cair = !!s.noda && s.noda !== 'sandal'; nodaPeci.visible = nodaBahu.visible = cair; kuning.visible = s.noda === 'telur'; sandalNoda.visible = s.noda === 'sandal'; if (cair) { noda.color.set(WARNA_SENJATA[s.noda]); nodaBahu.position.x = arahLempar * 0.15; }
    } else { gNaik.x = gNaik.v = gTangan.x = gTangan.v = gKaget.x = gKaget.v = gAtap.x = gAtap.v = 0; }
    uBuka.value = tampak ? Math.min(1, Math.max(0, buka)) : 0; { const zk = LUBANG.z - LUBANG.p + LUBANG.p * 2 * uBuka.value + 0.1; kacaGeser.position.set(0, tinggiAtap(0, zk) + 0.012 + 0.016 * uBuka.value, zk); }
    // asasin
    const a = s.asasin; asasin.g.visible = !!a; for (const n in peluru) peluru[n].visible = !!a && a.jenis === n && (!!a.dari || (a.fase === 'incar' && n !== 'air'));
    if (a) {
      const ax = kX(halus(a.xl, a.x)), az = kZ(halus(a.yl, a.y)), lari = a.fase === 'kabur', hx = pos.v - ax, hz = 0 - az; asasin.g.position.set(ax, Math.abs(ax) > BAHU ? 0.16 : 0.02, az); asasin.g.rotation.y = lari ? -a.sisi * PI / 2 : Math.atan2(-hx, -hz);
      const l = lari ? Math.sin(wk * 14) * 0.9 : 0, air = a.jenis === 'air', ayun = a.fase === 'lempar' ? Math.min(1, a.t / 7) : 0; asasin.kaki[0].rotation.x = l; asasin.kaki[1].rotation.x = -l;
      asasin.tangan[1].rotation.set(lari ? l * 0.8 : air ? 1.5 : 3.0 - ayun * 2 + (ayun ? 0 : Math.sin(wk * 7) * 0.12), 0, air ? 0 : 0.1); asasin.tangan[0].rotation.set(lari ? -l * 0.8 : air ? 1.4 : 0.9, 0, air ? -0.35 : 0.1); pistol.visible = air;
      pertanda.visible = tapak.visible = !lari; tapak.scale.setScalar(tenang ? 1 : 1 + Math.sin(wk * 9) * 0.1);
      const m = peluru[a.jenis];
      if (m.visible) {
        if (a.dari) {
          const q = Math.max(0, a.p - (1 - (s.alfa ?? 1)) / a.terbang), x0 = kX(a.dari.x), z0 = kZ(a.dari.y), y0 = air ? 2 : 2.9, y1 = 2.32, taruh = (v, t) => v.set(x0 + (pos.v - x0) * t, y0 + (y1 - y0) * t + 4 * t * (1 - t) * a.lengkung, z0 + (LUBANG.z - z0) * t);
          taruh(pK, q); taruh(pL, q + 0.03); m.position.copy(pK); if (air) m.lookAt(pL); else m.rotation.set(wk * 11, wk * 5, 0); m.visible = pK.y > 0.1;
        } else { m.position.set(ax + a.sisi * 0.1, 3.0, az + 0.15); m.rotation.set(0.3, 0, 0); }
      }
    }
    // percikan saat kena
    if (s.kena !== kenaLalu) { if (s.kena > kenaLalu) { percikT = 1; percik.material.color.set(WARNA_SENJATA[s.noda] || '#ffffff'); for (const b of butir) { b.p.set(pos.v + acak(-0.15, 0.15), 2.4 + acak(-0.1, 0.2), 0.2); b.v.set(acak(-2.6, 2.6), acak(0.8, 4.2), acak(-1.6, 3)); } } kenaLalu = s.kena; }
    if (percikT > 0) { percikT = Math.max(0, percikT - dtDetik * 1.25); butir.forEach((b, i) => { b.v.y -= 9 * dtDetik; b.p.addScaledVector(b.v, dtDetik); objB.position.copy(b.p); objB.rotation.set(0, 0, 0); objB.scale.setScalar(Math.min(1, percikT * 2.2)); objB.updateMatrix(); percik.setMatrixAt(i, objB.matrix); }); objB.scale.setScalar(1); percik.instanceMatrix.needsUpdate = true; } percik.visible = percikT > 0;
  }

  const mulus = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, objB = new THREE.Object3D();
  let fotoLagi = 2;
  beriBayang(demo); for (const n of npcTrotoar) beriBayang(n.g);
  let akhirW = 0, layarAkhir = '', cx = 0;
  function gambarDemo(s, dt) {
    const akhir = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI';
    if (!akhir) { if (layarAkhir) { layarAkhir = ''; demo.visible = pintu.visible = false; akhirW = 0; } return; }
    if (!layarAkhir) {
      layarAkhir = s.screen; akhirW = 0; cx = pos.v; demo.position.set(cx, 0, PUSAT_Z); demo.visible = pintu.visible = true;
      for (const w of warga) { const a = w.tx < 0 ? -1 : 1; w.x = a * acak(8.4, 10.6) - cx; w.z = w.tz + acak(-9, 5); w.jalan = 0; if (w.kertas) w.kertas.material = POSTER[s.screen][w.nomor % 4]; }
    }
    akhirW += Math.min(dt, 50) / 1000; const t = akhirW, senang = layarAkhir === 'SAMPAI', u = t - (senang ? 3.2 : 4); // massa berkumpul dulu, baru pejabatnya turun
    // pintu terbuka, pejabat keluar, lalu berjalan ke depan mobil
    pintu.rotation.y = 1.05 * mulus((u - 0.1) / 0.5) * (1 - mulus((u - 1.9) / 0.6));
    const p1 = mulus((u - 0.5) / 0.6), p2 = mulus((u - 1.1) / 1.6), P = pejabat, jx = 1.15 + p1 * 0.6, jz = 6 + 0.1; // lewat sisi yang dibiarkan terbuka oleh massa
    const lx = jx + (0 - jx) * mulus((p2 - 0.55) / 0.45), lz = jz + (0 - jz) * Math.min(1, p2 / 0.8), diam = p2 >= 1; // lewat samping mobil dulu
    P.g.visible = u > 0.5; P.g.position.set(lx, -0.35 * (1 - p1), lz);
    P.g.rotation.y = diam ? PI + 0.42 + Math.sin(t * 0.9) * 0.35 : p2 > 0.55 ? 0.7 : 0;
    const ayun = diam ? 0 : Math.sin(t * 11) * 0.6; P.kaki[0].rotation.x = ayun; P.kaki[1].rotation.x = -ayun;
    const bicara = s.celoteh.some((c) => c.siapa === 'pejabat');
    if (!diam) { P.tangan[0].rotation.set(-ayun * 0.7, 0, 0); P.tangan[1].rotation.set(ayun * 0.7, 0, 0); P.badan.rotation.x = 0; }
    else if (senang) { P.tangan[0].rotation.set(0.1, 0, 0.1); P.tangan[1].rotation.set(2.75, 0, Math.sin(t * 7) * 0.3); }
    else { // menenangkan warga; saat minta maaf, kedua tangan dirapatkan dan menunduk
      const m = bicara ? 1 : 0; P.badan.rotation.x += ((bicara ? -0.24 : 0) - P.badan.rotation.x) * 0.08;
      P.tangan.forEach((q, i) => { const a = i ? 1 : -1; q.rotation.x += ((m ? 1.35 : 0.95 + Math.sin(t * 4 + i) * 0.14) - q.rotation.x) * 0.12; q.rotation.z += ((m ? -a * 0.42 : a * 0.28) - q.rotation.z) * 0.12; });
    }
    // warga berlari dari trotoar, lalu berdiri mengelilingi
    warga.forEach((w, i) => {
      const sampai = Math.hypot(w.tx - w.x, w.tz - w.z);
      if (t > w.tunda + 0.4 && sampai > 0.06) { const v = Math.min(sampai, Math.min(dt, 50) / 1000 * (senang ? 3.6 : 4.4)); w.x += ((w.tx - w.x) / sampai) * v; w.z += ((w.tz - w.z) / sampai) * v; }
      const lari = t > w.tunda + 0.4 && sampai > 0.12, hx = lari ? w.tx - w.x : (P.g.visible ? lx : 0.8) - w.x, hz = lari ? w.tz - w.z : (P.g.visible ? lz : 5) - w.z; // menghadap mobil dulu, lalu mengikuti pejabatnya
      w.g.rotation.y = Math.atan2(-hx, -hz); const l = lari ? Math.sin(t * 13 + w.fase) * 0.8 : 0; w.kaki[0].rotation.x = l; w.kaki[1].rotation.x = -l;
      const semangat = bicara ? 0.35 : 1, loncat = lari ? Math.abs(Math.sin(t * 13 + w.fase)) * 0.06 : Math.max(0, Math.sin(t * 6 + w.fase)) * (senang ? 0.1 : 0.05) * semangat;
      w.g.position.set(w.x, loncat, w.z);
      if (lari) { w.tangan[0].rotation.set(-l * 0.8, 0, 0); w.tangan[1].rotation.set(l * 0.8, 0, 0); }
      else if (w.poster) w.tangan.forEach((q, a) => q.rotation.set(2.75, 0, a ? -0.28 : 0.28));
      else if (senang) w.tangan.forEach((q, a) => q.rotation.set(2.5 + Math.sin(t * 9 + w.fase) * 0.2, 0, (a ? -1 : 1) * 0.2));
      else { w.tangan[0].rotation.set(0.15, 0, 0); w.tangan[1].rotation.set((i % 3 ? 2.45 + Math.sin(t * 7 + w.fase) * 0.42 : 1.35 + Math.sin(t * 5 + w.fase) * 0.15) * (0.35 + 0.65 * semangat), 0, 0); } // mengepal atau menunjuk
      if (w.poster) { w.poster.position.set(w.x, loncat + Math.sin(t * 5 + w.fase) * 0.05, w.z); w.poster.rotation.y = 0.42; w.poster.rotation.z = Math.sin(t * 3 + w.fase) * 0.06; }
      objB.position.set(w.x, 0.03, w.z); objB.updateMatrix(); bayangOrang.setMatrixAt(i, objB.matrix);
    });
    objB.position.set(lx, P.g.visible ? 0.03 : -5, lz); objB.updateMatrix(); bayangOrang.setMatrixAt(warga.length, objB.matrix); bayangOrang.instanceMatrix.needsUpdate = true;
    // cahaya hangat di titik kumpul supaya jelas juga saat malam
    cahaya.color.set('#ffd9a8'); cahaya.intensity = 70 * mulus(t / 1.5); cahaya.position.set(cx + 2, 5, PUSAT_Z + 3);
  }

  const tiang = std('#5d6788', 0.5, 0.6), lampuJ = nyala('#ffe0ac'), trotoar = kusam('#c4c5cc', { map: tekstur('trotoar', true, 1, 1, mutu === 'tinggi' ? 8 : 4) }), rumput = kusam('#a9b39c', { map: tekstur('rumput', true, 1, 1, mutu === 'tinggi' ? 8 : 4), vertexColors: true }), pelataran = kusam('#8f8b94', { map: tekstur('dinding', true, 1, 1, 2) });
  const kerbTex = bidang(64, 256, (x, w, h) => { x.fillStyle = '#d9d7cf'; x.fillRect(0, 0, w, h); x.fillStyle = '#23262f'; x.fillRect(0, 0, w, h / 2); for (let i = 0; i < 260; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(20,18,16,.16)' : 'rgba(255,255,255,.07)'; x.fillRect(Math.random() * w, Math.random() * h, acak(1, 7), acak(1, 5)); } for (const y of [0, h / 2]) { x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, y, w, 2); } }); kerbTex.wrapS = kerbTex.wrapT = THREE.RepeatWrapping;
  kerbTex.anisotropy = 2; const kerb = kusam('#ffffff', { map: kerbTex });
  // kotak datar kiri dan kanan jalan dengan tekstur berukuran meter
  const lajur = (lebarL, tinggiL, xL, yL, ux, uz) => mergeGeometries([-1, 1].map((a) => { const g = new THREE.BoxGeometry(lebarL, tinggiL, POTONG).translate(a * xL, yL, 0), q = g.attributes; for (let i = 0; i < q.position.count; i++) q.uv.setXY(i, Math.abs(q.normal.getX(i)) > 0.5 ? (q.position.getY(i) * 1) / ux : (q.position.getX(i) - a * xL) / ux + 0.5, q.position.getZ(i) / uz); return g; }));
  // Helai rumput yang berdiri digabung ke geometri tanahnya, jadi tidak menambah draw call. Warnanya diambil dari tekstur yang sama.
  function rumputBerdiri(tanahG) {
    const P = [], N = [], U = [], C = [], I = [], n0 = tanahG.attributes.position.count; tanahG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n0 * 3).fill(0.92), 3));
    for (const a of [-1, 1]) for (let i = 0; i < 620; i++) {
      const x = a * (BAHU + 3.45 + 4.9 * Math.pow(Math.random(), 1.5)), z = acak(-POTONG / 2 + 0.1, POTONG / 2 - 0.1), besar = acak(0.75, 1.35), u = Math.random(), v = Math.random(), tua = acak(0.8, 1.15);
      for (let k = -1; k <= 1; k++) { const w = 0.034 * besar, h = acak(0.13, 0.27) * besar, px = x + k * 0.05, s = k * 0.09 + acak(-0.05, 0.05), q = P.length / 3; // sisi depannya menghadap kamera
        P.push(px - w, 0.14, z, px + w, 0.14, z, px + s, 0.14 + h, z + acak(-0.06, 0.06)); for (let j = 0; j < 3; j++) { N.push(0, 1, 0); U.push(u, v + j * 0.01); const c = (j === 2 ? 1.5 : 0.62) * tua; C.push(c, c, c * 0.9); } I.push(q, q + 1, q + 2); }
    }
    const g = new THREE.BufferGeometry(); for (const [n, d, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(d, k)); g.setIndex(I); return mergeGeometries([tanahG, g]);
  }
  const G_LAJUR = { tr: lajur(3.4, 0.22, BAHU + 1.7, 0.05, 3.4, 60 / 18), kr: lajur(0.2, 0.25, BAHU + 0.08, 0.05, 0.4, 2), rm: rumputBerdiri(lajur(5, 0.2, BAHU + 5.9, 0.05, 3, 3)), pl: lajur(12, 0.16, BAHU + 14.4, 0.05, 6, 6) };
  const uSorot = { value: 0 }, bahanKerucut = bahanSorotKabut(uSorot), geoKerucut = new THREE.CylinderGeometry(0.22, 3.4, 6.2, 20, 1, true).translate(0, -3.1, 0), kerucut = [];
  // lampu jalan: pendar dan genangan cahayanya makin terang saat malam
  const bahanPendar = new THREE.SpriteMaterial({ map: pijarTex, color: '#ffcf8f', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
  const bahanGenang = new THREE.MeshBasicMaterial({ map: pijarTex, color: '#ffbd70', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), geoGenang = new THREE.PlaneGeometry(19, 25).rotateX(-PI / 2);
  const G = { t: new THREE.CylinderGeometry(0.07, 0.11, 6.4, 8), l: new THREE.BoxGeometry(2, 0.08, 0.1), k: new THREE.BoxGeometry(0.7, 0.07, 0.24) };
  const papanTeks = ['ADA K 1, MOHON MINGGIR', 'AWAS TOT TOT DI BELAKANG', 'SABAR ITU LURUS TERUS'].map((t) => tulisan(t, 1024, 200, '#17694c', '#ffffff', '700 66px "League Spartan", sans-serif', '#ffffff'));
  const o = new THREE.Object3D();
  const banyak = (geo, mat, daftar) => { const m = new THREE.InstancedMesh(geo, mat, daftar.length); daftar.forEach(([x, y, z, sx = 1, sy = sx, sz = sx, ry = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; return m; };

  const bekukan = (g) => g.children.forEach((c) => { c.updateMatrix(); c.matrixAutoUpdate = false; }); // bagian yang tidak bergerak sendiri
  const potongan = Array.from({ length: JUMLAH }, (_, n) => {
    const g = new THREE.Group();
    const pTrembesi = [], pAngsana = [], pPalem = [];
    const ti = [], le = [], la = [], gn = [];
    for (const [q, b] of [['tr', trotoar], ['kr', kerb], ['rm', rumput], ['pl', pelataran]]) { const m = new THREE.Mesh(G_LAJUR[q], b); m.receiveShadow = q === 'tr' || q === 'rm'; g.add(m); }

    for (const a of [-1, 1]) {
      // NPC orang di trotoar: 1 memfoto, 1 acuh, 1 jalan sambil dengerin musik per sisi per potongan
      const peranSisi = ['foto', 'acuh', 'musik'];
      for (let i = 0; i < peranSisi.length; i++) {
        const zNpc = -POTONG / 2 + 8 + i * 19 + acak(-4, 4);
        g.add(buatNpcTrotoar(peranSisi[i], a, zNpc));
      }

      // Pohon tropis di x = 11.8 .. 14.0
      for (let i = 0; i < 6; i++) {
        const x = a * (BAHU + acak(4.6, 6.8));
        const z = -POTONG / 2 + 5 + i * 10 + acak(-2, 2);
        const ry = acak(0, PI * 2);
        const u = acak(0.82, 1.18);
        const rPohon = Math.random();
        if (rPohon < 0.42) pTrembesi.push([x, 0.1, z, u, u * acak(0.92, 1.1), u, ry]);
        else if (rPohon < 0.76) pAngsana.push([x, 0.1, z, u, u * acak(0.95, 1.15), u, ry]);
        else pPalem.push([x, 0.1, z, u * 0.95, u * acak(0.9, 1.18), u * 0.95, ry]);
      }

      // Lampu jalan
      for (let i = 0; i < 2; i++) {
        const z = -POTONG / 2 + 15 + i * 30;
        ti.push([a * (BAHU + 0.7), 3.2, z]); le.push([a * (BAHU - 0.2), 6.4, z]); la.push([a * (BAHU - 1), 6.35, z]);
        const p = new THREE.Sprite(bahanPendar); p.scale.setScalar(3.6); p.position.set(a * (BAHU - 1), 6.2, z); g.add(p); gn.push([a * (BAHU - 1.6), 0.18, z]);
      }
    }

    if (pTrembesi.length) g.add(banyak(M_POHON.trembesi.bt, bahanKayu, pTrembesi), banyak(M_POHON.trembesi.dn, bahanDaunTrembesi, pTrembesi));
    if (pAngsana.length) g.add(banyak(M_POHON.angsana.bt, bahanKayu, pAngsana), banyak(M_POHON.angsana.dn, bahanDaunAngsana, pAngsana));
    if (pPalem.length) g.add(banyak(M_POHON.palem.bt, bahanKayuPalem, pPalem), banyak(M_POHON.palem.dn, bahanDaunPalem, pPalem));
    g.add(banyak(G.t, tiang, ti), banyak(G.l, tiang, le), banyak(G.k, lampuJ, la), banyak(geoGenang, bahanGenang, gn)); const kc = banyak(geoKerucut, bahanKerucut, la); kc.visible = false; kerucut.push(kc); g.add(kc);

    g.add(...isiKota(POTONG));

    if (n % 2 === 0) {
      const k = new Rakit(); for (const a of [-1, 1]) k.kotak('aspal', 0.32, 12.4, 0.32, a * (BAHU + 0.6), 6.2, 0); k.kotak('aspal', BAHU * 2 + 1.5, 0.28, 0.28, 0, 12.1, 0).kotak('aspal', BAHU * 2 + 1.5, 0.2, 0.2, 0, 10.9, 0); g.add(k.jadi(B));
      const p = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 1.84), papanTeks[(n / 2) % 3]); p.position.set(0, 11.5, 0.2); g.add(p);
    }
    for (const c of g.children) if (!npcTrotoar.some((q) => q.g === c)) { c.updateMatrix(); c.matrixAutoUpdate = false; }
    g.traverse((c) => { if (c.isInstancedMesh && c.material !== bahanKerucut && c.material !== bahanGenang && c.material !== lampuJ) c.castShadow = true; });
    g.position.z = 15 - n * POTONG; adegan.add(g); return g;
  });

  // garis angin saat sirine
  const angin = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 5), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), 34); angin.frustumCulled = false;
  const titik = Array.from({ length: 34 }, () => ({ x: pilih([-1, 1]) * acak(3.5, 9), y: acak(0.6, 6), z: acak(-80, 10) })); adegan.add(angin);

  // ===== lalu lintas: tiap kendaraan punya model modern sendiri =====
  const WARNA = { mobil: ['#345b96', '#b83845', '#e4e8f2', '#3c7a62', '#70798f', '#c99330', '#242b3d'], angkot: ['#2f9e6b', '#ef8b32', '#3aa0c9'], truk: ['#d9553f', '#3274ae', '#e8b33a'], motor: ['#d8424f', '#3274ae', '#2b3350'] };
  const model = new Map();
  function ambil(k) {
    let m = model.get(k); if (m) return m;
    const w = pilih(WARNA[k.jenis]);
    if (k.jenis === 'truk') m = truk(w);
    else if (k.jenis === 'angkot') m = angkot(w);
    else if (k.jenis === 'motor') m = motor(false, w);
    else m = Math.random() < 0.45
      ? suv(cat(w), { L: acak(4.45, 4.8), T: acak(1.72, 1.84) })
      : sedan(cat(w), { L: acak(4.2, 4.65), T: acak(1.42, 1.54) });
    // lampu depan dan belakang, terlihat saat gelap
    const pj = { truk: 3.4, angkot: 2.1, motor: 1 }[k.jenis] || 2.3, st = new THREE.Mesh(new THREE.PlaneGeometry(k.jenis === 'motor' ? 2.6 : 4.8, 11), bahanSorotNpc); st.rotation.x = -PI / 2; st.position.set(0, 0.035, -pj - 5.4);
    const ek = new THREE.Sprite(bahanEkor); ek.scale.set(k.jenis === 'motor' ? 1.3 : 3.6, 1.5, 1); ek.position.set(0, 0.78, pj + 0.15); m.add(st, ek);
    bekukan(m); beriBayang(m); m.userData.pj = pj; model.set(k, m); adegan.add(m); return m;
  }

  // ===== petir energi =====
  const bentukPetir = new THREE.Shape([[0.18, 0.95], [-0.5, -0.12], [-0.06, -0.12], [-0.2, -0.95], [0.5, 0.16], [0.06, 0.16]].map(([a, b]) => new THREE.Vector2(a, b)));
  const geoPetir = new THREE.ExtrudeGeometry(bentukPetir, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).translate(0, 0, -0.1);
  const bahanPetir = new THREE.MeshStandardMaterial({ color: '#ffc93c', emissive: '#ffb400', emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.3 }), geoCincin = new THREE.RingGeometry(0.95, 1.15, 40).rotateX(-PI / 2), bahanCincin = new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  const petir = Array.from({ length: 4 }, () => { const g = new THREE.Group(), b = new THREE.Mesh(geoPetir, bahanPetir), c = new THREE.Mesh(geoCincin, bahanCincin), p = pijar('#ffc23c', 4.2, 0.55); b.position.y = p.position.y = 1.35; c.position.y = 0.06; g.add(b, c, p); g.visible = false; adegan.add(g); return { g, b, c }; });
  const ledak = pijar('#ffd45e', 1, 0); adegan.add(ledak); let ledakT = 0, pacuLalu = 0;

  // ===== balon protes warga (elemen HTML, supaya tulisannya tajam) =====
  const wadah = document.createElement('div'); wadah.className = 'celoteh'; wadah.setAttribute('aria-hidden', 'true'); canvas.parentElement?.append(wadah);
  let pil = null; // letak pesan di tengah atas, supaya balon tidak menutupinya
  const balon = new Map(), v3 = new THREE.Vector3(), TINGGI = { orang: 2.1, atap: 3.2, asasin: 3.2, truk: 3, angkot: 2.5, motor: 2.4, mobil: 2 };
  function gambarBalon(s) {
    if (!balon.size && !s.celoteh.length) return;
    const ada = new Set(s.screen === 'MENU' ? [] : s.celoteh);
    for (const [c, el] of balon) if (!ada.has(c)) { el.remove(); balon.delete(c); }
    if (!s.teksT) pil = null; else if (!pil || pil.teks !== s.teks || ++pil.n % 12 === 0) { const e = canvas.parentElement.querySelector('.pentas__teks'); pil = e && { teks: e.textContent === s.teks ? s.teks : '', n: 0, x: e.offsetLeft, y: e.offsetTop, l: e.offsetWidth, h: e.offsetHeight }; }
    const petak = [];
    for (const c of ada) {
      let el = balon.get(c); if (!el) { el = document.createElement('p'); el.textContent = c.teks; el.className = c.baik ? 'baik' : c.siapa && c.siapa !== 'warga' ? c.siapa : ''; if (c.siapa === 'awas') el.insertAdjacentHTML('afterbegin', '<svg class="icon"><use href="#i-triangle-alert"/></svg>'); wadah.append(el); balon.set(c, el); el.l = el.offsetWidth; el.h = el.offsetHeight; }
      v3.set(kX(c.k.x), TINGGI[c.k.jenisBalon || c.k.jenis], kZ(c.k.y)).project(kam);
      const px = (v3.x * 0.5 + 0.5) * lebar, py = (0.5 - v3.y * 0.5) * tinggi, y0 = Math.max(108, Math.min(tinggi - el.h - 120, py - el.h - 14));
      let x = Math.max(8, Math.min(lebar - el.l - 8, px - el.l / 2)), y = y0;
      if (pil && x < pil.x + pil.l + 8 && x + el.l > pil.x - 8 && y < pil.y + pil.h + 8 && y + el.h > pil.y - 8) { const luar = px < lebar / 2 ? pil.x - el.l - 10 : pil.x + pil.l + 10; if (luar >= 8 && luar + el.l <= lebar - 8 && Math.abs(luar + el.l / 2 - px) < el.l + 60) x = luar; else y = pil.y + pil.h + 10; }
      for (const q of petak) if (x < q.x + q.l && x + el.l > q.x && y < q.y + q.h + 8 && y + el.h + 8 > q.y) y = Math.max(8, q.y - el.h - 10); // jangan saling menutupi
      petak.push({ x, y, l: el.l, h: el.h });
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; el.style.setProperty('--ekor', `${Math.max(16, Math.min(el.l - 16, px - x)).toFixed(0)}px`); el.style.opacity = c.t < 18 ? c.t / 18 : 1;
    }
  }

  // ===== perjalanan dari senja ke malam =====
  const kbH = new THREE.Color(), kbHS = new THREE.Color('#6a626e'), kbHM = new THREE.Color('#171b2a'), kbS = new THREE.Color('#a86878'), kbM = new THREE.Color('#1b2140'), hS = new THREE.Color('#8ea4e8'), hM = new THREE.Color('#7683ad'), aS = new THREE.Color('#ffb87a'), aM = new THREE.Color('#c3cdea'), warnaK = new THREE.Color();
  function aturHari(m) {
    uMalam.value = m; const md = uMendung.value; mendungL = md; adegan.fog.color.lerpColors(kbS, kbM, m).lerp(kbH.lerpColors(kbHS, kbHM, m), md); adegan.fog.far = 262 - 70 * md; adegan.fog.color.getRGB(warnaK, THREE.SRGBColorSpace); uKabut.value.set(warnaK.r, warnaK.g, warnaK.b);
    arahSurya.set(0.08, 0.065 - 0.2 * m, -1).normalize(); arahBulan.set(0.02, -0.03 + 0.115 * Math.min(1, Math.max(0, (m - 0.35) / 0.65)), -1).normalize();
    hemi.color.lerpColors(hS, hM, m); hemi.intensity = (0.95 - 0.33 * m) * (1 + 0.05 * md); atas.color.lerpColors(aS, aM, m); atas.intensity = (2.1 - 1.3 * m) * (1 - 0.82 * md); atas.position.set(16 - 22 * m, 9 + 26 * m, -60 + 82 * m);
    uSekitar.value.setRGB(0.46 - 0.33 * m, 0.33 - 0.19 * m, 0.40 - 0.17 * m); adegan.environmentIntensity = 0.85; const l = Math.max(m, md * 0.75); /* lampu ikut menyala saat mendung */ bahanSorot.opacity = 0.34 + 0.18 * l; bahanSorotNpc.opacity = 0.34 * l; bahanEkor.opacity = 0.55 * l; bahanPendar.opacity = (0.6 + 0.4 * l) * (tinggiM ? 0.62 : 1); bahanGenang.opacity = (tinggiM ? 0.26 : 0.34) * l * l; uSorot.value = 0.08 + 0.42 * l; for (const b of [bahanSorotNpc, bahanEkor, bahanGenang]) b.visible = b.opacity > 0.01;
  }
  let hari = 0, tinggiM = mutu === 'tinggi'; siapkanPantulan(aturHari);

  let awal = true, siapGpu = false, lebar = 0, tinggi = 0, dprAwal = 1, dpr = 1, lama = 0, hit = -90, turun = 0, rataAwal = 0, goncang = 0, xk = 0, fov = 58, gulirLalu = 0, wk = 0;
  // ===== dua mode gambar. Lancar: untuk HP. Tinggi: cermin jalan, bayangan, sorot kabut, debu, dan efek kamera =====
  tinggiM = false; let lensa = null, cermin = null, debu = null, laju = 0;
  function aturMutu(v) {
    tinggiM = v === 'tinggi';
    if (tinggiM && !lensa) { lensa = buatLensa(r); cermin = buatCermin(r, jalanB.un); debu = buatDebu(uMalam); adegan.add(debu.mesh); }
    atas.castShadow = tinggiM; jalanB.un.uPantulK.value = 0; kilau.mesh.visible = !tinggiM; for (const k of kerucut) k.visible = tinggiM; if (debu) debu.mesh.visible = tinggiM;
    dprAwal = dpr = Math.min(devicePixelRatio || 1, 1.5); lama = turun = 0; hit = -90; siapGpu = false; lebar = 0; aturHari(hari);
  }
  const pos = { v: 0, k: 0, p: [0, 0] }, kini = new THREE.Vector3(0, 4, 12), lihat = new THREE.Vector3(0, 1, -8), tuju = new THREE.Vector3(), tl = new THREE.Vector3();
  const wLampu = new THREE.Color('#ffb868'), wEkor = new THREE.Color('#ff2c34');
  let vx0 = 0, vy0 = 0;
  const lambaiNilai = [0, 0]; let mundurP = 0;
  let tenang = bantu.tenang;
  function ukuran() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === lebar && h === tinggi)) return;
    lebar = w; tinggi = h; pasangUkuran(); kam.aspect = w / h; kam.updateProjectionMatrix();
  }
  function pasangUkuran() { r.setPixelRatio(dpr); r.setSize(lebar, tinggi, false); if (tinggiM) { const v = r.getDrawingBufferSize(new THREE.Vector2()); lensa.ukuran(v.x, v.y); cermin.ukuran(v.x, v.y); debu.un.uS.value = v.y; } }
  aturMutu(mutu);

  function gambar(s, input, dt) {
    ukuran(); if (!lebar) return;
    // turunkan resolusi kalau HP-nya kewalahan
    if (dt > 0 && dt < 200 && ++hit > 0) {
      lama += dt;
      if (hit === 50) {
        const rata = lama / hit; lama = hit = 0; const pasang = (v) => { dpr = v; pasangUkuran(); hit = -15; };
        if (tinggiM) { // mode Tinggi: kecilkan resolusi dulu; kalau tetap berat, pindah ke Lancar
          if (rata > 21) { if (++turun <= 3 && dpr > 0.85) pasang(Math.max(0.85, dpr * 0.85)); else if (rata > 25) { aturMutu('lancar'); saatTurun?.(); ukuran(); } }
        } else if (rata > 19 && dpr > 0.75 && turun >= 0) {
          if (!turun) rataAwal = rata;
          if (turun >= 3 && rata > rataAwal * 0.92) { turun = -1; pasang(dprAwal); } // resolusi bukan penyebabnya (misalnya mode hemat baterai): kembalikan
          else { turun++; pasang(Math.max(0.75, dpr * 0.85)); }
        }
      }
    }
    const dtDetik = Math.min(dt, 50) / 1000; tenang = bantu.tenang;
    const d = Math.min(dt, 50) / 16.67, jeda = s.screen === 'PAUSED', main = s.screen !== 'MENU';
    if (!jeda) wk += dtDetik;
    const af = s.alfa ?? 1, halus = (a, b) => (a === undefined || Math.abs(b - a) > 40 ? b : a + (b - a) * af); // supaya mulus di layar 90/120 Hz
    const gulirKini = halus(s.gl, s.gulir), geser = (gulirKini - gulirLalu) / 10; gulirLalu = gulirKini;
    const aktif = input.sirine && s.energi > 0 && s.screen === 'PLAYING', kedip = aktif || !main;

    // makin jauh makin malam: mulai gelap di 200 m, malam penuh sekitar 2.000 m
    const sasaran = main ? Math.min(1, Math.max(0, (s.jarak - 200) / 1800)) : 0; hari += (sasaran - hari) * Math.min(1, 0.04 * d); 
    // cuaca: hujannya datang cepat, jalannya basah dalam beberapa detik, lalu kering pelan-pelan
    const mauHujan = main && s.hujan ? 1 : 0; hujanK += Math.sign(mauHujan - hujanK) * Math.min(Math.abs(mauHujan - hujanK), jeda ? 0 : dtDetik / 1.4); basahK = main ? Math.min(1, Math.max(0, basahK + (jeda ? 0 : mauHujan ? dtDetik / 5 : -dtDetik / 26))) : 0;
    if (!main) hujanK = 0; uMendung.value = hujanK * hujanK * (3 - 2 * hujanK); jalanB.un.uBasah.value = basahK; jalanB.un.uHujan.value = hujanK; jalanB.un.uWaktuH.value = wk % 600; jalanB.un.uPantulK.value = tinggiM ? basahK : 0;
    hujan.mesh.visible = hujanK > 0.01; if (hujan.mesh.visible) { hujan.un.uT.value = wk; hujan.un.uZ.value = (hujan.un.uZ.value + geser) % 44; hujan.un.uK.value = hujanK; hujan.un.uL.value += ((s.screen === 'PLAYING' ? (aktif ? 1 : 0.6) : 0) - hujan.un.uL.value) * Math.min(1, 0.05 * d); hujan.banyak(tenang ? 260 : tinggiM ? 1000 : 520); }
    if (Math.abs(hari - uMalam.value) > 0.0005 || Math.abs(uMendung.value - mendungL) > 0.002) aturHari(hari); potretPantulan();

    // jalan, kota
    uGulir.value = (uGulir.value + geser / 20) % 20;
    for (const p of potongan) { p.position.z += geser; if (p.position.z > POTONG / 2 + 25) p.position.z -= POTONG * JUMLAH; }

    // iring-iringan, belakangan menyusul posisi mobil utama
    const x = kX(halus(s.xl, s.x)), ikut = (a, b, k) => a + (b - a) * (1 - Math.pow(1 - k, d));
    const lv = pos.v; pos.v = ikut(pos.v, x, 0.35); pos.k = kX(halus(s.badan.kawal.xl, s.badan.kawal.x)); s.badan.patwal.forEach((b, i) => (pos.p[i] = kX(halus(b.xl, b.x)))); // posisi pengawal dari totot.js, supaya sama dengan yang dihitung
    const vx = d ? (pos.v - lv) / d : 0;
    const ayun = Math.sin(wk * 9) * 0.008;
    vip.position.set(pos.v, ayun, 0); vip.rotation.set(0, ikut(vip.rotation.y, -vx * 1.1, 0.2), ikut(vip.rotation.z, vx * 0.28, 0.2));
    kawal.position.set(pos.k, -ayun, 6.3); kawal.rotation.y = ikut(kawal.rotation.y, -(x - pos.k) * 0.05, 0.2);

    patwal.forEach((m, i) => {
      const usai = s.screen === 'GAMEOVER' || s.screen === 'SAMPAI', t = usai ? pos.p[i] : x + (i ? 1.7 : -1.7); mundurP = ikut(mundurP, usai ? 5 : 0, 0.02);
      m.position.set(pos.p[i], 0, (i ? -7.4 : -6) - mundurP + Math.sin(wk * 1.3 + i * 2) * 0.25);
      m.rotation.set(0, -(t - pos.p[i]) * 0.08, -(t - pos.p[i]) * 0.2 + Math.sin(wk * 2 + i) * 0.02);

      // Animasi tangan patwal sesekali melambai menyuruh NPC minggir
      if (m.userData.bahu) {
        const siklus = (wk + i * 5) % 10; // satu lambaian tiap 5 detik, bergantian kiri dan kanan
        const mauLambai = !tenang && siklus > 3 && siklus < 4.2;
        lambaiNilai[i] = ikut(lambaiNilai[i], mauLambai ? 1 : 0, 0.14);
        const tlL = lambaiNilai[i], sgn = m.userData.sisi;
        const ayunTangan = Math.sin(wk * 9.2 + i * 1.9);
        m.userData.bahu.rotation.set(
          0.86 - tlL * 0.52,
          0,
          sgn * (0.14 + tlL * (1.72 + ayunTangan * 0.24))
        );
        m.userData.siku.rotation.set(
          0.34 - tlL * 0.24,
          0,
          sgn * tlL * (0.38 + ayunTangan * 0.52)
        );
      }
    });
    bendera.forEach((b, i) => { b.rotation.y = Math.sin(wk * 14 + i) * 0.22; b.rotation.x = Math.sin(wk * 11 + i) * 0.08; });

    // Animasi NPC orang di trotoar
    if (!jeda) {
      fotoLagi -= dtDetik; // orang yang memotret cuma muncul satu, tiap 6 sampai 10 detik
      for (const n of npcTrotoar) {
        const zn = n.g.parent.position.z + n.g.position.z; n.g.visible = zn > -85 && zn < 16; // yang jauh tidak digambar
        if (n.peran === 'foto') { if (!n.g.visible) n.giliran = false; else if (!n.giliran && fotoLagi <= 0 && zn < -55) { n.giliran = true; fotoLagi = acak(6, 10); } n.g.visible = !!n.giliran; }
        if (!n.g.visible && n.peran !== 'musik') continue;
        if (n.peran === 'musik') {
          n.g.position.z += n.arahJalan * n.kecepatan * dtDetik;
          if (n.g.position.z > POTONG / 2 - 2) n.g.position.z = -POTONG / 2 + 2;
          else if (n.g.position.z < -POTONG / 2 + 2) n.g.position.z = POTONG / 2 - 2;
          const langkah = wk * 5.8 + n.fase;
          const ayunK = Math.sin(langkah) * 0.52;
          n.kakiL.rotation.x = ayunK;
          n.kakiR.rotation.x = -ayunK;
          n.lenganL.rotation.x = -ayunK * 0.65;
          const balas = s.dada > 0 && !s.noda && zn > -48 && zn < 8; n.lenganR.rotation.x = balas ? 2.8 : ayunK * 0.65; n.lenganR.rotation.z = balas ? Math.sin(wk * 9 + n.fase) * 0.4 : 0;
          n.badan.position.y = 0.88 + Math.abs(Math.sin(langkah)) * 0.035;
          n.kepalaG.rotation.x = Math.sin(wk * 7.6 + n.fase) * 0.14;
          n.kepalaG.rotation.z = Math.sin(wk * 3.8 + n.fase) * 0.07;
        } else if (n.peran === 'foto') {
          n.g.rotation.y = n.ryDasar + Math.sin(wk * 1.4 + n.fase) * 0.24;
          n.badan.rotation.x = Math.sin(wk * 2.2 + n.fase) * 0.04;
          if (n.kilat) {
            const pFlash = (wk * 1.3 + n.fase) % 3.4;
            n.kilat.material.opacity = pFlash < 0.08 ? 0.9 : 0; n.kilat.visible = pFlash < 0.08;
          }
        } else {
          n.badan.position.y = 0.88 + Math.sin(wk * 1.8 + n.fase) * 0.008;
        }
      }
    }

    // strobo
    const f = tenang ? wk * 1.6 : wk * 5.8, nyalaF = (n) => (kedip ? (Math.floor(f + n) % 2 === 0 ? 1 : 0.06) : 0.12);
    for (const l of lampu) { const v = nyalaF(l.fase); l.m.material.color.copy(l.warna).multiplyScalar(0.25 + v * 1.1); l.p.material.opacity = kedip ? v * 0.95 : 0; l.p.visible = kedip; }
    const kuat = aktif ? 1 : kedip ? 0.55 : 0;
    const merahK = nyalaF(0) > 0.5; cahaya.color.copy(merahK ? cM : cB); cahaya.intensity = (merahK ? 75 : 95) * kuat; cahaya.position.set(pos.k + (merahK ? -1.4 : 1.4), 2.6, 4);
    genang.forEach((m, i) => { m.material.opacity = nyalaF(i) * (tinggiM ? 0.22 : 0.36) * kuat; m.visible = m.material.opacity > 0.01; m.position.x = pos.k + (i ? 3 : -3); m.position.z = 1; });

    gambarDemo(s, jeda ? 0 : dt);
    gambarDada(s, jeda ? 0 : dtDetik, halus, vx);

    // lalu lintas
    for (const k of s.lalu) { const m = ambil(k), nx = kX(halus(k.xl, k.x)); m.visible = k.y > -1900; m.rotation.y = ikut(m.rotation.y, -(k.vx || 0) * 0.07, 0.15); m.position.set(nx, 0, kZ(halus(k.yl, k.y)));
      if (k.oleng) { m.userData.oleng = 1; m.userData.arah = k.oleng; k.oleng = 0; } // goyang sebentar habis kesenggol
      if (m.userData.oleng > 0.01) { m.userData.oleng *= Math.pow(0.94, d); m.rotation.z = -m.userData.arah * Math.sin(m.userData.oleng * 14) * 0.09 * m.userData.oleng; } else m.rotation.z = 0; }

    // petir energi
    petir.forEach((p, i) => { const e = s.isi[i]; p.g.visible = !!e; if (e) { p.g.position.set(kX(e.x), 0, kZ(halus(e.yl, e.y))); p.b.rotation.y = wk * 2.6; p.b.position.y = 1.35 + Math.sin(wk * 4) * 0.12; p.c.scale.setScalar(1 + Math.sin(wk * 5) * 0.08); } });
    if (s.pacu > pacuLalu) ledakT = 1; pacuLalu = s.pacu; ledakT = Math.max(0, ledakT - 0.035 * d); ledak.position.set(pos.v, 1.2, 0); ledak.scale.setScalar(3 + (1 - ledakT) * 9); ledak.material.opacity = ledakT * 0.8; ledak.visible = ledakT > 0.01;

    // garis angin
    angin.material.opacity = ikut(angin.material.opacity, aktif && !tenang ? 0.3 : 0, 0.1);
    if (angin.material.opacity > 0.01) { titik.forEach((t, i) => { t.z += geser * 2.4; if (t.z > 14) { t.z = acak(-90, -60); t.x = pos.v + pilih([-1, 1]) * acak(3.5, 9); } o.position.set(t.x, t.y, t.z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); angin.setMatrixAt(i, o.matrix); }); angin.instanceMatrix.needsUpdate = true; angin.visible = true; } else angin.visible = false;

    // kamera: di menu keliling iring-iringan, saat main di belakang mobil
    const tegak = kam.aspect < 1;
    xk = ikut(xk, pos.v, 0.08);
    if (!main) { const a = Math.sin(wk * 0.22) * 0.75 + 0.35, j = tegak ? 15 : 11.5; tuju.set(pos.v + Math.sin(a) * j, tegak ? 4.6 : 3.2, Math.cos(a) * j + 1); tl.set(pos.v, tegak ? 0.6 : 0.4, 0.5); }
    else { tuju.set(xk * 0.82, tegak ? 8.2 : 5.8, tegak ? 17.5 : 14.4); tl.set(xk * 0.9, tegak ? -1.6 : 0.5, -7); }
    if (naikA > 0.02 && !tenang) { tuju.y -= naikA * (tegak ? 1.1 : 0.7); tuju.z -= naikA * (tegak ? 2.4 : 1.8); }
    if (layarAkhir) { tuju.set(cx + (tegak ? 4.4 : 4.8), tegak ? 5.8 : 4.2, tegak ? 5.6 : 3); tl.set(cx, tegak ? 0.2 : 1, PUSAT_Z); }
    const kk = awal ? 1 : layarAkhir ? 0.04 : 0.07; awal = false;
    kini.x = ikut(kini.x, tuju.x, kk); kini.y = ikut(kini.y, tuju.y, kk); kini.z = ikut(kini.z, tuju.z, kk); lihat.x = ikut(lihat.x, tl.x, kk); lihat.y = ikut(lihat.y, tl.y, kk); lihat.z = ikut(lihat.z, tl.z, kk);
    if (s.benturan) { s.benturan = 0; if (!tenang) goncang = 0.11; }
    goncang = ikut(goncang, aktif && !tenang ? 0.03 : 0, 0.1);
    kam.position.set(kini.x + Math.sin(wk * 41) * goncang, kini.y + Math.sin(wk * 53) * goncang, kini.z); kam.lookAt(lihat);
    const fv = (tegak ? 62 : 50) + (aktif ? 8 : 0); fov = ikut(fov, fv, 0.06); if (Math.abs(kam.fov - fov) > 0.02) { kam.fov = fov; kam.updateProjectionMatrix(); }
    // di menu, gambarnya digeser supaya mobilnya tidak ketutup panel
    vx0 = ikut(vx0, main || tegak ? 0 : -0.2, 0.09); vy0 = ikut(vy0, main || !tegak ? 0 : 0.24, 0.09);
    if (Math.abs(vx0) + Math.abs(vy0) > 0.002) { kam.setViewOffset(lebar, tinggi, vx0 * lebar, vy0 * tinggi, lebar, tinggi); } else if (kam.view?.enabled) kam.clearViewOffset();
    bahanLangit.uniforms.uTime.value = wk;
    uAnginPohon.value = tenang ? 0 : wk;
    langit.position.x = kam.position.x;
    // kilau lampu di aspal basah
    if (!tinggiM && basahK < 0.03) kilau.mesh.visible = false;
    else if (!tinggiM) {
      const m = Math.max(uMalam.value, uMendung.value * 0.85); kilau.mulai(basahK);
      for (const p of potongan) for (const a of [-1, 1]) for (const lz of [-15, 15]) { const z = p.position.z + lz; if (m > 0.05 && z < 6 && z > -85) kilau.taruh(a * (BAHU - 1), 6.2, z, wLampu, 0.12 + 0.62 * m, 1.7, 13); }
      const ekor = (x, z, w, y, k) => { for (const a of w ? [-1, 1] : [0]) kilau.taruh(x + a * w, y, z, wEkor, k, 0.8, 4.2); };
      for (const k of s.lalu) { const q = model.get(k); if (q.visible && q.position.z < 9 && q.position.z > -95) ekor(q.position.x, q.position.z + q.userData.pj, k.jenis === 'motor' ? 0 : 0.62, 0.8, 0.35 + 0.55 * m); }
      ekor(pos.v, 2.7, 0.7, 0.75, 0.35 + 0.55 * m); ekor(pos.k, 8.8, 0.7, 0.75, 0.35 + 0.55 * m);
      if (kuat) { kilau.taruh(pos.k - 0.42, 1.65, 6.4, cM, nyalaF(0) * 1.1 * kuat, 1.8, 6); kilau.taruh(pos.k + 0.42, 1.65, 6.4, cB, nyalaF(1) * 1.3 * kuat, 1.8, 6); patwal.forEach((q, i) => kilau.taruh(pos.p[i], 1.15, q.position.z + 1, i ? cB : cM, nyalaF(i) * 0.9 * kuat, 1.1, 5)); }
      kilau.selesai();
    }
    if (tinggiM) { debu.un.uZ.value = (debu.un.uZ.value + geser) % 60; debu.un.uT.value = wk; }
    laju = ikut(laju, tenang || !main || layarAkhir || jeda ? 0 : aktif ? 1 : s.pacu > 0 ? 0.7 : 0.16, 0.08);
    if (!siapGpu) { siapGpu = true; r.compile(adegan, kam); lensa?.siap(); } // semua shader disiapkan di awal, bukan saat pertama muncul
    if (tinggiM) {
      if (basahK > 0.02) { const hj = hujan.mesh.visible; jalan.visible = tanah.visible = debu.mesh.visible = hujan.mesh.visible = false; cermin.potret(adegan, kam); jalan.visible = tanah.visible = debu.mesh.visible = true; hujan.mesh.visible = hj; } else r.shadowMap.needsUpdate = true; // jalan kering tidak perlu cermin
      r.setRenderTarget(lensa.utama); r.clear(); r.render(adegan, kam); lensa.tampil(laju, wk, uMalam.value);
    } else r.render(adegan, kam);
    gambarBalon(s);
  }
  return {
    gambar, mutu: aturMutu,
    hancur() {
      lensa?.hancur(); cermin?.hancur(); jalanB.un.uData.value.dispose();
      adegan.traverse((n) => {
        n.geometry?.dispose();
        for (const m of [n.material].flat()) if (m) {
          m.map?.dispose();
          m.emissiveMap?.dispose();
          m.normalMap?.dispose();
          m.roughnessMap?.dispose();
          m.dispose();
        }
      });
      wadah.remove(); ruang.traverse((n) => { n.geometry?.dispose(); n.material?.dispose?.(); }); potret.forEach((p) => p.dispose()); bahanC.dispose(); pm.dispose(); r.dispose();
    },
  };
}
