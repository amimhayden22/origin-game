import buahSawit from './aset/tekstur/buah_sawit.webp';
import daunAngsana from './aset/tekstur/daun_angsana.webp';
import daunPalem from './aset/tekstur/daun_palem.webp';
import daunTrembesi from './aset/tekstur/daun_trembesi.webp';
import kulitKayu from './aset/tekstur/kulit_kayu.webp';
import aspal1 from './aset/tekstur/aspal.webp';
import aspal2 from './aset/tekstur/aspal-v2.webp';
import data1 from './aset/tekstur/aspal_data.webp';
import data2 from './aset/tekstur/aspal_data-v2.webp';
import dinding1 from './aset/tekstur/dinding.webp';
import dinding2 from './aset/tekstur/dinding-v2.webp';
import rumput1 from './aset/tekstur/rumput.webp';
import rumput2 from './aset/tekstur/rumput-v2.webp';
import trotoar1 from './aset/tekstur/trotoar.webp';
import trotoar2 from './aset/tekstur/trotoar-v2.webp';
import latar1 from './aset/suara/latar-sirine.wav';
import latar2 from './aset/suara/latar-sirine-v2.wav';
import sirine1 from './aset/suara/sirine-totot.wav';
import sirine2 from './aset/suara/sirine-totot-v2.wav';

// Pratinjau untuk aset yang bukan benda 3D: tekstur dan suara. Dipakai halaman aset.html lewat #tekstur, #gambar, dan #suara.
// Tekstur V1, dipakai panel versi lama di pameran.js supaya perbandingannya jujur.
export const TEKSTUR_V1 = { aspal: aspal1, data: data1, trotoar: trotoar1, rumput: rumput1, dinding: dinding1 };

export const GALERI = {
  tekstur: {
    judul: 'Tekstur jalan & lingkungan', jenis: 'gambar', ulang: true,
    ket: 'Tiap gambar diulang 2 × 2, supaya sambungannya kelihatan. Gamenya sekarang memakai V2.',
    isi: [
      ['Aspal', 'aspal', aspal1, aspal2, 'Butiran batu lebih tajam, tambalan dan retakan lebih wajar, marka yang aus. Letak markanya sama.'],
      ['Data aspal basah', 'aspal_data', data1, data2, 'Pasangan aspal untuk hujan, bukan gambar warna: merah = genangan, hijau dan biru = arah kemiringan permukaan. Genangannya sekarang mengikuti jejak ban dan retakan.'],
      ['Trotoar', 'trotoar', trotoar1, trotoar2, 'Dua kali lebih tajam. Warna tiap ubin beda tipis, natnya berlumut, dan keramik pemandunya berbatang menonjol.'],
      ['Rumput', 'rumput', rumput1, rumput2, 'Helai lebih rapat dan rata, tanpa bercak gelap yang bikin pengulangannya ketahuan.'],
      ['Dinding', 'dinding', dinding1, dinding2, 'Beton dengan bekas aliran air dan pori halus, untuk noda di gedung dan pelataran.'],
    ],
  },
  gambar: {
    judul: 'Gambar daun, kulit kayu, dan buah sawit', jenis: 'gambar', ulang: false,
    ket: 'Baru ada di V4. Kotak-kotak di belakangnya adalah bagian yang transparan.',
    isi: [
      ['Daun trembesi', 'daun_trembesi', null, daunTrembesi], ['Daun angsana', 'daun_angsana', null, daunAngsana], ['Daun palem', 'daun_palem', null, daunPalem],
      ['Kulit kayu', 'kulit_kayu', null, kulitKayu], ['Buah sawit', 'buah_sawit', null, buahSawit, 'Delapan tandan untuk muatan truk sawit.'],
    ],
  },
  suara: {
    judul: 'Suara sirine & latar', jenis: 'suara',
    ket: 'Diputar berulang seperti di dalam game. Gamenya sekarang memakai V2. Bedanya dengan V1 tipis sekali.',
    isi: [
      ['Sirine "tot tot"', 'sirine-totot', sirine1, sirine2, 'Puncaknya sedikit lebih lembut, dengan sedikit gema jalan raya.'],
      ['Latar jalan', 'latar-sirine', latar1, latar2, 'Puncaknya sedikit lebih lembut, dengan sedikit gema.'],
    ],
  },
};

