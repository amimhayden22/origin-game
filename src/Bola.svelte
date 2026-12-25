<script>
  import { buatTahan } from './lib/sentuh.js';
  import { onMount } from 'svelte';
  import Bagikan from './Bagikan.svelte';
  import Ikon from './Ikon.svelte';
  import { buatBola } from './lib/bola.js';

  let { kembali } = $props();
  let kanvas, game;
  let info = $state({ layar: 'MENU', skor: 0, rekor: 0, level: 1 });
  let suara = $state(true);
  let level = $state([]);

  onMount(() => {
    game = buatBola(kanvas, { layar: (x) => (info = x) });
    level = game.namaLevel;
    info = { ...info, rekor: game.state.highScore };
    return () => game.hancur();
  });

  const tombol = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', ' ': 'jump' };
  function kunci(e, tekan) {
    if (!game) return;
    if (tekan && /^[0-9]$/.test(e.key)) game.angka(e.key);
    if (tekan && e.key === 'Escape') return game.jeda();
    if (tekan && (e.key === 'r' || e.key === 'R') && game.state.screen === 'PLAYING') return game.ulang();
    if (tekan && e.key === 'Enter' && game.state.screen !== 'PLAYING' && !e.target.closest?.('button,a,summary')) {
      const l = game.state.screen;
      e.preventDefault();
      if (l === 'LEVEL_CLEAR') game.lanjut(); else if (l === 'PAUSED') game.jeda(); else game.mulai(0);
      return;
    }
    const arah = tombol[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!arah || (tekan && game.state.screen !== 'PLAYING')) return;
    e.preventDefault();
    game.input[arah] = tekan;
  }
  const tahan = buatTahan(() => game?.input);
  function gantiSuara() { suara = !suara; game.suara(suara); }
</script>

<svelte:window onkeydown={(e) => kunci(e, true)} onkeyup={(e) => kunci(e, false)} />

<div class="gim">
  <div class="gim__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke menu"><Ikon nama="arrow-left" /></button>
    <h1>Bola Mantul</h1>
  </div>

  <div class="layar-bola">
    <canvas bind:this={kanvas} width="256" height="224" aria-label="Area game Bola Mantul"></canvas>
  </div>

  {#if info.layar === 'PLAYING'}
    <div class="kendali" role="group" aria-label="Kontrol" oncontextmenu={(e) => e.preventDefault()}>
      <button class="btn btn--secondary" type="button" use:tahan={'left'} aria-label="Kiri"><Ikon nama="arrow-left" /></button>
      <button class="btn btn--secondary" type="button" use:tahan={'right'} aria-label="Kanan"><Ikon nama="arrow-right" /></button>
      <button class="btn btn--primary" type="button" use:tahan={'jump'} aria-label="Lompat"><Ikon nama="arrow-up" />Lompat</button>
    </div>
    <div class="alat">
      <button class="btn btn--outline-secondary btn--sm" type="button" onclick={() => game.jeda()}>Jeda (Esc)</button>
      <button class="btn btn--outline-secondary btn--sm" type="button" onclick={() => game.ulang()}>Ulang (R)</button>
    </div>
    <p class="text-center text-muted">Keyboard: panah atau WASD, Spasi buat lompat.</p>
  {:else}
    <div class="card panel-bola">
      {#if info.layar === 'MENU'}
        <h2 class="card__title">Ambil semua cincin!</h2>
        <p class="card__text">Terus gelinding ke pintu keluar. Rekor: {info.rekor}</p>
        <button class="btn btn--primary btn--block btn--play" type="button" onclick={() => game.mulai(0)} aria-label="Mulai main" title="Mulai (Enter)"><Ikon nama="play" /></button>
        {#each level as nama, i (i)}
          <button class="btn btn--outline-secondary btn--sm btn--block" type="button" onclick={() => game.mulai(i)}>{nama}</button>
        {/each}
      {:else if info.layar === 'PAUSED'}
        <h2 class="card__title">Jeda dulu</h2>
        <button class="btn btn--primary btn--block" type="button" onclick={() => game.jeda()}>Lanjut</button>
        <button class="btn btn--secondary btn--block" type="button" onclick={() => game.ulang()}>Ulang level</button>
        <button class="btn btn--ghost btn--block" type="button" onclick={() => game.menu()}>Pilih level</button>
      {:else}
        <h2 class="card__title">{info.layar === 'GAME_OVER' ? 'Game over' : info.layar === 'VICTORY' ? 'Tamat, mantap!' : `Level ${info.level} kelar!`}</h2>
        <p class="card__text">Skor: {info.skor}. Rekor: {info.rekor}</p>
        {#if info.layar === 'LEVEL_CLEAR'}
          <button class="btn btn--primary btn--block" type="button" onclick={() => game.lanjut()}>Level berikutnya (Enter)</button>
        {:else}
          <button class="btn btn--primary btn--block" type="button" onclick={() => game.mulai(0)}>Main lagi</button>
        {/if}
        <Bagikan kelas="btn--secondary btn--block" label="Pamerin skor" teks={`Aku dapet ${info.skor} poin di Bola Mantul (level ${info.level}). Bisa ngalahin ga?`} />
      {/if}
    </div>
  {/if}

  <div class="alat">
    <button class="btn btn--outline-secondary btn--sm" type="button" aria-pressed={suara} onclick={gantiSuara}><Ikon nama={suara ? 'volume-2' : 'volume-x'} />Suara: {suara ? 'nyala' : 'mati'}</button>
  </div>

  <details class="angka">
    <summary>Tombol angka (buat yang inget kode rahasia)</summary>
    <div class="angka__grid">
      {#each [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as n (n)}
        <button class="btn btn--outline-secondary btn--sm" type="button" onclick={() => game.angka(String(n))}>{n}</button>
      {/each}
    </div>
  </details>
</div>
