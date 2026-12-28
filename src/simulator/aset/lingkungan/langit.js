// ASET: langit. Digambar dengan shader: senja, matahari, awan tipis, malam dengan bintang dan bulan, serta mendung saat hujan.
// Nilai dari mesin game: uSunDir dan uMoonDir (arah), uMalam (0 senja, 1 malam), uKabut (warna kabut), uMendung (0..1).
// Wajib di uniforms: uTime, diisi mesin game untuk menggerakkan awan.
// denganAwan = false dipakai untuk pantulan di cat mobil, jadi harus ringan.
import * as THREE from 'three';

export default (alat, { uSunDir, uMoonDir, uMalam, uKabut, uMendung }, denganAwan = true) => new THREE.ShaderMaterial({
  side: THREE.BackSide,
  fog: false,
  depthWrite: false,
  uniforms: {
    uSunDir, uMoonDir, uMalam, uKabut, uMendung,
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
