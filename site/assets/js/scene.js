/* A photo of a house with working doors in it. */
(function (root) {
'use strict';
const HOUSES = {
  farm:  { name: 'White farmhouse', w: 2000, h: 1333, tint: '#eceef2', doors: [{ w: 16, h: 7, q: [[.23548,.59355],[.59892,.59355],[.59785,.83347],[.23656,.83548]] }] },
  brick: { name: 'Red brick, two doors', w: 2000, h: 1453, tint: '#f4f4f6', doors: [{ w: 9, h: 7, q: [[.36988,.71795],[.58416,.71795],[.58106,.95342],[.37019,.95513]] }, { w: 9, h: 7, q: [[.62671,.71453],[.83509,.71453],[.83137,.95085],[.62547,.95342]] }] },
  ranch: { name: 'Ranch, three-car', w: 2000, h: 1163, tint: '#fff6ec', doors: [{ w: 16, h: 7, q: [[.15163,.45514],[.57908,.45514],[.57908,.7757],[.15,.77804]] }, { w: 8, h: 7, q: [[.63913,.45514],[.84076,.45514],[.84212,.77196],[.64022,.7743]] }] }
};
const BASE = (document.currentScript && document.currentScript.src || '').replace(/js\/[^/]*$/, '');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let inner; const interior = () => inner || (inner = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = BASE + 'img/inside-open.webp'; }));
class Scene {
  /* el: a positioned box holding an <img>. The doors are canvases warped onto the openings. */
  constructor(el, house, design) { this.el = el; this.img = el.querySelector('img'); this.t = 0; this.cv = []; this.use(house, design); this.ro = new ResizeObserver(() => this.place()); this.ro.observe(el); }
  use(house, design) {
    cancelAnimationFrame(this.raf); this.run = (this.run || 0) + 1; this.t = this.goal = 0;   // a new house starts with its doors shut
    this.cv.forEach(c => c.remove()); this.house = typeof house === 'string' ? HOUSES[house] : house; if (design) this.design = design;
    if (typeof house === 'string') { const s = BASE + 'img/house-' + house; this.img.srcset = s + '-s.webp 1000w, ' + s + '.webp 2000w'; this.img.src = s + '.webp'; this.img.alt = this.house.name + ' with the garage door you designed'; }
    this.el.style.aspectRatio = this.house.w + '/' + this.house.h; this.el.style.setProperty('--ar', this.house.w / this.house.h);
    this.cv = this.house.doors.map(d => { const c = document.createElement('canvas'), px = this.house.px || (d.w > 11 ? 940 : 560); c.width = px; c.height = Math.round(px * d.h / d.w); c.className = 'live-door'; c.setAttribute('aria-hidden', 'true'); this.el.append(c); return c; });
    this.draw(); this.place();
  }
  place() { const W = this.el.clientWidth, H = this.el.clientHeight; if (!W) return; this.house.doors.forEach((d, i) => { const c = this.cv[i]; c.style.transform = Door.quadCSS(c.width, c.height, d.q.map(([x, y]) => [x * W, y * H])); }); }
  draw() { this.faces = this.house.doors.map((d, i) => Door.paint({ ...this.design, w: d.w, h: d.h, px: this.cv[i].width, set: 1, tint: this.house.tint })); this.show(); }
  set(design) { this.design = { ...this.design, ...design }; this.draw(); }
  show() { this.house.doors.forEach((d, i) => { const c = this.cv[i]; Door.frame(c.getContext('2d'), this.faces[i], this.backs && this.backs[i], this.t); }); }
  async back() {                                              // the garage behind the door, cropped to each opening
    if (this.backs && this.backs.house === this.house) return; const im = await interior(), h = this.house; if (!im) return;
    this.backs = h.doors.map((d, i) => { const c = document.createElement('canvas'), o = this.cv[i]; c.width = o.width; c.height = o.height; const g = c.getContext('2d'), sw = Math.min(im.width, im.height * d.w / d.h), sx = i ? im.width - sw : h.doors.length > 1 && d.w < 12 ? 0 : (im.width - sw) / 2; g.drawImage(im, sx, 0, sw, im.height, 0, 0, c.width, c.height);
      const s = g.createLinearGradient(0, 0, 0, c.height); s.addColorStop(0, 'rgba(8,10,16,.55)'); s.addColorStop(.12, 'rgba(8,10,16,.1)'); s.addColorStop(.85, 'rgba(8,10,16,0)'); g.fillStyle = s; g.fillRect(0, 0, c.width, c.height); return c; });
    this.backs.house = h;
  }
  async move(to, ms) {
    this.goal = to; const run = this.run = this.run + 1; await this.back(); if (run !== this.run) return; cancelAnimationFrame(this.raf); const from = this.t, t0 = performance.now(), dur = calm() ? 1 : ms || Math.max(300, Math.abs(to - from) * 2600);
    return new Promise(done => { const step = now => { const k = Math.min(1, (now - t0) / dur), e = k < .12 ? k * k / .24 * 1.136 : k > .9 ? 1 - (1 - k) * (1 - k) / .2 * 1.136 : (k - .06) * 1.136; this.t = from + (to - from) * Math.max(0, Math.min(1, k === 1 ? 1 : e)); this.show(); k < 1 ? this.raf = requestAnimationFrame(step) : done(); }; this.raf = requestAnimationFrame(step); });
  }
  toggle() { return this.move(this.goal > .5 ? 0 : 1); }
}
root.Scene = Scene; root.HOUSES = HOUSES;
})(window);
