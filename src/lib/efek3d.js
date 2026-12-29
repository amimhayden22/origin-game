import * as THREE from 'three';

// Efek untuk Simulator Pejabat Konoha: jalan basah, pantulan, kilau lampu di aspal, sorot kabut, dan efek kamera.
// Pantulan cermin, sorot kabut, bayangan, dan efek kamera diatur per preset di mutu.js.
const JENDELA = `varying vec2 u; void main() { u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// Target gambar yang isinya sama persis dengan yang tampil di layar (warna dan kontras sudah jadi)
function sasaran(w, h, lain = {}) {
  const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, ...lain });
  t.texture.internalFormat = 'RGBA8'; t.texture.colorSpace = THREE.SRGBColorSpace; t.isXRRenderTarget = true; return t;
}

// ===== jalan basah =====
export function bahanJalan({ aspal, data }, uGulir, uMalam) {
  const uBasah = { uGulir, uData: { value: data }, uPantul: { value: null }, uPantulM: { value: new THREE.Matrix4() }, uPantulK: { value: 0 }, uMalamJ: uMalam, uBasah: { value: 0 }, uHujan: { value: 0 }, uWaktuH: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ map: aspal, roughness: 0.6, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uBasah);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vJ; varying vec3 vD; varying vec4 vC; uniform mat4 uPantulM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vJ = vec2(uv.x, uv.y * 15.0); vec4 dn = modelMatrix * vec4(position, 1.0); vD = dn.xyz; vC = uPantulM * dn;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vJ; varying vec3 vD; varying vec4 vC; uniform float uGulir, uPantulK, uMalamJ, uBasah, uHujan, uWaktuH; uniform sampler2D uData, uPantul; float gGen; vec3 gN;`)
      .replace('#include <map_fragment>', `
        vec2 jj = vec2(vJ.x, vJ.y + uGulir); vec4 dt = texture2D(uData, jj);
        float g2 = texture2D(uData, vec2(jj.x * 0.7 + 0.31, jj.y * 0.45 + 0.4)).r;
        gGen = clamp(dt.r * (0.45 + 0.55 * g2) + g2 * 0.42, 0.0, 1.0) * smoothstep(0.12, 0.85, uBasah);
        vec3 asp = texture2D(map, jj, 0.6).rgb; asp *= 1.0 + 0.16 * (g2 - 0.3);
        { // zebra cross dan garis henti tiap 200 m, catnya agak pudar mengikuti kasarnya aspal
          float zs = mod(jj.y, 10.0) * 20.0, wz = fwidth(jj.y * 20.0) + 0.01, lx = jj.x * 14.4, wx = fwidth(lx) + 0.01;
          float zeb = smoothstep(4.0 - wz, 4.0 + wz, zs) * (1.0 - smoothstep(7.2 - wz, 7.2 + wz, zs)) * smoothstep(0.25 - wx, 0.25 + wx, abs(fract(lx / 1.1) - 0.5) * 1.1);
          float henti = smoothstep(2.4 - wz, 2.4 + wz, zs) * (1.0 - smoothstep(2.8 - wz, 2.8 + wz, zs)); float tepi = smoothstep(0.35, 0.6, lx) * (1.0 - smoothstep(13.8, 14.05, lx));
          asp = mix(asp, vec3(0.62, 0.61, 0.58) * (0.75 + 1.1 * asp.g), max(zeb, henti) * tepi * (0.66 + 0.3 * smoothstep(0.1, 0.3, asp.g))); }
        diffuseColor.rgb = asp * mix(vec3(1.22, 1.2, 1.18), mix(vec3(0.78, 0.8, 0.86), vec3(0.40, 0.43, 0.50), gGen), uBasah) * (1.0 - 0.34 * uMalamJ); // aspal basah lebih gelap
        float jr = distance(vD, cameraPosition), kn = mix(mix(0.30, 0.10, uBasah), 0.015, gGen) * (1.0 - smoothstep(10.0, 45.0, jr));
        vec2 riak = vec2(0.0);
        if (uHujan > 0.02 && jr < 38.0) for (int i = 0; i < 2; i++) { // lingkaran kecil bekas tetes hujan
          vec2 q = vec2(jj.x * 14.4, jj.y * 20.0) * (1.7 + float(i) * 0.9) + float(i) * 7.3, id = floor(q); float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5), tr = fract(uWaktuH * (1.1 + h * 0.5) + h * 7.0); vec2 f = fract(q) - 0.3 - 0.4 * vec2(h, fract(h * 17.3)); float d = length(f);
          riak += normalize(f + 1e-4) * sin((d - tr * 0.42) * 46.0) * smoothstep(0.09, 0.0, abs(d - tr * 0.42)) * (1.0 - tr); }
        gN = normalize(vec3((dt.g - 0.5) * 2.0 * kn + riak.x * 0.16 * uHujan * (1.0 - jr / 38.0), 1.0, -(dt.b - 0.5) * 2.0 * kn - riak.y * 0.16 * uHujan * (1.0 - jr / 38.0)));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.93, mix(0.46, 0.07, gGen), uBasah);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz);')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n  #ifdef USE_ENVMAP\n  radiance *= (1.0 - 0.85 * min(uPantulK * 3.0, 1.0)) * (1.0 - 0.45 * uMalamJ);\n  #endif')
      .replace('#include <fog_fragment>', `
        if (uPantulK > 0.001) {
          vec2 sc = vC.xy / vC.w + gN.xz * vec2(0.035, 0.05); float lod = mix(3.6, 0.3, gGen), rg = mix(0.026, 0.003, gGen); vec3 pt = vec3(0.0);
          for (int i = -3; i <= 3; i++) pt += textureLod(uPantul, sc + vec2(0.0, float(i) * rg), lod).rgb; pt *= 1.12 / 7.0;
          float ck = max(dot(normalize(cameraPosition - vD), vec3(0.0, 1.0, 0.0)), 0.0), fr = pow(1.0 - ck, 3.0);
          float kk = uPantulK * min(0.92, mix(0.30 + 0.46 * fr, 0.50 + 0.48 * fr, gGen));
          gl_FragColor.rgb = gl_FragColor.rgb * (1.0 - kk * 0.72) + pt * kk;
        }
        #include <fog_fragment>`);
  };
  return { bahan: m, un: uBasah };
}

