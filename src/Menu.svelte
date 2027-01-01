<script>
  import { onMount } from 'svelte';
  import gambarTotot from './assets/kartu-pejabat.webp';
  import gambarTotot2 from './assets/kartu-pejabat-v2.webp';
  import gambarMenara from './assets/kartu-menara.webp';
  import Bagikan from './Bagikan.svelte';
  import Ikon from './Ikon.svelte';
  import AksesIsi from './AksesIsi.svelte';
  import { SEMBUNYI } from './config.js';
  import { ularDemo } from './lib/ularDemo.js';
  import { lukis } from './lib/lukis.js';
  import { buatBola } from './lib/bola.js';
  import { buatUlar } from './lib/ular.js';
  import { buatGulir } from './lib/gulir.js';
  import { buatAngkasa } from './lib/angkasa.js';

  let { buka } = $props();
  let pilihan, lcd;
  onMount(() => ularDemo(lcd));

  // gambar kartu game jadul diambil langsung dari level pertamanya
  function cuplikan(buat, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = buat(c); g.hancur(); return c.toDataURL();
  }
  const jadul = [
    { id: 'ular', judul: 'Ular Jadul', ket: 'Makan, tambah panjang, jangan nabrak badan sendiri.', gambar: cuplikan(buatUlar, 232, 156), lebar: true },
    { id: 'bola', judul: 'Bola Mantul', ket: 'Gelindingin bola merah, sikat semua cincin, awas duri.', gambar: cuplikan(buatBola, 256, 224), lebar: true },
    { id: 'gulir', judul: 'Bola Turun', ket: 'Turun terus sebelum atapnya nyampe duluan.', gambar: cuplikan(buatGulir, 240, 320) },
    { id: 'angkasa', judul: 'Tembak Angkasa', ket: 'Satu pesawat kecil lawan gelombang musuh dan bosnya.', gambar: cuplikan(buatAngkasa, 256, 176) },
    { id: 'puzzle', judul: 'Puzzle Geser', ket: 'Geser keping sampai utuh. Bisa pakai foto sendiri.', gambar: lukis(0).toDataURL('image/jpeg', 0.9), halus: true },
  ];
  const kePilihan = () => pilihan.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
</script>

<section class="lobi">
  <img class="lobi__gambar" src={gambarTotot} alt="" width="1440" height="900" />
  <div class="lobi__isi">
    <div class="lobi__teks">
      <h1>Dulu main ular, sekarang ngawal pejabat.</h1>
      <p>Game jadul yang bikin kangen dan game baru yang ga kalah seru, kumpul di satu tempat. Gratis, ga usah daftar, langsung main di HP atau laptop.</p>
      <div class="cluster">
        <button class="btn btn--accent" type="button" onclick={kePilihan}>Gas main</button>
      </div>
    </div>
    <button class="lcd" type="button" onclick={() => buka('ular')} aria-label="Main Ular Jadul">
      <canvas bind:this={lcd} aria-hidden="true"></canvas>
      <span aria-hidden="true">Ular Jadul<Ikon nama="arrow-right" /></span>
    </button>
  </div>
</section>

