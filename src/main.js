import '@fontsource/league-spartan/600.css';
import '@fontsource/league-spartan/700.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import './origin/origin.css';
import './app.css';
import './origin/origin.js';
import sprite from './origin/origin-sprite.svg?raw';
import { mount } from 'svelte';
import App from './App.svelte';

const wadah = document.createElement('div');
wadah.hidden = false;
wadah.setAttribute('aria-hidden', 'true');
wadah.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
// ikon akses universal belum ada di sprite Origin, jadi ditambahkan di sini
wadah.innerHTML = sprite + '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="i-accessibility" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="6.9" r="1.1" fill="currentColor"/><path d="M7 10.2c3.2.9 6.8.9 10 0"/><path d="M12 11v3.2"/><path d="m9.3 18 2.7-3.8 2.7 3.8"/></symbol></svg>';
document.body.prepend(wadah);

mount(App, { target: document.getElementById('app') });
