/* AURA Interactive Lab: shared controls, charts, colour science and goals. No dependencies. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const range = n => Array.from({ length: n }, (_, i) => i);
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const css = name => getComputedStyle(document.body).getPropertyValue(name).trim();
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const pow10 = n => '10' + (n < 0 ? '⁻' : '') + String(Math.abs(n)).split('').map(d => SUP[d]).join('');
const sci = (v, d = 1) => { if (!(v > 0)) return '0'; let e = Math.floor(Math.log10(v)), m = v / 10 ** e; if (+m.toFixed(d) >= 10) { m /= 10; e++; } return `${m.toFixed(d)} × ${pow10(e)}`; };
/* Small seeded random generator, so that a reload shows the same example */
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/* ---------- controls ---------- */
let uid = 0;
function slider(host, { label, min, max, step = 1, val, fmt = v => v, log = false, on = () => {} }) {
  const id = 'c' + ++uid, enc = v => log ? Math.log10(v) : v, dec = v => log ? 10 ** v : v;
  const e = el(`<div class="sl"><label for="${id}">${label}</label><output for="${id}"></output><input type="range" id="${id}" min="${enc(min)}" max="${enc(max)}" step="${log ? .02 : step}" value="${enc(val)}"></div>`);
  const i = $('input', e), o = $('output', e);
  const show = () => { o.textContent = fmt(dec(+i.value)); i.setAttribute('aria-valuetext', o.textContent); i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%'); };
  i.addEventListener('input', () => { show(); on(dec(+i.value)); });
  show(); host.append(e);
  return { el: e, get v() { return dec(+i.value); }, set v(x) { i.value = enc(x); show(); }, set off(b) { i.disabled = b; e.classList.toggle('dim', b); } };
}
function seg(host, label, names, on, cur = 0) {
  const w = el(`<div class="seg" role="group" aria-label="${label}"></div>`), o = { v: cur, set(i) { o.v = i; bs.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); } };
  const bs = names.map((n, i) => { const b = el(`<button type="button" aria-pressed="${i === cur}">${n}</button>`); b.onclick = () => { o.set(i); on(i); }; w.append(b); return b; });
  host.append(w); o.el = w; return o;
}
function btn(host, text, on, cls = '') { const b = el(`<button type="button" class="btn ${cls}">${text}</button>`); b.onclick = on; host.append(b); return b; }
function stats(host, names) {
  const w = el(`<dl class="stats">${names.map(n => `<div><dt>${n}</dt><dd></dd></div>`).join('')}</dl>`), d = [...w.querySelectorAll('dd')];
  host.append(w); return (...v) => v.forEach((x, i) => { if (d[i].innerHTML !== String(x)) d[i].innerHTML = x; });
}

/* Canvas that follows its box and the screen's pixel density. draw(ctx, w, h) */
function stage(host, ratio, draw, label, minH = 0) {
  const c = el(`<canvas class="stage" role="img" aria-label="${label}"></canvas>`); host.append(c);
  const x = c.getContext('2d'), s = { c, x, w: 0, h: 0, draw() { if (s.w) { x.setTransform(s.k, 0, 0, s.k, 0, 0); x.clearRect(0, 0, s.w, s.h); draw(x, s.w, s.h); } } };
  const fit = () => { const w = c.clientWidth; if (!w || w === s.w) return; s.w = w; s.h = Math.max(minH, Math.round(w * ratio)); s.k = Math.min(2, devicePixelRatio || 1); c.style.height = s.h + 'px'; c.width = s.w * s.k; c.height = s.h * s.k; };
  s.ro = new ResizeObserver(() => { fit(); s.draw(); }); s.ro.observe(c); fit(); // first paint comes with the observer, once the simulation is set up
  s.at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * s.w, (e.clientY - r.top) / r.height * s.h]; };
  return s;
}
/* Calls fn(dt) each frame while node is on screen and playing */
function player(node, fn, auto = true) {
  let on = auto && !calm.matches, seen = false, last = 0, id = 0;
  const tick = t => { id = 0; if (!on || !seen) return; const dt = clamp((t - last) / 1000, 0, .05); last = t; fn(dt); go(); };
  const go = () => { if (!id && on && seen) id = requestAnimationFrame(tick); };
  const io = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; last = performance.now(); go(); }); io.observe(node);
  return { io, get on() { return on; }, set on(v) { on = v; last = performance.now(); go(); } };
}
function playBtn(host, p, names = ['Play', 'Pause'], cls = '') { const b = btn(host, names[+p.on], () => { p.on = !p.on; b.textContent = names[+p.on]; }, cls); return b; }

