/* Door designer: house or your own photo, style, windows, colour, hardware, insulation, opener. */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const st = { house: 'farm', style: 'carriage', win: 'grid', color: 'cedar', hw: 1, ins: 1, opener: 0 }; let own = null, scene;
const el = $('#scene'), usd = n => '$' + n.toLocaleString('en-US');
const read = () => { const [h, s, w, c, k, i, o] = location.hash.slice(1).split('-'); if (HOUSES[h]) st.house = h; if (Door.STYLES[s]) { st.style = s; st.win = Door.STYLES[s].wins.includes(w) ? w : Door.STYLES[s].wins[0]; if (Door.COLORS[c]) st.color = c; st.hw = +k ? 1 : 0; if (i >= 0 && i <= 2) st.ins = +i; st.opener = +o ? 1 : 0; } };
const code = () => [st.house === 'own' ? 'farm' : st.house, st.style, st.win, st.color, st.hw, st.ins, st.opener].join('-');
const design = () => ({ style: st.style, win: st.win, color: st.color, hw: st.hw });
const canHw = () => !['glass', 'plank'].includes(st.style);
function words() { const S = Door.STYLES[st.style], w = st.win === 'none' ? 'no windows' : Door.WINS[st.win].toLowerCase() + (st.style === 'glass' ? ' glass' : ' windows'); return `${S.name}, ${Door.COLORS[st.color][0].toLowerCase()}, ${w}`; }
function sizes() { return (own && st.house === 'own' ? own.doors : HOUSES[st.house].doors).map(d => d.w); }
function sync() {
  $$('[data-k]').forEach(b => b.setAttribute('aria-pressed', String(st[b.dataset.k]) === b.dataset.v));
  $$('[data-k=win]').forEach(b => b.hidden = !Door.STYLES[st.style].wins.includes(b.dataset.v)); $('#hwset').hidden = !canHw();
  $('#s-style').textContent = Door.STYLES[st.style].name; $('#s-win').textContent = Door.WINS[st.win]; $('#s-color').textContent = Door.COLORS[st.color][0]; $('#ownset').hidden = st.house !== 'own';
  const ds = own && st.house === 'own' ? own.doors : HOUSES[st.house].doors, tot = ds.reduce((a, d) => { const p = Door.price({ ...st, w: d.w, h: d.h, hw: canHw() && st.hw }); return [a[0] + p[0], a[1] + p[1]]; }, [0, 0]);
  $('#price').textContent = usd(tot[0]) + ' to ' + usd(tot[1]); const n = sizes(); $('#sizes').textContent = n.length > 1 ? (n[0] === n[1] ? 'Two ' + n[0] + ' × 7 ft doors' : 'Two doors, ' + n.map(w => w + ' × 7').join(' and ') + ' ft') : 'One ' + n[0] + ' × 7 ft door';
  const sum = $('#sumline'); if (sum) sum.textContent = words() + '. ' + $('#sizes').textContent + '. ' + ['Single-layer steel', 'Insulated', 'Extra insulation'][st.ins] + (st.opener ? ', with a new opener' : '') + '.'; $('#picked').value = $('#sumline').textContent + ' Sample estimate ' + $('#price').textContent + '.';
}
function change(k, v) {
  st[k] = /^(hw|ins|opener)$/.test(k) ? +v : v; if (k === 'style') { const W = Door.STYLES[v].wins; if (!W.includes(st.win)) st.win = W.includes('clear') ? 'clear' : W[0]; }
  if (k === 'house') { if (v === 'own') { if (!own) { st.house = scene.house === own ? 'own' : Object.keys(HOUSES).find(h => HOUSES[h] === scene.house); return $('#file').click(); } useOwn(); } else { pins(false); scene.use(v, design()); } say(); }
  else if (!/^(ins|opener)$/.test(k)) { scene.set(design()); if (scene.goal > .5) { scene.move(0, 1100); say(); } }   // bring the door down so the change shows
  sync(); save();
}
const save = () => { try { history.replaceState(null, '', '#' + code()); } catch (e) {} };
const say = () => { $('#open').textContent = scene.goal > .5 ? 'Close the door' : 'Open the door'; };
/* your own photo: stays in the browser, four corners to drag */
let pinEls = [];
function pins(on) {
  pinEls.forEach(p => p.remove()); pinEls = []; $('#adjust').hidden = st.house !== 'own'; if (!on) return;
  const d = own.doors[0], NAMES = ['Top left', 'Top right', 'Bottom right', 'Bottom left'];
  const put = i => { pinEls[i].style.left = d.q[i][0] * 100 + '%'; pinEls[i].style.top = d.q[i][1] * 100 + '%'; };
  const lim = v => Math.min(1.02, Math.max(-.02, v));
  d.q.forEach((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.setAttribute('aria-label', NAMES[i] + ' corner of the door. Use the arrow keys to move it.'); el.append(b); pinEls[i] = b; put(i);
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.focus({ preventScroll: true }); const r = el.getBoundingClientRect(), ox = e.clientX - r.left - d.q[i][0] * r.width, oy = e.clientY - r.top - d.q[i][1] * r.height; const mv = m => { d.q[i] = [lim((m.clientX - r.left - ox) / r.width), lim((m.clientY - r.top - oy) / r.height)]; put(i); scene.place(); }; const up = () => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); }; b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); });
    b.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); const s = e.shiftKey ? .01 : .002; d.q[i] = [lim(d.q[i][0] + k[0] * s), lim(d.q[i][1] + k[1] * s)]; put(i); scene.place(); }); });
}
function useOwn() { scene.img.removeAttribute('srcset'); scene.img.src = own.src; scene.img.alt = 'Your photo with the garage door you designed'; scene.use(own, design()); pins(true); }
async function load(file) {
  const msg = $('#filemsg'); msg.textContent = ''; if (!file) return; if (!/^image\//.test(file.type)) { msg.textContent = 'That file isn’t a photo. Try a JPEG or PNG.'; return; }
  try {
    const url = URL.createObjectURL(file), im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    const w = own ? own.doors[0].w : 16, dw = .5, dh = Math.min(.5, dw * 7 / w * c.width / c.height), y1 = .86, x0 = .25;
    own = { name: 'Your house', w: c.width, h: c.height, src: c.toDataURL('image/jpeg', .88), tint: '#f1f1f3', doors: [{ w, h: 7, q: [[x0, y1 - dh], [x0 + dw, y1 - dh], [x0 + dw, y1], [x0, y1]] }] };
    st.house = 'own'; useOwn(); say(); sync(); save();
  } catch (e) { msg.textContent = 'That photo wouldn’t open. Try saving it as a JPEG first.'; }
}
read(); el.closest('.stage').classList.add('on'); scene = new Scene(el, st.house, design()); sync(); scene.back();
$$('[data-k]').forEach(b => b.addEventListener('click', () => change(b.dataset.k, b.dataset.v)));
$('#open').addEventListener('click', () => { if (pinEls.length) pins(false); scene.toggle(); say(); });
$('#file').addEventListener('change', e => { load(e.target.files[0]); e.target.value = ''; }); $('#another').addEventListener('click', () => $('#file').click());
$('#adjust').addEventListener('click', () => { if (scene.t > 0) { scene.move(0); say(); } pins(!pinEls.length); });
$$('[name=ownw]').forEach(r => r.addEventListener('change', () => { own.doors[0].w = +r.value; const on = pinEls.length; scene.use(own, design()); pins(on); sync(); }));
for (const [n, f] of [['dragover', 1], ['dragleave', 0], ['drop', 0]]) el.addEventListener(n, e => { e.preventDefault(); el.classList.toggle('drop', !!f); if (n === 'drop') load(e.dataTransfer.files[0]); });
addEventListener('hashchange', () => { const c = location.hash.slice(1); if (c.split('-').length > 3 && c !== code()) { const h = st.house; read(); if (h === 'own' || h !== st.house) { pins(false); scene.use(st.house, design()); } else scene.set(design()); sync(); } });
})();
