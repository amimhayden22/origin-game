<script>
  import Ikon from './Ikon.svelte';
  import AksesIsi from './AksesIsi.svelte';
  import { akses, terapkan, kembalikan } from './lib/akses.svelte.js';
  $effect(() => { akses.teks; akses.kontras; akses.tenang; akses.sekali; akses.santai; terapkan(); });
  let dlg;
</script>

<dialog class="dialog dialog--md" id="akses" bind:this={dlg} aria-labelledby="akses-judul" onclick={(e) => e.target === dlg && dlg.close()}>
  <form class="dialog__form" method="dialog">
    <div class="dialog__header">
      <h2 id="akses-judul">Aksesibilitas</h2>
      <button class="close-btn" type="button" onclick={() => dlg.close()} aria-label="Tutup"><Ikon nama="x" /></button>
    </div>
    <div class="dialog__scroll">
      <AksesIsi />
    </div>
    <div class="dialog__footer">
      <button class="btn btn--outline-secondary" type="button" onclick={kembalikan}>Kembalikan awal</button>
      <button class="btn btn--primary" type="button" onclick={() => dlg.close()}>Selesai</button>
    </div>
  </form>
</dialog>
