<script>
  import Merek from './Merek.svelte';
  import { SEMBUNYI } from './config.js';
  import { alamat } from './lib/navigasi.js';
  let { buka } = $props();
  // klik biasa pindah tanpa memuat ulang; Ctrl/Cmd+klik tetap membuka tab baru
  function klik(e, id) { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); buka(id); }
</script>

{#snippet tautan(id, teks)}<a href={alamat(id)} onclick={(e) => klik(e, id)}>{teks}</a>{/snippet}

<footer class="site-footer">
  <div class="container">
    <div class="site-footer__grid">
      <div class="site-footer__brand">
        <Merek />
        <p>Game jadul dan game baru. Gratis, langsung main.</p>
      </div>
      <div><h4>Game baru</h4><ul><li>{@render tautan('totot', 'Simulator Pejabat Konoha')}</li>{#if !SEMBUNYI.includes('totot2')}<li>{@render tautan('totot2', 'Simulator Pejabat Konoha V2')}</li>{/if}<li>{@render tautan('menara', 'Menara Koperasi')}</li></ul></div>
      <div><h4>Game jadul</h4><ul><li>{@render tautan('ular', 'Ular Jadul')}</li><li>{@render tautan('bola', 'Bola Mantul')}</li><li>{@render tautan('gulir', 'Bola Turun')}</li><li>{@render tautan('angkasa', 'Tembak Angkasa')}</li><li>{@render tautan('puzzle', 'Puzzle Geser')}</li></ul></div>
      <div><h4>Bantuan</h4><ul><li>{@render tautan('cara', 'Cara Bermain')}</li><li>{@render tautan('privasi', 'Kebijakan Privasi')}</li><li>{@render tautan('syarat', 'Syarat Penggunaan')}</li></ul></div>
    </div>
    <div class="site-footer__bottom"><span>© 2026 Origin</span></div>
  </div>
</footer>
