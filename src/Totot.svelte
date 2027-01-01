<script>
  import { buatTahan, cegahTahan } from './lib/sentuh.js';
  import { onMount, tick } from 'svelte';
  import { fade } from 'svelte/transition';
  import gambarMuat from './assets/kartu-pejabat.webp';
  import Ikon from './Ikon.svelte';
  import Bagikan from './Bagikan.svelte';
  import { buatTotot, TUJUAN } from './lib/totot.js';
  import { MUTU, mutuSah, URUTAN } from './simulator/mutu.js';
  import { bisa3d, muat3d, segarkan } from './lib/muat3d.js';
  import { bantu } from './lib/tempo.js';
  import { akses, bukaAkses } from './lib/akses.svelte.js';

  let { kembali, penuhkan } = $props();
  let kanvas = $state(), game;
  let tiga = $state(true), siap = $state(false);
  let info = $state({ layar: 'MENU' });
  let hud = $state({ jarak: 0, energi: 100, laju: 0, teks: '', sirine: false, pacu: false, protes: 0, dada: false, incar: false, rawan: 0, larang: false, tiba: 0, lampuMerah: null });
  let suara = $state(true), panel = $state('utama');
  const KET_MUTU = { rendah: 'Paling ringan, buat HP yang gampang panas.', sedang: 'Ada bayangan, lampu berpendar, sama berkas cahaya. Pas buat HP.', tinggi: 'Semua efek nyala, plus pantulan di jalan basah. Cocok buat laptop.' };
  // pilihan grafik: HP mulai dari Sedang, laptop dari Tinggi; pilihan terakhir diingat
  const simpanan = (() => { try { return localStorage.getItem('mutuPejabat'); } catch { return null; } })();
  let mutu = $state(mutuSah(simpanan) ?? (matchMedia('(pointer: coarse)').matches ? 'sedang' : 'tinggi')), diturunkan = $state(false), panggung3d;
  function gantiMutu(v) { if (v === mutu) return; mutu = v; diturunkan = false; panggung3d?.mutu(v); try { localStorage.setItem('mutuPejabat', v); } catch { /* tidak apa-apa */ } }
  // di akhir permainan: warga bicara dulu, baru rapornya muncul
  let raporSiap = $state(false);
  const akhir = $derived(info.layar === 'GAMEOVER' || info.layar === 'SAMPAI');
  $effect(() => { raporSiap = false; if (!akhir) return; const t = setTimeout(() => (raporSiap = true), !tiga ? 3000 : info.layar === 'SAMPAI' ? 12000 : 13500); return () => clearTimeout(t); });

  // gagal: '' = aman, 'muat' = file 3D ga sampai, 'webgl' = browser ga bisa 3D, 'pilih' = pemain memilih 2D
  let gagal = $state(''), lama = $state(false), putaran = $state(0), giliran = 0;
  // layar muat: p = sejauh mana (0..1), t = lama geser garisnya dalam detik
  let muat = $state({ p: 0, t: 0.5 }), tipsKe = $state((Math.random() * 5) | 0);
  const memuat = $derived(!siap && !gagal), maju = (p, t = 0.5) => (muat = { p: Math.max(p, muat.p), t });
  const ketMuat = $derived(lama && muat.p < 0.5 ? 'Sinyalnya lemot, sabar ya' : muat.p < 0.5 ? 'Ngambil gambar jalannya' : muat.p < 0.75 ? 'Masang gedung dan pohonnya' : 'Manasin mesin K 1');
  const TIPS = [
    'Yang kesenggol pasti nyegat di depanmu. Tiga kali berturut-turut, warganya ngamuk.',
    'Dada ke warga bikin protesnya reda, tapi jangan keseringan.',
    'Tot tot bikin semua minggir, tapi warga makin kesal.',
    'Kalau ketemu macet, sabar antre. Nanti dikasih jalan.',
    'Petir kuning di jalan bikin energi tot tot cepat pulih.',
  ];
  $effect(() => { if (!memuat) return; const t = setInterval(() => (tipsKe = (tipsKe + 1) % TIPS.length), 5000); return () => clearInterval(t); });
  const duaFrame = () => Promise.race([new Promise((o) => requestAnimationFrame(() => requestAnimationFrame(o))), new Promise((o) => setTimeout(o, 300))]);
  async function siapkan(paksa = false) {
    const ini = ++giliran, usang = () => ini !== giliran;
    game?.hancur(); game = null; panggung3d = null; siap = false; lama = false; muat = { p: 0, t: 0 }; info = { layar: 'MENU' };
    if (gagal !== 'pilih') gagal = bisa3d() ? '' : 'webgl';
    tiga = !gagal; putaran++; await tick();
    const ui = { layar: (x) => (info = x), hud: (x) => (hud = x) }, sabar = setTimeout(() => { if (!usang()) lama = true; }, 8000);
    let panggung = null;
    if (tiga) try {
      maju(0.06);
      await Promise.race([document.fonts?.load('700 40px "League Spartan"'), new Promise((o) => setTimeout(o, 800))]);
      const { m, gambar } = await muat3d((x) => { if (!usang()) maju(0.06 + 0.42 * x); });
      if (usang()) return;
      maju(0.72, 1.6); await duaFrame(); if (usang()) return; // menyusun kotanya menahan halaman sebentar, jadi geser garisnya dimulai dulu
      panggung = panggung3d = m.buatPanggung(kanvas, { gambar, mutu, saatTurun: (v) => { mutu = v; diturunkan = true; } });
      await panggung.siapkan((x) => { if (!usang()) maju(0.76 + 0.24 * x, 0.35); }); if (usang()) { panggung.hancur(); return; }
    } catch (e) {
      console.info('Mode 3D gagal dimuat:', e?.message);
      if (usang() || await segarkan(paksa) || usang()) return; // halaman sedang dimuat ulang, atau sudah ditinggal
      gagal = 'muat'; return;
    } finally { clearTimeout(sabar); }
    game = buatTotot(kanvas, ui, panggung); game.suara(suara);
    if (panggung) { await Promise.race([new Promise((o) => requestAnimationFrame(() => requestAnimationFrame(o))), new Promise((o) => setTimeout(o, 2500))]); if (usang()) return; } // gambar pertama (yang paling berat) selesai dulu, baru layar muatnya dibuka
    siap = true;
  }
  function main2d() { gagal = 'pilih'; siapkan(); }
  function main3d() { gagal = ''; siapkan(true); }
  onMount(() => { siapkan(); return () => { giliran++; game?.hancur(); }; });

  const arahKunci = { ArrowLeft: 'left', a: 'left', 4: 'left', ArrowRight: 'right', d: 'right', 6: 'right' };
  function kunci(e, tekan) {
    if (!game || !siap || dlg?.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const l = game.state.screen, arah = arahKunci[k];
    if (arah) { if (l === 'PLAYING') { e.preventDefault(); game.input[arah] = tekan; } else if (!tekan) game.input[arah] = false; return; }
    if (l === 'PLAYING' && (k === 's' || k === 'ArrowUp' || k === '8')) { e.preventDefault(); if (!bantu.sekali) game.input.sirine = tekan; else if (tekan && !e.repeat) game.input.sirine = !game.input.sirine; return; }
    if (!tekan) return;
    if (k === 'Escape') return game.jeda();
    if (l === 'PLAYING' && hud.lampuMerah) {
      if (k === '1') { e.preventDefault(); return game.pilihLampu('terobos'); }
      if (k === '2') { e.preventDefault(); return game.pilihLampu('tunggu'); }
    }
    if (l === 'PLAYING' && (k === 'k' || k === ' ')) { e.preventDefault(); return game.klakson(); }
    if (l === 'PLAYING' && (k === 'w' || k === 'ArrowDown' || k === '2')) { e.preventDefault(); if (!e.repeat) game.dada(); return; }
    if (e.target.closest?.('button,a,summary,input')) return;
    if (k === 'Enter') { e.preventDefault(); if (l === 'PAUSED') game.jeda(); else if (l !== 'PLAYING' && !akhir) mulaiMain(); else if (akhir) { if (raporSiap) game.mulai(); else raporSiap = true; } }
  }
  const tahan = buatTahan(() => game?.input);
  function tekan(node, aksi) { // sekali tekan; pembaca layar dan Enter mengirim "click" tanpa sentuhan
    cegahTahan(node); node.addEventListener('pointerdown', (e) => { e.preventDefault(); game?.[aksi](); }); node.addEventListener('click', (e) => { if (e.detail === 0) game?.[aksi](); });
  }
  // rapor di akhir permainan
  const predikat = $derived(info.penjara ? 'Masuk Penjara' : info.nilai >= 85 ? 'Pejabat Teladan' : info.nilai >= 65 ? 'Pejabat Bijaksana' : info.nilai >= 40 ? 'Lumayan, Masih Bisa Lebih Baik' : 'Perlu Banyak Belajar');
  const pesanBijak = $derived(
    info.penjara ? 'Menerobos lampu merah hingga menabrak pejalan kaki bukan lagi sekadar teguran. Pejabat pun harus dipenjara mempertanggungjawabkan perbuatannya.'
    : info.terobos > 0 ? 'Lampu merah itu buat berhenti bersama, bukan diterobos pakai tot tot.'
    : info.sirine > 20 && info.sirine * 0.8 >= info.senggolan * 4 ? 'Sirine itu buat keadaan darurat, bukan biar cepat sampai rapat.'
    : info.kena > 1 ? 'Dekat sama warga itu bagus, tapi jangan kebanyakan gaya. Yang ditunggu warga itu kerjanya.'
    : info.senggolan > 5 ? 'Jalan ini milik bersama. Pejabat yang baik ikut antre, sama seperti warganya.'
    : info.layar === 'SAMPAI' ? 'Jabatan itu amanah. Sampai tujuan tanpa merugikan orang lain, itu baru hebat.'
    : 'Jabatan itu amanah, bukan jalan pintas.');
  function main() { panel = 'utama'; penuhkan?.(); game.mulai(); }
  // PC dan laptop: tunjukkan tombol keyboard dulu sebelum jalan, sampai pemain minta ga usah lagi
  let dlg = $state(), jangan = $state(false);
  const pakaiPapan = matchMedia('(hover: hover) and (pointer: fine)');
  const sudahTahu = () => { try { return localStorage.getItem('tombolPejabat') === 'tahu-1.1'; } catch { return false; } };
  function mulaiMain() { if (pakaiPapan.matches && !sudahTahu()) { jangan = false; dlg.showModal(); } else main(); }
  function berangkat() {
    if (jangan) try { localStorage.setItem('tombolPejabat', 'tahu-1.1'); } catch { /* tidak apa-apa */ }
    dlg.close(); main();
  }
  function keMenu() { panel = 'utama'; game.menu(); }
  function gantiSuara() { suara = !suara; game?.suara(suara); }
</script>

{#snippet kepala(judul)}
  <div class="awal__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={() => (panel = 'utama')} aria-label="Balik"><Ikon nama="arrow-left" /></button>
    <h2>{judul}</h2>
  </div>
{/snippet}

{#snippet isiPanduan()}
  {@render kepala('Cara main')}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <ul class="panduan" tabindex="0" aria-label="Cara main">
    <li><span class="panduan__ikon"><Ikon nama="arrow-left" /><Ikon nama="arrow-right" /></span><div><strong>Kiri dan kanan</strong><p>Tahan buat pindah lajur. Cari celah, jangan nyenggol. Yang kesenggol pasti nyegat, dan pejabatnya harus turun minta maaf. Tiga kali berturut-turut, warganya ngamuk.</p></div></li>
    <li><span class="panduan__ikon"><Ikon nama="volume-2" /></span><div><strong>Tin tin</strong><p>Klakson sekali buat kendaraan yang dekat.</p></div></li>
    <li><span class="panduan__ikon panduan__ikon--sirine"><Ikon nama="siren" /></span><div><strong>Tot tot</strong><p>Tahan, semua minggir. Tapi energinya berkurang dan warga makin kesal.</p></div></li>
    <li><span class="panduan__ikon"><Ikon nama="hand" /></span><div><strong>Dada</strong><p>Pejabat nyapa dari atap, warga jadi adem. Jangan keseringan, nanti ada asasin yang nimpuk. Tekan lagi buat nunduk.</p></div></li>
    <li><span class="panduan__ikon panduan__ikon--petir"><Ikon nama="zap" /></span><div><strong>Petir kuning</strong><p>Ambil di jalan, energi pulih lebih cepat.</p></div></li>
    <li><span class="panduan__ikon"><Ikon nama="megaphone" /></span><div><strong>Protes warga</strong><p>Kalau penuh, kamu dihentikan. Nyetir santun bikin reda lagi.</p></div></li>
    <li><span class="panduan__ikon"><Ikon nama="circle-alert" /></span><div><strong>Lampu merah</strong><p>Di persimpangan, K 1 berhenti. Bisa tunggu lampu hijau, atau nekat tot tot — tapi siap-siap disoraki dan dilempari warga.</p></div></li>
    <li><span class="panduan__ikon"><Ikon nama="map-pin" /></span><div><strong>Balai Warga</strong><p>Tujuannya {TUJUAN / 1000} km. Sampai sana gerbangnya dibuka, dan kamu dapat rapor.</p></div></li>
  </ul>
  <p class="awal__kecil awal__papan">Keyboard: panah buat belok, <kbd>S</kbd> buat tot tot, <kbd>K</kbd> buat tin tin, <kbd>W</kbd> buat dada dan nunduk, <kbd>Esc</kbd> buat jeda, <kbd>F</kbd> buat layar penuh.</p>
{/snippet}

{#snippet isiAtur()}
  {@render kepala('Pengaturan')}
  {#if tiga}
    <div class="settings-row">
      <div><strong>Grafik</strong><span>{diturunkan ? `Tadi kerasa berat, jadi dipindah ke ${MUTU[mutu].nama}.` : KET_MUTU[mutu]}</span></div>
      <div class="segmented mutu" role="group" aria-label="Pilihan grafik">
        {#each URUTAN as m}<button type="button" aria-pressed={mutu === m} onclick={() => gantiMutu(m)}>{MUTU[m].nama}</button>{/each}
      </div>
    </div>
  {/if}
  <label class="settings-row"><span class="akses__isi"><strong>Suara</strong><span>Sirine, klakson, dan suara jalan.</span></span><input class="switch" type="checkbox" role="switch" checked={suara} onchange={gantiSuara} /></label>
  <button class="btn btn--outline-secondary btn--block" type="button" onclick={bukaAkses}><Ikon nama="accessibility" />Aksesibilitas</button>
{/snippet}

<svelte:window onkeydown={(e) => kunci(e, true)} onkeyup={(e) => kunci(e, false)} ononline={() => gagal === 'muat' && main3d()} />

<div class="gim gim--pentas" class:gim--jalan={info.layar === 'PLAYING'}>
  <div class="gim__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke daftar game"><Ikon nama="arrow-left" /></button>
    <h1>Simulator Pejabat Konoha</h1>
    <span class="plat" aria-label="Plat nomor K 1">K 1</span>
  </div>

  <div class="pentas" class:pentas--datar={!tiga} class:pentas--rapor={raporSiap}>
    {#if memuat}
      <div class="muat" out:fade={{ duration: bantu.tenang ? 0 : 500 }}>
        <img src={gambarMuat} alt="" width="1440" height="900" />
        <div class="muat__isi">
          <h2>Iring-iringannya lagi disiapin</h2>
          <div class="muat__jalan" role="progressbar" aria-label="Memuat game" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(muat.p * 100)} style="--p: {muat.p}; --t: {muat.t}s"><i><u></u></i><span class="plat" aria-hidden="true">K 1</span></div>
          <p class="muat__ket"><span role="status">{ketMuat}</span><b aria-hidden="true">{Math.round(muat.p * 100)}%</b></p>
          <p class="muat__tips"><b>Tips:</b> {TIPS[tipsKe]}</p>
        </div>
      </div>
    {/if}
    {#key putaran}
      <canvas bind:this={kanvas} width="240" height="320" aria-label="Area game Simulator Pejabat Konoha"></canvas>
    {/key}
    <p class="visually-hidden" role="status">{hud.teks}</p>

    {#if info.layar === 'PLAYING'}
      <div class="hudk">
        <button class="hudk__jeda" type="button" onclick={() => game.jeda()} aria-label="Jeda" title="Jeda (Esc)"><Ikon nama="pause" /></button>
        <div class="hudk__rute" role="progressbar" aria-label="Perjalanan ke Balai Warga" aria-valuemin="0" aria-valuemax={TUJUAN} aria-valuenow={hud.jarak}>
          <i><u style="width: {Math.min(100, (hud.jarak / TUJUAN) * 100)}%"></u></i>
          <span><b>{hud.jarak.toLocaleString('id-ID')} m</b> dari {TUJUAN / 1000} km</span>
        </div>
        {#if tiga}
          <div class="hudk__meter" class:hudk__meter--bahaya={hud.protes >= 55} role="meter" aria-label="Protes warga" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(hud.protes)}>
            <span><Ikon nama="megaphone" />Protes warga</span><i><u style="width: {hud.protes}%"></u></i>
          </div>
          <div class="hudk__meter hudk__meter--energi" class:hudk__meter--pacu={hud.pacu} role="meter" aria-label="Energi tot tot" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(hud.energi)}>
            <span><Ikon nama="zap" />Energi tot tot</span><i><u class:habis={hud.energi < 25} style="width: {hud.energi}%"></u></i>
          </div>
        {/if}
      </div>
      {#if tiga && hud.teks}<p class="pentas__teks" aria-hidden="true">{hud.teks}</p>{/if}
      {#if hud.lampuMerah}
        {@const lm = hud.lampuMerah}
        {@const namaSimpang = lm.akhir ? 'Pertigaan Balai Warga' : lm.jenis === 'perempatan' ? 'Perempatan' : lm.jenis === 'pertigaan-kanan' ? 'Pertigaan (belok kanan)' : 'Pertigaan (belok kiri)'}
        <div class="lampu-merah" role="dialog" aria-label="Pilihan di lampu merah">
          <div class="lampu-merah__kepala">
            <span class="lampu-merah__titik" class:lampu-merah__titik--kuning={lm.kuning} aria-hidden="true"></span>
            <div>
              <strong>{lm.kuning ? 'Sebentar lagi hijau' : 'Lampu merah!'}</strong>
              <span>{namaSimpang}{lm.tunggu && !lm.kuning ? ` · Tunggu ${lm.detik} dtk` : ''}</span>
            </div>
          </div>
          <div class="lampu-merah__aksi">
            {#if !lm.tunggu}
              <button class="btn btn--danger" type="button" onclick={() => game.pilihLampu('terobos')}><Ikon nama="siren" />{lm.akhir ? 'Tot tot, motong jalan!' : 'Tot tot, terobos!'}<span class="tombol-pc">(1 / S)</span></button>
              <button class="btn btn--success" type="button" onclick={() => game.pilihLampu('tunggu')}><Ikon nama="circle-check" />Tunggu lampu hijau<span class="tombol-pc">(2)</span></button>
            {:else if !lm.kuning}
              <p class="lampu-merah__tunggu">Menunggu lampu hijau ({lm.detik} detik)...</p>
              <button class="btn btn--outline-danger btn--sm" type="button" onclick={() => game.pilihLampu('terobos')}><Ikon nama="siren" />{lm.akhir ? 'Ga sabar? Tot tot, motong jalan!' : 'Ga sabar? Tot tot, terobos!'}<span class="tombol-pc">(S)</span></button>
            {/if}
          </div>
        </div>
      {/if}
      <div class="pentas__kendali" class:pentas__kendali--otomatis={hud.tiba} inert={!!hud.tiba} role="group" aria-label="Kontrol" oncontextmenu={(e) => e.preventDefault()}>
        <button class="tuas" type="button" use:tahan={'left'} aria-label="Belok kiri"><Ikon nama="arrow-left" /><span aria-hidden="true">Kiri</span></button>
        <button class="tuas" type="button" use:tahan={'right'} aria-label="Belok kanan"><Ikon nama="arrow-right" /><span aria-hidden="true">Kanan</span></button>
        <span class="pentas__sela"></span>
        <div class="pentas__tumpuk">
          <button class="tuas tuas--dada" class:tuas--incar={hud.incar} class:tuas--bersih={hud.larang && !hud.dada} type="button" style="--rawan: {(hud.rawan / 100).toFixed(2)}" use:tekan={'dada'} aria-label={hud.dada ? 'Nunduk' : `Dada ke warga, ${hud.larang ? 'tunggu sebentar' : hud.rawan >= 25 ? 'lagi rawan' : 'aman'}`}><Ikon nama={hud.dada ? 'arrow-down' : 'hand'} /><span aria-hidden="true">{hud.dada ? 'Nunduk' : 'Dada'}</span></button>
          <button class="tuas tuas--klakson" type="button" use:tekan={'klakson'} aria-label="Klakson tin tin"><Ikon nama="volume-2" /><span aria-hidden="true">Tin tin</span></button>
        </div>
        <button class="tuas tuas--sirine" class:tuas--nyala={hud.sirine} type="button" use:tahan={'sirine'} aria-label="Sirine tot tot, tahan" aria-pressed={hud.sirine}><Ikon nama="siren" /><span aria-hidden="true">Tot tot</span></button>
      </div>
    {:else if akhir && !raporSiap}
      <button class="tuas pentas__lewati" type="button" onclick={() => (raporSiap = true)}>Lihat rapor</button>
    {:else if akhir}
      <div class="card panel-bola pentas__panel">
        <h2 class="card__title">{info.layar === 'SAMPAI' ? 'Sampai di Balai Warga!' : info.penjara ? 'Pejabat Dipenjara!' : 'Dihentikan warga!'}</h2>
        <p class="rapor__nilai"><b>{info.nilai}</b><span>{predikat}</span></p>
        <dl class="rapor">
          <div><dt>Jarak</dt><dd>{info.jarak.toLocaleString('id-ID')} m</dd></div>
          <div><dt>Salip santun</dt><dd>{info.santun}</dd></div>
          <div><dt>Senggolan</dt><dd>{info.senggolan}</dd></div>
          <div><dt>Sirine</dt><dd>{info.sirine} dtk</dd></div>
          <div><dt>Dada</dt><dd>{info.sapa}</dd></div>
          <div><dt>Kena timpuk</dt><dd>{info.kena}</dd></div>
          <div><dt>Patuh lampu</dt><dd>{info.lampuTunggu ?? 0}</dd></div>
          <div><dt>Terobos lampu</dt><dd>{info.terobos ?? 0}</dd></div>
        </dl>
        <p class="card__text">{pesanBijak}</p>
        <button class="btn btn--primary btn--block" type="button" onclick={main}>Main lagi<span class="tombol-pc">(Enter)</span></button>
        <div class="rapor__aksi">
          <Bagikan kelas="btn--secondary btn--block" label="Pamerin nilai" teks={`Aku dapet nilai ${info.nilai} (${predikat}) di Simulator Pejabat Konoha. Kamu bisa jadi pejabat yang lebih bijaksana ga?`} />
          <button class="btn btn--ghost btn--block" type="button" onclick={keMenu}>Ke menu</button>
        </div>
      </div>
    {:else if !memuat}
      <div class="awal" class:awal--jeda={info.layar === 'PAUSED'}>
        <div class="card awal__panel" class:awal__panel--panduan={panel === 'panduan'}>
          {#if panel === 'panduan'}
            {@render isiPanduan()}
            <button class="btn btn--primary btn--block btn--play" type="button" disabled={!siap} onclick={() => (info.layar === 'PAUSED' ? ((panel = 'utama'), game.jeda()) : main())}><Ikon nama="play" />{info.layar === 'PAUSED' ? 'Lanjut main' : 'Siap, gas!'}</button>
          {:else if panel === 'atur'}
            {@render isiAtur()}
          {:else if info.layar === 'PAUSED'}
            <h2 class="awal__judul">Jeda dulu</h2>
            <button class="btn btn--primary btn--block btn--play" type="button" onclick={() => game.jeda()}><Ikon nama="play" />Lanjut<span class="tombol-pc">(Esc)</span></button>
            <div class="awal__menu">
              <button type="button" class="btn btn--outline-secondary" onclick={() => (panel = 'panduan')}><Ikon nama="book-open" />Cara main</button>
              <button type="button" class="btn btn--outline-secondary" onclick={() => (panel = 'atur')}><Ikon nama="settings" />Pengaturan</button>
            </div>
            <button class="btn btn--ghost btn--block" type="button" onclick={keMenu}>Udahan, ke menu</button>
          {:else if gagal === 'muat'}
            <div class="awal__gagal" role="alert">
              <h2 class="awal__judul">Jalannya gagal dimuat</h2>
              <p class="awal__teks">Kayaknya sinyalmu lagi putus-putus. Cek koneksinya, terus coba lagi.</p>
            </div>
            <button class="btn btn--primary btn--block" type="button" onclick={main3d}><Ikon nama="refresh" />Coba lagi</button>
            <button class="btn btn--ghost btn--block" type="button" onclick={main2d}>Main versi 2D dulu</button>
          {:else}
            <h2 class="awal__judul">Minggir, ada K 1!</h2>
            <p class="awal__teks">Antar pejabat ke Balai Warga, {TUJUAN / 1000} km lagi. Boleh cepat, tapi yang santun yang nilainya tinggi.</p>
            <button class="btn btn--primary btn--block btn--play" type="button" disabled={!siap} onclick={mulaiMain} aria-label="Mulai main" title="Mulai (Enter)"><Ikon nama="play" /></button>
            <div class="awal__menu">
              <button type="button" class="btn btn--outline-secondary" onclick={() => (panel = 'panduan')}><Ikon nama="book-open" />Cara main</button>
              <button type="button" class="btn btn--outline-secondary" onclick={() => (panel = 'atur')}><Ikon nama="settings" />Pengaturan</button>
            </div>
            {#if gagal === 'webgl'}
              <p class="awal__kecil"><b>Kamu dapet versi 2D.</b> Browser ini ga bisa nampilin 3D. Coba buka di Chrome atau Safari terbaru.</p>
            {:else if gagal === 'pilih'}
              <p class="awal__kecil">Ini versi 2D. <button class="btn btn--link btn--sm" type="button" onclick={main3d}>Coba yang 3D lagi</button></p>
            {:else}
              <p class="awal__kecil"><b>Baru di v1.1:</b> bisa dada dari atap mobil!</p>
            {/if}
            {#if info.rekor}<p class="awal__kecil">Nilai terbaikmu: <b>{info.rekor}</b></p>{/if}
          {/if}
        </div>
      </div>
    {/if}
  </div>
</div>

<!-- tombol yang ditekan di modal ini jangan sampai ikut mengendalikan game atau layar penuh -->
<dialog class="dialog dialog--md" bind:this={dlg} aria-labelledby="tombol-judul" onclick={(e) => e.target === dlg && dlg.close()} onkeydown={(e) => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); e.stopPropagation(); }}>
  <div class="dialog__form">
    <div class="dialog__header">
      <h2 id="tombol-judul">Nyetirnya pakai keyboard</h2>
      <button class="close-btn" type="button" onclick={() => dlg.close()} aria-label="Tutup"><Ikon nama="x" /></button>
    </div>
    <div class="dialog__scroll">
      <dl class="tombol-main">
        <div><dt><kbd><Ikon nama="arrow-left" /><span class="visually-hidden">Panah kiri</span></kbd><kbd><Ikon nama="arrow-right" /><span class="visually-hidden">Panah kanan</span></kbd></dt><dd><strong>Belok</strong><span>Tahan buat pindah lajur. Bisa juga <b>A</b> dan <b>D</b>.</span></dd></div>
        <div><dt><kbd>S</kbd></dt><dd><strong>Tot tot</strong><span>{akses.sekali ? 'Tekan sekali nyala, tekan lagi mati.' : 'Tahan, semua minggir.'} Awas, warga bisa kesal.</span></dd></div>
        <div><dt><kbd>K</kbd></dt><dd><strong>Tin tin</strong><span>Klakson sekali. Bisa juga <b>Spasi</b>.</span></dd></div>
        <div><dt><kbd>W</kbd></dt><dd><strong>Dada</strong><span>Nyapa warga dari atap. Tekan lagi buat nunduk. Jangan keseringan!</span></dd></div>
        <div><dt><kbd>Esc</kbd></dt><dd><strong>Jeda</strong><span>Tekan lagi buat lanjut.</span></dd></div>
        <div><dt><kbd>F</kbd></dt><dd><strong>Layar penuh</strong><span>Tekan lagi buat balik.</span></dd></div>
      </dl>
    </div>
    <div class="dialog__footer tombol-kaki">
      <label class="choice"><input class="check" type="checkbox" bind:checked={jangan} />Ga usah tampil lagi</label>
      <!-- svelte-ignore a11y_autofocus -->
      <button class="btn btn--primary btn--play" type="button" autofocus onclick={berangkat}><Ikon nama="play" />Gas!<span class="tombol-pc">(Enter)</span></button>
    </div>
  </div>
</dialog>