// ===== pantulan cermin di permukaan jalan (y = 0) =====
export function buatCermin(r, un) {
  const t = sasaran(256, 256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), kamP = new THREE.PerspectiveCamera();
  const pos = new THREE.Vector3(), arah = new THREE.Vector3(), bidang = new THREE.Plane(), potong = new THREE.Vector4(), q = new THREE.Vector4(), M = un.uPantulM.value;
  un.uPantul.value = t.texture;
  return {
    ukuran(w, h) { t.setSize(Math.max(64, w >> 1), Math.max(64, h >> 1)); },
    potret(adegan, kam) {
      kam.updateMatrixWorld(); pos.setFromMatrixPosition(kam.matrixWorld); kam.getWorldDirection(arah);
      kamP.position.set(pos.x, -pos.y, pos.z); kamP.up.set(0, 1, 0); kamP.lookAt(pos.x + arah.x, -pos.y - arah.y, pos.z + arah.z);
      kamP.updateMatrixWorld(); kamP.projectionMatrix.copy(kam.projectionMatrix);
      M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(kamP.projectionMatrix).multiply(kamP.matrixWorldInverse);
      // potong semua yang ada di bawah permukaan jalan
      bidang.setComponents(0, 1, 0, -0.03).applyMatrix4(kamP.matrixWorldInverse); potong.set(bidang.normal.x, bidang.normal.y, bidang.normal.z, bidang.constant);
      const e = kamP.projectionMatrix.elements; q.set((Math.sign(potong.x) + e[8]) / e[0], (Math.sign(potong.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); potong.multiplyScalar(2 / potong.dot(q));
      e[2] = potong.x; e[6] = potong.y; e[10] = potong.z + 1; e[14] = potong.w;
      r.shadowMap.needsUpdate = true; r.setRenderTarget(t); r.clear(); r.render(adegan, kamP); r.setRenderTarget(null); // peta bayangan diperbarui di sini, sekali per frame
    },
    hancur() { t.dispose(); },
  };
}

// ===== kilau lampu di aspal basah untuk preset tanpa cermin: garis cahaya memanjang ke arah kamera, satu draw call =====
export function buatKilau(MAKS, un) {
  const g = new THREE.InstancedBufferGeometry(), dasar = new THREE.PlaneGeometry(1, 1); g.index = dasar.index; g.setAttribute('position', dasar.attributes.position);
  const P = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 3), 3), W = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 3), 3), U = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 2), 2);
  for (const a of [P, W, U]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', P); g.setAttribute('aW', W); g.setAttribute('aU', U);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uData: un.uData, uGulir: un.uGulir },
    vertexShader: `attribute vec3 aP, aW; attribute vec2 aU; varying vec2 v; varying vec3 vW, vD;
      void main() { float t = aP.y / (aP.y + cameraPosition.y); vec2 a = cameraPosition.xz - aP.xz, d = normalize(a), c = aP.xz + a * t; float jr = length(a), pj = aU.y * (0.35 + jr * 0.055);
        vec2 q = c + vec2(d.y, -d.x) * position.x * aU.x * (1.0 + jr * 0.012) + d * (position.y + 0.18) * pj; v = position.xy * 2.0; vW = aW * (1.0 - smoothstep(60.0, 150.0, jr)); vD = vec3(q.x, 0.045, q.y); gl_Position = projectionMatrix * viewMatrix * vec4(vD, 1.0); }`,
    fragmentShader: `uniform sampler2D uData; uniform float uGulir; varying vec2 v; varying vec3 vW, vD;
      void main() { if (abs(vD.x) > 7.2) discard; vec2 j = vec2(vD.x / 14.4 + 0.5, (25.0 - vD.z) / 20.0 + uGulir); vec4 dt = texture2D(uData, j);
        float jh = smoothstep(22.0, 60.0, distance(vD, cameraPosition)), pc = mix(0.5 + 0.8 * dt.r + (dt.b - 0.5) * 2.2, 0.8, jh);
        float a = (exp(-v.x * v.x * 22.0) * 0.75 + exp(-v.x * v.x * 5.0) * 0.4) * pow(max(0.0, 1.0 - abs(v.y)), 1.3) * pc; gl_FragColor = vec4(vW * max(a, 0.0), 1.0); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 1; let n = 0, basah = 1;
  return {
    mesh: m,
    mulai(b = 1) { n = 0; basah = b; },
    taruh(x, y, z, warna, kuat, lebar, panjang) { kuat *= basah; if (n >= MAKS || kuat < 0.01) return; P.setXYZ(n, x, y, z); W.setXYZ(n, warna.r * kuat, warna.g * kuat, warna.b * kuat); U.setXY(n, lebar, panjang); n++; },
    selesai() { g.instanceCount = n; m.visible = n > 0; P.needsUpdate = W.needsUpdate = U.needsUpdate = true; },
  };
}

// ===== kerucut cahaya di bawah lampu jalan dan debu yang melayang =====
export function bahanSorotKabut(uKuat) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uKuat },
    vertexShader: `varying float vH, vT; void main() { mat4 mm = modelMatrix * instanceMatrix; vec4 w = mm * vec4(position, 1.0); vec3 n = normalize(mat3(mm) * normal); vH = uv.y; vT = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uKuat; varying float vH, vT; void main() { float a = pow(vT, 2.2) * (0.08 + 0.92 * vH * vH) * smoothstep(0.0, 0.12, vH); gl_FragColor = vec4(vec3(1.0, 0.76, 0.45) * a * uKuat, 1.0); }`,
  });
}
export function buatDebu(uMalam) {
  const N = 420, p = new Float32Array(N * 3), a = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - 0.5) * 26; p[i * 3 + 1] = Math.random() * 7 + 0.2; p[i * 3 + 2] = Math.random() * 60; a[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 1));
  const un = { uZ: { value: 0 }, uT: { value: 0 }, uMalam, uS: { value: 600 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: un,
    vertexShader: `attribute float aA; uniform float uZ, uT, uS, uMalam; varying vec3 vW; void main() { vec3 q = position; q.x += sin(uT * 0.5 + aA * 40.0) * 0.5; q.y += sin(uT * 0.7 + aA * 90.0) * 0.3; q.z = mod(q.z + uZ, 60.0) - 48.0;
      vec4 v = viewMatrix * vec4(q, 1.0); float lampu = smoothstep(9.0, 2.0, abs(abs(q.x) - 6.2) + abs(q.y - 4.5) * 0.7); vW = mix(vec3(1.0, 0.6, 0.4) * 0.35, vec3(1.0, 0.8, 0.5) * (0.12 + 0.75 * lampu), uMalam) * (0.4 + 0.6 * aA) * smoothstep(-1.5, -5.0, v.z);
      gl_PointSize = uS * (0.018 + 0.028 * aA) / max(1.0, -v.z); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec3 vW; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vW * pow(max(0.0, 1.0 - d), 1.6) * 0.7, 1.0); }` }));
  m.frustumCulled = false; return { mesh: m, un };
}

// ===== efek kamera: cahaya berpendar, tepi layar kabur saat ngebut, tepi gelap tipis =====
export function buatLensa(r, msaa = 4) {
  const utama = sasaran(64, 64, { samples: msaa }), N = 5, turun = Array.from({ length: N }, () => new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false })), adegan = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), layar = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); layar.frustumCulled = false; adegan.add(layar);
  const bahan = (fragmentShader, uniforms, lain = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: JENDELA, fragmentShader, uniforms, ...lain });
  const bTurun = bahan(`uniform sampler2D t; uniform vec2 px; uniform float ambang; varying vec2 u;
    vec3 a(vec2 o) { return texture2D(t, u + o * px).rgb; }
    void main() { vec3 c = a(vec2(0.0)) * 0.25 + (a(vec2(1.0, 1.0)) + a(vec2(-1.0, 1.0)) + a(vec2(1.0, -1.0)) + a(vec2(-1.0, -1.0))) * 0.125 + (a(vec2(2.0, 0.0)) + a(vec2(-2.0, 0.0)) + a(vec2(0.0, 2.0)) + a(vec2(0.0, -2.0))) * 0.0625;
      if (ambang > 0.0) { float k = max(c.r, max(c.g, c.b)); c *= smoothstep(ambang, 1.0, k); } gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, ambang: { value: 0 } });
  const bNaik = bahan(`uniform sampler2D t; uniform vec2 px; uniform float kuat; varying vec2 u;
    vec3 a(float x, float y) { return texture2D(t, u + vec2(x, y) * px).rgb; }
    void main() { vec3 c = a(0.0, 0.0) * 0.25 + (a(1.0, 0.0) + a(-1.0, 0.0) + a(0.0, 1.0) + a(0.0, -1.0)) * 0.125 + (a(1.0, 1.0) + a(-1.0, 1.0) + a(1.0, -1.0) + a(-1.0, -1.0)) * 0.0625; gl_FragColor = vec4(c * kuat, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, kuat: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
  const bAkhir = bahan(`uniform sampler2D t, b; uniform float laju, waktu, tegak, pendar, siang; uniform vec2 pusat; varying vec2 u;
    void main() { vec2 p = u - pusat; float j = length(p * vec2(mix(1.0, 0.85, tegak), p.y < 0.0 ? 0.42 : 0.9)); // mobil di tengah bawah tetap tajam
      float k = laju * smoothstep(0.24, 0.72, j); vec3 c;
      if (k > 0.004) { float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5); c = vec3(0.0); for (int i = 0; i < 9; i++) { float s = (float(i) + g) / 9.0; vec2 q = u - p * k * 0.085 * s; c += vec3(texture2D(t, q + p * k * 0.006).r, texture2D(t, q).g, texture2D(t, q - p * k * 0.006).b); } c /= 9.0; }
      else c = texture2D(t, u).rgb;
      vec3 pj = texture2D(b, u).rgb; c = 1.0 - (1.0 - min(c, 1.0)) * (1.0 - min(pj * pendar, 0.92));
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.16); c *= 1.0 - (0.30 - 0.14 * siang) * smoothstep(0.42, 0.95, length((u - 0.5) * vec2(1.0, 0.92)) * 1.25);
      c += (fract(sin(dot(gl_FragCoord.xy + waktu, vec2(39.3, 11.1))) * 24634.6) - 0.5) * 0.014; gl_FragColor = vec4(c, 1.0); }`, { t: { value: utama.texture }, b: { value: turun[0].texture }, pendar: { value: 0.4 }, laju: { value: 0 }, waktu: { value: 0 }, tegak: { value: 0 }, siang: { value: 0 }, pusat: { value: new THREE.Vector2(0.5, 0.56) } });
  const pakai = (m, t) => { layar.material = m; r.setRenderTarget(t); r.render(adegan, kam); };
  return {
    utama,
    ukuran(w, h) { utama.setSize(w, h); let a = w >> 1, b = h >> 1; for (const t of turun) { t.setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; } bAkhir.uniforms.tegak.value = h > w ? 1 : 0; },
    siap() { for (const m of [bTurun, bNaik, bAkhir]) { layar.material = m; r.compile(adegan, kam); } },
    tampil(laju, waktu, malam, siang = 0) {
      const bersih = r.autoClear; r.autoClear = false; let dari = utama;
      turun.forEach((t, i) => { bTurun.uniforms.t.value = dari.texture; bTurun.uniforms.px.value.set(1 / dari.width, 1 / dari.height); bTurun.uniforms.ambang.value = i ? 0 : 0.86 + 0.08 * siang; /* cuma yang benar-benar menyala: lampu, strobo, matahari */ pakai(bTurun, t); dari = t; });
      for (let i = N - 2; i >= 0; i--) { bNaik.uniforms.t.value = turun[i + 1].texture; bNaik.uniforms.px.value.set(1 / turun[i + 1].width, 1 / turun[i + 1].height); bNaik.uniforms.kuat.value = 0.85; pakai(bNaik, turun[i]); }
      bAkhir.uniforms.laju.value = laju; bAkhir.uniforms.pendar.value = 0.26 + 0.4 * malam - 0.1 * siang; bAkhir.uniforms.siang.value = siang; bAkhir.uniforms.waktu.value = (waktu * 60) % 97; pakai(bAkhir, null); r.autoClear = bersih;
    },
    hancur() { utama.dispose(); turun.forEach((t) => t.dispose()); for (const m of [bTurun, bNaik, bAkhir]) m.dispose(); layar.geometry.dispose(); },
  };
}

// ===== butir hujan: satu draw call, mengikuti kamera dan laju mobil =====
export function buatHujan(maks = 1000) {
  const g = new THREE.InstancedBufferGeometry(), d = new THREE.PlaneGeometry(1, 1), a = new Float32Array(maks * 4); g.index = d.index; g.setAttribute('position', d.attributes.position); for (let i = 0; i < a.length; i++) a[i] = Math.random();
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); const un = { uT: { value: 0 }, uZ: { value: 0 }, uK: { value: 0 }, uL: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: un,
    vertexShader: `attribute vec4 aS; uniform float uT, uZ, uL; varying float vA; varying vec2 v;
      void main() { vec3 q = vec3((aS.x - 0.5) * 34.0, mod(aS.y * 17.0 - uT * (15.0 + aS.w * 5.0), 17.0), mod(aS.z * 44.0 + uZ, 44.0) - 40.0); q.x += cameraPosition.x; q.z += cameraPosition.z - 1.5; vec3 arah = normalize(vec3(0.06, -1.0, 0.10 + uL * 0.5));
        q += arah * position.y * (0.8 + aS.w * 0.9); vec3 kel = normalize(cross(arah, normalize(cameraPosition - q))); vec4 p = viewMatrix * vec4(q, 1.0); float jr = -p.z; p = viewMatrix * vec4(q + kel * position.x * (0.011 + jr * 0.0019), 1.0);
        v = position.xy * 2.0; vA = smoothstep(1.2, 4.0, jr) * (1.0 - smoothstep(24.0, 42.0, jr)) * (0.5 + 0.5 * aS.w); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float uK; varying float vA; varying vec2 v; void main() { gl_FragColor = vec4(0.78, 0.85, 0.96, uK * vA * (1.0 - abs(v.x)) * (1.0 - v.y * v.y) * 1.05); }` }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 7; return { mesh: m, un, banyak(n) { g.instanceCount = Math.min(maks, n); } };
}