<section class="section pilihan" bind:this={pilihan} aria-labelledby="judul-3d">
  <div class="section-head">
    <h2 id="judul-3d">Yang baru, yang ga jadul</h2>
    <p>Satu ngawal pejabat keliling kota, satu lagi numpuk koperasi sampai luar angkasa.</p>
  </div>
  <div class="unggulan">
    <article class="kartu kartu--utama">
      <img src={gambarTotot} alt="Iring-iringan mobil K 1 dan patwal di jalan kota yang basah malam hari" width="1440" height="900" loading="lazy" />
      <div class="kartu__isi">
        <div><h3>Simulator Pejabat Konoha</h3><p>Game 3D ngawal mobil K 1 ke Balai Warga. Mau pakai tot tot atau ikut antre? Warga nilai semuanya.</p></div>
        <button class="btn btn--primary" type="button" onclick={() => buka('totot')} aria-label="Main Simulator Pejabat Konoha"><Ikon nama="play" />Main</button>
      </div>
    </article>
    <article class="kartu">
      <img src={gambarMenara} alt="Gedung koperasi warna-warni ditumpuk tinggi, satu lagi digantung di katrol" width="720" height="900" loading="lazy" />
      <div class="kartu__isi">
        <div><h3>Menara Koperasi</h3><p>Tumpuk gedung koperasi, dari kota sampai luar angkasa.</p></div>
        <button class="btn btn--primary" type="button" onclick={() => buka('menara')} aria-label="Main Menara Koperasi"><Ikon nama="play" />Main</button>
      </div>
    </article>
    {#if !SEMBUNYI.includes('totot2')}
    <article class="kartu kartu--anime">
      <img src={gambarTotot2} alt="Versi anime: pejabat melambai dari atap mobil K 1 waktu matahari terbenam, di jalan berderet pohon bunga merah muda" width="1440" height="900" loading="lazy" />
      <div class="kartu__isi">
        <div><h3>Simulator Pejabat Konoha V2</h3><p>Versi anime 2D. Aturannya sama, gambarnya baru: dari siang cerah, senja, sampai malam berbintang.</p></div>
        <button class="btn btn--primary" type="button" onclick={() => buka('totot2')} aria-label="Main Simulator Pejabat Konoha V2"><Ikon nama="play" />Main</button>
      </div>
    </article>
    {/if}
  </div>
</section>

<section class="section" aria-labelledby="judul-jadul">
  <div class="section-head">
    <h2 id="judul-jadul">Yang jadul, tetap nagih</h2>
    <p>Layar kecil, aturan gampang, susah berhenti.</p>
  </div>
  <div class="rak">
    {#each jadul as g (g.id)}
      <article class="kartu kartu--jadul" class:kartu--lebar={g.lebar}>
        <img class:halus={g.halus} src={g.gambar} alt="" width="256" height="176" loading="lazy" />
        <div class="kartu__isi">
          <div><h3>{g.judul}</h3><p>{g.ket}</p></div>
          <button class="btn btn--secondary btn--sm" type="button" onclick={() => buka(g.id)} aria-label={`Main ${g.judul}`}>Main</button>
        </div>
      </article>
    {/each}
  </div>
</section>

<section class="section" aria-labelledby="judul-akses">
  <div class="ramah">
    <div class="ramah__teks">
      <h2 id="judul-akses">Semua orang boleh main</h2>
      <p>Susah nahan tombol, gampang pusing, atau butuh tulisan gede? Atur sekali di sini, langsung berlaku di semua game.</p>
      <ul>
        <li><Ikon nama="keyboard" />Semua game bisa dimainkan pakai keyboard.</li>
        <li><Ikon nama="message" />Kabar penting di game muncul sebagai tulisan, jadi tetap bisa main tanpa suara.</li>
        <li><Ikon nama="accessibility" />Pengaturan ini juga ada di tombol Tampilan di pojok atas, kapan pun kamu butuh.</li>
      </ul>
    </div>
    <div class="card ramah__atur" role="group" aria-label="Pengaturan aksesibilitas"><AksesIsi /></div>
  </div>
</section>

<section class="section">
  <div class="cta-band">
    <div class="cta-band__copy"><h2>Ajak temen, adu skor</h2><p>Kirim ke grup, terus lihat siapa yang paling jago numpuk gedung dan paling santun bawa pejabat.</p></div>
    <div class="cta-band__end"><Bagikan kelas="btn--primary" label="Ajak temen" teks="Ada Ular Jadul, ada juga simulator ngawal pejabat 3D. Gratis, langsung main. Adu skor yuk!" /></div>
  </div>
</section>

<style>
  @media (min-width: 62rem) { .kartu--anime { grid-column: 1 / -1; } }
</style>
