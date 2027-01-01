<script>
  import { onMount } from 'svelte';
  import Ikon from './Ikon.svelte';
  import AksesIsi from './AksesIsi.svelte';
  import { akses, bekukan, terapkan, kembalikan } from './lib/akses.svelte.js';
  $effect(() => { akses.teks; akses.kontras; akses.tenang; akses.sekali; akses.santai; terapkan(); });
  let dlg;
  const tema = (t) => window.OriginUI?.setTheme(t);
  onMount(() => tema(document.documentElement.dataset.theme || 'system')); // origin.js jalan sebelum tombol temanya ada, jadi ditandai ulang di sini
  function awal() { kembalikan(); tema('system'); }
</script>

<!-- tombol keyboard di dalam dialog jangan sampai ikut menggerakkan game di belakangnya -->
<dialog class="dialog dialog--md" id="akses" bind:this={dlg} aria-labelledby="akses-judul" onclick={(e) => e.target === dlg && dlg.close()} onclose={() => bekukan(false)} onkeydown={(e) => e.stopPropagation()}>
  <form class="dialog__form" method="dialog">
    <div class="dialog__header">
      <h2 id="akses-judul">Tampilan &amp; aksesibilitas</h2>
      <button class="close-btn" type="button" onclick={() => dlg.close()} aria-label="Tutup"><Ikon nama="x" /></button>
    </div>
    <div class="dialog__scroll">
      <div class="settings-row">
        <div><strong>Tema</strong><span>Sistem ikut setelan perangkat.</span></div>
        <div class="segmented" role="group" aria-label="Tema">
          <button type="button" data-theme-choice="light" aria-pressed="false"><Ikon nama="sun" />Terang</button>
          <button type="button" data-theme-choice="system" aria-pressed="true"><Ikon nama="monitor" />Sistem</button>
          <button type="button" data-theme-choice="dark" aria-pressed="false"><Ikon nama="moon" />Gelap</button>
        </div>
      </div>
      <AksesIsi />
    </div>
    <div class="dialog__footer">
      <button class="btn btn--outline-secondary" type="button" onclick={awal}>Kembalikan awal</button>
      <button class="btn btn--primary" type="button" onclick={() => dlg.close()}>Selesai</button>
    </div>
  </form>
</dialog>
