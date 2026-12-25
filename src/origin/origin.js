/* Origin Design System — perilaku komponen. Vanilla JS tanpa dependensi, satu listener per jenis event.
   Aman dipakai di HTML biasa, Laravel Blade, maupun Svelte. Pasang sekali: <script src="/origin.js" defer></script>
   Sprite eksternal: <html data-origin-sprite="/origin-sprite.svg"> */
(() => {
  if (window.OriginUI) return;
  const root = document.documentElement;
  const KEY = "origin-theme";
  const NS = "http://www.w3.org/2000/svg";
  const sprite = () => root.dataset.originSprite || "";
  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="${sprite()}#i-${name}"/></svg>`;
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set(v) { try { v === "system" ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch (e) {} },
  };

  /* ---------- Tema ---------- */
  function setTheme(choice) {
    if (choice === "light" || choice === "dark") root.dataset.theme = choice;
    else { delete root.dataset.theme; choice = "system"; }
    store.set(choice);
    document.querySelectorAll("[data-theme-choice]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeChoice === choice)));
  }

  /* ---------- Tab ---------- */
  function selectTab(tab, focus) {
    const list = tab.closest('[role="tablist"]');
    if (!list) return;
    list.querySelectorAll('[role="tab"]').forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
    tab.dispatchEvent(new CustomEvent("origin:tab", { bubbles: true }));
  }

  /* ---------- Drawer ---------- */
  let lastFocus = null;
  function backdropFor(drawer) {
    let b = document.querySelector(`.drawer-backdrop[data-for="${drawer.id}"]`);
    if (!b) {
      b = document.createElement("button");
      b.type = "button";
      b.className = "drawer-backdrop";
      b.dataset.for = drawer.id;
      b.tabIndex = -1;
      b.setAttribute("aria-label", "Tutup panel");
      drawer.before(b);
    }
    return b;
  }
  function openDrawer(drawer) {
    lastFocus = document.activeElement;
    drawer.dataset.open = "true";
    backdropFor(drawer).dataset.open = "true";
    drawer.setAttribute("aria-hidden", "false");
    const first = drawer.querySelector("button, a, input, select, textarea");
    setTimeout(() => (first || drawer).focus(), 50);
  }
  function closeDrawer(drawer) {
    drawer.dataset.open = "false";
    backdropFor(drawer).dataset.open = "false";
    drawer.setAttribute("aria-hidden", "true");
    drawer.style.translate = "";
    if (lastFocus) lastFocus.focus();
  }
  /* .drawer--bawah di ponsel: lembar dari bawah yang bisa ditarik turun untuk menutup (gaya Vaul).
     Tarikan dimulai dari pegangan atau kepala drawer; lebih dari 25% tinggi atau tarikan cepat → tertutup. */
  const sheetMq = window.matchMedia("(max-width: 40rem)");
  document.addEventListener("pointerdown", (e) => {
    const d = e.target.closest('.drawer--bawah[data-open="true"]');
    if (!d || !sheetMq.matches || e.button) return;
    const r = d.getBoundingClientRect();
    if (!(e.clientY - r.top < 28 || e.target.closest(".drawer__head")) || e.target.closest("button, a, input, select, textarea")) return;
    const y0 = e.clientY, t0 = performance.now(), b = backdropFor(d);
    let dy = 0;
    d.setPointerCapture(e.pointerId);
    d.dataset.dragging = "true";
    const move = (ev) => {
      dy = ev.clientY - y0;
      const k = dy < 0 ? dy / 6 : dy;            // ke atas terasa berat, ke bawah mengikuti jari
      d.style.translate = `0 ${k}px`;
      b.style.opacity = String(Math.max(0, 1 - Math.max(0, dy) / r.height));
    };
    const up = () => {
      d.removeEventListener("pointermove", move); d.removeEventListener("pointerup", up); d.removeEventListener("pointercancel", up);
      delete d.dataset.dragging; b.style.opacity = "";
      const v = dy / Math.max(1, performance.now() - t0);
      if (dy > r.height * 0.25 || (v > 0.5 && dy > 24)) closeDrawer(d); else d.style.translate = "";
    };
    d.addEventListener("pointermove", move); d.addEventListener("pointerup", up); d.addEventListener("pointercancel", up);
  });

  /* ---------- Menu dropdown (<details class="menu">) ----------
     Panel dipasang position: fixed agar tidak terpotong tabel atau wadah yang bisa digulir. */
  function place(trigger, panel, alignStart) {
    panel.style.position = "fixed";
    panel.style.right = "auto";
    panel.style.top = "0px";
    panel.style.left = "0px";
    const r = trigger.getBoundingClientRect();
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    let top = r.bottom + 6;
    if (top + h > innerHeight - 8 && r.top - h - 6 > 8) top = r.top - h - 6;
    let left = alignStart ? r.left : r.right - w;
    left = Math.max(8, Math.min(left, innerWidth - w - 8));
    const off = panel.getBoundingClientRect();
    panel.style.left = `${left - off.left}px`;
    panel.style.top = `${top - off.top}px`;
  }
  function placeMenu(d) {
    const panel = d.querySelector(".menu__panel");
    const trigger = d.querySelector("summary");
    if (panel && trigger) place(trigger, panel, d.classList.contains("menu--start"));
  }
  function closeMenus(except) {
    document.querySelectorAll("details.menu[open]").forEach((d) => { if (d !== except) d.open = false; });
  }
  document.addEventListener("toggle", (e) => {
    const d = e.target;
    if (!(d instanceof HTMLDetailsElement) || !d.classList.contains("menu")) return;
    if (d.open) { closeMenus(d); placeMenu(d); }
    else { const p = d.querySelector(".menu__panel"); if (p) p.removeAttribute("style"); }
  }, true);
  window.addEventListener("scroll", (e) => {
    if (e.target instanceof Element && e.target.closest(".menu__panel")) return;
    closeMenus();
  }, { passive: true, capture: true });
  window.addEventListener("resize", () => closeMenus());

  /* ---------- Panel navigasi (navbar dan sidebar) ----------
     Di ponsel panel tampil position: fixed; saat itu latar gelap dipasang dan halaman dikunci. */
  function setPanel(id, open) {
    const target = document.getElementById(id);
    if (target) target.dataset.open = String(open);
    document.querySelectorAll(`[data-menu-toggle][aria-controls="${id}"]`).forEach((b) => b.setAttribute("aria-expanded", String(open)));
    if (!target) return;
    const floating = getComputedStyle(target).position === "fixed";
    let bd = document.querySelector(`.offcanvas-backdrop[data-for="${id}"]`);
    if (floating && !bd) {
      bd = document.createElement("button");
      bd.type = "button";
      bd.className = "offcanvas-backdrop";
      bd.dataset.for = id;
      bd.tabIndex = -1;
      bd.setAttribute("aria-label", "Tutup menu");
      target.after(bd);
    }
    if (bd) bd.dataset.open = String(open && floating);
    document.documentElement.style.overflow = open && floating ? "hidden" : "";
    if (open && floating) setTimeout(() => target.querySelector("a, button, input")?.focus(), 60);
  }

  /* ---------- Sidebar ringkas (desktop) ---------- */
  const SIDEBAR_KEY = "origin-sidebar";
  function setCollapsed(app, collapsed, remember = true) {
    app.dataset.collapsed = String(collapsed);
    app.querySelectorAll("[data-sidebar-toggle]").forEach((b) => {
      b.setAttribute("aria-expanded", String(!collapsed));
      b.setAttribute("aria-label", collapsed ? "Lebarkan menu" : "Ciutkan menu");
    });
    if (remember) { try { localStorage.setItem(SIDEBAR_KEY, collapsed ? "collapsed" : "expanded"); } catch (e) {} }
  }

  /* ---------- Toast ---------- */
  const toastIcon = { info: "info", success: "circle-check", warning: "triangle-alert", danger: "circle-alert" };
  /* Toast gaya Sonner: maksimal 3 terlihat (yang lebih lama merapat dan mengecil, sisanya antre),
     timer berhenti selama toast di-hover, difokus, atau disentuh, dan toast bisa digeser ke samping untuk menutup. */
  const TOAST_MAX = 3;
  function stackToasts(r) {
    if (!r) return;
    const list = [...r.querySelectorAll(".toast:not([data-leaving])")];
    const newestFirst = r.dataset.position?.startsWith("top") ? list : list.reverse();
    newestFirst.forEach((el, i) => { el.dataset.layer = i >= TOAST_MAX ? "antre" : String(i); i >= TOAST_MAX ? holdToast(el) : runToast(el); });
  }
  function runToast(el) {
    const t = el._t;
    if (!t || !t.left || t.id || el.dataset.layer === "antre" || el.closest(".toast-region")?._hold) return;
    t.at = Date.now(); t.id = setTimeout(() => dismissToast(el), t.left);
  }
  function holdToast(el) {
    const t = el._t;
    if (!t || !t.id) return;
    clearTimeout(t.id); t.id = 0; t.left = Math.max(800, t.left - (Date.now() - t.at));
  }
  function dismissToast(el) {
    if (!el || el.dataset.leaving) return;
    if (el._t?.id) clearTimeout(el._t.id);
    const r = el.closest(".toast-region");
    el.dataset.leaving = "true";
    const gone = () => { el.remove(); stackToasts(r); };
    el.addEventListener("animationend", gone, { once: true });
    setTimeout(gone, 400);
  }
  function region(position = "bottom-right") {
    let r = document.querySelector(`.toast-region[data-position="${position}"]`);
    if (!r) {
      r = document.createElement("div");
      r.className = "toast-region";
      r.dataset.position = position;
      r.setAttribute("role", "status");
      r.setAttribute("aria-live", "polite");
      const hold = (on) => { r._hold = on; r.querySelectorAll(".toast").forEach((el) => (on ? holdToast(el) : runToast(el))); };
      r.addEventListener("pointerenter", () => hold(true));
      r.addEventListener("pointerleave", () => { if (!r.contains(document.activeElement)) hold(false); });
      r.addEventListener("focusin", () => hold(true));
      r.addEventListener("focusout", (e) => { if (!r.contains(e.relatedTarget) && !r.matches(":hover")) hold(false); });
      document.body.append(r);
    }
    return r;
  }
  /* Geser ke samping untuk menutup (sentuh atau mouse); jarak kecil kembali ke tempatnya */
  function swipeToast(el) {
    el.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button, a, input")) return;
      const x0 = e.clientX, r = el.closest(".toast-region");
      let dx = 0, t0 = performance.now();
      if (r) { r._hold = true; r.querySelectorAll(".toast").forEach(holdToast); }
      el.setPointerCapture(e.pointerId);
      el.dataset.dragging = "true";
      const move = (ev) => { dx = ev.clientX - x0; el.style.translate = `${dx}px 0`; el.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 240)); };
      const up = () => {
        el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
        delete el.dataset.dragging;
        const fast = Math.abs(dx) / Math.max(1, performance.now() - t0) > 0.6;
        if (Math.abs(dx) > 90 || (fast && Math.abs(dx) > 30)) {
          el.style.translate = `${Math.sign(dx) * 120}% 0`; el.style.opacity = "0";
          el.dataset.leaving = "true"; setTimeout(() => { el.remove(); stackToasts(r); }, 200);
        } else { el.style.translate = ""; el.style.opacity = ""; }
        if (r && !r.matches(":hover")) { r._hold = false; r.querySelectorAll(".toast").forEach(runToast); }
      };
      el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    });
  }
  function fillToast(el, { title = "", text = "", type = "info" }) {
    el.className = `toast toast--${type}`;
    el.setAttribute("role", type === "danger" ? "alert" : "status");
    const ic = type === "loading" ? '<span class="toast__spin" aria-hidden="true"></span>' : icon(toastIcon[type] || "info");
    el.innerHTML = `<span class="toast__icon">${ic}</span><div><div class="toast__title"></div><div class="toast__text"></div></div><button type="button" class="close-btn" data-dismiss aria-label="Tutup">${icon("x")}</button>`;
    el.querySelector(".toast__title").textContent = title;
    el.querySelector(".toast__text").textContent = text;
    if (!text) el.querySelector(".toast__text").remove();
  }
  function toast({ title = "", text = "", type = "info", position = "bottom-right", timeout = 4500 } = {}) {
    const el = document.createElement("div");
    fillToast(el, { title, text, type });
    const r = region(position);
    position.startsWith("top") ? r.prepend(el) : r.append(el);
    el._t = { left: type === "loading" ? 0 : timeout, id: 0, at: 0 };
    swipeToast(el);
    stackToasts(r);
    return el;
  }
  /* Ubah toast yang sudah tampil (judul, teks, jenis, timeout); timer dimulai ulang */
  toast.update = (el, { title, text = "", type = "info", timeout = 4500 } = {}) => {
    if (!el || el.dataset.leaving) return el;
    if (el._t?.id) clearTimeout(el._t.id);
    const layer = el.dataset.layer;
    fillToast(el, { title: title ?? el.querySelector(".toast__title")?.textContent ?? "", text, type });
    if (layer) el.dataset.layer = layer;
    el._t = { left: type === "loading" ? 0 : timeout, id: 0, at: 0 };
    runToast(el);
    return el;
  };
  /* Toast proses: "Menyimpan…" lalu berubah jadi sukses atau gagal mengikuti janji (Promise).
     OriginUI.toast.promise(fetch(...), { loading: "Menyimpan…", success: "Tersimpan", error: "Gagal menyimpan" })
     success/error boleh teks, { title, text }, atau fungsi (hasil) => teks/objek. Mengembalikan janji yang sama. */
  toast.promise = (janji, msg = {}) => {
    const el = toast({ title: msg.loading || "Memproses…", text: msg.loadingText || "", type: "loading", position: msg.position || "bottom-right" });
    const done = (ok, v) => {
      let m = ok ? msg.success : msg.error;
      if (typeof m === "function") m = m(v);
      const o = typeof m === "object" && m ? m : { title: m || (ok ? "Selesai" : "Gagal, coba lagi") };
      toast.update(el, { title: o.title, text: o.text || "", type: ok ? "success" : "danger", timeout: msg.timeout ?? 4500 });
    };
    Promise.resolve(janji).then((v) => done(true, v), (e) => done(false, e));
    return janji;
  };

  /* ---------- Angka bergulir (gaya NumberFlow) ----------
     <span data-angka="1250000" data-format="rp">Rp1.250.000</span>; format: angka (bawaan), rp, persen; data-desimal="1".
     Bergulir dari 0 saat pertama terlihat, lalu bergulir per digit tiap nilainya berubah lewat
     OriginUI.angka(el, nilaiBaru) atau dengan mengganti atribut data-angka. */
  const fmtAngka = (v, el) => {
    const d = +(el.dataset.desimal || 0);
    const n = new Intl.NumberFormat("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
    return el.dataset.format === "rp" ? `Rp${n}` : el.dataset.format === "persen" ? `${n}%` : n;
  };
  function angka(el, nilai, awal = false) {
    if (!el) return;
    const v = Number(nilai ?? el.dataset.angka) || 0;
    el._v = v;
    if (String(el.dataset.angka) !== String(v)) el.dataset.angka = String(v);
    const txt = fmtAngka(v, el), chars = [...txt];
    let sr = el.querySelector(":scope > .angka__sr"), box = el.querySelector(":scope > .angka__isi");
    const same = box && box.dataset.pola === chars.map((c) => (/\d/.test(c) ? "0" : c)).join("");
    if (!same) {
      el.classList.add("angka");
      el.innerHTML = `<span class="angka__sr"></span><span class="angka__isi" aria-hidden="true"></span>`;
      sr = el.firstChild; box = el.lastChild;
      box.dataset.pola = chars.map((c) => (/\d/.test(c) ? "0" : c)).join("");
      let di = 0;
      box.innerHTML = chars.map((c) => (/\d/.test(c)
        ? `<span class="angka__d" style="--i:${di++}"><span class="angka__k" style="--n:0">${"0123456789".split("").map((k) => `<span>${k}</span>`).join("")}</span></span>`
        : `<span class="angka__s">${c}</span>`)).join("");
      awal = true;
    }
    sr.textContent = txt;
    const cols = [...box.querySelectorAll(".angka__k")], digits = chars.filter((c) => /\d/.test(c));
    const apply = () => cols.forEach((k, i) => k.style.setProperty("--n", digits[i]));
    if (awal) requestAnimationFrame(() => requestAnimationFrame(apply)); else apply();
  }
  const angkaWatch = new MutationObserver((ms) => ms.forEach((m) => { const el = m.target; if (el._v !== undefined && String(el._v) !== el.dataset.angka) angka(el); }));
  const angkaSeen = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return;
    angkaSeen.unobserve(en.target); angka(en.target, undefined, true);
  }), { threshold: 0.4 }) : null;
  function initAngka(scope = document) {
    scope.querySelectorAll("[data-angka]").forEach((el) => {
      if (el._angka) return; el._angka = true;
      angkaWatch.observe(el, { attributes: true, attributeFilter: ["data-angka"] });
      if (angkaSeen) angkaSeen.observe(el); else angka(el);
    });
  }

  /* ---------- Salin ---------- */
  function copyText(text, btn) {
    const done = (ok) => {
      if (!btn || btn.dataset.copyBusy) return;
      btn.dataset.copyBusy = "1";
      const old = btn.innerHTML;
      btn.innerHTML = `${icon(ok ? "check" : "x")}${ok ? "Tersalin" : "Gagal, salin manual"}`;
      setTimeout(() => { btn.innerHTML = old; delete btn.dataset.copyBusy; }, 1600);
    };
    /* Cadangan untuk browser atau iframe yang menolak Clipboard API */
    const legacy = () => {
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.append(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove(); done(ok); return ok;
    };
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => { done(true); return true; }, () => legacy());
    return Promise.resolve(legacy());
  }

  /* ---------- Grafik (SVG, tanpa library) ---------- */
  const nf = new Intl.NumberFormat("id-ID");
  const fmt = (v) => nf.format(v);
  const compact = (v) => (Math.abs(v) >= 1e6 ? `${nf.format(+(v / 1e6).toFixed(1))} jt` : Math.abs(v) >= 1e4 ? `${nf.format(+(v / 1e3).toFixed(1))} rb` : nf.format(v));
  const svgEl = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  };
  function niceScale(max, ticks = 4) {
    if (!(max > 0)) return { max: ticks, step: 1 };
    const raw = max / ticks;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const n = raw / mag;
    const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
    return { max: step * Math.ceil(max / step - 1e-9), step };
  }
  const roundTop = (x, y, w, h, r) => {
    r = Math.min(r, h, w / 2);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  };
  const arc = (cx, cy, r0, r1, a0, a1) => {
    const p = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
    return `M${x0},${y0}A${r1},${r1} 0 ${large} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
  };

  function chart(rootEl, cfg) {
    if (!rootEl) return;
    cfg = cfg || JSON.parse(rootEl.dataset.chart || "{}");
    if (rootEl._origin) rootEl._origin.disconnect();
    rootEl.classList.add("chart");
    const type = cfg.type || "line";
    const series = (cfg.series || []).slice(0, 4);
    if ((cfg.series || []).length > 4) console.warn("OriginUI.chart: maksimal 4 seri. Gabungkan sisanya menjadi 'Lainnya' atau pecah jadi beberapa grafik.");
    const labels = cfg.labels || [];
    const unit = cfg.unit || "";
    const title = cfg.title || rootEl.querySelector(".chart__title")?.textContent || "Grafik";

    let head = rootEl.querySelector(".chart__head");
    if (!head) { head = document.createElement("div"); head.className = "chart__head"; rootEl.prepend(head); }
    head.querySelector(".chart__legend")?.remove();
    rootEl.querySelectorAll(".chart__plot, .chart__data").forEach((n) => n.remove());

    const total = type === "donut" ? series[0].values.reduce((a, b) => a + b, 0) : 0;
    if (type === "donut" || series.length > 1) {
      const legend = document.createElement("ul");
      legend.className = "chart__legend";
      const items = type === "donut" ? labels.map((l, i) => ({ name: l, i, v: series[0].values[i] })) : series.map((s, i) => ({ name: s.name, i }));
      items.forEach(({ name, i, v }) => {
        const li = document.createElement("li");
        const key = document.createElement("span");
        key.className = `chart__key${type === "line" ? "" : " chart__key--box"}`;
        key.style.setProperty("--key", `var(--chart-${i + 1})`);
        li.append(key, document.createTextNode(name));
        if (v !== undefined) { const s = document.createElement("strong"); s.textContent = `${fmt(v)} (${Math.round((v / total) * 100)}%)`; li.append(" ", s); }
        legend.append(li);
      });
      head.append(legend);
    }

    const plot = document.createElement("div");
    plot.className = "chart__plot";
    const tip = document.createElement("div");
    tip.className = "chart__tip";
    tip.setAttribute("aria-hidden", "true");
    plot.append(tip);
    rootEl.append(plot);

    const data = document.createElement("details");
    data.className = "chart__data";
    data.innerHTML = `<summary>${icon("chevron-down")}Lihat data</summary><div class="table-wrap"><table class="table"><thead><tr></tr></thead><tbody></tbody></table></div>`;
    const hr = data.querySelector("thead tr");
    const th0 = document.createElement("th"); th0.scope = "col"; th0.textContent = cfg.labelName || "Label"; hr.append(th0);
    series.forEach((s) => { const th = document.createElement("th"); th.scope = "col"; th.className = "num"; th.textContent = s.name || "Nilai"; hr.append(th); });
    const tb = data.querySelector("tbody");
    labels.forEach((l, i) => {
      const tr = document.createElement("tr");
      const td = document.createElement("td"); td.textContent = l; tr.append(td);
      series.forEach((s) => { const c = document.createElement("td"); c.className = "num"; c.textContent = fmt(s.values[i]) + unit; tr.append(c); });
      tb.append(tr);
    });
    rootEl.append(data);

    function showTip(x, y, heading, rows) {
      tip.replaceChildren();
      if (heading) { const t = document.createElement("div"); t.className = "chart__tip-title"; t.textContent = heading; tip.append(t); }
      rows.forEach(({ i, name, value }) => {
        const r = document.createElement("div"); r.className = "chart__tip-row";
        const k = document.createElement("span"); k.className = `chart__key${type === "line" ? "" : " chart__key--box"}`; k.style.setProperty("--key", `var(--chart-${i + 1})`);
        const v = document.createElement("strong"); v.textContent = value;
        const n = document.createElement("span"); n.textContent = name;
        r.append(k, v, n); tip.append(r);
      });
      tip.dataset.show = "";
      const pw = plot.clientWidth, tw = tip.offsetWidth, th = tip.offsetHeight;
      let left = x + 14; if (left + tw > pw) left = x - tw - 14; left = Math.max(0, left);
      let top = y - th / 2; top = Math.max(0, Math.min(top, plot.clientHeight - th));
      tip.style.left = `${left}px`; tip.style.top = `${top}px`;
    }
    const hideTip = () => { delete tip.dataset.show; };

    function draw() {
      plot.querySelector("svg")?.remove();
      const W = Math.max(240, plot.clientWidth);
      const H = cfg.height || (type === "donut" ? 220 : 240);
      plot.style.setProperty("--chart-h", `${H}px`);
      const svg = svgEl("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", tabindex: "0", "aria-label": `${title}. Tekan panah kiri dan kanan untuk membaca nilai.` });
      plot.prepend(svg);

      if (type === "donut") {
        const size = Math.min(H, W);
        const cx = W / 2, cy = H / 2, r1 = size / 2 - 4, r0 = r1 * 0.68;
        let a = 0;
        const segs = series[0].values.map((v, i) => {
          const a1 = a + (v / total) * Math.PI * 2;
          const p = svgEl("path", { d: arc(cx, cy, r0, r1, a, Math.max(a, a1 - 0.0001)), class: `c-seg s${i + 1}` }, svg);
          const mid = (a + a1) / 2; a = a1;
          return { p, i, v, mid };
        });
        svgEl("text", { x: cx, y: cy + 4, "text-anchor": "middle", class: "c-center-value" }, svg).textContent = fmt(total);
        svgEl("text", { x: cx, y: cy + 24, "text-anchor": "middle", class: "c-center-label" }, svg).textContent = cfg.centerLabel || "Total";
        const focusSeg = (k) => {
          segs.forEach((s) => s.p.classList.toggle("is-dim", s.i !== k));
          const s = segs[k];
          const x = cx + (r1 + 6) * Math.sin(s.mid), y = cy - (r1 + 6) * Math.cos(s.mid);
          showTip(Math.min(x, W - 10), y, labels[k], [{ i: k, name: `${Math.round((s.v / total) * 100)}% dari total`, value: fmt(s.v) + unit }]);
        };
        const clear = () => { segs.forEach((s) => s.p.classList.remove("is-dim")); hideTip(); };
        segs.forEach((s) => { s.p.addEventListener("pointerenter", () => focusSeg(s.i)); s.p.addEventListener("pointerleave", clear); });
        let k = -1;
        svg.addEventListener("keydown", (e) => {
          if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
          e.preventDefault(); k = (k + (e.key === "ArrowRight" ? 1 : -1) + segs.length) % segs.length; focusSeg(k);
        });
        svg.addEventListener("blur", clear);
        return;
      }

      const n = labels.length;
      const maxV = Math.max(...series.flatMap((s) => s.values), 0);
      const sc = niceScale(cfg.max || maxV, 4);
      const ticks = []; for (let v = 0; v <= sc.max + 1e-9; v += sc.step) ticks.push(v);
      const padL = Math.max(...ticks.map((t) => compact(t).length)) * 6.6 + 12;
      const padR = 12, padT = 10, padB = 28;
      const iw = W - padL - padR, ih = H - padT - padB;
      const y = (v) => padT + ih - (v / sc.max) * ih;
      const band = iw / n;
      const x = type === "bar" ? (i) => padL + band * i + band / 2 : (i) => padL + (n === 1 ? iw / 2 : (iw * i) / (n - 1));

      ticks.forEach((t) => {
        svgEl("line", { x1: padL, x2: W - padR, y1: y(t), y2: y(t), class: t === 0 ? "c-base" : "c-grid" }, svg);
        svgEl("text", { x: padL - 8, y: y(t) + 4, "text-anchor": "end", class: "c-tick" }, svg).textContent = compact(t);
      });
      const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / 64))));
      labels.forEach((l, i) => {
        if (i % every !== 0) return;
        const anchor = type === "line" && i === 0 ? "start" : type === "line" && i === n - 1 ? "end" : "middle";
        svgEl("text", { x: x(i), y: H - 8, "text-anchor": anchor, class: "c-tick" }, svg).textContent = l;
      });

      let marks = [];
      if (type === "bar") {
        const k = series.length, gap = 2;
        const bw = Math.min(24, (band * 0.72 - gap * (k - 1)) / k);
        const gw = bw * k + gap * (k - 1);
        labels.forEach((_, i) => {
          const group = [];
          series.forEach((s, j) => {
            const v = s.values[i], h = Math.max(0, y(0) - y(v));
            const bx = x(i) - gw / 2 + j * (bw + gap);
            group.push(svgEl("path", { d: roundTop(bx, y(v), bw, h, 4), class: `c-bar s${j + 1}` }, svg));
          });
          marks.push(group);
        });
      } else {
        series.forEach((s, j) => {
          const pts = s.values.map((v, i) => [x(i), y(v)]);
          const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join("");
          if (cfg.area !== false && (series.length === 1 || cfg.area === true)) svgEl("path", { d: `${line}L${pts[pts.length - 1][0]},${y(0)}L${pts[0][0]},${y(0)}Z`, class: `c-area s${j + 1}` }, svg);
          svgEl("path", { d: line, class: `c-line s${j + 1}` }, svg);
          const last = pts[pts.length - 1];
          svgEl("circle", { cx: last[0], cy: last[1], r: 4, class: `c-dot s${j + 1}` }, svg);
        });
      }

      const cross = svgEl("line", { y1: padT, y2: padT + ih, class: "c-cross", visibility: "hidden" }, svg);
      const hover = series.map((_, j) => svgEl("circle", { r: 4, class: `c-dot s${j + 1}`, visibility: "hidden" }, svg));
      const hit = svgEl("rect", { x: padL, y: padT, width: iw, height: ih + padB - 6, fill: "transparent" }, svg);
      let cur = -1;
      const focusAt = (i) => {
        cur = i;
        const rows = series.map((s, j) => ({ i: j, name: s.name || "", value: fmt(s.values[i]) + unit }));
        if (type === "bar") {
          marks.forEach((g, gi) => g.forEach((m) => m.classList.toggle("is-dim", gi !== i)));
          showTip(x(i) + Math.min(24, band / 2), y(Math.max(...series.map((s) => s.values[i]))), labels[i], rows);
        } else {
          cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i)); cross.setAttribute("visibility", "visible");
          series.forEach((s, j) => { hover[j].setAttribute("cx", x(i)); hover[j].setAttribute("cy", y(s.values[i])); hover[j].setAttribute("visibility", "visible"); });
          showTip(x(i), y(Math.max(...series.map((s) => s.values[i]))), labels[i], rows);
        }
      };
      const clear = () => {
        cur = -1; hideTip(); cross.setAttribute("visibility", "hidden");
        hover.forEach((h) => h.setAttribute("visibility", "hidden"));
        marks.forEach((g) => g.forEach((m) => m.classList.remove("is-dim")));
      };
      hit.addEventListener("pointermove", (e) => {
        const r = svg.getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * W - padL;
        const i = type === "bar" ? Math.floor(px / band) : Math.round((px / iw) * (n - 1));
        const c = Math.max(0, Math.min(n - 1, i));
        if (c !== cur) focusAt(c);
      });
      hit.addEventListener("pointerleave", clear);
      svg.addEventListener("keydown", (e) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const nxt = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : cur < 0 ? (e.key === "ArrowRight" ? 0 : n - 1) : Math.max(0, Math.min(n - 1, cur + (e.key === "ArrowRight" ? 1 : -1)));
        focusAt(nxt);
      });
      svg.addEventListener("blur", clear);
    }

    let lastW = 0;
    const ro = new ResizeObserver(() => {
      const w = plot.clientWidth;
      if (Math.abs(w - lastW) < 2) return;
      lastW = w;
      requestAnimationFrame(draw);
    });
    ro.observe(plot);
    rootEl._origin = ro;
    draw();
    return { redraw: draw };
  }

  function sparkline(svg) {
    const vals = (svg.dataset.spark || "").split(",").map(Number).filter((v) => !Number.isNaN(v));
    if (vals.length < 2) return;
    const W = svg.clientWidth || 120, H = svg.clientHeight || 36, pad = 5;
    const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
    const pts = vals.map((v, i) => [pad + ((W - pad * 2) * i) / (vals.length - 1), pad + (H - pad * 2) * (1 - (v - min) / span)]);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.replaceChildren();
    svgEl("path", { d: pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(""), class: "c-line" }, svg).style.cssText = "fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round";
    const l = pts[pts.length - 1];
    svgEl("circle", { cx: l[0], cy: l[1], r: 4, class: "c-dot" }, svg).style.cssText = "stroke:var(--bg-surface);stroke-width:2";
  }

  /* ---------- Klik ---------- */
  document.addEventListener("click", (e) => {
    const inMenuItem = e.target.closest(".menu__panel a, .menu__panel button");
    if (inMenuItem) { const d = inMenuItem.closest("details.menu"); if (d) d.open = false; }
    document.querySelectorAll("details.menu[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; });
    if (e.target instanceof HTMLDialogElement && e.target.classList.contains("dialog")) { e.target.close(); return; }

    const bdrop = e.target.closest(".offcanvas-backdrop");
    if (bdrop) { setPanel(bdrop.dataset.for, false); return; }
    const sideBtn = e.target.closest("[data-sidebar-toggle]");
    if (sideBtn) { const app = sideBtn.closest(".app"); if (app) setCollapsed(app, app.dataset.collapsed !== "true"); return; }

    const t = e.target.closest("[data-theme-choice],[data-menu-toggle],[role='tab'],[data-dialog-open],[data-dialog-close],[data-drawer-open],[data-drawer-close],.drawer-backdrop,[data-toast],[data-password-toggle],[data-dismiss],[data-copy],[data-copy-target]");
    if (!t) return;

    if (t.matches("[data-theme-choice]")) setTheme(t.dataset.themeChoice);
    else if (t.matches("[data-menu-toggle]")) {
      const id = t.getAttribute("aria-controls");
      const target = document.getElementById(id);
      const open = target ? target.dataset.open !== "true" : t.getAttribute("aria-expanded") !== "true";
      setPanel(id, open);
    } else if (t.matches("[role='tab']")) selectTab(t);
    else if (t.matches("[data-dialog-open]")) document.getElementById(t.dataset.dialogOpen)?.showModal();
    else if (t.matches("[data-dialog-close]")) t.closest("dialog")?.close(t.value || "");
    else if (t.matches("[data-drawer-open]")) { const d = document.getElementById(t.dataset.drawerOpen); if (d) openDrawer(d); }
    else if (t.matches("[data-drawer-close]")) { const d = t.closest(".drawer"); if (d) closeDrawer(d); }
    else if (t.matches(".drawer-backdrop")) { const d = document.getElementById(t.dataset.for); if (d) closeDrawer(d); }
    else if (t.matches("[data-toast]")) toast({ type: t.dataset.toast || "info", title: t.dataset.toastTitle || "", text: t.dataset.toastText || "", position: t.dataset.toastPosition || "bottom-right" });
    else if (t.matches("[data-password-toggle]")) {
      const input = t.closest(".input-group")?.querySelector("input");
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      t.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
      t.setAttribute("aria-pressed", String(show));
      t.querySelector("use")?.setAttribute("href", `${sprite()}#i-${show ? "eye-off" : "eye"}`);
    } else if (t.matches("[data-dismiss]")) {
      const box = t.closest(".toast, .alert");
      if (box?.classList.contains("toast")) dismissToast(box); else box?.remove();
    } else if (t.matches("[data-copy]")) copyText(t.dataset.copy, t);
    else if (t.matches("[data-copy-target]")) {
      const src = document.querySelector(t.dataset.copyTarget);
      if (src) copyText("value" in src && src.tagName !== "BUTTON" ? src.value : src.textContent, t);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll('.drawer[data-open="true"]').forEach(closeDrawer);
      document.querySelectorAll("details.menu[open]").forEach((d) => { d.open = false; d.querySelector("summary")?.focus(); });
      document.querySelectorAll('.offcanvas-backdrop[data-open="true"]').forEach((b) => setPanel(b.dataset.for, false));
    }
    const tab = e.target.closest?.("[role='tab']");
    if (tab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      const tabs = [...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]')];
      let i = tabs.indexOf(tab);
      i = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      e.preventDefault();
      selectTab(tabs[i], true);
    }
  });

  const init = () => {
    setTheme(store.get() || root.dataset.theme || "system");
    document.querySelectorAll('[role="tablist"]').forEach((list) => {
      const sel = list.querySelector('[role="tab"][aria-selected="true"]') || list.querySelector('[role="tab"]');
      if (sel) selectTab(sel);
    });
    document.querySelectorAll(".drawer").forEach((d) => { if (d.dataset.open !== "true") d.setAttribute("aria-hidden", "true"); });
    let side = null;
    try { side = localStorage.getItem(SIDEBAR_KEY); } catch (e) {}
    document.querySelectorAll(".app").forEach((app) => setCollapsed(app, side === "collapsed" || (side === null && app.dataset.collapsed === "true"), false));
    document.querySelectorAll("[data-chart]").forEach((c) => { try { chart(c); } catch (err) { console.error("OriginUI.chart:", err); } });
    document.querySelectorAll("svg[data-spark]").forEach(sparkline);
    initAngka();
    if (reduceMotion()) document.querySelectorAll(".loader-orbit svg, .loader-launch svg").forEach((s) => s.pauseAnimations?.());
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  window.OriginUI = { setTheme, toast, openDrawer, closeDrawer, selectTab, chart, sparkline, copy: copyText, place, setPanel, setCollapsed, icon, angka: (el, v) => (el._angka ? angka(el, v) : (initAngka(el.parentNode || document), angka(el, v))), initAngka };
})();

