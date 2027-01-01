// ASET: langit. Digambar dengan shader: senja, matahari, awan tipis & kumulus tersinari, malam dengan bintang dan bulan, serta mendung saat hujan.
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

      // gradasi vertikal langit senja tropis yang hangat & dramatis
      vec3 cHorizon = vec3(0.86, 0.50, 0.44);
      vec3 cLow     = vec3(0.90, 0.47, 0.35);
      vec3 cPink    = vec3(0.69, 0.34, 0.49);
      vec3 cPurple  = vec3(0.27, 0.22, 0.47);
      vec3 cIndigo  = vec3(0.10, 0.14, 0.33);
      vec3 cZenith  = vec3(0.035, 0.055, 0.155);

      vec3 col = mix(cHorizon, cLow, smoothstep(0.0, 0.065, y));
      col = mix(col, cPink, smoothstep(0.065, 0.19, y));
      col = mix(col, cPurple, smoothstep(0.19, 0.37, y));
      col = mix(col, cIndigo, smoothstep(0.37, 0.64, y));
      col = mix(col, cZenith, smoothstep(0.64, 1.0, y));

      // pendar hangat melebar di cakrawala & atmosfer sisi matahari (Mie + Rayleigh)
      float warmBand = pow(sunDot, 2.6) * exp(-y * 3.6);
      float horizonMist = exp(-y * 12.0) * (0.22 + 0.55 * pow(sunDot, 2.0));
      col += vec3(0.80, 0.36, 0.13) * warmBand * 0.75;
      col += vec3(0.98, 0.62, 0.34) * horizonMist * 0.32;

      // matahari rendah menyilaukan dengan cincin cahaya lembut
      float sunGlow = pow(sunDot, 14.0) * 0.44 + pow(sunDot, 90.0) * 0.98;
      float sunCore = pow(sunDot, 760.0) * 3.8;
      col += vec3(1.0, 0.58, 0.28) * sunGlow;
      col += vec3(1.0, 0.95, 0.85) * sunCore;

      // awan dua lapis: cirrus tipis tinggi + kumulus rendah bertepi cahaya emas
      if (uClouds > 0.5 && d.y > 0.015) {
        vec2 uv = d.xz / (d.y + 0.16);
        vec2 drift = vec2(uTime * 0.008, uTime * 0.003);
        float c1 = fbm(uv * 0.52 + drift);
        float c2 = fbm(uv * 1.38 - drift * 0.65 + vec2(4.2, 1.8));
        float cirrus = smoothstep(0.56, 0.88, fbm(vec2(uv.x * 0.38, uv.y * 1.35) + drift * 0.5));
        float cloud = smoothstep(0.46, 0.78, c1 * 0.70 + c2 * 0.36);
        float fade = smoothstep(0.015, 0.13, d.y) * (1.0 - smoothstep(0.56, 0.92, d.y));
        float rim = smoothstep(0.42, 0.62, c1) * (1.0 - smoothstep(0.62, 0.84, c1)) * pow(sunDot, 2.2);

        vec3 cloudDark = vec3(0.23, 0.18, 0.35);
        vec3 cloudPink = vec3(0.90, 0.48, 0.44);
        vec3 cloudGold = vec3(1.0, 0.78, 0.48);
        vec3 cloudLit = mix(cloudPink, cloudGold, pow(sunDot, 2.2));
        vec3 cloudCol = mix(cloudDark, cloudLit, smoothstep(0.34, 0.74, c2) * 0.72 + pow(sunDot, 2.8) * 0.36);
        cloudCol += vec3(1.0, 0.82, 0.52) * rim * 0.95;

        col = mix(col, mix(cloudPink, cloudGold, 0.45), cirrus * fade * 0.24);
        col = mix(col, cloudCol, cloud * fade * 0.66);
      }

      // malam: langit biru kelam, pendar kota samar di cakrawala, bintang berkelip dua ukuran, dan bulan berkawah
      if (uMalam > 0.001) {
        vec3 mlm = mix(vec3(0.22, 0.18, 0.32), vec3(0.052, 0.075, 0.185), smoothstep(0.0, 0.22, y));
        mlm = mix(mlm, vec3(0.010, 0.018, 0.058), smoothstep(0.2, 0.85, y));
        // pendar samar cahaya kota di ufuk bawah
        mlm += vec3(0.18, 0.13, 0.19) * exp(-y * 11.0);

        if (uClouds > 0.5) {
          // lapisan bintang terang + bintang halus berwarna lembut
          vec2 sb = vec2(atan(d.x, -d.z), d.y) * 135.0; vec2 si = floor(sb); float sh = hash(si);
          vec2 sp = fract(sb) - vec2(0.28 + 0.44 * hash(si + 3.0), 0.28 + 0.44 * hash(si + 9.0));
          float kelip = 0.55 + 0.45 * sin(uTime * (1.8 + 2.4 * hash(si + 5.0)) + sh * 90.0);
          float b1 = step(0.925, sh) * smoothstep(0.16, 0.0, length(sp)) * kelip;
          vec3 warnaB = mix(vec3(0.82, 0.89, 1.0), vec3(1.0, 0.92, 0.80), step(0.975, sh));

          vec2 sb2 = vec2(atan(d.x, -d.z), d.y) * 260.0; vec2 si2 = floor(sb2); float sh2 = hash(si2 + 19.0);
          vec2 sp2 = fract(sb2) - vec2(0.5);
          float b2 = step(0.955, sh2) * smoothstep(0.18, 0.0, length(sp2)) * 0.48;
          mlm += (warnaB * b1 + vec3(0.75, 0.84, 1.0) * b2) * smoothstep(0.03, 0.15, y);
        }

        float md = max(dot(d, uMoonDir), 0.0);
        mlm += vec3(0.44, 0.55, 0.84) * (pow(md, 48.0) * 0.18 + pow(md, 620.0) * 0.38);
        vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir)); vec2 mp = vec2(dot(d, mx), dot(d, cross(uMoonDir, mx))) / 0.037; float ml = length(mp);
        if (md > 0.5 && ml < 1.1) {
          float kawah = smoothstep(0.40, 0.70, fbm(mp * 2.0 + 4.0)) * 0.32 + smoothstep(0.48, 0.76, fbm(mp * 5.2 + 1.0)) * 0.12;
          vec3 bln = vec3(1.0, 0.975, 0.89) * (1.0 - kawah) * mix(0.78, 1.0, sqrt(max(0.0, 1.0 - ml * ml)));
          mlm = mix(mlm, bln, 1.0 - smoothstep(0.95, 1.02, ml));
        }
        if (uClouds > 0.5 && d.y > 0.015) {
          vec2 uv = d.xz / (d.y + 0.16);
          float c = smoothstep(0.48, 0.84, fbm(uv * 0.68 + vec2(uTime * 0.008, 2.0)));
          vec3 awanMlm = vec3(0.11, 0.14, 0.25) + vec3(0.46, 0.54, 0.74) * pow(md, 30.0) * 0.62;
          mlm = mix(mlm, awanMlm, c * 0.48 * smoothstep(0.015, 0.14, d.y));
        }
        col = mix(col, mlm, smoothstep(0.1, 0.95, uMalam));
      }

      // mendung tebal berlapis saat hujan
      if (uMendung > 0.003) {
        vec2 um = d.xz / (max(d.y, 0.0) + 0.22);
        float gm1 = fbm(um * 0.85 + vec2(uTime * 0.028, 0.0));
        float gm2 = fbm(um * 1.9 - vec2(uTime * 0.016, 3.1));
        float lapis = gm1 * 0.68 + gm2 * 0.32;
        vec3 awm = mix(vec3(0.39, 0.36, 0.43), vec3(0.070, 0.082, 0.132), uMalam) * (0.68 + 0.66 * lapis);
        col = mix(col, awm, uMendung * 0.94);
      }

      // menyatu halus dengan warna kabut di bawah cakrawala
      vec3 cFog = uKabut;
      col = mix(cFog, col, smoothstep(-0.04, 0.055, d.y));

      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