/* ---------- SVG chart with hover read-out ---------- */
function ticks(a, b, n) { const r = (b - a) / n, m = 10 ** Math.floor(Math.log10(r)), q = r / m, s = (q > 5 ? 10 : q > 2 ? 5 : q > 1 ? 2 : 1) * m, o = []; for (let i = Math.ceil(a / s - 1e-9); i * s <= b + s * 1e-6; i++) o.push(+(i * s).toPrecision(8)); return o; }
function chart(host, { h = 260, label = 'Chart' } = {}) {
  const box = el(`<div class="chart"><svg role="img" aria-label="${label}" height="${h}"></svg><div class="key"></div><div class="tip" hidden></div></div>`); host.append(box);
  const svg = $('svg', box), key = $('.key', box), tip = $('.tip', box); let sp, X, Y, W = 0;
  const L = 54, Rr = 14, T = 14, B = 44, pid = 'clip' + ++uid;
  const scale = (a, p, q) => a.log ? v => p + (Math.log10(Math.max(v, 1e-300)) - Math.log10(a.min)) / (Math.log10(a.max) - Math.log10(a.min)) * (q - p) : v => p + (v - a.min) / (a.max - a.min) * (q - p);
  const tk = (a, n) => a.log ? (() => { const lo = Math.ceil(Math.log10(a.min) - 1e-9), hi = Math.floor(Math.log10(a.max) + 1e-9), s = Math.max(1, Math.ceil((hi - lo) / n)); return range(Math.floor((hi - lo) / s) + 1).map(i => 10 ** (lo + i * s)); })() : ticks(a.min, a.max, n);
  const lab = (a, v) => a.fmt ? a.fmt(v) : a.log ? (v >= .01 && v < 1e4 ? String(+v.toPrecision(2)) : pow10(Math.round(Math.log10(v)))) : String(v).replace('-', '−');
  function draw() {
    if (!sp || !W) return;
    X = scale(sp.x, L, W - Rr); Y = scale(sp.y, h - B, T);
    let o = `<defs><clipPath id="${pid}"><rect x="${L}" y="${T}" width="${W - L - Rr}" height="${h - B - T}"/></clipPath></defs>`;
    for (const v of tk(sp.y, 5)) o += `<path class="gr" d="M${L} ${Y(v)}H${W - Rr}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${lab(sp.y, v)}</text>`;
    for (const v of tk(sp.x, Math.max(3, W / 90))) o += `<text x="${X(v)}" y="${h - B + 18}" text-anchor="middle">${lab(sp.x, v)}</text>`;
    o += `<path class="ax" d="M${L} ${h - B}H${W - Rr}"/><text class="al" x="${(L + W - Rr) / 2}" y="${h - 6}" text-anchor="middle">${sp.x.label}</text><text class="al" transform="translate(13 ${(T + h - B) / 2}) rotate(-90)" text-anchor="middle">${sp.y.label}</text><g clip-path="url(#${pid})">`;
    for (const b of sp.bands || []) o += `<rect x="${X(b.a)}" y="${T}" width="${Math.max(0, X(b.b) - X(b.a))}" height="${h - B - T}" fill="${b.c}" shape-rendering="crispEdges" opacity="${b.o ?? .12}"/>`;
    for (const s of sp.lines || []) { if (!s.p.length) continue; let d = ''; for (let i = 0; i < s.p.length; i++) d += (i ? 'L' : 'M') + X(s.p[i][0]).toFixed(1) + ' ' + clamp(Y(s.p[i][1]), -999, 9999).toFixed(1);
      if (s.fill) o += `<path d="${d}L${X(s.p.at(-1)[0]).toFixed(1)} ${h - B}L${X(s.p[0][0]).toFixed(1)} ${h - B}Z" fill="${s.fill}" opacity="${s.fo ?? .25}"/>`;
      o += `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="${s.w || 2.5}" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="6 5"' : ''}/>`; }
    for (const v of sp.marks || []) o += `<path d="M${X(v.x)} ${T}V${h - B}" stroke="${v.c || 'var(--mute)'}" stroke-width="1.5" stroke-dasharray="4 4"/>${v.t ? `<text x="${X(v.x) + (X(v.x) > W * .7 ? -6 : 6)}" y="${T + 12}" text-anchor="${X(v.x) > W * .7 ? 'end' : 'start'}">${v.t}</text>` : ''}`;
    o += '</g>';
    for (const d of sp.dots || []) o += `<circle cx="${X(d.x)}" cy="${clamp(Y(d.y), T, h - B)}" r="${d.r || 6}" fill="${d.c}" stroke="#fff" stroke-width="2"/>`;
    o += `<g class="hv"></g>`; svg.innerHTML = o; svg.setAttribute('viewBox', `0 0 ${W} ${h}`);
    const names = (sp.lines || []).filter(s => s.name); const k = names.length > 1 ? names.map(s => `<span><i style="${s.dash ? `background:repeating-linear-gradient(90deg,${s.c} 0 6px,transparent 6px 10px)` : `background:${s.c}`}"></i>${s.name}</span>`).join('') : '';
    if (key.innerHTML !== k) key.innerHTML = k;
  }
  svg.addEventListener('pointermove', e => {
    if (!sp) return; const r = svg.getBoundingClientRect(), px = e.clientX - r.left, g = $('.hv', svg); const ls = (sp.lines || []).filter(s => s.name && s.p.length);
    if (px < L || px > W - Rr || !ls.length) { tip.hidden = true; g.innerHTML = ''; return; }
    const f = sp.x.log ? 10 ** lerp(Math.log10(sp.x.min), Math.log10(sp.x.max), (px - L) / (W - Rr - L)) : lerp(sp.x.min, sp.x.max, (px - L) / (W - Rr - L));
    let t = `<b>${sp.x.tip ? sp.x.tip(f) : +f.toPrecision(3)}</b>`, m = `<path d="M${px} ${T}V${h - B}" stroke="var(--mute)"/>`, any = 0;
    for (const s of ls) { let b = s.p[0]; for (const q of s.p) if (Math.abs(X(q[0]) - px) < Math.abs(X(b[0]) - px)) b = q; if (Math.abs(X(b[0]) - px) > 30) continue; any = 1; t += `<span>${s.name}: ${sp.y.tip ? sp.y.tip(b[1]) : +b[1].toPrecision(3)}</span>`; const y = Y(b[1]); if (y > T && y < h - B) m += `<circle cx="${X(b[0])}" cy="${y}" r="4" fill="${s.c}"/>`; }
    g.innerHTML = any ? m : ''; tip.innerHTML = t; tip.hidden = !any; tip.style.left = clamp(px + 12, 0, W - tip.offsetWidth - 4) + 'px';
  });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; const g = $('.hv', svg); if (g) g.innerHTML = ''; });
  const ro = new ResizeObserver(() => { if (box.clientWidth !== W) { W = box.clientWidth; draw(); } }); ro.observe(box);
  return { box, ro, set(s) { sp = s; W = box.clientWidth; draw(); } };
}

