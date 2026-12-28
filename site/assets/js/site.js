/* Menu, note, repair helper, live hero, demo forms. */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
/* menu */
const mb = $('.menu'), nav = $('#nav');
if (mb) {
  const set = o => { nav.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); };
  mb.addEventListener('click', () => set(!nav.classList.contains('open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); mb.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('header')) set(false); });
}
/* live hero door */
const hero = $('[data-hero]');
if (hero && window.Scene) {
  const LOOKS = JSON.parse($('#looks').textContent), s = new Scene(hero, 'farm', LOOKS[0]); let cur = { ...LOOKS[0] };
  const go = $('#push'), lab = $('#push span'), swap = async d => { cur = { ...cur, ...d }; if (s.goal > .5) { await s.move(0); say(); } s.set(cur); link(); };
  const say = () => { const o = s.goal > .5; lab.textContent = o ? 'Close it' : 'Open it'; go.setAttribute('aria-label', o ? 'Close the garage door' : 'Open the garage door'); };
  const link = () => { $('#mine').href = 'design.html#' + ['farm', cur.style, cur.win, cur.color, cur.hw ? 1 : 0].join('-'); };
  const press = (set, b) => set.forEach(x => x.setAttribute('aria-pressed', x === b));
  go.addEventListener('click', () => { s.toggle(); say(); });
  const L = $$('[data-look]'), C = $$('[data-color]');
  L.forEach(b => b.addEventListener('click', () => { press(L, b); const k = LOOKS[+b.dataset.look]; swap(k); press(C, C.find(c => c.dataset.color === k.color)); }));
  C.forEach(b => b.addEventListener('click', () => { press(C, b); swap({ color: b.dataset.color }); }));
  link(); window.requestIdleCallback ? window.requestIdleCallback(() => s.back()) : setTimeout(() => s.back(), 600);   // Safari has no idle callback
}
/* repair helper */
$$('[data-fix]').forEach(root => {
  const D = JSON.parse($('script', root).textContent), tabs = $$('[role=tab]', root), box = $('.fix-pic div', root), pic = $('.fix-pic', root), base = $('.fix-base', root), hl = $('.fix-hl', root), tag = $('.tag', root), pan = $('[role=tabpanel]', root);
  let now = -1; const Z = 1.62;
  const aim = d => { const W = pic.clientWidth, H = pic.clientHeight, h = W * 2 / 3, z = d.z || Z, x = Math.min(0, Math.max(W - W * z, W * .5 - d.at[0] * W * z)), y = Math.min(0, Math.max(H - h * z, H * .5 - d.at[1] * h * z)); box.style.transform = `translate(${x}px,${y}px) scale(${z})`; };
  const show = (i, focus) => {
    if (i === now) return; now = i; const d = D[i];
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; }); if (focus) tabs[i].focus(); pan.setAttribute('aria-labelledby', tabs[i].id);
    const src = 'assets/img/' + d.img + '.webp'; if (!base.src.endsWith(src)) base.src = src; base.alt = d.alt;
    hl.classList.add('off'); const n = new Image(); n.onload = () => { if (now === i) { hl.src = n.src; hl.classList.remove('off'); } }; n.src = 'assets/img/hl-' + d.part + '.webp';
    tag.textContent = d.tag; $('h3', pan).textContent = d.t; $('.a1', pan).textContent = d.p[0]; $('.a2', pan).textContent = d.p[1];
    const u = $('.use', pan); u.textContent = d.use; u.classList.toggle('ok', !!d.ok); $('.cost .big', pan).textContent = d.cost; $('.cost .small', pan).textContent = d.note; const m = $('.go', pan); m.href = d.href; m.textContent = d.link; aim(d);
  };
  tabs.forEach((t, i) => { t.addEventListener('click', () => { show(i); if (innerWidth < 1021) { const r = pic.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 70) scrollBy({ top: r.top - 88, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } });
    t.addEventListener('keydown', e => { const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); show((now + k + tabs.length) % tabs.length, true); } if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); show(e.key === 'Home' ? 0 : tabs.length - 1, true); } }); });
  new ResizeObserver(() => now >= 0 && aim(D[now])).observe(pic);
  const h = location.hash.slice(1), k = D.findIndex(d => d.id === h); show(k < 0 ? 0 : k);
});
/* demo forms: check, then show what would have been sent. Nothing leaves the page. */
$$('form[data-demo]').forEach(f => {
  const err = (el, m) => { const box = el.closest('div,fieldset'), id = el.name + '-err'; let e = $('.err', box); el.setAttribute('aria-invalid', !!m); if (!m) { e && e.remove(); el.removeAttribute('aria-describedby'); return; } if (!e) { e = document.createElement('span'); e.className = 'err'; e.id = f.id + id; box.append(e); } e.textContent = m; el.setAttribute('aria-describedby', e.id); };
  const test = el => { const v = el.value.trim(); if (el.dataset.need && !v) return el.dataset.need; if (el.type === 'tel' && v && v.replace(/\D/g, '').length < 10) return 'Enter a 10-digit phone number.'; return ''; };
  f.noValidate = true;
  f.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') err(e.target, test(e.target)); });
  f.addEventListener('submit', e => {
    e.preventDefault(); const bad = $$('input,select,textarea', f).filter(el => { const m = test(el); if (el.type !== 'radio') err(el, m); return m; });
    if (bad.length) return bad[0].focus();
    const name = f.elements.name.value.trim().split(/\s+/)[0], d = document.createElement('div'); d.className = 'done'; d.tabIndex = -1;
    const h = document.createElement('h3'); h.textContent = 'That’s everything, ' + name + '.'; const p = document.createElement('p'); p.textContent = f.dataset.demo; const q = document.createElement('p'); q.className = 'small'; q.textContent = 'This is a sample site, so nothing was sent and nobody will call.'; const b = document.createElement('button'); b.type = 'button'; b.className = 'btn line'; b.style.width = 'auto'; b.textContent = 'Back to the form';
    const kids = [...f.children].filter(c => !c.hidden); kids.forEach(c => c.hidden = true); f.reset(); d.append(h, p, q, b); f.append(d); d.focus(); b.addEventListener('click', () => { d.remove(); kids.forEach(c => c.hidden = false); f.elements.name.focus(); });
  });
});
})();