/* Origin Design System — gerak pegas (v5).
   window.OriginMotion: reduced, lite, sample(), spring(), flip().
   Juga memasang penanda tab yang meluncur dan [data-reveal] (muncul saat di-scroll).
   Mode ringan: bila animasi patah-patah, html[data-motion="lite"] dipasang untuk sesi ini dan
   semua pegas diganti transisi pendek. "Kurangi gerakan" di sistem mematikan gerak sama sekali. */
(() => {
  const html = document.documentElement;
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const KEY = "origin-motion";
  try { if (sessionStorage.getItem(KEY) === "lite") html.dataset.motion = "lite"; } catch { /* penyimpanan diblokir */ }

  const M = {
    get reduced() { return mq.matches; },
    get lite() { return html.dataset.motion === "lite"; },
    setLite(on) {
      if (on) html.dataset.motion = "lite"; else delete html.dataset.motion;
      try { if (on) sessionStorage.setItem(KEY, "lite"); else sessionStorage.removeItem(KEY); } catch { /* abaikan */ }
      html.dispatchEvent(new CustomEvent("origin:motion", { detail: { lite: !!on } }));
    },
    /* Penguji kelancaran: dipanggil tiap frame dari loop animasi. Lebih dari 35% frame lambat (di bawah ~30 fps) dalam 40 frame → mode ringan */
    _n: 0, _slow: 0,
    sample(dt) {
      if (this.lite || dt <= 0 || dt > 250) return;
      this._n++; if (dt > 34) this._slow++;
      if (this._n >= 40) { if (this._slow / this._n > 0.35) this.setLite(true); this._n = 0; this._slow = 0; }
    },
    /* Pegas untuk beberapa nilai sekaligus. to bisa diubah saat berjalan lewat .to(). Mengembalikan { to, stop, values } */
    spring({ from, to, stiffness = 260, damping = 24, onUpdate, onDone, rest = 0.3 }) {
      const v = { ...from }, vel = {}, target = { ...to };
      Object.keys(v).forEach((k) => { vel[k] = 0; });
      let raf = 0, last = 0, stopped = false;
      const step = (now) => {
        if (stopped) return;
        const dtMs = last ? now - last : 16; last = now; M.sample(dtMs);
        let dt = Math.min(dtMs, 48) / 1000, moving = false;
        for (let n = Math.ceil(dt / 0.008), i = 0, h = dt / n; i < n; i++) {
          for (const k in v) { vel[k] += (-stiffness * (v[k] - target[k]) - damping * vel[k]) * h; v[k] += vel[k] * h; }
        }
        for (const k in v) if (Math.abs(vel[k]) > rest * 4 || Math.abs(v[k] - target[k]) > rest / 10) moving = true;
        if (!moving && onDone) { Object.assign(v, target); onUpdate?.(v, vel); stopped = true; onDone(v); return; }
        onUpdate?.(v, vel);
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      return { values: v, to(t) { Object.assign(target, t); }, stop() { stopped = true; cancelAnimationFrame(raf); } };
    },
    /* FLIP: catat posisi, jalankan perubahan DOM, lalu elemen meluncur dari posisi lama ke posisi baru */
    flip(els, mutate) {
      const list = [...els];
      if (M.reduced || !list.length) { mutate(); return; }
      const first = new Map(list.map((e) => [e, e.getBoundingClientRect()]));
      mutate();
      list.forEach((e) => {
        const a = first.get(e); if (!e.isConnected || !a.width) return;
        e.classList.remove("is-flipping"); e.style.transform = "";
        const b = e.getBoundingClientRect(); if (!b.width) return;
        const dx = a.left - b.left, dy = a.top - b.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
        e.style.transform = `translate(${dx}px, ${dy}px)`;
        void e.offsetWidth;
        e.classList.add("is-flipping"); e.style.transform = "";
        const done = (ev) => { if (ev.target !== e || ev.propertyName !== "transform") return; e.classList.remove("is-flipping"); e.removeEventListener("transitionend", done); };
        e.addEventListener("transitionend", done);
      });
    },
  };
  window.OriginMotion = M;

  function tabs() {
    document.querySelectorAll(".tabs__list").forEach((list) => {
      if (list.closest(".tabs--vertical") || list.dataset.ind !== undefined) return;
      const place = () => {
        const t = list.querySelector('[role="tab"][aria-selected="true"]');
        if (!t) return;
        list.style.setProperty("--ind-x", `${t.offsetLeft}px`);
        list.style.setProperty("--ind-w", `${t.offsetWidth}px`);
      };
      list.dataset.ind = "init"; place();
      requestAnimationFrame(() => requestAnimationFrame(() => { list.dataset.ind = ""; }));
      new MutationObserver(place).observe(list, { subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
      if ("ResizeObserver" in window) new ResizeObserver(place).observe(list);
    });
  }

  function reveal() {
    const els = [...document.querySelectorAll("[data-reveal]")];
    if (!els.length || M.reduced || !("IntersectionObserver" in window)) return;
    document.querySelectorAll("[data-reveal-stagger]").forEach((box) => {
      [...box.querySelectorAll("[data-reveal]")].forEach((e, i) => e.style.setProperty("--reveal-i", String(Math.min(i, 8))));
    });
    html.classList.add("js-reveal");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-revealed"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    els.forEach((e) => io.observe(e));
  }

  /* Sakelar [data-motion-lite] (dipakai di dokumentasi) memaksa atau melepas mode ringan */
  document.addEventListener("change", (e) => { const t = e.target.closest?.("[data-motion-lite]"); if (t) M.setLite(t.checked); });
  const init = () => { tabs(); reveal(); document.querySelectorAll("[data-motion-lite]").forEach((t) => { t.checked = M.lite; }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  M.refresh = init;
})();

/* Origin Design System — komponen lanjutan: kalender, jam, slider, combobox, tag, tabel interaktif,
   form bertahap, pencarian cepat (Ctrl+K), dan lazy loading. Butuh origin.js dimuat lebih dulu. */
(() => {
  const UI = window.OriginUI;
  if (!UI || UI.extras) return;
  const icon = UI.icon;
  const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const DOW = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const longDate = (d) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  let openPicker = null;

  function closePicker(focusInput) {
    if (!openPicker) return;
    const { panel, input } = openPicker;
    panel.hidden = true;
    input.setAttribute("aria-expanded", "false");
    if (focusInput) input.focus();
    openPicker = null;
  }

  function hiddenFor(input) {
    let h = input.parentElement.querySelector('input[type="hidden"][data-picker-value]');
    if (!h) {
      h = document.createElement("input");
      h.type = "hidden";
      h.dataset.pickerValue = "";
      if (input.name) { h.name = input.name; input.removeAttribute("name"); }
      input.after(h);
    }
    return h;
  }

  /* ---------- Kalender ---------- */
  function datepicker(wrap) {
    if (wrap._picker) return;
    const input = wrap.querySelector("input:not([type=hidden])");
    const hidden = hiddenFor(input);
    const min = parse(wrap.dataset.min);
    let value = parse(input.value);
    let view = value ? new Date(value) : new Date();
    view.setDate(1);
    input.readOnly = true;
    input.setAttribute("aria-haspopup", "dialog");
    input.setAttribute("aria-expanded", "false");
    const sync = () => { hidden.value = value ? iso(value) : ""; input.value = value ? longDate(value) : ""; };
    sync();

    const panel = document.createElement("div");
    panel.className = "picker__panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Pilih tanggal");
    wrap.append(panel);

    function render(focusDate) {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const start = new Date(view); start.setDate(1 - ((view.getDay() + 6) % 7));
      const focus = focusDate || value || (view.getMonth() === today.getMonth() && view.getFullYear() === today.getFullYear() ? today : new Date(view));
      let html = `<div class="calendar"><div class="calendar__head"><button type="button" class="btn btn--ghost btn--icon btn--sm" data-cal="prev" aria-label="Bulan sebelumnya">${icon("chevron-left")}</button><span class="calendar__title" aria-live="polite">${MONTHS[view.getMonth()]} ${view.getFullYear()}</span><button type="button" class="btn btn--ghost btn--icon btn--sm" data-cal="next" aria-label="Bulan berikutnya">${icon("chevron-right")}</button></div><div class="calendar__grid" role="grid">`;
      html += DOW.map((d) => `<span class="calendar__dow" aria-hidden="true">${d}</span>`).join("");
      for (let i = 0; i < 42; i++) {
        const d = new Date(start); d.setDate(start.getDate() + i);
        const attrs = [];
        if (d.getMonth() !== view.getMonth()) attrs.push("data-outside");
        if (+d === +today) attrs.push("data-today");
        const sel = value && +d === +value;
        const disabled = min && d < min;
        html += `<button type="button" class="calendar__day" data-date="${iso(d)}" aria-selected="${sel}" aria-label="${longDate(d)}" tabindex="${+d === +focus ? 0 : -1}" ${attrs.join(" ")} ${disabled ? "disabled" : ""}>${d.getDate()}</button>`;
      }
      html += `</div><div class="calendar__foot"><button type="button" class="btn btn--ghost btn--sm" data-cal="today">Hari ini</button><button type="button" class="btn btn--ghost btn--sm" data-cal="clear">Hapus</button></div></div>`;
      panel.innerHTML = html;
    }
    function focusDay(d) {
      if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) { view = new Date(d); view.setDate(1); render(d); }
      else render(d);
      panel.querySelector(`[data-date="${iso(d)}"]`)?.focus({ preventScroll: true });
    }
    function open() {
      if (openPicker && openPicker.panel === panel) return;
      closePicker();
      view = new Date(value || new Date()); view.setDate(1);
      render();
      panel.hidden = false;
      input.setAttribute("aria-expanded", "true");
      UI.place(wrap, panel, true);
      openPicker = { panel, input };
      (panel.querySelector('.calendar__day[tabindex="0"]') || panel.querySelector(".calendar__day")).focus({ preventScroll: true });
    }
    function choose(d) {
      value = d; sync(); closePicker(true);
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    wrap.addEventListener("click", (e) => {
      if (panel.contains(e.target)) {
        const day = e.target.closest(".calendar__day");
        const act = e.target.closest("[data-cal]")?.dataset.cal;
        if (day && !day.disabled) choose(parse(day.dataset.date));
        else if (act === "prev" || act === "next") { view.setMonth(view.getMonth() + (act === "next" ? 1 : -1)); render(); panel.querySelector('.calendar__day[tabindex="0"]')?.focus({ preventScroll: true }); }
        else if (act === "today") { const t = new Date(); t.setHours(0, 0, 0, 0); choose(t); }
        else if (act === "clear") { value = null; sync(); closePicker(true); }
        return;
      }
      open();
    });
    input.addEventListener("keydown", (e) => { if (["Enter", " ", "ArrowDown"].includes(e.key)) { e.preventDefault(); open(); } });
    panel.addEventListener("keydown", (e) => {
      const day = e.target.closest(".calendar__day");
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePicker(true); return; }
      if (!day) return;
      const d = parse(day.dataset.date);
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (step) { e.preventDefault(); d.setDate(d.getDate() + step); focusDay(d); }
      else if (e.key === "PageUp" || e.key === "PageDown") { e.preventDefault(); d.setMonth(d.getMonth() + (e.key === "PageDown" ? 1 : -1)); focusDay(d); }
      else if (e.key === "Home") { e.preventDefault(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); focusDay(d); }
      else if (e.key === "End") { e.preventDefault(); d.setDate(d.getDate() + (6 - ((d.getDay() + 6) % 7))); focusDay(d); }
    });
    wrap._picker = { open };
  }

  /* ---------- Jam ---------- */
  function timepicker(wrap) {
    if (wrap._picker) return;
    const input = wrap.querySelector("input:not([type=hidden])");
    const hidden = hiddenFor(input);
    const step = +(wrap.dataset.step || 15);
    const [sh, sm] = (wrap.dataset.start || "06:00").split(":").map(Number);
    const [eh, em] = (wrap.dataset.end || "23:45").split(":").map(Number);
    const times = [];
    for (let m = sh * 60 + sm; m <= eh * 60 + em; m += step) times.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    let value = /^\d{2}:\d{2}$/.test(input.value) ? input.value : "";
    input.readOnly = true;
    input.setAttribute("aria-haspopup", "listbox");
    input.setAttribute("aria-expanded", "false");
    const sync = () => { hidden.value = value; input.value = value ? `${value} WIB` : ""; };
    sync();
    const panel = document.createElement("div");
    panel.className = "picker__panel";
    panel.hidden = true;
    panel.innerHTML = `<div class="timelist" role="listbox" aria-label="Pilih jam">${times.map((t) => `<button type="button" role="option" data-time="${t}" aria-selected="${t === value}" tabindex="-1">${t}</button>`).join("")}</div>`;
    wrap.append(panel);
    const items = () => [...panel.querySelectorAll("[data-time]")];
    function open() {
      if (openPicker && openPicker.panel === panel) return;
      closePicker();
      items().forEach((b) => b.setAttribute("aria-selected", String(b.dataset.time === value)));
      panel.hidden = false;
      input.setAttribute("aria-expanded", "true");
      UI.place(wrap, panel, true);
      openPicker = { panel, input };
      const cur = panel.querySelector('[aria-selected="true"]') || items()[0];
      const listEl = panel.querySelector(".timelist");
      listEl.scrollTop = cur.offsetTop - listEl.clientHeight / 2 + cur.offsetHeight / 2;
      cur.focus({ preventScroll: true });
    }
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest("[data-time]");
      if (b) { value = b.dataset.time; sync(); closePicker(true); input.dispatchEvent(new Event("change", { bubbles: true })); return; }
      if (!panel.contains(e.target)) open();
    });
    input.addEventListener("keydown", (e) => { if (["Enter", " ", "ArrowDown"].includes(e.key)) { e.preventDefault(); open(); } });
    panel.addEventListener("keydown", (e) => {
      const list = items();
      const i = list.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePicker(true); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const nx = list[Math.max(0, Math.min(list.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]; nx.focus({ preventScroll: true }); nx.parentElement.scrollTop = nx.offsetTop - nx.parentElement.clientHeight / 2; }
    });
    wrap._picker = { open };
  }

  document.addEventListener("pointerdown", (e) => {
    if (openPicker && !openPicker.panel.contains(e.target) && !openPicker.panel.parentElement.contains(e.target)) closePicker();
  });
  window.addEventListener("resize", () => closePicker());
  window.addEventListener("scroll", (e) => { if (openPicker && !openPicker.panel.contains(e.target)) closePicker(); }, { passive: true, capture: true });

  /* ---------- Slider ---------- */
  function range(input) {
    const out = input.id ? document.querySelector(`output[for~="${input.id}"]`) : null;
    const fmt = new Intl.NumberFormat("id-ID");
    const update = () => {
      const min = +input.min || 0, max = +input.max || 100;
      input.style.setProperty("--pct", `${((input.value - min) / (max - min)) * 100}%`);
      if (out) out.textContent = `${input.dataset.prefix || ""}${fmt.format(+input.value)}${input.dataset.suffix || ""}`;
    };
    input.addEventListener("input", update);
    update();
  }

  /* ---------- Combobox (Tom Select) ---------- */
  function combobox(select) {
    if (!window.TomSelect || select.tomselect) return;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const avatar = (data) => (data.initials ? `<span class="avatar avatar--sm${data.accent ? " avatar--accent" : ""}">${esc(data.initials)}</span>` : "");
    new window.TomSelect(select, {
      create: false,
      maxOptions: null,
      allowEmptyOption: false,
      hidePlaceholder: true,
      plugins: select.multiple ? { remove_button: { title: "Hapus" } } : {},
      render: {
        option: (data, e) => `<div>${avatar(data)}<span>${e(data.text)}</span>${data.hint ? `<small>${e(data.hint)}</small>` : ""}</div>`,
        item: (data, e) => `<div>${e(data.text)}</div>`,
        no_results: (data, e) => `<div class="no-results">Tidak ada yang cocok dengan "${e(data.input)}"</div>`,
      },
    });
  }

  /* ---------- Tabel interaktif ---------- */
  function table(root) {
    const rows = () => [...root.querySelectorAll("tbody tr:not(.table-empty-row)")];
    const search = root.querySelector("[data-table-search]");
    const chips = [...root.querySelectorAll("[data-table-filter]")];
    const all = root.querySelector("[data-select-all]");
    const bar = root.querySelector("[data-bulk-bar]");
    const count = root.querySelector("[data-bulk-count]");
    const empty = root.querySelector(".table-empty-row");
    let filter = chips.find((c) => c.getAttribute("aria-pressed") === "true")?.dataset.value || "";
    /* Urut kolom (th[data-sort]) dan paginasi ([data-table-size], [data-table-info], [data-table-pages]); semuanya opsional */
    const sizeSel = root.querySelector("[data-table-size]");
    const info = root.querySelector("[data-table-info]");
    const pages = root.querySelector("[data-table-pages]");
    const paged = !!(sizeSel || pages || root.dataset.pageSize);
    const body = root.querySelector("tbody");
    let page = 1;
    const size = () => Math.max(1, parseInt(sizeSel?.value || root.dataset.pageSize || "10", 10) || 10);
    function apply(keepPage) {
      const q = (search?.value || "").trim().toLowerCase();
      if (!keepPage) page = 1;
      const match = rows().filter((r) => (!q || r.textContent.toLowerCase().includes(q)) && (!filter || r.dataset.status === filter));
      const total = match.length, per = paged ? size() : total || 1, last = Math.max(1, Math.ceil(total / per));
      page = Math.min(Math.max(1, page), last);
      const from = (page - 1) * per, onPage = new Set(paged ? match.slice(from, from + per) : match);
      rows().forEach((r) => { r.hidden = !onPage.has(r); });
      if (empty) empty.hidden = total > 0;
      if (info) info.textContent = total ? `${from + 1}–${Math.min(total, from + per)} dari ${total}${info.dataset.tableInfo ? " " + info.dataset.tableInfo : ""}` : `0${info.dataset.tableInfo ? " " + info.dataset.tableInfo : ""}`;
      if (pages) renderPages(last);
      sel();
    }
    function renderPages(last) {
      const nums = [...new Set([1, page - 1, page, page + 1, last].filter((n) => n >= 1 && n <= last))].sort((a, b) => a - b);
      const icon = (n) => `<svg class="icon" aria-hidden="true"><use href="#i-chevron-${n}"/></svg>`;
      let html = `<li><button type="button" data-page="${page - 1}" aria-label="Halaman sebelumnya"${page <= 1 ? " disabled" : ""}>${icon("left")}</button></li>`;
      nums.forEach((n, i) => {
        if (i && n - nums[i - 1] > 1) html += "<li><span>…</span></li>";
        html += `<li><button type="button" data-page="${n}"${n === page ? ' aria-current="page"' : ""} aria-label="Halaman ${n}">${n}</button></li>`;
      });
      html += `<li><button type="button" data-page="${page + 1}" aria-label="Halaman berikutnya"${page >= last ? " disabled" : ""}>${icon("right")}</button></li>`;
      pages.innerHTML = html;
    }
    pages?.addEventListener("click", (e) => { const b = e.target.closest("[data-page]"); if (!b || b.disabled) return; page = parseInt(b.dataset.page, 10); apply(true); });
    sizeSel?.addEventListener("change", () => apply());
    const cellValue = (r, i) => { const c = r.cells[i]; return c ? (c.dataset.value ?? (c.querySelector(".cell-main strong") || c).textContent).trim() : ""; };
    root.querySelectorAll("th[data-sort]").forEach((th) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "th-sort";
      btn.innerHTML = `<span>${th.innerHTML}</span><svg class="icon" aria-hidden="true"><use href="#i-chevron-up"/></svg>`;
      th.textContent = ""; th.append(btn); th.setAttribute("aria-sort", "none");
      btn.addEventListener("click", () => {
        const dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
        root.querySelectorAll("th[data-sort]").forEach((o) => o.setAttribute("aria-sort", "none"));
        th.setAttribute("aria-sort", dir);
        const i = th.cellIndex, num = th.dataset.sort === "number", k = dir === "ascending" ? 1 : -1;
        const val = (r) => { const v = cellValue(r, i); return num ? parseFloat(v.replace(/[^0-9,.-]/g, "").replace(/\./g, "").replace(",", ".")) || 0 : v; };
        const sorted = rows().sort((a, b) => (num ? val(a) - val(b) : String(val(a)).localeCompare(String(val(b)), "id", { numeric: true, sensitivity: "base" })) * k);
        const M = window.OriginMotion;
        const run = () => { sorted.forEach((r) => body.insertBefore(r, empty || null)); apply(); };
        if (M && !M.lite) M.flip(rows().filter((r) => !r.hidden), run); else run();
      });
    });
    function sel() {
      const visible = rows().filter((r) => !r.hidden);
      const picked = visible.filter((r) => r.querySelector("[data-select-row]")?.checked);
      rows().forEach((r) => r.setAttribute("aria-selected", String(!!r.querySelector("[data-select-row]")?.checked)));
      if (all) { all.checked = picked.length > 0 && picked.length === visible.length; all.indeterminate = picked.length > 0 && picked.length < visible.length; }
      if (bar) bar.hidden = picked.length === 0;
      if (count) count.textContent = `${picked.length} ${count.dataset.bulkCount || "tamu"} dipilih`;
    }
    search?.addEventListener("input", apply);
    chips.forEach((c) => c.addEventListener("click", () => {
      chips.forEach((o) => o.setAttribute("aria-pressed", String(o === c)));
      filter = c.dataset.value || "";
      apply();
    }));
    all?.addEventListener("change", () => { rows().filter((r) => !r.hidden).forEach((r) => { const b = r.querySelector("[data-select-row]"); if (b) b.checked = all.checked; }); sel(); });
    root.addEventListener("change", (e) => { if (e.target.matches("[data-select-row]")) sel(); });
    root.querySelectorAll("[data-bulk-clear]").forEach((b) => b.addEventListener("click", () => { rows().forEach((r) => { const c = r.querySelector("[data-select-row]"); if (c) c.checked = false; }); sel(); }));
    apply();
  }

  /* ---------- Form bertahap ---------- */
  function wizard(form) {
    const panels = [...form.querySelectorAll(".wizard__panel")];
    const steps = [...form.querySelectorAll(".steps > li")];
    const prev = form.querySelector("[data-wizard-prev]");
    const next = form.querySelector("[data-wizard-next]");
    const submit = form.querySelector("[data-wizard-submit]");
    const label = form.querySelector("[data-wizard-label]");
    let i = 0;
    function show(n) {
      i = n;
      panels.forEach((p, k) => { p.hidden = k !== i; });
      steps.forEach((s, k) => {
        if (k < i) s.dataset.state = "done"; else if (k === i) s.dataset.state = "current"; else delete s.dataset.state;
        if (k === i) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current");
      });
      if (prev) prev.hidden = i === 0;
      if (next) next.hidden = i === panels.length - 1;
      if (submit) submit.hidden = i !== panels.length - 1;
      if (label) label.textContent = `Langkah ${i + 1} dari ${panels.length}`;
      if (i === panels.length - 1) summary();
    }
    function valid() {
      const fields = [...panels[i].querySelectorAll("input, select, textarea")];
      let ok = true;
      fields.forEach((f) => {
        const good = f.checkValidity();
        if (f.type !== "radio" && f.type !== "checkbox") f.setAttribute("aria-invalid", String(!good));
        if (!good && ok) { ok = false; f.reportValidity(); f.focus(); }
      });
      return ok;
    }
    function summary() {
      const out = form.querySelector("[data-wizard-summary]");
      if (!out) return;
      out.replaceChildren();
      form.querySelectorAll("[data-summary]").forEach((f) => {
        if ((f.type === "radio" || f.type === "checkbox") && !f.checked) return;
        const dt = document.createElement("dt"); dt.textContent = f.dataset.summary;
        const dd = document.createElement("dd");
        const hidden = f.parentElement.querySelector("[data-picker-value]");
        dd.textContent = f.tagName === "SELECT" ? f.selectedOptions[0]?.textContent : (f.type === "radio" ? f.dataset.summaryValue || f.value : f.value || (hidden ? hidden.value : "")) || "—";
        out.append(dt, dd);
      });
    }
    next?.addEventListener("click", () => { if (valid()) show(i + 1); });
    prev?.addEventListener("click", () => show(i - 1));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!valid()) return;
      form.dispatchEvent(new CustomEvent("origin:wizard-done", { bubbles: true }));
      UI.toast({ type: "success", title: "Undangan dibuat", text: "Link tamu siap dikirim lewat WhatsApp." });
    });
    form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid") === "true" && e.target.checkValidity()) e.target.setAttribute("aria-invalid", "false"); });
    show(0);
  }

  /* ---------- Pencarian cepat (Ctrl+K) ---------- */
  function cmdk(dlg) {
    const input = dlg.querySelector(".cmdk__search input");
    const empty = dlg.querySelector(".cmdk__empty");
    const items = () => [...dlg.querySelectorAll(".cmdk__item")].filter((x) => !x.closest("li").hidden);
    const select = (el) => { dlg.querySelectorAll(".cmdk__item").forEach((x) => x.setAttribute("aria-selected", String(x === el))); el?.scrollIntoView({ block: "nearest" }); if (el) input.setAttribute("aria-activedescendant", el.id); };
    dlg.querySelectorAll(".cmdk__item").forEach((x, n) => { x.id = x.id || `cmdk-item-${n}`; x.setAttribute("role", "option"); x.tabIndex = -1; });
    function filter() {
      const q = input.value.trim().toLowerCase();
      dlg.querySelectorAll(".cmdk__item").forEach((x) => { x.closest("li").hidden = q && !`${x.textContent} ${x.dataset.keywords || ""}`.toLowerCase().includes(q); });
      dlg.querySelectorAll(".cmdk__group").forEach((g) => {
        let n = g.parentElement.nextElementSibling, any = false;
        while (n && !n.querySelector(".cmdk__group")) { if (!n.hidden) any = true; n = n.nextElementSibling; }
        g.parentElement.hidden = !any;
      });
      const list = items();
      if (empty) empty.hidden = list.length > 0;
      select(list[0]);
    }
    function run(el) {
      if (!el) return;
      const action = el.dataset.action;
      dlg.close();
      if (action?.startsWith("theme-")) UI.setTheme(action.slice(6));
      else if (action) dlg.dispatchEvent(new CustomEvent("origin:command", { bubbles: true, detail: { action, item: el } }));
      else if (el.href) location.href = el.href;
    }
    input.addEventListener("input", filter);
    input.addEventListener("keydown", (e) => {
      const list = items();
      const cur = list.findIndex((x) => x.getAttribute("aria-selected") === "true");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); select(list[(cur + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]); }
      else if (e.key === "Enter") { e.preventDefault(); run(list[cur]); }
    });
    dlg.addEventListener("click", (e) => { const x = e.target.closest(".cmdk__item"); if (x) { e.preventDefault(); run(x); } });
    dlg.addEventListener("close", () => { input.value = ""; filter(); });
    dlg._open = () => { if (!dlg.open) { dlg.showModal(); filter(); input.focus(); } };
    filter();
  }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      const dlg = document.querySelector("dialog[data-cmdk]");
      if (!dlg?._open) return;
      e.preventDefault();
      dlg.open ? dlg.close() : dlg._open();
    }
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cmdk-open]");
    if (b) document.querySelector("dialog[data-cmdk]")?._open?.();
    const rm = e.target.closest("[data-tag-remove]");
    if (rm) {
      const tag = rm.closest("li") || rm.closest(".tag");
      const group = tag.parentElement;
      const nextBtn = tag.nextElementSibling?.querySelector("[data-tag-remove]") || tag.previousElementSibling?.querySelector("[data-tag-remove]");
      tag.remove();
      (nextBtn || group).focus?.();
      group.dispatchEvent(new CustomEvent("origin:tag-removed", { bubbles: true, detail: { label: rm.getAttribute("aria-label") } }));
    }
    const press = e.target.closest("[data-toggle-pressed], [data-toggle=\"button\"]");
    if (press) {
      const on = press.getAttribute("aria-pressed") !== "true";
      press.setAttribute("aria-pressed", String(on));
      const n = press.querySelector("[data-count]");
      if (n) n.textContent = String(+n.textContent + (on ? 1 : -1));
    }
    const lm = e.target.closest("[data-load-more]");
    if (lm) loadMore(lm);
    const emb = e.target.closest("[data-embed-load]");
    if (emb) loadEmbed(emb.closest(".embed"));
  });

  /* ---------- Lazy loading ---------- */
  function lazyImg(box) {
    const img = box.querySelector("img");
    if (!img) return;
    const done = () => box.setAttribute("data-loaded", "");
    if (img.complete && img.naturalWidth) done();
    else { img.addEventListener("load", done, { once: true }); img.addEventListener("error", () => box.setAttribute("data-error", ""), { once: true }); }
  }
  function revealBlock(block) {
    const tpl = block.querySelector("template");
    if (!tpl) return;
    setTimeout(() => {
      block.replaceChildren(tpl.content.cloneNode(true));
      block.setAttribute("data-loaded", "");
      block.querySelectorAll("[data-chart]").forEach((c) => UI.chart(c));
      block.querySelectorAll("svg[data-spark]").forEach(UI.sparkline);
      block.querySelectorAll(".lazy-img").forEach(lazyImg);
      block.dispatchEvent(new CustomEvent("origin:lazy-loaded", { bubbles: true }));
    }, +(block.dataset.lazyDelay || 0));
  }
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); revealBlock(en.target); } });
  }, { rootMargin: "200px 0px" }) : null;

  function takeChunk(source, n) {
    const tpl = document.querySelector(source);
    if (!tpl) return [];
    const items = [...tpl.content.children].slice(0, n);
    items.forEach((x) => x.remove());
    return items;
  }
  function loadMore(btn) {
    if (btn.getAttribute("aria-busy") === "true") return;
    const list = document.querySelector(btn.dataset.loadMore);
    btn.setAttribute("aria-busy", "true");
    setTimeout(() => {
      const items = takeChunk(btn.dataset.source, +(btn.dataset.chunk || 5));
      items.forEach((x) => list.append(x));
      btn.removeAttribute("aria-busy");
      const left = document.querySelector(btn.dataset.source)?.content.children.length || 0;
      const note = btn.parentElement.querySelector("[data-load-note]");
      if (note) note.textContent = left ? `${left} tamu lagi belum ditampilkan` : "Semua tamu sudah tampil";
      if (!left) { btn.disabled = true; btn.textContent = "Semua sudah dimuat"; }
      btn.dispatchEvent(new CustomEvent("origin:load-more", { bubbles: true, detail: { added: items.length, left } }));
    }, +(btn.dataset.delay || 500));
  }
  function infinite(box) {
    const sentinel = box.querySelector(".infinite__sentinel");
    const list = box.querySelector(box.dataset.list || ".list");
    if (!sentinel || !list || !("IntersectionObserver" in window)) return;
    let busy = false;
    const obs = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting || busy) return;
      busy = true;
      setTimeout(() => {
        const items = takeChunk(box.dataset.source, +(box.dataset.chunk || 5));
        items.forEach((x) => list.append(x));
        busy = false;
        if (!items.length || !document.querySelector(box.dataset.source)?.content.children.length) {
          sentinel.setAttribute("data-done", "");
          sentinel.querySelector("[data-infinite-label]").textContent = "Sudah sampai akhir daftar";
          obs.disconnect();
        }
      }, +(box.dataset.delay || 600));
    }, { root: box, rootMargin: "60px" });
    obs.observe(sentinel);
  }
  function loadEmbed(box) {
    if (!box || box.querySelector("iframe")) return;
    const ev = new CustomEvent("origin:embed", { bubbles: true, cancelable: true, detail: { src: box.dataset.embedSrc } });
    if (!box.dispatchEvent(ev)) return;
    const f = document.createElement("iframe");
    f.src = box.dataset.embedSrc;
    f.title = box.dataset.embedTitle || "Konten tersemat";
    f.loading = "lazy";
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    box.querySelector(".embed__poster")?.remove();
    box.append(f);
  }

  const init = () => {
    document.querySelectorAll("[data-datepicker]").forEach(datepicker);
    document.querySelectorAll("[data-timepicker]").forEach(timepicker);
    document.querySelectorAll("input.range").forEach(range);
    document.querySelectorAll("select[data-combobox]").forEach(combobox);
    document.querySelectorAll("[data-table]").forEach(table);
    document.querySelectorAll("form[data-wizard]").forEach(wizard);
    document.querySelectorAll("dialog[data-cmdk]").forEach(cmdk);
    document.querySelectorAll(".lazy-img").forEach(lazyImg);
    document.querySelectorAll(".lazy-block").forEach((b) => (io ? io.observe(b) : revealBlock(b)));
    document.querySelectorAll("[data-infinite]").forEach(infinite);
    window.addEventListener("resize", () => {
      document.querySelectorAll('.offcanvas-backdrop[data-open="true"]').forEach((b) => {
        const t = document.getElementById(b.dataset.for);
        if (t && getComputedStyle(t).position !== "fixed") UI.setPanel(b.dataset.for, false);
      });
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  Object.assign(UI, { extras: true, datepicker, timepicker, range, combobox, table, wizard, cmdk, lazyImg, loadMore, loadEmbed });
})();

/* Origin Design System v2 — skeleton, acara (musik, sampul, hitung mundur, kalender, RSVP),
   admin (unggah, editor, cetak, notifikasi, kanban, tab vertikal), landing (filter, carousel,
   banner dan cookie). Butuh origin.js dimuat lebih dulu. */
(() => {
  const UI = window.OriginUI;
  if (!UI || UI.v2) return;
  const icon = UI.icon;
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* mode privat */ } },
  };
  const fire = (el, name, detail, cancelable = false) => el.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable, detail }));

  /* ---------- Gerak dikurangi: hentikan animasi SVG (SMIL) ---------- */
  function calmSvg(root = document) {
    if (!reduced()) return;
    $$("svg", root).forEach((s) => { if (s.querySelector("animateMotion, animate, animateTransform")) s.pauseAnimations?.(); });
  }

  /* ---------- Skeleton ---------- */
  const skeletonStore = new WeakMap();
  function skeletonDone(el, content) {
    const tpl = el.querySelector(":scope > template");
    if (!skeletonStore.has(el)) skeletonStore.set(el, el.innerHTML);
    if (content instanceof Node) el.replaceChildren(content);
    else if (typeof content === "string") el.innerHTML = content;
    else if (tpl) el.replaceChildren(tpl.content.cloneNode(true));
    el.setAttribute("aria-busy", "false");
    $$("[data-chart]", el).forEach((c) => UI.chart(c));
    $$("svg[data-spark]", el).forEach(UI.sparkline);
    fire(el, "origin:skeleton-done");
  }
  function skeletonReset(el) {
    if (!skeletonStore.has(el)) return;
    el.innerHTML = skeletonStore.get(el);
    el.setAttribute("aria-busy", "true");
    watchSkeleton(el);
  }
  const skIO = "IntersectionObserver" in window ? new IntersectionObserver((list) => {
    list.forEach((en) => {
      if (!en.isIntersecting) return;
      skIO.unobserve(en.target);
      setTimeout(() => skeletonDone(en.target), +(en.target.dataset.skeletonDelay || 0));
    });
  }, { rootMargin: "100px 0px" }) : null;
  function watchSkeleton(el) {
    if (!skeletonStore.has(el)) skeletonStore.set(el, el.innerHTML);
    if (el.dataset.skeleton === "manual") return;
    if (skIO) skIO.observe(el); else skeletonDone(el);
  }

  /* ---------- Musik latar ---------- */
  function setAudio(btn, on) {
    const audio = document.getElementById(btn.dataset.audio);
    const apply = (state) => {
      btn.setAttribute("aria-pressed", String(state));
      btn.setAttribute("aria-label", state ? (btn.dataset.labelOn || "Matikan musik") : (btn.dataset.labelOff || "Putar musik"));
    };
    if (audio && (audio.currentSrc || audio.src || audio.querySelector("source"))) {
      if (on) audio.play().then(() => apply(true)).catch(() => apply(false));
      else { audio.pause(); apply(false); }
    } else apply(on);
  }

  /* ---------- Sampul pembuka ---------- */
  function openCover(cover) {
    cover.setAttribute("data-open", "");
    if (!cover.classList.contains("cover--inline")) document.documentElement.style.removeProperty("overflow");
    const a = cover.dataset.coverAudio && document.querySelector(cover.dataset.coverAudio);
    if (a && a.getAttribute("aria-pressed") !== "true") setAudio(a, true);
    fire(cover, "origin:cover-open");
    const next = document.querySelector(cover.dataset.coverFocus || "main");
    if (next) { if (!next.hasAttribute("tabindex")) next.setAttribute("tabindex", "-1"); next.focus({ preventScroll: true }); }
  }
  function closeCover(cover) {
    cover.removeAttribute("data-open");
    if (!cover.classList.contains("cover--inline")) document.documentElement.style.overflow = "hidden";
  }

  /* ---------- Nama tamu dari link (?to=Nama) ---------- */
  function guestName() {
    const params = new URLSearchParams(location.search);
    $$("[data-guest]").forEach((el) => {
      const v = (params.get(el.dataset.guest || "to") || "").replace(/\s+/g, " ").trim().slice(0, 60);
      if (v) el.textContent = v;
    });
  }

  /* ---------- Hitung mundur ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  function tickCountdowns() {
    $$("[data-countdown]").forEach((el) => {
      const end = Date.parse(el.dataset.countdown);
      if (Number.isNaN(end)) return;
      let s = Math.max(0, Math.floor((end - Date.now()) / 1000));
      const parts = { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
      Object.entries(parts).forEach(([k, v]) => { const n = el.querySelector(`[data-unit="${k}"]`); if (n) n.textContent = k === "days" ? String(v) : pad(v); });
      if (s === 0 && !el.hasAttribute("data-done")) { el.setAttribute("data-done", ""); fire(el, "origin:countdown-done"); }
    });
  }

  /* ---------- Simpan ke kalender (.ics) dan Google Calendar ---------- */
  const icsDate = (s) => new Date(s).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const icsEsc = (s = "") => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (c) => `\\${c}`);
  function eventData(el) {
    const d = el.dataset;
    return { title: d.title || document.title, start: d.start, end: d.end || d.start, location: d.location || "", details: d.details || "" };
  }
  function downloadIcs(el) {
    const ev = eventData(el);
    if (!ev.start || !fire(el, "origin:ics", ev, true)) return;
    const body = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Origin//ID", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
      `UID:${Date.now()}@origin`, `DTSTAMP:${icsDate(Date.now())}`, `DTSTART:${icsDate(ev.start)}`, `DTEND:${icsDate(ev.end)}`,
      `SUMMARY:${icsEsc(ev.title)}`, `LOCATION:${icsEsc(ev.location)}`, `DESCRIPTION:${icsEsc(ev.details)}`, "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
    a.download = `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "acara"}.ics`;
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function gcalUrl(ev) {
    const q = new URLSearchParams({ action: "TEMPLATE", text: ev.title, dates: `${icsDate(ev.start)}/${icsDate(ev.end)}`, location: ev.location, details: ev.details });
    return `https://calendar.google.com/calendar/render?${q}`;
  }

  /* ---------- Stepper angka ---------- */
  function stepper(root) {
    const input = root.querySelector("input");
    const [minus, plus] = $$("button[data-step]", root).sort((a, b) => +a.dataset.step - +b.dataset.step);
    const min = input.min === "" ? -Infinity : +input.min;
    const max = input.max === "" ? Infinity : +input.max;
    const sync = () => { const v = +input.value || 0; if (minus) minus.disabled = v <= min; if (plus) plus.disabled = v >= max; };
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-step]");
      if (!b) return;
      input.value = String(Math.min(max, Math.max(min, (+input.value || 0) + +b.dataset.step)));
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      sync();
    });
    input.addEventListener("input", sync);
    sync();
  }

  /* ---------- Isian bersyarat: data-show-if="name=value" ---------- */
  function showIf(form) {
    const rules = $$("[data-show-if]", form);
    const run = () => rules.forEach((el) => {
      const [name, want] = el.dataset.showIf.split("=");
      const field = form.elements[name];
      const value = field instanceof RadioNodeList ? field.value : field?.type === "checkbox" ? String(field.checked) : field?.value;
      const show = want.split("|").includes(value);
      el.hidden = !show;
      $$("input, select, textarea", el).forEach((x) => { x.disabled = !show; });
    });
    form.addEventListener("change", run);
    run();
  }

  /* ---------- Unggah banyak file ---------- */
  const fmtSize = (b) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1).replace(".", ",")} MB`);
  function upload(input) {
    const list = document.querySelector(input.dataset.upload);
    if (!list) return;
    const maxMb = +(input.dataset.maxMb || 0);
    input.addEventListener("change", () => {
      [...input.files].forEach((file) => {
        const li = document.createElement("li");
        li.className = "upload-item";
        li.dataset.state = "uploading";
        const isImg = file.type.startsWith("image/");
        li.innerHTML = `<span class="upload-item__thumb">${isImg ? "<img alt=\"\">" : icon("file-text")}</span><div class="upload-item__body"><span class="upload-item__name"></span><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span style="width:0%"></span></div><span class="upload-item__meta"></span></div><button class="btn btn--ghost btn--icon btn--sm" type="button" data-upload-remove>${icon("x")}</button>`;
        li.querySelector(".upload-item__name").textContent = file.name;
        li.querySelector("[data-upload-remove]").setAttribute("aria-label", `Hapus ${file.name}`);
        if (isImg) { const url = URL.createObjectURL(file); const img = li.querySelector("img"); img.src = url; img.onload = () => URL.revokeObjectURL(url); }
        const meta = li.querySelector(".upload-item__meta");
        const bar = li.querySelector(".progress");
        const api = {
          file, item: li,
          progress(p) { const v = Math.round(Math.min(100, Math.max(0, p))); bar.setAttribute("aria-valuenow", v); bar.firstElementChild.style.width = `${v}%`; meta.textContent = `${fmtSize(file.size)} · ${v}%`; },
          done(text = "Selesai diunggah") { li.dataset.state = "done"; meta.textContent = `${fmtSize(file.size)} · ${text}`; },
          fail(text = "Gagal diunggah") { li.dataset.state = "error"; meta.textContent = `${fmtSize(file.size)} · ${text}`; },
        };
        api.progress(0);
        list.append(li);
        if (maxMb && file.size > maxMb * 1048576) { api.fail(`Lebih dari ${maxMb} MB`); return; }
        fire(input, "origin:upload", api);
        if (input.hasAttribute("data-upload-simulate")) {
          let p = 0;
          const t = setInterval(() => { p += 8 + Math.random() * 18; api.progress(p); if (p >= 100) { clearInterval(t); api.done(); } }, 180);
        }
      });
      input.value = "";
    });
    const drop = input.closest(".file-drop");
    if (drop) {
      drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.setAttribute("data-drag", ""); });
      drop.addEventListener("dragleave", () => drop.removeAttribute("data-drag"));
      drop.addEventListener("drop", (e) => {
        e.preventDefault();
        drop.removeAttribute("data-drag");
        if (!e.dataTransfer?.files.length) return;
        input.files = e.dataTransfer.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
    }
  }

  /* ---------- Editor teks ---------- */
  function editor(root) {
    const area = root.querySelector(".editor__content");
    const out = root.querySelector("[data-editor-input]");
    const count = root.querySelector("[data-editor-count]");
    const max = +(root.dataset.max || 0);
    const buttons = $$("[data-cmd]", root);
    const sync = () => {
      if (area.innerHTML === "<br>") area.innerHTML = "";
      if (out) out.value = area.innerHTML;
      if (count) { const n = area.textContent.length; count.textContent = max ? `${n} / ${max}` : `${n} karakter`; count.style.color = max && n > max ? "var(--danger-soft-text)" : ""; }
    };
    const state = () => buttons.forEach((b) => {
      if (["bold", "italic", "insertUnorderedList", "insertOrderedList"].includes(b.dataset.cmd)) {
        let on = false;
        try { on = document.queryCommandState(b.dataset.cmd); } catch (e) { /* tidak didukung */ }
        b.setAttribute("aria-pressed", String(on));
      }
    });
    root.addEventListener("mousedown", (e) => { if (e.target.closest("[data-cmd]")) e.preventDefault(); });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cmd]");
      if (!b) return;
      area.focus();
      document.execCommand(b.dataset.cmd, false, b.dataset.value || null);
      sync(); state();
    });
    area.addEventListener("input", sync);
    area.addEventListener("keyup", state);
    area.addEventListener("mouseup", state);
    area.addEventListener("paste", (e) => {
      e.preventDefault();
      document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
    });
    sync();
  }

  /* ---------- Cetak satu elemen ---------- */
  function print(el) {
    if (!el) return;
    const html = document.documentElement;
    const path = [];
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { p.classList.add("print-path"); path.push(p); }
    el.classList.add("print-target");
    html.classList.add("is-printing");
    const done = () => { el.classList.remove("print-target"); path.forEach((p) => p.classList.remove("print-path")); html.classList.remove("is-printing"); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    window.print();
    setTimeout(done, 1000);
  }

  /* ---------- Notifikasi ---------- */
  function notifCount(panel) {
    const n = $$("[data-unread]", panel).length;
    const badge = panel.closest("details")?.querySelector(".dot-badge") || document.querySelector(panel.dataset.badge || "_");
    if (badge) {
      badge.dataset.count = String(n);
      badge.setAttribute("aria-label", n ? `Notifikasi, ${n} belum dibaca` : "Notifikasi");
    }
  }

  /* ---------- Kanban ---------- */
  function kanban(root) {
    const lists = () => $$("[data-kanban-list]", root);
    const live = root.querySelector("[data-kanban-live]");
    let dragged = null;
    const update = () => {
      const all = lists();
      all.forEach((l, i) => {
        const col = l.closest(".kanban__col");
        const c = col?.querySelector("[data-kanban-count]");
        if (c) c.textContent = String(l.children.length);
        $$(".kanban__card", l).forEach((card) => {
          card.querySelector('[data-kanban-move="prev"]')?.toggleAttribute("disabled", i === 0);
          card.querySelector('[data-kanban-move="next"]')?.toggleAttribute("disabled", i === all.length - 1);
        });
      });
    };
    const moved = (card, list) => {
      const name = list.closest(".kanban__col")?.querySelector(".kanban__head strong")?.textContent || "";
      const title = card.querySelector("strong")?.textContent || "Kartu";
      if (live) live.textContent = `${title} dipindah ke ${name}`;
      fire(root, "origin:kanban-move", { card, list, column: name });
      update();
    };
    /* Seret dengan pointer: kartu terangkat, miring mengikuti arah, kartu lain memberi tempat, mendarat dengan pegas.
       Sentuhan: tahan sebentar untuk mengangkat. Esc membatalkan. Tombol pindah tetap ada untuk keyboard. */
    const M = window.OriginMotion;
    const cardsOf = (l) => [...l.children].filter((c) => c.classList.contains("kanban__card") && !c.hasAttribute("data-lifted"));
    let pending = null, drag = null, hold = 0, suppressClick = false;
    const nextReal = (el) => { let n = el.nextElementSibling; while (n && n.hasAttribute("data-lifted")) n = n.nextElementSibling; return n; };
    const begin = () => {
      const { card, x, y } = pending; pending = null;
      const r = card.getBoundingClientRect();
      const ph = document.createElement("li");
      ph.className = "kanban__placeholder"; ph.setAttribute("aria-hidden", "true"); ph.style.height = `${r.height}px`;
      const origin = { list: card.parentElement, next: card.nextElementSibling };
      card.parentElement.insertBefore(ph, card);
      Object.assign(card.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      card.setAttribute("data-lifted", ""); root.setAttribute("data-dragging", "");
      drag = { card, ph, origin, r, ox: x - r.left, oy: y - r.top, px: x, py: y, x: r.left, y: r.top, vx: 0, rot: 0, scale: 1, last: 0, raf: 0, dropping: false };
      drag.raf = requestAnimationFrame(tick);
    };
    const paint = (d) => { d.card.style.transform = `translate(${d.x - d.r.left}px, ${d.y - d.r.top}px) rotate(${d.rot}deg) scale(${d.scale})`; };
    const place = (d) => {
      const all = lists();
      const cx = d.x + d.r.width / 2, cy = d.y + d.r.height / 2;
      let list = all[0], best = Infinity;
      all.forEach((l) => { const b = l.closest(".kanban__col").getBoundingClientRect(); const dist = cx < b.left ? b.left - cx : cx > b.right ? cx - b.right : 0; if (dist < best) { best = dist; list = l; } });
      all.forEach((l) => l.toggleAttribute("data-drop-over", l === list));
      const after = cardsOf(list).find((c) => cy < c.getBoundingClientRect().top + c.offsetHeight / 2) || null;
      if (d.ph.parentElement === list && nextReal(d.ph) === after) return;
      const others = all.flatMap(cardsOf);
      M.flip(M.lite ? [] : others, () => list.insertBefore(d.ph, after));
    };
    const tick = (now) => {
      const d = drag; if (!d || d.dropping) return;
      const dtMs = d.last ? now - d.last : 16; d.last = now; M.sample(dtMs);
      const dt = Math.min(dtMs, 48) / 1000;
      const tx = d.px - d.ox, ty = d.py - d.oy;
      const k = M.reduced || M.lite ? 1 : 1 - Math.exp(-dt * 28);
      const nx = d.x + (tx - d.x) * k;
      d.vx = d.vx * 0.8 + ((nx - d.x) / Math.max(dt, 0.001)) * 0.2;
      d.x = nx; d.y += (ty - d.y) * k;
      const targetRot = M.reduced || M.lite ? 0 : Math.max(-9, Math.min(9, d.vx * 0.012));
      d.rot += (targetRot - d.rot) * (1 - Math.exp(-dt * 12));
      d.scale += ((M.reduced ? 1 : 1.04) - d.scale) * (1 - Math.exp(-dt * 18));
      paint(d);
      const b = root.getBoundingClientRect();
      if (d.px > b.right - 36) root.scrollLeft += 10; else if (d.px < b.left + 36) root.scrollLeft -= 10;
      place(d);
      d.raf = requestAnimationFrame(tick);
    };
    const finish = (d) => {
      const list = d.ph.parentElement;
      const changed = list !== d.origin.list || nextReal(d.ph) !== d.origin.next;
      d.ph.replaceWith(d.card);
      d.card.removeAttribute("data-lifted"); d.card.removeAttribute("style");
      root.removeAttribute("data-dragging"); lists().forEach((l) => l.removeAttribute("data-drop-over"));
      drag = null;
      if (changed) moved(d.card, list); else update();
    };
    const drop = (cancel) => {
      const d = drag; if (!d || d.dropping) return;
      d.dropping = true; cancelAnimationFrame(d.raf);
      if (cancel) d.origin.list.insertBefore(d.ph, d.origin.next && d.origin.next.isConnected ? d.origin.next : null);
      const t = d.ph.getBoundingClientRect();
      if (M.reduced) return finish(d);
      if (M.lite) {
        d.card.style.transition = "transform 160ms ease-out";
        d.x = t.left; d.y = t.top; d.rot = 0; d.scale = 1; paint(d);
        return setTimeout(() => finish(d), 170);
      }
      M.spring({ from: { x: d.x, y: d.y, rot: d.rot, scale: d.scale }, to: { x: t.left, y: t.top, rot: 0, scale: 1 }, stiffness: 320, damping: 24,
        onUpdate: (v) => { const now = d.ph.getBoundingClientRect(); d.x = v.x + (now.left - t.left); d.y = v.y + (now.top - t.top); d.rot = v.rot; d.scale = v.scale; paint(d); },
        onDone: () => finish(d) });
    };
    root.addEventListener("pointerdown", (e) => {
      const card = e.target.closest(".kanban__card");
      if (!card || drag || e.button || e.target.closest("button, a, input, select, textarea, summary")) return;
      pending = { card, x: e.clientX, y: e.clientY, touch: e.pointerType !== "mouse" };
      if (pending.touch) hold = setTimeout(() => { if (pending) begin(); }, 220);
    });
    window.addEventListener("pointermove", (e) => {
      if (pending) {
        const far = Math.hypot(e.clientX - pending.x, e.clientY - pending.y);
        if (pending.touch) { if (far > 10) { clearTimeout(hold); pending = null; } }
        else if (far > 5) begin();
      }
      if (drag && !drag.dropping) { drag.px = e.clientX; drag.py = e.clientY; }
    });
    const release = () => { clearTimeout(hold); pending = null; if (drag) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 0); drop(false); } };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", () => { clearTimeout(hold); pending = null; drop(true); });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape" && drag) drop(true); });
    root.addEventListener("touchmove", (e) => { if (drag) e.preventDefault(); }, { passive: false });
    root.addEventListener("contextmenu", (e) => { if (pending || drag) e.preventDefault(); });
    root.addEventListener("dragstart", (e) => e.preventDefault());
    root.addEventListener("click", (e) => { if (suppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-kanban-move]");
      if (!b) return;
      const card = b.closest(".kanban__card");
      const all = lists();
      const i = all.indexOf(card.parentElement) + (b.dataset.kanbanMove === "next" ? 1 : -1);
      if (!all[i]) return;
      M.flip(M.lite ? [] : all.flatMap(cardsOf), () => all[i].append(card));
      moved(card, all[i]);
      card.querySelector(`[data-kanban-move="${b.dataset.kanbanMove}"]:not(:disabled)`)?.focus() || card.querySelector("[data-kanban-move]:not(:disabled)")?.focus();
    });
    update();
  }

  /* ---------- Filter kartu (portofolio, galeri) ---------- */
  function filterGroup(root) {
    const buttons = $$("[data-filter]", root);
    const items = $$("[data-tags]", root);
    const status = root.querySelector("[data-filter-status]");
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-filter]");
      if (!b) return;
      buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const f = b.dataset.filter;
      let n = 0;
      items.forEach((it) => { const ok = !f || it.dataset.tags.split(/\s+/).includes(f); it.hidden = !ok; if (ok) n++; });
      if (status) status.textContent = `${n} karya ditampilkan`;
      fire(root, "origin:filter", { filter: f, count: n });
    });
  }

  /* ---------- Carousel ---------- */
  function carousel(root) {
    const track = root.querySelector(".carousel__track");
    const prev = root.querySelector("[data-carousel-prev]");
    const next = root.querySelector("[data-carousel-next]");
    const status = root.querySelector(".carousel__status");
    if (!track) return;
    const step = () => (track.firstElementChild?.getBoundingClientRect().width || track.clientWidth) + parseFloat(getComputedStyle(track).columnGap || 0);
    const sync = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max;
      if (status) {
        const total = track.children.length;
        const first = Math.min(total, Math.round(track.scrollLeft / step()) + 1);
        const perView = Math.max(1, Math.round(track.clientWidth / step()));
        const last = Math.min(total, first + perView - 1);
        status.textContent = first === last ? `${first} dari ${total}` : `${first}–${last} dari ${total}`;
      }
      /* Slide yang paling dekat ke tengah mendapat .is-active (dipakai slider portofolio) dan titik penanda ikut */
      const mid = track.scrollLeft + track.clientWidth / 2;
      let active = 0, bestD = Infinity;
      [...track.children].forEach((c, i) => { const d = Math.abs(c.offsetLeft - track.offsetLeft + c.offsetWidth / 2 - mid); if (d < bestD) { bestD = d; active = i; } });
      if (root.classList.contains("carousel--image")) active = Math.round(track.scrollLeft / step());
      [...track.children].forEach((c, i) => c.classList.toggle("is-active", i === active));
      dots?.querySelectorAll("button").forEach((b, i) => { if (i === active) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    };
    const M = window.OriginMotion;
    const goTo = (i) => { const c = track.children[i]; if (!c) return; const center = root.classList.contains("carousel--portfolio"); const left = c.offsetLeft - track.offsetLeft - (center ? (track.clientWidth - c.offsetWidth) / 2 : 0); track.scrollTo({ left, behavior: reduced() ? "auto" : "smooth" }); };
    const dots = root.querySelector("[data-carousel-dots]");
    if (dots) {
      dots.innerHTML = [...track.children].map((_, i) => `<li><button type="button" aria-label="Slide ${i + 1}"></button></li>`).join("");
      dots.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) goTo([...dots.querySelectorAll("button")].indexOf(b)); });
    }
    /* Seret dengan mouse: mengikuti kursor, lalu meluncur ke slide terdekat dengan pegas. Sentuhan memakai scroll bawaan */
    let grab = null, anim = null, moved = false;
    root.setAttribute("data-drag", "");
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button || e.target.closest("button, input, select, textarea")) return;
      anim?.stop(); anim = null;
      grab = { x: e.clientX, left: track.scrollLeft, v: 0, lastX: e.clientX, lastT: performance.now() }; moved = false;
    });
    window.addEventListener("pointermove", (e) => {
      if (!grab) return;
      const dx = e.clientX - grab.x;
      if (!moved && Math.abs(dx) < 4) return;
      if (!moved) { moved = true; track.setAttribute("data-grabbing", ""); }
      const now = performance.now();
      grab.v = grab.v * 0.7 + ((grab.lastX - e.clientX) / Math.max(1, now - grab.lastT)) * 0.3; grab.lastX = e.clientX; grab.lastT = now;
      track.scrollLeft = grab.left - dx;
    });
    const letGo = () => {
      if (!grab) return;
      const g = grab; grab = null;
      if (!moved) return;
      const max = track.scrollWidth - track.clientWidth;
      const center = root.classList.contains("carousel--portfolio");
      const points = [...track.children].map((c) => Math.max(0, Math.min(max, c.offsetLeft - track.offsetLeft - (center ? (track.clientWidth - c.offsetWidth) / 2 : 0))));
      const aim = track.scrollLeft + g.v * 220;
      const target = points.reduce((a, b) => (Math.abs(b - aim) < Math.abs(a - aim) ? b : a), points[0] ?? 0);
      const end = () => { track.scrollLeft = target; track.removeAttribute("data-grabbing"); anim = null; };
      if (reduced() || M.lite) return end();
      anim = M.spring({ from: { x: track.scrollLeft }, to: { x: target }, stiffness: 170, damping: 22, rest: 0.5, onUpdate: (v) => { track.scrollLeft = v.x; }, onDone: end });
    };
    window.addEventListener("pointerup", letGo);
    window.addEventListener("pointercancel", letGo);
    track.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener("dragstart", (e) => e.preventDefault());
    prev?.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: reduced() ? "auto" : "smooth" }));
    next?.addEventListener("click", () => track.scrollBy({ left: step(), behavior: reduced() ? "auto" : "smooth" }));
    track.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
    window.addEventListener("resize", sync);
    if (!track.hasAttribute("tabindex")) track.tabIndex = 0;
    sync();
  }

  /* ---------- Banner dan cookie yang diingat ---------- */
  function dismissible(el) {
    const key = `origin-dismiss-${el.dataset.dismissKey}`;
    if (store.get(key)) el.hidden = true;
  }

  /* ---------- Klik global ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target;
    const audioBtn = t.closest("[data-audio]");
    if (audioBtn) setAudio(audioBtn, audioBtn.getAttribute("aria-pressed") !== "true");
    const co = t.closest("[data-cover-open]");
    if (co) openCover(co.closest(".cover"));
    const cr = t.closest("[data-cover-reset]");
    if (cr) { const c = document.querySelector(cr.dataset.coverReset); if (c) closeCover(c); }
    const ics = t.closest("[data-ics]");
    if (ics) downloadIcs(ics);
    const pr = t.closest("[data-print]");
    if (pr) print(document.querySelector(pr.dataset.print));
    const skr = t.closest("[data-skeleton-reload]");
    if (skr) { const el = document.querySelector(skr.dataset.skeletonReload); if (el) skeletonReset(el); }
    const rm = t.closest("[data-upload-remove]");
    if (rm) rm.closest(".upload-item")?.remove();
    const ra = t.closest("[data-notif-read-all]");
    if (ra) { const p = ra.closest(".notif-panel"); $$("[data-unread]", p).forEach((x) => x.removeAttribute("data-unread")); notifCount(p); }
    const ni = t.closest(".notif-list [data-unread]");
    if (ni) { ni.removeAttribute("data-unread"); notifCount(ni.closest(".notif-panel")); }
    const ds = t.closest("[data-dismiss-save]");
    if (ds) {
      const box = ds.closest("[data-dismiss-key]");
      if (box) {
        store.set(`origin-dismiss-${box.dataset.dismissKey}`, ds.dataset.dismissSave || "1");
        box.hidden = true;
        fire(box, "origin:dismiss", { key: box.dataset.dismissKey, value: ds.dataset.dismissSave || "1" });
      }
    }
  });

  /* Tab vertikal: panah atas/bawah */
  document.addEventListener("keydown", (e) => {
    const tab = e.target.closest?.('[role="tablist"][aria-orientation="vertical"] [role="tab"]');
    if (!tab || !["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const tabs = $$('[role="tab"]', tab.closest('[role="tablist"]'));
    const i = (tabs.indexOf(tab) + (e.key === "ArrowDown" ? 1 : -1) + tabs.length) % tabs.length;
    UI.selectTab(tabs[i], true);
  });

  const init = () => {
    calmSvg();
    guestName();
    $$("[data-skeleton]").forEach(watchSkeleton);
    $$(".cover:not(.cover--inline):not([data-open])").forEach(() => { document.documentElement.style.overflow = "hidden"; });
    if ($$("[data-countdown]").length) { tickCountdowns(); setInterval(tickCountdowns, 1000); }
    $$("a[data-gcal]").forEach((a) => { const ev = eventData(a); if (ev.start) { a.href = gcalUrl(ev); a.target = "_blank"; a.rel = "noopener"; } });
    $$(".stepper").forEach(stepper);
    $$("form").filter((f) => f.querySelector("[data-show-if]")).forEach(showIf);
    $$("input[type=file][data-upload]").forEach(upload);
    $$(".editor").forEach(editor);
    $$(".notif-panel").forEach(notifCount);
    $$(".kanban").forEach(kanban);
    $$("[data-filter-group]").forEach(filterGroup);
    $$(".carousel").forEach(carousel);
    $$("[data-dismiss-key]").forEach(dismissible);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  Object.assign(UI, { v2: true, skeletonDone, skeletonReset, setAudio, openCover, closeCover, downloadIcs, gcalUrl, print, kanban, carousel, calmSvg });
})();

/* Origin Design System v4 — validasi form otomatis.
   Pakai: <form data-validate> dengan atribut HTML biasa (required, type="email", minlength, maxlength, min, max, pattern).
   Alur: netral saat pertama mengetik → setelah keluar dari isian (blur) jadi hijau (lolos) atau merah (salah)
   → sesudah itu berubah langsung setiap mengetik. Saat Kirim, semua isian dicek dan fokus pindah ke error pertama.
   Isian opsional yang kosong tetap netral. Pesan bisa diganti: data-msg (semua), data-msg-required, data-msg-pattern, dst.
   data-match="#id" untuk konfirmasi (kata sandi). data-success="Teks" untuk pesan hijau.
   Kirim lolos: tombol kirim diberi aria-busy; panggil OriginUI.formDone(form) setelah proses selesai.
   Butuh origin.js dimuat lebih dulu. */
(() => {
  const UI = window.OriginUI;
  if (!UI || UI.forms) return;
  const icon = UI.icon;
  const FORM = "form[data-validate]";
  const isCtrl = (el) => el instanceof HTMLElement && el.matches("input, select, textarea") && !el.matches("[type=hidden], [type=submit], [type=button], [type=reset], .btn-check") && el.closest(FORM);
  const touched = new WeakSet();
  let uid = 0;

  const labelOf = (el) => {
    const f = el.closest(".field, fieldset");
    const l = (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) || f?.querySelector(":scope > label, :scope > .label, :scope > legend");
    return (el.dataset.label || l?.textContent || "Isian ini").replace(/\*/g, "").trim();
  };
  const isGroup = (el) => el.type === "radio" || el.type === "checkbox";
  const groupOf = (el) => {
    if (!isGroup(el)) return [el];
    if (el.type === "radio" && el.name) return [...el.form.querySelectorAll(`input[type=radio][name="${CSS.escape(el.name)}"]`)];
    return [el];
  };
  const empty = (el) => (isGroup(el) ? !groupOf(el).some((x) => x.checked) : !String(el.value || "").trim());
  const required = (el) => groupOf(el).some((x) => x.required);

  function message(el) {
    const v = el.validity, d = el.dataset;
    if (d.msg) return d.msg;
    if (v.valueMissing) return d.msgRequired || (el.type === "checkbox" ? `Centang ${labelOf(el).toLowerCase()} dulu.` : isGroup(el) ? `Pilih salah satu ${labelOf(el).toLowerCase()}.` : `${labelOf(el)} wajib diisi.`);
    if (v.typeMismatch) return d.msgType || ({ email: "Format email belum benar, contoh: nama@contoh.com.", url: "Alamat web harus lengkap, contoh: https://contoh.com." }[el.type] || "Format belum sesuai.");
    if (v.tooShort) return d.msgMinlength || `Minimal ${el.minLength} karakter (sekarang ${el.value.length}).`;
    if (v.tooLong) return d.msgMaxlength || `Maksimal ${el.maxLength} karakter.`;
    if (v.patternMismatch) return d.msgPattern || el.title || "Format belum sesuai.";
    if (v.rangeUnderflow) return d.msgMin || `Minimal ${el.min}.`;
    if (v.rangeOverflow) return d.msgMax || `Maksimal ${el.max}.`;
    if (v.stepMismatch) return d.msgStep || `Harus kelipatan ${el.step}.`;
    if (v.badInput) return d.msgBadinput || "Isi dengan angka.";
    if (v.customError) return el.validationMessage;
    return "Belum sesuai.";
  }

  function holder(el) { return el.closest(".field") || el.closest("fieldset") || el.parentElement; }
  function note(box, kind) {
    let n = box.querySelector(`:scope > [data-validate-note]`);
    if (!kind) { n?.remove(); return null; }
    if (!n) { n = document.createElement("span"); n.dataset.validateNote = ""; n.id = `vn-${++uid}`; n.setAttribute("aria-live", "polite"); box.append(n); }
    n.className = kind === "error" ? "field__error" : "field__success";
    return n;
  }
  function describe(el, id, on) {
    const ids = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== id);
    if (on) ids.push(id);
    ids.length ? el.setAttribute("aria-describedby", ids.join(" ")) : el.removeAttribute("aria-describedby");
  }

  /* Cek satu isian dan tampilkan keadaannya. Kembalikan true bila lolos (atau opsional kosong) */
  function check(el) {
    if (el.disabled || el.closest("[hidden], fieldset:disabled")) return true;
    if (el.dataset.match) {
      const other = el.form.querySelector(el.dataset.match);
      el.setCustomValidity(other && el.value && el.value !== other.value ? (el.dataset.msgMatch || `Belum sama dengan ${labelOf(other).toLowerCase()}.`) : "");
    }
    const box = holder(el), group = groupOf(el);
    /* static: pesan error/sukses tulisan tangan disembunyikan selama validasi otomatis berjalan */
    box.querySelectorAll(":scope > .field__error:not([data-validate-note]), :scope > .field__success:not([data-validate-note])").forEach((s) => (s.hidden = true));
    if (!required(el) && empty(el)) {
      group.forEach((x) => x.removeAttribute("aria-invalid"));
      box.classList.remove("field--success", "field--invalid");
      note(box, null);
      return true;
    }
    const ok = group.every((x) => x.checkValidity());
    group.forEach((x) => x.setAttribute("aria-invalid", String(!ok)));
    box.classList.toggle("field--success", ok);
    box.classList.toggle("field--invalid", !ok);
    const text = ok ? el.dataset.success : message(group.find((x) => !x.validity.valid) || el);
    const n = note(box, ok ? (text ? "success" : null) : "error");
    if (n) n.innerHTML = `${icon(ok ? "circle-check" : "circle-alert")}<span></span>`, n.lastChild.textContent = text;
    group.forEach((x) => describe(x, n?.id || box.querySelector(":scope > [data-validate-note]")?.id, !!n));
    return ok;
  }
  const controls = (form) => [...form.elements].filter(isCtrl);

  function validate(form) {
    let first = null;
    const seen = new Set();
    controls(form).forEach((el) => {
      const key = el.type === "radio" && el.name ? `r:${el.name}` : el;
      if (seen.has(key)) return; seen.add(key);
      touched.add(el);
      if (!check(el) && !first) first = el;
    });
    return first;
  }
  function formDone(form, { reset = false } = {}) {
    form.querySelectorAll("[aria-busy='true']").forEach((b) => { b.removeAttribute("aria-busy"); b.disabled = false; });
    if (reset) form.reset();
  }
  /* tombol type="reset" atau form.reset(): kembalikan semua isian ke netral */
  function clear(form) {
    controls(form).forEach((el) => {
      touched.delete(el); el.removeAttribute("aria-invalid");
      const box = holder(el); box.classList.remove("field--success", "field--invalid"); note(box, null);
      box.querySelectorAll(":scope > .field__error, :scope > .field__success").forEach((x) => (x.hidden = false));
    });
  }
  document.addEventListener("reset", (e) => { if (e.target.matches?.(FORM)) clear(e.target); });

  document.addEventListener("focusout", (e) => {
    const el = e.target;
    if (!isCtrl(el)) return;
    /* isian yang dilewati tanpa diketik tetap netral sampai Kirim */
    if (!touched.has(el) && empty(el)) return;
    touched.add(el);
    check(el);
  });
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!isCtrl(el)) return;
    if (touched.has(el) || isGroup(el)) { touched.add(el); check(el); }
    /* konfirmasi kata sandi ikut dicek ulang saat aslinya berubah */
    el.form.querySelectorAll("[data-match]").forEach((m) => { if (touched.has(m) && el.matches(m.dataset.match)) check(m); });
  });
  document.addEventListener("change", (e) => { const el = e.target; if (isCtrl(el) && (isGroup(el) || el.tagName === "SELECT")) { touched.add(el); check(el); } });
  /* fase capture supaya berjalan sebelum handler submit milik aplikasi */
  document.addEventListener("submit", (e) => {
    const form = e.target;
    if (!form.matches(FORM)) return;
    const bad = validate(form);
    if (bad) {
      e.preventDefault(); e.stopImmediatePropagation();
      bad.focus({ preventScroll: true });
      bad.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      form.dispatchEvent(new CustomEvent("origin:invalid", { bubbles: true, detail: { field: bad } }));
      return;
    }
    const btn = e.submitter || form.querySelector("[type=submit]");
    /* form di dalam modal (method="dialog") langsung menutup, jadi tidak perlu loading */
    if (btn && !btn.matches(".btn--link") && form.method !== "dialog") btn.setAttribute("aria-busy", "true");
  }, true);

  function init(root = document) { root.querySelectorAll(FORM).forEach((f) => f.setAttribute("novalidate", "")); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init()); else init();
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && (n.matches?.(FORM) ? n.setAttribute("novalidate", "") : init(n))))).observe(document.documentElement, { childList: true, subtree: true });

  Object.assign(UI, { forms: true, validate, checkField: check, formDone });
})();

/* Origin Design System v5 — komponen tambahan (ATM dari shadcn/ui, Radix, dan sejenisnya).
   Input OTP [data-otp], kekuatan sandi [data-pw-meter], popover .popover, hover card .hovercard,
   accordion [data-accordion], menu klik kanan [data-context-menu], menubar .menubar, panel resizable [data-resizable],
   input tag [data-tag-input], rentang tanggal [data-daterange], pohon file .tree, textarea [data-autosize].
   Butuh origin.js dimuat lebih dulu. Semua bisa dipakai dengan keyboard. */
(() => {
  const UI = window.OriginUI;
  if (!UI || UI.plus) return;
  const icon = UI.icon;
  const $$ = (root, sel) => [...root.querySelectorAll(sel)];
  let uid = 0;
  const idOf = (el, p) => el.id || (el.id = `${p}-${++uid}`);

  /* ---------- Input OTP: <div class="otp" data-otp="6" data-name="kode"> ---------- */
  function otp(box) {
    if (box._otp) return;
    const n = Math.max(3, Math.min(10, +box.dataset.otp || 6)), sep = +box.dataset.sep || 0;
    const hidden = document.createElement("input"); hidden.type = "hidden"; hidden.name = box.dataset.name || "otp";
    const label = box.getAttribute("aria-label") || "Kode";
    box.setAttribute("role", "group"); box.setAttribute("aria-label", label);
    const cells = [];
    for (let i = 0; i < n; i++) {
      if (sep && i && i % sep === 0) { const s = document.createElement("span"); s.className = "otp__sep"; s.setAttribute("aria-hidden", "true"); box.append(s); }
      const c = document.createElement("input");
      c.className = "otp__box"; c.inputMode = box.dataset.mode === "text" ? "text" : "numeric"; c.maxLength = 1; c.autocomplete = i ? "off" : "one-time-code";
      c.setAttribute("aria-label", `${label} digit ${i + 1} dari ${n}`);
      box.append(c); cells.push(c);
    }
    box.append(hidden);
    const ok = (ch) => (box.dataset.mode === "text" ? /^[a-z0-9]$/i.test(ch) : /^\d$/.test(ch));
    const sync = () => {
      hidden.value = cells.map((c) => c.value).join("");
      box.dataset.state = "";
      if (hidden.value.length === n) box.dispatchEvent(new CustomEvent("origin:otp", { bubbles: true, detail: { value: hidden.value } }));
    };
    const fill = (text, from) => { const chars = [...text].filter(ok); chars.forEach((ch, k) => { if (cells[from + k]) cells[from + k].value = ch.toUpperCase(); }); sync(); cells[Math.min(n - 1, from + chars.length)]?.focus(); };
    cells.forEach((c, i) => {
      c.addEventListener("input", () => { const v = c.value; c.value = ""; if (v.length > 1) fill(v, i); else if (ok(v)) { c.value = v.toUpperCase(); sync(); cells[i + 1]?.focus(); } else sync(); });
      c.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !c.value && i) { e.preventDefault(); cells[i - 1].value = ""; cells[i - 1].focus(); sync(); }
        else if (e.key === "ArrowLeft" && i) { e.preventDefault(); cells[i - 1].focus(); }
        else if (e.key === "ArrowRight" && i < n - 1) { e.preventDefault(); cells[i + 1].focus(); }
      });
      c.addEventListener("paste", (e) => { e.preventDefault(); fill((e.clipboardData || window.clipboardData).getData("text"), i); });
      c.addEventListener("focus", () => c.select());
    });
    box._otp = { cells, hidden, set: (state) => { box.dataset.state = state || ""; }, clear: () => { cells.forEach((c) => (c.value = "")); sync(); cells[0].focus(); } };
  }

  /* ---------- Kekuatan sandi: <div class="pw-meter" data-pw-meter="#sandi"> ---------- */
  const RULES = [["len", "Minimal 8 karakter", (v) => v.length >= 8], ["case", "Huruf besar dan kecil", (v) => /[a-z]/.test(v) && /[A-Z]/.test(v)], ["num", "Ada angka", (v) => /\d/.test(v)], ["sym", "Ada simbol", (v) => /[^A-Za-z0-9]/.test(v)]];
  const LABELS = ["Belum diisi", "Lemah", "Sedang", "Kuat", "Sangat kuat"];
  function pwMeter(m) {
    if (m._pw) return;
    const input = document.querySelector(m.dataset.pwMeter); if (!input) return;
    m.innerHTML = `<div class="pw-meter__bars" aria-hidden="true"><span></span><span></span><span></span><span></span></div><span class="pw-meter__label" aria-live="polite"></span>${m.hasAttribute("data-rules") ? `<ul class="pw-meter__rules">${RULES.map(([k, t]) => `<li data-rule="${k}">${t}</li>`).join("")}</ul>` : ""}`;
    input.setAttribute("aria-describedby", [input.getAttribute("aria-describedby"), idOf(m, "pw")].filter(Boolean).join(" "));
    const upd = () => {
      const v = input.value, passed = RULES.filter(([, , f]) => f(v)).length;
      const score = !v ? 0 : Math.max(1, Math.min(4, passed - (v.length < 8 ? 1 : 0) + (v.length >= 14 ? 1 : 0)));
      m.dataset.score = score; m.querySelector(".pw-meter__label").textContent = `Kekuatan sandi: ${LABELS[score]}`;
      $$(m, "[data-rule]").forEach((li) => (li.dataset.ok = String(RULES.find((r) => r[0] === li.dataset.rule)[2](v))));
    };
    input.addEventListener("input", upd); upd(); m._pw = true;
  }

  /* ---------- Popover dan hover card ---------- */
  let openPop = null;
  const place = (wrap, panel) => {
    panel.dataset.side = ""; panel.dataset.align = wrap.dataset.align || "";
    const r = panel.getBoundingClientRect();
    if (r.bottom > innerHeight - 8 && wrap.getBoundingClientRect().top > r.height + 16) panel.dataset.side = "top";
    if (!wrap.dataset.align && r.right > innerWidth - 8) panel.dataset.align = "end";
  };
  function setPop(wrap, on, focus) {
    const btn = wrap.querySelector("[data-popover-toggle]"), panel = wrap.querySelector(".popover__panel");
    if (on && openPop && openPop !== wrap) setPop(openPop, false);
    wrap.dataset.open = String(on); btn?.setAttribute("aria-expanded", String(on));
    if (on) { place(wrap, panel); openPop = wrap; if (focus !== false) requestAnimationFrame(() => (panel.querySelector("input, select, textarea, button, a[href], [tabindex]") || panel).focus({ preventScroll: true })); }
    else { if (openPop === wrap) openPop = null; if (focus) btn?.focus(); }
  }
  function popover(wrap) {
    if (wrap._pop) return;
    const btn = wrap.querySelector("[data-popover-toggle]"), panel = wrap.querySelector(".popover__panel");
    if (!btn || !panel) return;
    panel.setAttribute("role", "dialog"); panel.tabIndex = -1; idOf(panel, "pop");
    btn.setAttribute("aria-haspopup", "dialog"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", panel.id);
    if (!panel.hasAttribute("aria-label") && !panel.hasAttribute("aria-labelledby")) panel.setAttribute("aria-label", btn.textContent.trim() || "Panel");
    btn.addEventListener("click", () => setPop(wrap, wrap.dataset.open !== "true"));
    wrap._pop = true;
  }
  function hovercard(wrap) {
    if (wrap._hc) return;
    const trig = wrap.querySelector("a, button, [tabindex]"), panel = wrap.querySelector(".hovercard__panel");
    if (!trig || !panel) return;
    idOf(panel, "hc"); panel.setAttribute("role", "tooltip"); trig.setAttribute("aria-describedby", panel.id);
    let tIn, tOut;
    const show = () => { clearTimeout(tOut); tIn = setTimeout(() => { wrap.dataset.open = "true"; place(wrap, panel); }, +wrap.dataset.delay || 450); };
    const hide = () => { clearTimeout(tIn); tOut = setTimeout(() => { wrap.dataset.open = "false"; }, 200); };
    wrap.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && show());
    wrap.addEventListener("pointerleave", hide);
    trig.addEventListener("focus", show); trig.addEventListener("blur", hide);
    wrap.addEventListener("keydown", (e) => { if (e.key === "Escape") { clearTimeout(tIn); wrap.dataset.open = "false"; } });
    wrap._hc = true;
  }

  /* ---------- Accordion: <div class="accordion" data-accordion="single"> berisi <details> ---------- */
  function accordion(acc) {
    if (acc._acc) return;
    acc.addEventListener("toggle", (e) => {
      const d = e.target; if (!(d instanceof HTMLDetailsElement) || d.parentElement !== acc) return;
      if (d.open && acc.dataset.accordion === "single") $$(acc, ":scope > details[open]").forEach((o) => o !== d && (o.open = false));
    }, true);
    $$(acc, ":scope > details[aria-disabled='true'] > summary").forEach((s) => { s.tabIndex = -1; s.addEventListener("click", (e) => e.preventDefault()); });
    acc.addEventListener("keydown", (e) => {
      const s = e.target.closest("summary"); if (!s || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
      const all = $$(acc, ":scope > details:not([aria-disabled='true']) > summary"), i = all.indexOf(s);
      const to = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length;
      e.preventDefault(); all[to].focus();
    });
    acc._acc = true;
  }

  /* ---------- Menu: navigasi panah untuk menu klik kanan dan menubar ---------- */
  const items = (panel) => $$(panel, "[role^='menuitem']:not([aria-disabled='true'])");
  function menuKeys(panel, e, onClose) {
    const list = items(panel), i = list.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus(); return true; }
    if (e.key === "Home" || e.key === "End") { e.preventDefault(); list[e.key === "Home" ? 0 : list.length - 1]?.focus(); return true; }
    if (e.key === "Escape" || e.key === "Tab") { if (e.key === "Escape") e.preventDefault(); onClose(e.key === "Escape"); return true; }
    if (e.key.length === 1 && /\S/.test(e.key)) { const k = e.key.toLowerCase(), from = i + 1; const hit = [...list.slice(from), ...list.slice(0, from)].find((x) => x.textContent.trim().toLowerCase().startsWith(k)); hit?.focus(); return true; }
    return false;
  }
  function prepMenu(panel) {
    panel.setAttribute("role", "menu");
    $$(panel, "[role^='menuitem']").forEach((x) => (x.tabIndex = -1));
    $$(panel, "hr").forEach((h) => h.setAttribute("role", "separator"));
  }

  /* menu klik kanan: <div class="ctx-area" data-context-menu="#menu-id">; tekan lama di layar sentuh */
  let ctxOpen = null;
  function closeCtx(focusBack) { if (!ctxOpen) return; ctxOpen.menu.hidden = true; if (focusBack) ctxOpen.area.focus(); ctxOpen = null; }
  function openCtx(area, menu, x, y) {
    closeCtx(); menu.hidden = false;
    const r = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(x, innerWidth - r.width - 8))}px`; menu.style.top = `${Math.max(8, Math.min(y, innerHeight - r.height - 8))}px`;
    ctxOpen = { area, menu }; items(menu)[0]?.focus();
  }
  function contextMenu(area) {
    if (area._ctx) return;
    const menu = document.querySelector(area.dataset.contextMenu); if (!menu) return;
    prepMenu(menu); menu.hidden = true; menu.classList.add("ctx-menu");
    if (!area.hasAttribute("tabindex")) area.tabIndex = 0;
    area.setAttribute("aria-haspopup", "menu");
    area.addEventListener("contextmenu", (e) => { e.preventDefault(); openCtx(area, menu, e.clientX, e.clientY); });
    area.addEventListener("keydown", (e) => { if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) { e.preventDefault(); const r = area.getBoundingClientRect(); openCtx(area, menu, r.left + 16, r.top + 16); } });
    let lp;
    area.addEventListener("touchstart", (e) => { const t = e.touches[0]; lp = setTimeout(() => openCtx(area, menu, t.clientX, t.clientY), 550); }, { passive: true });
    ["touchend", "touchmove", "touchcancel"].forEach((ev) => area.addEventListener(ev, () => clearTimeout(lp), { passive: true }));
    menu.addEventListener("keydown", (e) => menuKeys(menu, e, (back) => closeCtx(back)));
    menu.addEventListener("click", (e) => { const it = e.target.closest("[role^='menuitem']"); if (!it) return; area.dispatchEvent(new CustomEvent("origin:menu", { bubbles: true, detail: { value: it.dataset.value || it.textContent.trim() } })); closeCtx(true); });
    area._ctx = true;
  }

  /* menubar: .menubar > .menubar__item > button.menubar__trigger + .menubar__panel */
  function menubar(bar) {
    if (bar._mb) return;
    bar.setAttribute("role", "menubar");
    const trigs = $$(bar, ".menubar__trigger");
    let current = null;
    const close = (focusTrig) => { if (!current) return; current.panel.hidden = true; current.trig.setAttribute("aria-expanded", "false"); if (focusTrig) current.trig.focus(); current = null; };
    const open = (i, focusFirst = true) => {
      const trig = trigs[i], panel = trig.nextElementSibling; close();
      panel.hidden = false; trig.setAttribute("aria-expanded", "true"); current = { trig, panel, i };
      if (focusFirst) items(panel)[0]?.focus();
    };
    trigs.forEach((t, i) => {
      const panel = t.nextElementSibling; prepMenu(panel); panel.hidden = true; idOf(panel, "mb");
      t.setAttribute("role", "menuitem"); t.setAttribute("aria-haspopup", "menu"); t.setAttribute("aria-expanded", "false"); t.setAttribute("aria-controls", panel.id); t.tabIndex = i ? -1 : 0;
      t.addEventListener("click", () => (current?.i === i ? close() : open(i, false)));
      t.addEventListener("pointerenter", () => current && current.i !== i && open(i, false));
      t.addEventListener("keydown", (e) => {
        const go = (d) => { const j = (i + d + trigs.length) % trigs.length; trigs.forEach((x, k) => (x.tabIndex = k === j ? 0 : -1)); if (current) open(j); else trigs[j].focus(); };
        if (e.key === "ArrowRight") { e.preventDefault(); go(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
        else if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); }
      });
      panel.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const j = (i + (e.key === "ArrowRight" ? 1 : -1) + trigs.length) % trigs.length; trigs.forEach((x, k) => (x.tabIndex = k === j ? 0 : -1)); open(j); return; }
        menuKeys(panel, e, (back) => close(back));
      });
      panel.addEventListener("click", (e) => {
        const it = e.target.closest("[role^='menuitem']"); if (!it) return;
        if (it.getAttribute("role") === "menuitemcheckbox") { it.setAttribute("aria-checked", String(it.getAttribute("aria-checked") !== "true")); return; }
        bar.dispatchEvent(new CustomEvent("origin:menu", { bubbles: true, detail: { value: it.dataset.value || it.textContent.trim() } })); close(true);
      });
    });
    document.addEventListener("pointerdown", (e) => { if (current && !bar.contains(e.target)) close(); });
    bar._mb = true;
  }

  /* ---------- Panel resizable: <div class="resizable" data-resizable="kunci-simpan"> panel, handle, panel ---------- */
  function resizable(box) {
    if (box._rs) return;
    const vert = box.dataset.direction === "vertical", handle = box.querySelector(":scope > .resizable__handle");
    const [a, b] = $$(box, ":scope > .resizable__panel"); if (!handle || !a || !b) return;
    const min = +box.dataset.min || 15, key = box.dataset.resizable ? `origin-resize:${box.dataset.resizable}` : null;
    let pct = +box.dataset.start || 50;
    try { if (key && localStorage.getItem(key)) pct = +localStorage.getItem(key); } catch (e) { /* penyimpanan diblokir */ }
    handle.setAttribute("role", "separator"); handle.tabIndex = 0;
    handle.setAttribute("aria-orientation", vert ? "horizontal" : "vertical"); handle.setAttribute("aria-valuemin", min); handle.setAttribute("aria-valuemax", 100 - min);
    handle.setAttribute("aria-controls", idOf(a, "panel")); if (!handle.hasAttribute("aria-label")) handle.setAttribute("aria-label", "Ubah ukuran panel");
    const set = (p, save) => {
      pct = Math.max(min, Math.min(100 - min, p)); a.style.flex = `0 0 ${pct}%`; b.style.flex = "1 1 0";
      handle.setAttribute("aria-valuenow", Math.round(pct));
      if (save && key) try { localStorage.setItem(key, String(Math.round(pct))); } catch (e) { /* penyimpanan diblokir */ }
    };
    set(pct);
    handle.addEventListener("pointerdown", (e) => {
      e.preventDefault(); handle.setPointerCapture(e.pointerId); handle.dataset.dragging = "true";
      const r = box.getBoundingClientRect();
      const move = (ev) => set(vert ? ((ev.clientY - r.top) / r.height) * 100 : ((ev.clientX - r.left) / r.width) * 100);
      const up = () => { handle.dataset.dragging = "false"; handle.removeEventListener("pointermove", move); set(pct, true); };
      handle.addEventListener("pointermove", move); handle.addEventListener("pointerup", up, { once: true }); handle.addEventListener("pointercancel", up, { once: true });
    });
    handle.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 10 : 2, dec = vert ? "ArrowUp" : "ArrowLeft", inc = vert ? "ArrowDown" : "ArrowRight";
      if (e.key === dec) set(pct - step, true); else if (e.key === inc) set(pct + step, true);
      else if (e.key === "Home") set(min, true); else if (e.key === "End") set(100 - min, true);
      else if (e.key === "Enter") set(+box.dataset.start || 50, true); else return;
      e.preventDefault();
    });
    handle.addEventListener("dblclick", () => set(+box.dataset.start || 50, true));
    box._rs = true;
  }

  /* ---------- Input tag: <div class="tag-input" data-tag-input data-name="tag" data-max="5"> ---------- */
  function tagInput(box) {
    if (box._tags) return;
    const field = box.querySelector(".tag-input__field") || Object.assign(document.createElement("input"), { className: "tag-input__field", type: "text" });
    if (!field.isConnected) box.append(field);
    const hidden = document.createElement("input"); hidden.type = "hidden"; hidden.name = box.dataset.name || "tag"; box.append(hidden);
    const max = +box.dataset.max || 0, live = document.createElement("span"); live.className = "visually-hidden"; live.setAttribute("aria-live", "polite"); box.append(live);
    let tags = (box.dataset.value || "").split(",").map((t) => t.trim()).filter(Boolean);
    field.setAttribute("aria-label", box.getAttribute("aria-label") || "Tambah tag");
    field.placeholder = field.placeholder || "Ketik lalu Enter";
    const render = () => {
      $$(box, ".tag-input__chip").forEach((c) => c.remove());
      tags.forEach((t, i) => {
        const c = document.createElement("span"); c.className = "tag-input__chip";
        c.innerHTML = `<span></span><button type="button" aria-label="Hapus ${t.replace(/"/g, "&quot;")}">${icon("x")}</button>`;
        c.firstChild.textContent = t; c.lastChild.addEventListener("click", () => { remove(i); field.focus(); });
        field.before(c);
      });
      hidden.value = tags.join(","); box.dataset.full = String(!!max && tags.length >= max);
      box.dispatchEvent(new CustomEvent("origin:tags", { bubbles: true, detail: { tags: [...tags] } }));
    };
    const add = (raw) => {
      const parts = raw.split(/[,\n]/).map((t) => t.trim()).filter(Boolean); let added = 0;
      for (const t of parts) { if (max && tags.length >= max) break; if (tags.some((x) => x.toLowerCase() === t.toLowerCase())) continue; tags.push(t); added++; }
      if (added) { render(); live.textContent = `${parts.slice(0, added).join(", ")} ditambahkan`; }
    };
    const remove = (i) => { const [t] = tags.splice(i, 1); render(); live.textContent = `${t} dihapus`; };
    field.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === ",") && field.value.trim()) { e.preventDefault(); add(field.value); field.value = ""; }
      else if (e.key === "Backspace" && !field.value && tags.length) {
        const last = $$(box, ".tag-input__chip").at(-1);
        if (last?.dataset.pending === "true") remove(tags.length - 1); else if (last) last.dataset.pending = "true";
      } else $$(box, ".tag-input__chip[data-pending]").forEach((c) => delete c.dataset.pending);
    });
    field.addEventListener("paste", (e) => { const t = e.clipboardData.getData("text"); if (/[,\n]/.test(t)) { e.preventDefault(); add(t); } });
    field.addEventListener("blur", () => { if (field.value.trim()) { add(field.value); field.value = ""; } });
    box.addEventListener("click", (e) => { if (e.target === box) field.focus(); });
    render(); box._tags = { get: () => [...tags], add, clear: () => { tags = []; render(); } };
  }

  /* ---------- Rentang tanggal: <div class="picker" data-daterange data-name="tanggal"><input class="input"></div> ---------- */
  const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const MS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const DOW = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const short = (d) => `${d.getDate()} ${MS[d.getMonth()]} ${d.getFullYear()}`;
  const dayOnly = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  function daterange(wrap) {
    if (wrap._range) return;
    const input = wrap.querySelector("input"); input.readOnly = true;
    input.setAttribute("aria-haspopup", "dialog"); input.setAttribute("aria-expanded", "false");
    const name = wrap.dataset.name || "tanggal";
    const hs = Object.assign(document.createElement("input"), { type: "hidden", name: `${name}_mulai` }), he = Object.assign(document.createElement("input"), { type: "hidden", name: `${name}_selesai` });
    wrap.append(hs, he);
    let start = null, end = null, hover = null, view = dayOnly(new Date()); view.setDate(1);
    const panel = document.createElement("div"); panel.className = "picker__panel picker__panel--range"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Pilih rentang tanggal");
    wrap.append(panel);
    const nights = () => (start && end ? Math.round((end - start) / 864e5) + 1 : 0);
    const sync = () => { hs.value = start ? iso(start) : ""; he.value = end ? iso(end) : ""; input.value = start ? `${short(start)}${end ? ` – ${short(end)}` : " – …"}` : ""; };
    const month = (base) => {
      const first = new Date(base), lead = (first.getDay() + 6) % 7, days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), today = dayOnly(new Date());
      let h = `<div class="calendar"><div class="calendar__head"><span class="calendar__title">${MONTHS[first.getMonth()]} ${first.getFullYear()}</span></div><div class="calendar__grid" role="grid">${DOW.map((d) => `<span class="calendar__dow" aria-hidden="true">${d}</span>`).join("")}`;
      for (let i = 0; i < lead; i++) h += "<span></span>";
      for (let d = 1; d <= days; d++) {
        const dt = new Date(first.getFullYear(), first.getMonth(), d), t = +dt, e2 = end || (start && hover && hover > start ? hover : null);
        const at = [];
        if (+dt === +today) at.push("data-today");
        if (start && t === +start) at.push("data-range-start");
        if (e2 && t === +e2) at.push("data-range-end");
        if (start && e2 && t > +start && t < +e2) at.push("data-in-range");
        h += `<button type="button" class="calendar__day" data-date="${iso(dt)}" aria-label="${d} ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}" aria-pressed="${!!(start && t === +start) || !!(end && t === +end)}" ${at.join(" ")}>${d}</button>`;
      }
      return h + "</div></div>";
    };
    const presets = [["7 hari", 7], ["14 hari", 14], ["30 hari", 30]];
    function render() {
      const second = new Date(view); second.setMonth(second.getMonth() + 1);
      panel.innerHTML = `<div class="range-presets">${presets.map(([t, n]) => `<button type="button" class="btn btn--soft-secondary btn--sm" data-preset="${n}">${t} ke depan</button>`).join("")}</div>
        <div class="cluster cluster--between" style="margin-bottom:0.35rem"><button type="button" class="btn btn--ghost btn--icon btn--sm" data-nav="-1" aria-label="Bulan sebelumnya">${icon("chevron-left")}</button><button type="button" class="btn btn--ghost btn--icon btn--sm" data-nav="1" aria-label="Bulan berikutnya">${icon("chevron-right")}</button></div>
        <div class="range-cal">${month(view)}${month(second)}</div>
        <div class="range-foot"><span aria-live="polite">${start && end ? `${nights()} hari dipilih` : start ? "Pilih tanggal selesai" : "Pilih tanggal mulai"}</span><span class="cluster"><button type="button" class="btn btn--ghost btn--sm" data-act="clear">Hapus</button><button type="button" class="btn btn--primary btn--sm" data-act="done"${start && end ? "" : " disabled"}>Pakai</button></span></div>`;
      if (!panel.hidden) UI.place(wrap, panel, true);
    }
    const open = (on) => { panel.hidden = !on; input.setAttribute("aria-expanded", String(on)); if (on) { render(); UI.place(wrap, panel, true); (panel.querySelector("[data-range-start]") || panel.querySelector("[data-today]") || panel.querySelector(".calendar__day")).focus({ preventScroll: true }); } };
    input.addEventListener("click", () => open(panel.hidden));
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") { e.preventDefault(); open(true); } });
    panel.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.date) {
        const [y, m, d] = b.dataset.date.split("-").map(Number), dt = new Date(y, m - 1, d);
        if (!start || end || dt < start) { start = dt; end = null; } else end = dt;
        sync(); render(); panel.querySelector(`[data-date="${b.dataset.date}"]`)?.focus({ preventScroll: true });
      } else if (b.dataset.nav) { view.setMonth(view.getMonth() + +b.dataset.nav); render(); panel.querySelector(`[data-nav="${b.dataset.nav}"]`).focus(); }
      else if (b.dataset.preset) { start = dayOnly(new Date()); end = new Date(start); end.setDate(end.getDate() + +b.dataset.preset - 1); sync(); render(); }
      else if (b.dataset.act === "clear") { start = end = null; sync(); render(); }
      else if (b.dataset.act === "done") { open(false); input.focus(); wrap.dispatchEvent(new CustomEvent("origin:range", { bubbles: true, detail: { start: hs.value, end: he.value } })); }
    });
    panel.addEventListener("pointerover", (e) => { const b = e.target.closest("[data-date]"); if (!b || !start || end) return; const [y, m, d] = b.dataset.date.split("-").map(Number); hover = new Date(y, m - 1, d); $$(panel, ".calendar__day").forEach((x) => { const [yy, mm, dd] = x.dataset.date.split("-").map(Number), t = +new Date(yy, mm - 1, dd); x.toggleAttribute("data-in-range", hover > start && t > +start && t < +hover); x.toggleAttribute("data-range-end", hover > start && t === +hover); }); });
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); open(false); input.focus(); return; }
      const b = e.target.closest("[data-date]"); const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!b || !mv) return;
      e.preventDefault(); const [y, m, d] = b.dataset.date.split("-").map(Number), nd = new Date(y, m - 1, d + mv), key = iso(nd);
      let t = panel.querySelector(`[data-date="${key}"]`); if (!t) { view.setMonth(view.getMonth() + (mv > 0 ? 1 : -1)); render(); t = panel.querySelector(`[data-date="${key}"]`); }
      t?.focus();
    });
    document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !wrap.contains(e.target)) open(false); });
    sync(); wrap._range = { get: () => ({ start: hs.value, end: he.value }) };
  }

  /* ---------- Pohon file: <ul class="tree" role="tree"> dengan <li role="treeitem"> ---------- */
  function tree(root) {
    if (root._tree) return;
    const nodes = () => $$(root, "[role='treeitem']").filter((li) => !li.parentElement.closest("[role='treeitem'][aria-expanded='false']"));
    $$(root, "[role='treeitem']").forEach((li, i) => {
      const row = li.querySelector(":scope > .tree__row"), group = li.querySelector(":scope > [role='group']");
      li.tabIndex = i ? -1 : 0;
      if (group) { if (!li.hasAttribute("aria-expanded")) li.setAttribute("aria-expanded", "false"); row?.insertAdjacentHTML("afterbegin", `<svg class="icon tree__chev" aria-hidden="true" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`); }
      else row?.insertAdjacentHTML("afterbegin", `<span class="tree__leaf-pad" aria-hidden="true"></span>`);
    });
    const focus = (li) => { $$(root, "[role='treeitem']").forEach((x) => (x.tabIndex = -1)); li.tabIndex = 0; li.focus(); };
    const select = (li) => { if (root.dataset.select === "none") return; $$(root, "[aria-selected='true']").forEach((x) => x.setAttribute("aria-selected", "false")); li.setAttribute("aria-selected", "true"); root.dispatchEvent(new CustomEvent("origin:tree", { bubbles: true, detail: { item: li, path: li.dataset.path || li.querySelector(".tree__row")?.textContent.trim() } })); };
    const toggle = (li, on) => { if (!li.hasAttribute("aria-expanded")) return false; li.setAttribute("aria-expanded", String(on ?? li.getAttribute("aria-expanded") !== "true")); return true; };
    root.addEventListener("click", (e) => { const row = e.target.closest(".tree__row"); if (!row) return; const li = row.parentElement; focus(li); if (!toggle(li)) select(li); });
    root.addEventListener("keydown", (e) => {
      const li = e.target.closest("[role='treeitem']"); if (!li) return;
      const list = nodes(), i = list.indexOf(li), exp = li.getAttribute("aria-expanded");
      if (e.key === "ArrowDown") list[i + 1] && focus(list[i + 1]);
      else if (e.key === "ArrowUp") list[i - 1] && focus(list[i - 1]);
      else if (e.key === "ArrowRight") { if (exp === "false") toggle(li, true); else if (exp === "true") { const c = li.querySelector(":scope > [role='group'] > [role='treeitem']"); c && focus(c); } }
      else if (e.key === "ArrowLeft") { if (exp === "true") toggle(li, false); else { const p = li.parentElement.closest("[role='treeitem']"); p && focus(p); } }
      else if (e.key === "Home") focus(list[0]);
      else if (e.key === "End") focus(list[list.length - 1]);
      else if (e.key === "Enter" || e.key === " ") { if (!toggle(li)) select(li); }
      else return;
      e.preventDefault();
    });
    root._tree = true;
  }

  /* ---------- textarea tumbuh mengikuti isi (cadangan bila field-sizing belum didukung) ---------- */
  function autosize(t) {
    if (t._auto || CSS.supports?.("field-sizing", "content")) return;
    const fit = () => { t.style.height = "auto"; t.style.height = `${Math.min(t.scrollHeight + 2, 352)}px`; };
    t.addEventListener("input", fit); fit(); t._auto = true;
  }

  /* ---------- tutup popover dan menu saat klik di luar atau Escape ---------- */
  document.addEventListener("pointerdown", (e) => {
    if (openPop && !openPop.contains(e.target)) setPop(openPop, false);
    if (ctxOpen && !ctxOpen.menu.contains(e.target)) closeCtx();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && openPop) { e.preventDefault(); setPop(openPop, false, true); } });
  window.addEventListener("scroll", () => closeCtx(), { passive: true });

  const init = (root = document) => {
    $$(root, "[data-otp]").forEach(otp);
    $$(root, "[data-pw-meter]").forEach(pwMeter);
    $$(root, ".popover").forEach(popover);
    $$(root, ".hovercard").forEach(hovercard);
    $$(root, "[data-accordion]").forEach(accordion);
    $$(root, "[data-context-menu]").forEach(contextMenu);
    $$(root, ".menubar").forEach(menubar);
    $$(root, "[data-resizable]").forEach(resizable);
    $$(root, "[data-tag-input]").forEach(tagInput);
    $$(root, "[data-daterange]").forEach(daterange);
    $$(root, ".tree").forEach(tree);
    $$(root, "textarea[data-autosize]").forEach(autosize);
    $$(root, "input[data-indeterminate]").forEach((c) => (c.indeterminate = true));
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init()); else init();

  Object.assign(UI, { plus: true, initPlus: init, otp, pwMeter, popover: (el, on) => setPop(el, on), hovercard, accordion, contextMenu, menubar, resizable, tagInput, daterange, tree });
})();