/* ---------- colour science ---------- */
/* CIE 1931 colour matching functions, analytic fits of Wyman, Sloan and Shirley (2013) */
const pw = (x, m, a, b) => Math.exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2);
const cmf = l => [1.056 * pw(l, 599.8, 37.9, 31) + .362 * pw(l, 442, 16, 26.7) - .065 * pw(l, 501.1, 20.4, 26.2), .821 * pw(l, 568.8, 46.9, 40.5) + .286 * pw(l, 530.9, 16.3, 31.1), 1.217 * pw(l, 437, 11.8, 36) + .681 * pw(l, 459, 26, 13.8)];
const xyzOf = f => { let s = [0, 0, 0]; for (let l = 380; l <= 780; l += 2) { const p = f(l), c = cmf(l); s = s.map((v, i) => v + c[i] * p); } return s; };
const xyOf = f => { const [X, Y, Z] = xyzOf(f), t = X + Y + Z || 1; return [X / t, Y / t]; };
function rgbOfXY(x, y) { const X = x / y, Z = (1 - x - y) / y; let c = [3.2406 * X - 1.5372 - .4986 * Z, -.9689 * X + 1.8758 + .0415 * Z, .0557 * X - .204 + 1.057 * Z]; const lo = Math.min(...c, 0); c = c.map(v => v - lo); const m = Math.max(...c); return c.map(v => Math.round(255 * (v / m <= .0031308 ? 12.92 * v / m : 1.055 * (v / m) ** (1 / 2.4) - .055))); }
const rgbNm = nm => { const [x, y] = xyOf(l => Math.exp(-.5 * ((l - clamp(nm, 420, 640)) / 8) ** 2)); return rgbOfXY(x, y); };
const nmCache = new Map();
const nmRgb = nm => { const k = Math.round(nm); if (!nmCache.has(k)) nmCache.set(k, rgbNm(k)); return nmCache.get(k); };
const nmCss = (nm, a = 1) => nm > 780 ? `rgba(70,16,24,${a})` : nm < 380 ? `rgba(120,96,190,${a})` : `rgba(${nmRgb(nm).join(',')},${a})`;
const EV = 1239.842;
/* sequential ramp for maps: pale to deep indigo; t in 0..1 */
const RAMP = [[247, 244, 252], [198, 219, 239], [92, 175, 196], [30, 118, 160], [44, 52, 120], [30, 16, 64]];
const ramp = t => { t = clamp(t, 0, 1) * (RAMP.length - 1); const i = Math.min(RAMP.length - 2, Math.floor(t)), f = t - i; return RAMP[i].map((v, k) => Math.round(lerp(v, RAMP[i + 1][k], f))); };
const rampCss = t => `rgb(${ramp(t).join(',')})`;
const inkOn = t => t > .52 ? '#fff' : '#1e1040';

