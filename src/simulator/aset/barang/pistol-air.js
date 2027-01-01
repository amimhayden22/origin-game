// ASET (V4): pistol air mainan di tangan kanan asasin. Bentuknya menggembung dan warnanya cerah supaya jelas ini mainan, bukan senjata sungguhan.
// Titik nol di bahu, karena menempel pada lengan yang menggantung ke bawah: genggamannya di sekitar y = -0,55.
// Saat lengannya terangkat ke depan, -y jadi arah semprot dan -z jadi sisi atas pistolnya.
import * as THREE from 'three';
import { selubung } from '../orang/orang.js';

export default function pistolAir(alat) {
  const { PI, padatkan, std } = alat, X = -0.02;
  const g = new THREE.Group(), M = (geo, c, x = X, y = 0, z = 0, kasar = 0.32) => { const m = new THREE.Mesh(geo, std(c, kasar)); m.position.set(x, y, z); g.add(m); };
  const pipa = (cincin, ruas = 10) => selubung(cincin.map(([y, r, t = r]) => [y, r, t, t]), ruas, { atas: true, bawah: true });
  const hijau = '#35c46a', jingga = '#ff9a2e', kuning = '#ffd84d', biru = '#4db8ff';
  // badan, cincin, dan moncong
  M(pipa([[-0.5, 0.02], [-0.512, 0.036, 0.042], [-0.56, 0.042, 0.05], [-0.68, 0.04, 0.046], [-0.73, 0.03, 0.034], [-0.74, 0.02]], 12), hijau, X, 0, -0.052);
  M(pipa([[-0.735, 0.03], [-0.745, 0.037], [-0.765, 0.037], [-0.775, 0.028]]), kuning, X, 0, -0.052);
  M(pipa([[-0.77, 0.022], [-0.815, 0.018], [-0.822, 0.027], [-0.845, 0.024], [-0.848, 0.012]]), jingga, X, 0, -0.052);
  // tabung air bulat di atas badan, dengan tutupnya
  M(new THREE.SphereGeometry(0.056, 12, 8).scale(1, 1.3, 0.86), biru, X, -0.6, -0.122, 0.12);
  M(new THREE.CylinderGeometry(0.022, 0.026, 0.026, 8).rotateX(-PI / 2), jingga, X, -0.6, -0.172);
  // gagang di telapak tangan, pelatuk, dan pelindungnya
  M(selubung([[0.1, 0.02, 0.028, 0.03], [0.085, 0.027, 0.036, 0.038], [-0.02, 0.024, 0.031, 0.032], [-0.09, 0.022, 0.03, 0.03]], 8, { tumpul: 0.8, atas: true, bawah: true }).rotateX(-PI / 2 + 0.22), hijau, X, -0.54, 0.03);
  M(new THREE.CapsuleGeometry(0.009, 0.03, 2, 6).rotateX(PI / 2 + 0.3), jingga, X, -0.605, -0.012);
  M(new THREE.TorusGeometry(0.036, 0.007, 5, 10, PI * 1.15).rotateY(PI / 2).rotateX(PI * 0.42), kuning, X, -0.605, -0.018);
  padatkan(g); return g;
}
