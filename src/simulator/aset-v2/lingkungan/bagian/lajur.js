// Kotak datar di kiri dan kanan jalan, sepanjang satu potongan jalan, dengan tekstur berukuran meter.
// x = jarak tengah lajur dari sumbu jalan, y = tinggi tengahnya, ux dan uz = berapa meter untuk satu ulangan tekstur.
import * as THREE from 'three';

export const lajur = ({ UKURAN: { POTONG }, mergeGeometries }, lebarL, tinggiL, xL, yL, ux, uz) => mergeGeometries([-1, 1].map((a) => { const g = new THREE.BoxGeometry(lebarL, tinggiL, POTONG).translate(a * xL, yL, 0), q = g.attributes; for (let i = 0; i < q.position.count; i++) q.uv.setXY(i, Math.abs(q.normal.getX(i)) > 0.5 ? (q.position.getY(i) * 1) / ux : (q.position.getX(i) - a * xL) / ux + 0.5, q.position.getZ(i) / uz); return g; }));