const buat = (jenis, kelas, teks) => { const e = document.createElement(jenis); if (kelas) e.className = kelas; if (teks) e.textContent = teks; return e; };

async function gelombang(kanvas, alamat) {
  const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!AC) return;
  const data = (await new AC(1, 1, 16000).decodeAudioData(await (await fetch(alamat)).arrayBuffer())).getChannelData(0), c = kanvas.getContext('2d'), { width: w, height: h } = kanvas;
  c.fillStyle = '#126943';
  for (let x = 0; x < w; x += 3) { let puncak = 0; for (let i = Math.floor((x / w) * data.length); i < Math.floor(((x + 3) / w) * data.length); i++) puncak = Math.max(puncak, Math.abs(data[i])); const t = Math.max(2, puncak * h); c.fillRect(x, (h - t) / 2, 2, t); }
}

function petakGambar(alamat, nama, versi, ulang) {
  const kotak = buat('figure', 'petak'), layar = buat('div', ulang ? 'petak__gambar' : 'petak__gambar petak__gambar--bening');
  layar.setAttribute('role', 'img'); layar.setAttribute('aria-label', `${nama} ${versi}`);
  const gbr = buat('div', 'petak__isi'); gbr.style.backgroundImage = `url("${alamat}")`; gbr.style.backgroundSize = ulang ? '50% 50%' : 'contain'; layar.append(gbr);
  const teks = buat('figcaption', '', versi), i = new Image(); i.onload = () => { teks.textContent = `${versi} · ${i.naturalWidth} × ${i.naturalHeight} px`; }; i.src = alamat;
  kotak.append(layar, teks); return kotak;
}
function petakSuara(alamat, nama, versi) {
  const kotak = buat('figure', 'petak'), k = buat('canvas', 'petak__gelombang'), a = buat('audio'); k.width = 520; k.height = 96; k.setAttribute('aria-hidden', 'true');
  a.controls = true; a.loop = true; a.preload = 'none'; a.src = alamat; a.setAttribute('aria-label', `${nama} ${versi}`);
  a.onplay = () => { for (const lain of document.querySelectorAll('#galeri audio')) if (lain !== a) lain.pause(); }; // satu suara saja yang bunyi
  gelombang(k, alamat).catch(() => k.remove());
  kotak.append(k, a, buat('figcaption', '', versi)); return kotak;
}

export function isiGaleri(wadah, id) {
  for (const a of wadah.querySelectorAll('audio')) a.pause();
  const g = GALERI[id]; if (!g) { wadah.replaceChildren(); return; }
  const isi = buat('div', 'ringkasan__wadah'), kepala = buat('div', 'galeri__kepala'), balik = buat('button', 'lihat-btn', '← Tabel'); balik.type = 'button'; balik.onclick = () => { location.hash = ''; };
  const judul = buat('div'); judul.append(buat('h2', '', g.judul), buat('p', '', g.ket)); kepala.append(balik, judul);
  if (g.ulang) { // perbesar supaya butirannya kelihatan
    const besar = buat('button', 'lihat-btn', 'Perbesar'); besar.type = 'button'; besar.setAttribute('aria-pressed', 'false');
    besar.onclick = () => { const v = besar.getAttribute('aria-pressed') !== 'true'; besar.setAttribute('aria-pressed', v); besar.textContent = v ? 'Perkecil' : 'Perbesar'; wadah.classList.toggle('galeri--besar', v); }; kepala.append(besar);
  }
  wadah.classList.remove('galeri--besar');
  isi.append(kepala, ...g.isi.map(([nama, berkas, v1, v2, ket]) => {
    const baris = buat('article', 'galeri__baris'), teks = buat('div', 'galeri__teks'), ujung = g.jenis === 'suara' ? '.wav' : '.webp', petak = g.jenis === 'suara' ? petakSuara : petakGambar;
    teks.append(buat('h3', '', nama), buat('code', 'berkas-aset', v1 ? `${berkas}${ujung} → ${berkas}-v2${ujung}` : berkas + ujung)); if (ket) teks.append(buat('p', '', ket));
    baris.append(teks, ...(v1 ? [petak(v1, nama, 'V1 (asli)', g.ulang), petak(v2, nama, 'V2 (baru)', g.ulang)] : [petak(v2, nama, 'V4', false)])); return baris;
  }));
  wadah.replaceChildren(isi);
}
