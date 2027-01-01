// ASET (V4): langit. Digambar dengan shader: siang berawan, senja dengan pendar matahari dan awan bertepi terang, malam dengan bintang,
// Bima Sakti, dan bulan berkawah, gunung di kejauhan, dan mendung.
// Senja dan malam dihitung sebagai cahaya (linear), lalu tampak() mengubahnya ke warna layar seperti bahan lain di game. Siang, gunung, dan
// mendung langsung berupa warna layar. Matahari dan bulan sengaja lebih terang dari 1 supaya tertangkap bloom.
// Nilai dari mesin game: uSunDir dan uMoonDir (arah), uSiang (1 siang, 0 senja), uMalam (0 senja, 1 malam), uKabut (warna kabut), uMendung (0..1).
// Wajib di uniforms: uTime, diisi mesin game untuk menggerakkan awan.
// denganAwan = false dipakai untuk pantulan di cat mobil, jadi harus ringan.
import * as THREE from 'three';

export default (alat, { uSunDir, uMoonDir, uSiang, uMalam, uKabut, uMendung }, denganAwan = true) => new THREE.ShaderMaterial({
  side: THREE.BackSide,
  fog: false,
  depthWrite: false,
  uniforms: {
    uSunDir, uMoonDir, uSiang, uMalam, uKabut, uMendung,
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
    uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform float uMendung; uniform float uSiang; uniform float uMalam; uniform vec3 uKabut;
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

    // pendar udara di sekitar matahari (fungsi fase Henyey-Greenstein)
    float hgPhase(float cosTheta, float g) {
      float g2 = g * g;
      return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.001), 1.5));
    }

    // cahaya linear ke warna layar: ACES filmic lalu sRGB, sama dengan yang dipakai renderer
    vec3 tampak(vec3 c) {
      c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c * 1.8);
      c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
      c = clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
      return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));
    }

    void main() {
      vec3 d = normalize(vDir);
      float y = clamp(d.y, 0.0, 1.0);
      float sunDot = max(dot(d, uSunDir), 0.0);

      // gradasi langit senja
      vec3 cHorizon = vec3(0.76, 0.24, 0.19);
      vec3 cLow     = vec3(0.88, 0.22, 0.11);
      vec3 cPink    = vec3(0.46, 0.11, 0.24);
      vec3 cPurple  = vec3(0.08, 0.055, 0.22);
      vec3 cIndigo  = vec3(0.018, 0.028, 0.11);
      vec3 cZenith  = vec3(0.004, 0.008, 0.032);

      vec3 col = mix(cHorizon, cLow, smoothstep(0.0, 0.065, y));
      col = mix(col, cPink, smoothstep(0.065, 0.19, y));
      col = mix(col, cPurple, smoothstep(0.19, 0.37, y));
      col = mix(col, cIndigo, smoothstep(0.37, 0.64, y));
      col = mix(col, cZenith, smoothstep(0.64, 1.0, y));

      // pendar hangat melebar di sisi matahari
      float mie = hgPhase(dot(d, uSunDir), 0.76) * 0.22;
      float warmBand = pow(sunDot, 2.5) * exp(-y * 3.5);
      col += vec3(1.15, 0.34, 0.08) * (warmBand * 0.68 + mie * exp(-y * 2.2));

      // matahari rendah menyilaukan di tengah, memudar halus tanpa tepi keras
      float sunGlow = pow(sunDot, 16.0) * 0.48 + pow(sunDot, 100.0) * 1.45;
      float sunCore = pow(sunDot, 820.0) * 6.5;
      col += vec3(1.25, 0.45, 0.14) * sunGlow;
      col += vec3(1.4, 1.25, 0.98) * sunCore;

      // awan dua lapis, tipis dan bergumpal, tepinya terang di dekat matahari
      if (uClouds > 0.5 && d.y > 0.015) {
        vec2 uv = d.xz / (d.y + 0.16);
        vec2 drift = vec2(uTime * 0.008, uTime * 0.003);
        float c1 = fbm(uv * 0.52 + drift);
        float c2 = fbm(uv * 1.38 - drift * 0.65 + vec2(4.2, 1.8));
        float cirrus = smoothstep(0.56, 0.88, fbm(vec2(uv.x * 0.38, uv.y * 1.35) + drift * 0.5));
        float density = c1 * 0.70 + c2 * 0.36;
        float cloud = smoothstep(0.46, 0.78, density);
        float fade = smoothstep(0.015, 0.13, d.y) * (1.0 - smoothstep(0.56, 0.92, d.y));
        float silverRim = exp(-density * 2.6) * pow(sunDot, 3.0) * 2.4;

        vec3 cloudDark = vec3(0.06, 0.04, 0.12);
        vec3 cloudPink = vec3(0.84, 0.23, 0.20);
        vec3 cloudGold = vec3(1.25, 0.64, 0.24);
        vec3 cloudLit = mix(cloudPink, cloudGold, pow(sunDot, 2.0));
        vec3 cloudCol = mix(cloudDark, cloudLit, smoothstep(0.34, 0.74, c2) * 0.74 + pow(sunDot, 2.6) * 0.38);
        cloudCol += vec3(1.35, 0.76, 0.34) * silverRim * smoothstep(0.38, 0.60, density);

        col = mix(col, mix(cloudPink, cloudGold, 0.5), cirrus * fade * 0.25);
        col = mix(col, cloudCol, cloud * fade * 0.68);
      }
      col = tampak(col) + vec3(1.0, 0.92, 0.78) * pow(sunDot, 750.0) * 3.2;

      // siang: langit biru tropis dengan awan bergumpal yang disinari dari sisi matahari
      if (uSiang > 0.001) {
        vec3 sg = mix(vec3(0.80, 0.88, 0.93), vec3(0.45, 0.68, 0.90), smoothstep(0.0, 0.26, y));
        sg = mix(sg, vec3(0.17, 0.41, 0.74), smoothstep(0.22, 0.85, y));
        sg += vec3(0.13, 0.08, 0.02) * exp(-y * 9.0) + vec3(1.0, 0.92, 0.76) * (pow(sunDot, 7.0) * 0.13 + pow(sunDot, 60.0) * 0.3 + pow(sunDot, 900.0) * 3.0);
        if (uClouds > 0.5 && d.y > 0.01) {
          vec2 uv = d.xz / (d.y + 0.11) * 0.8 + vec2(uTime * 0.006, 3.0); float c = fbm(uv), c2 = fbm(uv + normalize(uSunDir.xz + 1e-3) * 0.16);
          float gumpal = smoothstep(0.47, 0.66, c) * smoothstep(0.01, 0.11, d.y);
          sg = mix(sg, mix(vec3(0.70, 0.76, 0.84), vec3(1.0, 0.985, 0.95), clamp(0.62 + (c - c2) * 3.6, 0.0, 1.0)), gumpal * 0.9);
        }
        col = mix(col, sg, uSiang);
      }

      // malam: langit biru kelam, pita Bima Sakti samar, bintang dua ukuran, dan bulan besar berkawah
      if (uMalam > 0.001) {
        vec3 mlm = mix(vec3(0.048, 0.036, 0.095), vec3(0.007, 0.012, 0.044), smoothstep(0.0, 0.22, y));
        mlm = mix(mlm, vec3(0.0015, 0.003, 0.012), smoothstep(0.2, 0.85, y));
        mlm += vec3(0.036, 0.022, 0.040) * exp(-y * 10.5);

        if (uClouds > 0.5) {
          // pita Bima Sakti samar di langit malam tinggi
          float band = exp(-pow((d.x * 0.72 + d.y * 0.68 - 0.32) * 3.8, 2.0));
          float milky = fbm(d.xz / (d.y + 0.45) * 2.2) * band * smoothstep(0.10, 0.45, y);
          mlm += vec3(0.022, 0.028, 0.055) * milky;

          vec2 sb = vec2(atan(d.x, -d.z), d.y) * 135.0; vec2 si = floor(sb); float sh = hash(si);
          vec2 sp = fract(sb) - vec2(0.28 + 0.44 * hash(si + 3.0), 0.28 + 0.44 * hash(si + 9.0));
          float kelip = 0.55 + 0.45 * sin(uTime * (1.8 + 2.4 * hash(si + 5.0)) + sh * 90.0);
          float b1 = step(0.925, sh) * smoothstep(0.16, 0.0, length(sp)) * kelip;
          vec3 warnaB = mix(vec3(0.70, 0.84, 1.15), vec3(1.15, 0.92, 0.68), step(0.975, sh));

          vec2 sb2 = vec2(atan(d.x, -d.z), d.y) * 260.0; vec2 si2 = floor(sb2); float sh2 = hash(si2 + 19.0);
          vec2 sp2 = fract(sb2) - vec2(0.5);
          float b2 = step(0.955, sh2) * smoothstep(0.18, 0.0, length(sp2)) * 0.45;
          mlm += (warnaB * b1 + vec3(0.62, 0.76, 1.0) * b2) * smoothstep(0.03, 0.15, y);
        }

        float md = max(dot(d, uMoonDir), 0.0);
        mlm += vec3(0.20, 0.30, 0.64) * (pow(md, 44.0) * 0.16 + pow(md, 580.0) * 0.45);
        float tutup = 0.0;
        if (uClouds > 0.5 && d.y > 0.015) { // awan tipis keperakan dekat bulan
          vec2 uv = d.xz / (d.y + 0.16);
          float c = smoothstep(0.48, 0.84, fbm(uv * 0.68 + vec2(uTime * 0.008, 2.0)));
          tutup = c * 0.52 * smoothstep(0.015, 0.14, d.y);
          mlm = mix(mlm, vec3(0.020, 0.028, 0.065) + vec3(0.26, 0.36, 0.62) * pow(md, 28.0) * 0.55, tutup);
        }
        mlm = tampak(mlm);
        vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir)); vec2 mp = vec2(dot(d, mx), dot(d, cross(uMoonDir, mx))) / 0.037; float ml = length(mp);
        if (md > 0.5 && ml < 1.1) {
          float kawah = smoothstep(0.40, 0.70, fbm(mp * 2.0 + 4.0)) * 0.34 + smoothstep(0.48, 0.76, fbm(mp * 5.2 + 1.0)) * 0.14;
          vec3 bln = vec3(1.24, 1.18, 1.03) * (1.0 - kawah) * mix(0.78, 1.0, sqrt(max(0.0, 1.0 - ml * ml)));
          mlm = mix(mlm, bln, (1.0 - smoothstep(0.95, 1.02, ml)) * (1.0 - tutup * 0.7));
        }
        col = mix(col, mlm, smoothstep(0.1, 0.95, uMalam));
      }

      // mendung menutup matahari, bulan, dan bintang saat hujan
      if (uMendung > 0.003) { vec2 um = d.xz / (max(d.y, 0.0) + 0.22); float gm = fbm(um * 0.85 + vec2(uTime * 0.028, 0.0)) * 0.68 + fbm(um * 1.9 - vec2(uTime * 0.016, 3.1)) * 0.32; vec3 awm = mix(mix(vec3(0.42, 0.37, 0.38), vec3(0.62, 0.66, 0.70), uSiang), vec3(0.075, 0.085, 0.13), uMalam) * (0.72 + 0.6 * gm); col = mix(col, awm, uMendung * 0.94); }

      // gunung samar di ujung jalan
      if (uClouds > 0.5 && d.z < 0.0 && d.y < 0.16) {
        float az = d.x / -d.z, kaki = exp(-pow(abs(az + 0.075) / 0.13, 1.35));
        float puncak = 0.094 * kaki + 0.05 * exp(-pow(abs(az - 0.34) / 0.22, 1.5)) + 0.014 * noise(vec2(az * 16.0, 2.0)) + 0.006 * noise(vec2(az * 60.0, 5.0));
        vec3 gn = mix(mix(vec3(0.72, 0.47, 0.42), vec3(0.055, 0.07, 0.14), uMalam), vec3(0.53, 0.65, 0.75), uSiang);
        gn = mix(gn, uKabut, 0.35 + 0.3 * uMendung + 0.35 * smoothstep(0.06, 0.0, d.y)); col = mix(col, gn, smoothstep(puncak + 0.0015, puncak - 0.0015, d.y) * 0.92);
      }

      // menyatu halus dengan warna kabut di bawah cakrawala
      vec3 cFog = uKabut;
      col = mix(cFog, col, smoothstep(-0.04, 0.055, d.y));

      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
