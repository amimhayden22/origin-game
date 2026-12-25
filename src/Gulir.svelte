<script>
  import { buatTahan } from './lib/sentuh.js';
  import { onMount } from 'svelte';
  import Bagikan from './Bagikan.svelte';
  import Ikon from './Ikon.svelte';
  import { buatGulir } from './lib/gulir.js';

  let { kembali } = $props();
  let kanvas, game;
  let info = $state({ layar: 'MENU', skor: 0, rekor: 0 });
  let suara = $state(true);

  onMount(() => {
    game = buatGulir(kanvas, { layar: (x) => (info = x) });
    info = { ...info, rekor: game.state.rekor };
    return () => game.hancur();
  });

  const arahKunci = { ArrowLeft: 'left', a: 'left', 4: 'left', ArrowRight: 'right', d: 'right', 6: 'right' };
  function kunci(e, tekan) {
    if (!game || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const l = game.state.screen, arah = arahKunci[k];
    if (arah) { if (l === 'PLAYING') { e.preventDefault(); game.input[arah] = tekan; } else if (!tekan) game.input[arah] = false; return; }
    if (!tekan) return;
    if (k === 'Escape') return game.jeda();
    if (e.target.closest?.('button,a,summary,input')) return;
    if (k === ' ' || k === 'Enter') { e.preventDefault(); if (l === 'PLAYING' || l === 'PAUSED') game.jeda(); else game.mulai(); }
  }
  const tahan = buatTahan(() => game?.input);
  function gantiSuara() { suara = !suara; game.suara(suara); }
</script>

<svelte:window onkeydown={(e) => kunci(e, true)} onkeyup={(e) => kunci(e, false)} />

<div class="gim">
  <div class="gim__kepala">
    <button class="btn btn--ghost btn--icon btn--sm" type="button" onclick={kembali} aria-label="Kembali ke menu"><Ikon nama="arrow-left" /></button>
    <h1>Bola Turun</h1>
  </div>

  <div class="layar-kanvas layar-kanvas--tegak">
    <canvas bind:this={kanvas} width="240" height="320" aria-label="Area game Bola Turun" style="aspect-ratio: 240 / 320"></canvas>
  </div>

  {#if info.layar === 'PLAYING'}
    <div class="kendali kendali--dua" role="group" aria-label="Kontrol" oncontextmenu={(e) => e.preventDefault()}>
      <button class="btn btn--secondary" type="button" use:tahan={'left'} aria-label="Kiri"><Ikon nama="arrow-left" /></button>
      <button class="btn btn--secondary" type="button" use:tahan={'right'} aria-label="Kanan"><Ikon nama="arrow-right" /></button>
    </div>
    <div class="alat"><button class="btn btn--outline-secondary btn--sm" type="button" onclick={() => game.jeda()}>Jeda (Esc)</button></div>
    <p class="text-center text-muted">Keyboard: panah kiri dan kanan, atau A dan D.</p>
  {:else}
    <div class="card panel-bola">
      {#if info.layar === 'MENU'}
        <h2 class="card__title">Turun terus, jangan kena duri!</h2>
        <p class="card__text">Menginjak lantai berduri atau nyentuh atap bikin nyawa berkurang. Rekor: {info.rekor}</p>
        <button class="btn btn--primary btn--block btn--play" type="button" onclick={() => game.mulai()} aria-label="Mulai main" title="Mulai (Enter)"><Ikon nama="play" /></button>
      {:else if info.layar === 'PAUSED'}
        <h2 class="card__title">Jeda dulu</h2>
        <button class="btn btn--primary btn--block" type="button" onclick={() => game.jeda()}>Lanjut (Esc)</button>
        <button class="btn btn--ghost btn--block" type="button" onclick={() => game.menu()}>Ke menu</button>
      {:else}
        <h2 class="card__title">Yah, kalah!</h2>
        <p class="card__text">Skor: {info.skor}. Rekor: {info.rekor}</p>
        <button class="btn btn--primary btn--block" type="button" onclick={() => game.mulai()}>Main lagi (Enter)</button>
        <Bagikan kelas="btn--secondary btn--block" label="Pamerin skor" teks={`Aku bisa turun sampai skor ${info.skor} di Bola Turun. Bisa lebih dalem ga?`} />
        <button class="btn btn--ghost btn--block" type="button" onclick={() => game.menu()}>Ke menu</button>
      {/if}
    </div>
  {/if}

  <div class="alat">
    <button class="btn btn--outline-secondary btn--sm" type="button" aria-pressed={suara} onclick={gantiSuara}><Ikon nama={suara ? 'volume-2' : 'volume-x'} />Suara: {suara ? 'nyala' : 'mati'}</button>
  </div>
</div>
