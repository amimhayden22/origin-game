<script>
  import { onMount } from 'svelte';
  import Ikon from './Ikon.svelte';
  import { MULAI, baca, janganHitungSaya, tanggal } from './lib/hitung.js';
  import { RUTE } from './lib/rute.js';
  import { SEMBUNYI } from './config.js';

  let { kembali } = $props();
  const kini = tanggal(), thn = +kini.slice(0, 4), bln = +kini.slice(5, 7);
  const tgl = (s, f) => new Date(s + 'T12:00:00').toLocaleDateString('id-ID', f);
  // rentang grafik: 14 hari, 12 bulan, dan semua tahun sejak mulai
  const RENTANG = {
    hari: { tombol: 'Per hari', judul: 'Pengunjung 14 hari terakhir', nama: 'Tanggal', isi: Array.from({ length: 14 }, (_, i) => tanggal(13 - i)), label: (k) => tgl(k, { day: 'numeric', month: 'short' }) },
    bulan: { tombol: 'Per bulan', judul: 'Pengunjung 12 bulan terakhir', nama: 'Bulan', isi: Array.from({ length: 12 }, (_, i) => { const m = thn * 12 + bln - 1 - (11 - i); return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`; }), label: (k) => tgl(k + '-01', { month: 'short', year: '2-digit' }) },
    tahun: { tombol: 'Per tahun', judul: 'Pengunjung per tahun', nama: 'Tahun', isi: Array.from({ length: thn - +MULAI.slice(0, 4) + 1 }, (_, i) => String(+MULAI.slice(0, 4) + i)), label: (k) => k },
  };
  const game = ['totot', 'totot2', 'menara', 'ular', 'bola', 'gulir', 'angkasa', 'puzzle', 'kriket', 'sudoku'].filter((g) => !SEMBUNYI.includes(g));
  // sebelum mulai dihitung pasti nol, jadi ga usah ditanyakan
  const perlu = (r) => RENTANG[r].isi.filter((k) => k >= MULAI.slice(0, k.length)).map((k) => `${r}-${k}`);
  const kini3 = [`hari-${kini}`, `bulan-${kini.slice(0, 7)}`, `tahun-${thn}`], kunciGame = game.map((g) => 'game-' + g);
  const semua = [...new Set([...kini3, ...kunciGame, ...perlu('hari'), ...perlu('bulan'), ...perlu('tahun')])];

  let data = $state.raw(new Map()), sibuk = $state(false), jam = $state(''), rentang = $state('hari'), figur = $state(), hidup = true;
  const n = (k) => data.get(k) ?? 0, ada = (k) => k.every((x) => typeof data.get(x) === 'number'), rapi = (v) => v.toLocaleString('id-ID');
  const gagal = $derived([...data.values()].filter((v) => v === null).length);
  const peringkat = $derived(game.map((g) => ({ nama: RUTE[g].judul, v: n('game-' + g) })).sort((a, b) => b.v - a.v));
  const maks = $derived(Math.max(1, peringkat[0].v));

  async function muat() {
    if (sibuk) return; sibuk = true;
    await baca(semua, (h) => (data = h), () => !hidup);
    sibuk = false; jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
  onMount(() => { janganHitungSaya(); muat(); return () => (hidup = false); });
  $effect(() => {
    const r = RENTANG[rentang]; if (!figur || !ada(perlu(rentang))) return;
    window.OriginUI.chart(figur, { type: 'bar', title: r.judul, labelName: r.nama, labels: r.isi.map(r.label), series: [{ name: 'Pengunjung', values: r.isi.map((k) => n(`${rentang}-${k}`)) }] });
  });
  function unduh() {
    const kumpul = (r) => Object.fromEntries(perlu(r).map((k) => [k.slice(r.length + 1), data.get(k) ?? null]));
    const isi = { situs: 'game.theoriginproject.id', diambil: new Date().toISOString(), pengunjung: { perHari: kumpul('hari'), perBulan: kumpul('bulan'), perTahun: kumpul('tahun') }, game: Object.fromEntries(game.map((g) => [RUTE[g].judul, data.get('game-' + g) ?? null])) };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(isi, null, 2)], { type: 'application/json' })); a.download = `analitik-${kini}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
</script>

<section class="analitik" aria-busy={sibuk}>
  <div class="page-head">
    <div class="gim__kepala">
      <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke daftar game"><Ikon nama="arrow-left" /></button>
      <h1>Analitik</h1>
    </div>
    <div class="cluster">
      <span class="analitik__kabar" role="status">{sibuk ? 'Lagi ambil angka…' : jam && `Diperbarui ${jam}`}</span>
      <button class="btn btn--outline-secondary btn--sm" type="button" disabled={sibuk} onclick={muat}><Ikon nama="refresh" />Perbarui</button>
      <button class="btn btn--outline-secondary btn--sm" type="button" disabled={sibuk || !data.size} onclick={unduh}><Ikon nama="download" />JSON</button>
    </div>
  </div>

  {#if gagal && !sibuk}
    <div class="alert alert--warning" role="alert"><Ikon nama="triangle-alert" /><div>{gagal} angka belum kebaca. Tunggu 10 detik, terus tekan Perbarui.</div></div>
  {/if}

  <div class="analitik__angka">
    {#each ['Hari ini', 'Bulan ini', 'Tahun ini'] as label, i (label)}
      <div class="panel stat"><span class="stat__label">{label}</span><span class="stat__value">{ada([kini3[i]]) ? rapi(n(kini3[i])) : '–'}</span><span class="stat__meta">pengunjung</span></div>
    {/each}
  </div>

  <section class="panel" aria-label="Grafik pengunjung">
    <div class="panel__head">
      <h2>{RENTANG[rentang].judul}</h2>
      <div class="segmented" role="group" aria-label="Rentang grafik">
        {#each Object.entries(RENTANG) as [id, r] (id)}<button type="button" aria-pressed={rentang === id} onclick={() => (rentang = id)}>{r.tombol}</button>{/each}
      </div>
    </div>
    <figure class="chart analitik__grafik" bind:this={figur}></figure>
  </section>

  <section class="panel" aria-label="Game paling banyak dipilih">
    <div class="panel__head"><h2>Game paling banyak dipilih</h2></div>
    {#if !ada(kunciGame)}<p class="analitik__kabar">{sibuk ? 'Lagi diambil…' : 'Belum kebaca.'}</p>
    {:else}
      <ol class="analitik__game">
        {#each peringkat as g (g.nama)}<li><span>{g.nama}</span><b>{rapi(g.v)}</b><i aria-hidden="true"><u style="width: {(g.v / maks) * 100}%"></u></i></li>{/each}
      </ol>
    {/if}
  </section>
  <p class="analitik__kabar">Satu browser dihitung satu pengunjung per hari, bulan, dan tahun, ikut waktu WIB. Angka game = berapa kali halamannya dibuka. Browser ini ga ikut dihitung.</p>
</section>