/* ---------- goals, remembered on this device ---------- */
const store = { get() { try { return JSON.parse(localStorage.getItem('aura-lab') || '{}'); } catch { return {}; } }, add(id) { const s = store.get(); s[id] = 1; try { localStorage.setItem('aura-lab', JSON.stringify(s)); } catch { /* private window: goals last for this visit */ } } };
function goal(id) {
  const g = $('#' + id + ' .goal'); let done = !!store.get()[id]; const st = $('b', g);
  const show = () => { g.classList.toggle('done', done); st.textContent = done ? 'Goal reached' : 'Goal'; };
  show();
  return ok => { if (ok && !done) { done = true; store.add(id); show(); dispatchEvent(new Event('goal')); } };
}
/* Starts one simulation; a failure in one leaves the others working */
function sim(id, fn) { const host = $('#' + id + ' .body'); try { fn(host, goal(id)); } catch (e) { console.error(id, e); host.innerHTML = '<p class="oops">This simulation could not start in your browser. The others on the page still work.</p>'; } }
{
  const tabs = [...document.querySelectorAll('#tabs a[data-n]')], mark = () => { const s = store.get(); tabs.forEach(a => { const n = range(3).filter(i => s[a.dataset.n + '-' + (i + 1)]).length; a.style.setProperty('--f', n / 3); a.setAttribute('aria-label', `${a.title}, ${n} of 3 goals reached`); }); };
  mark(); addEventListener('goal', mark);
}
