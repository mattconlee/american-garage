const fs = require('fs'), path = require('path');
const TEL = '(502) 555-0148', HREF = 'tel:+15025550148';
const svg = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.600l2.200-2.200a1 1 0 0 1 1-.25c1.100.37 2.300.57 3.600.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.250.2 2.450.57 3.570a1 1 0 0 1-.25 1.020z"/></svg>',
  logo: '<svg viewBox="0 0 46 46" aria-hidden="true"><rect width="46" height="46" rx="5" fill="#1b4be0"/><path d="M7.500 41V12.500L23 5.500l15.500 7V41" fill="none" stroke="#fff" stroke-width="3"/><path fill="#fff" d="M12 15.500h22v5H12zM12 22h22v5H12zM12 28.500h22v5H12z"/><path fill="#ff3b41" d="M20 35h6v3h-6z"/></svg>'
};
const NAV = [['repair.html', 'Repair'], ['new-doors.html', 'New doors'], ['design.html', 'Design yours'], ['commercial.html', 'Commercial'], ['prices.html', 'Prices'], ['areas.html', 'Areas'], ['about.html', 'About']];
const call = (cls = 'red', t = 'Call ' + TEL) => `<a class="btn ${cls}" href="${HREF}">${svg.phone}${t}</a>`;
const img = (n, alt, w, h, o = '') => `<img src="assets/img/${n}.webp"${fs.existsSync(path.join(__dirname, '../site/assets/img/' + n + '-s.webp')) ? ` srcset="assets/img/${n}-s.webp 1000w, assets/img/${n}.webp 2000w" sizes="${/eager/.test(o) ? '(max-width:860px) 100vw, 55vw' : '(max-width:860px) 100vw, 50vw'}"` : ''} alt="${alt}" width="${w}" height="${h}"${/eager/.test(o) ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
const list = (a, c = 'tick') => `<ul class="${c}">${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
const prices = a => `<ul class="prices">${a.map(([n, p, d]) => `<li><b>${n}</b><span class="big">${p}</span>${d ? `<small>${d}</small>` : ''}</li>`).join('')}</ul>`;
const faq = a => `<div class="faq">${a.map(([q, t]) => `<details><summary>${q}</summary><p>${t}</p></details>`).join('')}</div>`;
const cols = a => `<div class="cols">${a.map(([h, p, i]) => `<div>${i || ''}<h3>${h}</h3><p>${p}</p></div>`).join('')}</div>`;
const steps = a => `<ol class="steps">${a.map(([t, h, p]) => `<li><time>${t}</time><b>${h}</b><p>${p}</p></li>`).join('')}</ol>`;
const top = (h, p, pic, extra = '') => `<section class="ptop wall"><div><h1>${h}</h1><p class="lead">${p}</p><div class="row">${extra || call() + '<a class="btn line" href="contact.html">Book online</a>'}</div></div>${pic}</section>`;
const ask = (h, p, red) => `<section class="${red ? 'night' : 'blue'} band wrap"><div class="head" style="margin:0"><div><h2>${h}</h2><p class="lead" style="margin-top:14px">${p}</p></div><div class="row">${call(red ? 'red' : 'white')}<a class="btn line" href="contact.html">Book online</a></div></div></section>`;
const TOWNS = ['Georgetown', 'Lexington', 'Paris', 'Versailles', 'Frankfort', 'Winchester', 'Mount Sterling', 'Cynthiana', 'Nicholasville', 'Another town'];
const form = (id, demo, o = {}) => `<form class="form" id="${id}" data-demo="${demo}">
  ${o.head || ''}
  <div><label for="${id}-name">Your name</label><input id="${id}-name" name="name" autocomplete="name" data-need="Enter your name."></div>
  <div><label for="${id}-tel">Phone</label><input id="${id}-tel" name="phone" type="tel" inputmode="tel" autocomplete="tel" data-need="Enter your phone number."></div>
  <div><label for="${id}-town">Town</label><select id="${id}-town" name="town" data-need="Choose your town."><option value="">Choose a town</option>${TOWNS.map(t => `<option${t === o.town ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
  ${o.kind ? `<div><label for="${id}-kind">What’s going on?</label><select id="${id}-kind" name="kind" data-need="Choose the closest one."><option value="">Choose the closest</option>${o.kind.map(t => `<option>${t}</option>`).join('')}</select></div>` : `<div><label for="${id}-when">Best time to measure</label><select id="${id}-when" name="when"><option>Any weekday</option><option>Weekday mornings</option><option>Weekday afternoons</option><option>Saturday morning</option></select></div>`}
  ${o.when ? `<fieldset class="w"><legend>When suits you?</legend><div class="pick">${o.when.map((t, i) => `<label for="${id}-w${i}"><input type="radio" id="${id}-w${i}" name="when" value="${t}"${i ? '' : ' checked'}>${t}</label>`).join('')}</div></fieldset>` : ''}
  <div class="w"><label for="${id}-note">Anything we should know? <span style="font-weight:400">(optional)</span></label><textarea id="${id}-note" name="note"></textarea></div>
  <div class="w"><button class="btn${o.red ? ' red' : ''}">${o.btn || 'Ask for a visit'}</button></div></form>`;
/* county map */
const src = fs.readFileSync(path.join(__dirname, 'map-src.svg'), 'utf8'), shapes = {}, spots = {};
for (const m of src.matchAll(/<path class="[^"]*" d="([^"]+)"><title>(\w+) County<\/title>/g)) shapes[m[2]] = m[1];
for (const m of src.matchAll(/<text class="[^"]*" x="(\d+)" y="(\d+)"[^>]*>(\w+)<\/text>/g)) spots[m[3]] = [+m[1], +m[2]];
const SERVE = { Scott: 'georgetown', Fayette: 'lexington', Bourbon: 'paris', Woodford: 'versailles', Franklin: 'frankfort', Clark: 'winchester', Montgomery: 'mount-sterling', Harrison: '', Jessamine: '' };
const map = here => `<svg class="map" viewBox="225 150 625 440" role="img" aria-label="Map of the nine counties we serve: Scott, Fayette, Bourbon, Woodford, Franklin, Clark, Montgomery, Harrison and Jessamine">${Object.entries(shapes).filter(([n]) => !(n in SERVE)).map(([, d]) => `<path d="${d}"/>`).join('')}${Object.entries(SERVE).map(([n, f]) => { const p = `<path class="core${n === here ? ' here' : ''}" d="${shapes[n]}"/>`; return f && f !== 'georgetown' ? `<a href="${f}.html" aria-label="${n} County">${p}</a>` : p; }).join('')}${Object.entries(spots).filter(([n, [x, y]]) => !(n in SERVE) && x > 272 && x < 808 && y > 176 && y < 574).map(([n, [x, y]]) => `<text x="${x}" y="${y}">${n}</text>`).join('')}${Object.keys(SERVE).map(n => { const [x, y] = n === 'Fayette' ? [500, 432] : spots[n]; const sm = /^(Montgomery|Jessamine|Woodford)$/.test(n); return `<text class="on${sm ? ' sm' : ''}${n === here ? ' me' : ''}" x="${x}" y="${y + (n === 'Scott' ? -8 : 0)}">${n}</text>`; }).join('')}<circle class="home" cx="473" cy="343" r="8"/></svg>`;
const measure = `<svg viewBox="0 0 620 470" role="img" aria-label="Garage opening seen from inside, showing where to measure width, height, side room and headroom" style="width:100%;height:auto;display:block;font:600 19px 'Public Sans',sans-serif"><rect width="620" height="470" fill="#ecebe6"/><path d="M0 400h620v70H0z" fill="#bdbbb3"/><path d="M0 0h620v26H0z" fill="#a9a79f"/><rect x="118" y="132" width="384" height="268" fill="#fff" stroke="#12161f" stroke-width="4"/><path d="M118 199h384M118 266h384M118 333h384" stroke="#c9c7bf" stroke-width="3"/><g stroke="#1b4be0" stroke-width="3.500" fill="none"><path d="M124 300h372M136 293l-12 7 12 7M484 293l12 7-12 7M200 138v256M193 150l7-12 7 12M193 382l7 12 7-12M310 30v96M303 42l7-12 7 12M303 114l7 12 7-12M506 230h110M518 223l-12 7 12 7M604 223l12 7-12 7"/></g><g fill="#12161f"><g fill="#fff"><path d="M330 284h84v32h-84zM158 166h86v32h-86z"/></g><text x="343" y="307">Width</text><text x="168" y="189">Height</text><text x="326" y="85">Headroom</text><text x="516" y="212">Side room</text></g></svg>`;
const LIVE = 'https://americangarage.bigblueweb.com/';
/* styles and scripts are cached for a year, so each gets a stamp that changes when the file does */
const v = f => f + '?v=' + require('crypto').createHash('sha1').update(fs.readFileSync(path.join(__dirname, '../site', f))).digest('hex').slice(0, 8);
const page = p => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">${p.file === '404.html' ? '<base href="/">' : ''}<title>${p.title}</title><meta name="claude:search" content="${p.search}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${p.desc}"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#1b4be0">
<meta property="og:title" content="${p.title}"><meta property="og:description" content="${p.desc}"><meta property="og:image" content="${LIVE}assets/brand/share.jpg"><meta property="og:url" content="${LIVE}${p.file === 'index.html' ? '' : p.file}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/brand/favicon.svg" type="image/svg+xml"><link rel="preload" href="assets/fonts/jost.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${v('assets/css/site.css')}">${p.tool ? `<link rel="stylesheet" href="${v('assets/css/design.css')}">` : ''}</head>
<body${p.tool ? ' class="t"' : ''}><a class="skip" href="#main">Skip to the page</a>
<div class="note">Sample site by <a href="https://bigblueweb.com">Big Blue Web Services</a>. The company, people, prices and reviews are made up.</div>
<header><div class="wrap"><a class="logo" href="index.html" aria-label="American Garage Doors, home">${svg.logo}<span><span>American</span><span>Garage Doors</span></span></a>
<nav id="nav" aria-label="Main"><ul>${NAV.map(([h, t]) => `<li><a href="${h}"${h === p.file || h === p.under ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul></nav>
<a class="tel" href="${HREF}">${svg.phone}${TEL}</a><a class="btn" href="contact.html">Book a visit</a><button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button></div></header>
<main id="main">${p.body}</main>
<footer><div class="wrap g"><div><a class="logo" href="index.html" aria-label="American Garage Doors, home">${svg.logo}<span><span>American</span><span>Garage Doors</span></span></a><p>Garage door repair and new doors, from Georgetown, Kentucky.</p><a class="tel" href="${HREF}">${svg.phone}${TEL}</a><p style="margin-top:12px">Monday to Friday, 7:30 to 6. Saturday, 8 to 1.<br>Doors stuck open: call any hour.</p></div>
<div><h3>Broken</h3><ul><li><a href="repair.html">What’s wrong with it?</a></li><li><a href="springs.html">Springs and cables</a></li><li><a href="openers.html">Openers</a></li><li><a href="prices.html">Prices</a></li></ul></div>
<div><h3>New</h3><ul><li><a href="design.html">Design your door</a></li><li><a href="new-doors.html">New doors</a></li><li><a href="commercial.html">Commercial doors</a></li><li><a href="contact.html">Book a visit</a></li></ul></div>
<div><h3>Where</h3><ul>${[['lexington', 'Lexington'], ['paris', 'Paris'], ['versailles', 'Versailles'], ['frankfort', 'Frankfort'], ['winchester', 'Winchester'], ['mount-sterling', 'Mount Sterling']].map(([f, t]) => `<li><a href="${f}.html">${t}</a></li>`).join('')}</ul></div></div>
<div class="wrap end"><p>American Garage Doors is a made-up company. Website by <a href="https://bigblueweb.com">Big Blue Web Services</a>, Mount Sterling, Kentucky. Photographs from Pexels. Garage interiors and parts are 3D pictures made for this site.</p></div></footer>
<div class="callbar">${call('red', 'Call now')}<a class="btn" href="${p.tool ? '#quote' : 'design.html'}">${p.tool ? 'Get a quote' : 'Design a door'}</a></div>
${(p.js || []).map(j => `<script src="${v(`assets/js/${j}.js`)}"></script>`).join('')}<script src="${v('assets/js/site.js')}"></script>${/<form/.test(p.body) ? fs.readFileSync(path.join(__dirname, 'hot.txt'), 'utf8').trim() : ''}
</body></html>
`;
module.exports = { measure, TEL, HREF, svg, call, img, list, prices, faq, cols, steps, top, ask, form, map, page };
