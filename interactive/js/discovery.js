/* A virtual library built and solved in the visitor's browser */
const FAM = ['Benzonitrile', 'Dicyanobenzene', 'One-ring azines', 'Two-ring azines', 'Three-ring azines'], LIB = [], waiters = [];
const onLib = f => LIB.ready ? f() : waiters.push(f);
function plan() {
  const out = [], base = [[0, () => { const m = MOLS.Benzene(); m.cyano(3); return m; }, 1], [1, () => { const m = MOLS.Benzene(); m.cyano(2); m.cyano(4); return m; }, 1], [2, MOLS.Benzene, 3], [3, MOLS.Naphthalene, 3], [4, MOLS.Anthracene, 2]], seen = new Set();
  for (const [fam, mk, maxN] of base) { const m0 = mk(), CH = range(m0.a.length).filter(i => m0.nb(i).length === 2 && m0.a[i].sp !== 1);
    for (const s of CH) { const pos = CH.filter(i => i !== s), add = set => { const m = mk(); set.forEach(i => { m.a[i].el = 'n'; }); m.site = s; const q = donor('Carbazole').join(0, m, s), h = canon(q); if (!seen.has(h)) { seen.add(h); out.push({ fam, m, n: set.length + (fam === 0 ? 1 : fam === 1 ? 2 : 0), nn: set.length }); } };
      const rec = (set, k) => { if (fam < 2 || set.length) add(set); if (set.length < maxN) for (let i = k; i < pos.length; i++) if (!set.some(j => m0.nb(j).includes(pos[i]))) rec([...set, pos[i]], i + 1); }; rec([], 0); } }
  return out.flatMap(a => DONORS.flatMap((d, D) => [0, 1].map(me => ({ ...a, D, me }))));
}
{
  const jobs = plan(), bar = $('#build progress'), t = $('#build span'), box = $('#build'); let k = 0; bar.max = jobs.length;
  const run = () => { const t0 = performance.now(); while (k < jobs.length && performance.now() - t0 < 14) { const j = jobs[k++], d = donor(DONORS[j.D]), ort = j.m.nb(j.m.site).filter(i => j.m.a[i].el === 'n').length, tw = clamp(DTWIST[j.D] - 14 * ort + (j.me ? 22 : 0), 8, 89), mol = d.join(d.site, j.m, j.m.site).center(), r = huckel(mol, tw * Math.PI / 180); LIB.push({ ...j, i: LIB.length, tw, mol, s1: r.s1, dst: r.dst, f: r.f, nm: EV / r.s1 }); }
    bar.value = k; t.textContent = `Building and solving molecules: ${k.toLocaleString('en')} of ${jobs.length.toLocaleString('en')}`; if (k < jobs.length) return setTimeout(run); LIB.ready = true; t.textContent = `${LIB.length.toLocaleString('en')} molecules built and solved in your browser.`; bar.hidden = true; box.classList.add('ok'); waiters.forEach(f => f()); };
  setTimeout(run);
}
const nameOf = m => `${DONORS[m.D]} + ${m.fam < 2 ? FAM[m.fam].toLowerCase() : ['one', 'two', 'three'][m.fam - 2] + '-ring azine'}`;
const card = m => `${draw2D(m.mol, { size: 150, label: nameOf(m) })}<b><span class="sw" style="background:${nmCss(m.nm)}"></span>${Math.round(m.nm)} nm</b>Gap ${m.dst.toFixed(2)} eV<br>Brightness f = ${m.f.toFixed(3)}<br>Twist ${Math.round(m.tw)}°${m.me ? ', with methyl bumper' : ''}`;

sim('discovery-1', (host, goal) => {
  const g = el('<div class="two"><div class="col"></div><div class="col"></div></div>'); host.append(g); const [l, r] = g.children; let sel = null, pts = [], pass = [];
  const lg = v => Math.log10(Math.max(v, 1e-4)), S = stage(l, .74, (x, w, h) => { const L = 46, B = 42, X = v => L + v / .7 * (w - L - 12), Y = v => h - B - (lg(v) + 4) / 4 * (h - B - 12); x.fillStyle = '#d9cff0'; x.strokeStyle = '#3d2f66'; x.lineWidth = 1; x.font = '500 12.5px Inter,system-ui,sans-serif'; x.textAlign = 'center';
    for (let v = 0; v <= .7; v += .1) { x.fillText(v > .69 ? '≥0.7' : v.toFixed(1), X(v) - (v > .69 ? 8 : 0), h - B + 18); } x.textAlign = 'right'; for (let e = -4; e <= 0; e++) { const y = Y(10 ** e); x.beginPath(); x.moveTo(L, y); x.lineTo(w - 12, y); x.stroke(); x.fillText(e ? pow10(e) : '1', L - 6, y + 4); } x.textAlign = 'center'; x.fillText('Singlet–triplet gap (eV): smaller is better', L + (w - L) / 2, h - 6); x.save(); x.translate(12, (h - B) / 2); x.rotate(-Math.PI / 2); x.fillText('Brightness f', 0, 0); x.restore();
    x.fillStyle = 'rgba(255,255,255,.09)'; x.fillRect(X(0), 12, X(a.v) - X(0), Y(b.v) - 12); pts = LIB.map(m => [X(Math.min(m.dst, .7)), Y(m.f)]); const ok = new Set(pass);
    LIB.forEach((m, i) => { if (!ok.has(m)) { x.fillStyle = 'rgba(150,135,190,.28)'; x.fillRect(pts[i][0] - 1.5, pts[i][1] - 1.5, 3, 3); } }); for (const m of pass) { const [px, py] = pts[m.i]; x.beginPath(); x.arc(px, py, 4.5, 0, 7); x.fillStyle = nmCss(m.nm); x.fill(); } if (sel) { const [px, py] = pts[sel.i]; x.beginPath(); x.arc(px, py, 9, 0, 7); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(); } }, 'Every molecule plotted by gap and brightness'); S.c.classList.add('draw'); S.c.style.touchAction = 'pan-y';
  l.append(el('<p class="cap">Each dot is one molecule, in the colour it would absorb. Click a dot to see it.</p>'));
  const a = slider(r, { label: 'Largest gap allowed', min: .02, max: .7, step: .01, val: .7, fmt: v => v.toFixed(2) + ' eV', on: upd }), b = slider(r, { label: 'Least brightness allowed', min: .0001, max: .5, log: true, val: .0001, fmt: v => v < .01 ? v.toFixed(4) : v.toFixed(2), on: upd }), c = slider(r, { label: 'Centre of colour window', min: 320, max: 620, step: 5, val: 450, fmt: v => v + ' nm', on: upd }), d = slider(r, { label: 'Width of colour window', min: 10, max: 400, step: 5, val: 400, fmt: v => '± ' + v / 2 + ' nm', on: upd });
  const fu = el('<div class="funnel"></div>'), cd = el('<div class="card" style="min-height:240px"></div>'); r.append(fu); l.append(cd);
  function upd() { filter(); goal(pass.length > 0 && pass.length <= 10 && a.v <= .2 && b.v >= .05); }
  function filter() { if (!LIB.ready) return; const s1 = LIB.filter(m => m.dst <= a.v || a.v >= .7), s2 = s1.filter(m => m.f >= b.v || b.v <= .00011); pass = s2.filter(m => d.v >= 400 || Math.abs(m.nm - c.v) <= d.v / 2); const mx = Math.sqrt(LIB.length); fu.innerHTML = [['Whole library', LIB], ['Small gap', s1], ['and bright', s2], ['and right colour', pass]].map(([n, q]) => `<div><span>${n}</span><i style="width:${Math.sqrt(q.length) / mx * 100}%"></i><b>${q.length}</b></div>`).join(''); if (!sel || !pass.includes(sel)) sel = [...pass].sort((p, q) => q.f - p.f)[0] || null; show(); }
  function show() { cd.innerHTML = sel ? `<p class="cap" style="margin-bottom:4px">${nameOf(sel)}</p>` + card(sel) : '<b>No molecule passes.</b>Loosen one of the limits.'; S.draw(); }
  S.c.addEventListener('click', e => { const [x, y] = S.at(e); let bd = 400, s = null; for (const m of pass) { const D = (pts[m.i][0] - x) ** 2 + (pts[m.i][1] - y) ** 2; if (D < bd) { bd = D; s = m; } } if (s) { sel = s; show(); } });
  onLib(() => filter());
});

sim('discovery-2', (host, goal) => {
  const g = el('<div class="two" style="grid-template-columns:minmax(0,1fr) minmax(0,1.7fr)"><div class="col"></div><div><p class="cap" style="margin-bottom:10px">Your top six, best first</p><div class="cards" aria-live="polite"></div></div></div>'); if (innerWidth < 860) g.style.gridTemplateColumns = 'minmax(0,1fr)'; host.append(g); const l = g.children[0], cards = $('.cards', g), f = v => ['ignore', 'a little', 'matters', 'important', 'vital'][v];
  const o = on => ({ min: 0, max: 4, fmt: f, on }), a = slider(l, { label: 'Small gap', val: 2, ...o(user) }), b = slider(l, { label: 'High brightness', val: 2, ...o(user) }), c = slider(l, { label: 'Right colour', val: 0, ...o(user) }), t = slider(l, { label: 'Colour wanted', min: 330, max: 600, step: 5, val: 460, fmt: v => v + ' nm', on: user }), dv = slider(l, { label: 'Variety in the shortlist', val: 1, ...o(user) });
  const st = stats(l, ['Average gap', 'Average f', 'Off target by']);
  function user() { const s = rank(); if (s) goal(s.every(m => Math.abs(m.nm - 460) <= 15 && m.dst < .2) && t.v >= 445 && t.v <= 475 && new Set(s.map(m => m.fam + '|' + m.D)).size >= 4); }
  function rank() { if (!LIB.ready) return; const sc = m => -a.v * m.dst / .25 + b.v * (Math.log10(Math.max(m.f, 1e-4)) + 4) / 3 - c.v * Math.abs(m.nm - t.v) / 40, L = LIB.map(m => [sc(m), m]), s = []; while (s.length < 6) { let bs = -1e9, bm; for (const [v, m] of L) { if (s.includes(m)) continue; let p = v; for (const q of s) p -= dv.v * .5 * ((q.D === m.D) + (q.fam === m.fam)); if (p > bs) { bs = p; bm = m; } } s.push(bm); }
    cards.innerHTML = s.map(m => `<div class="card">${card(m)}</div>`).join(''); const av = k => s.reduce((q, m) => q + k(m), 0) / 6; st(av(m => m.dst).toFixed(2) + ' eV', av(m => m.f).toFixed(2), Math.round(av(m => Math.abs(m.nm - t.v))) + ' nm'); return s; }
  onLib(rank);
});

sim('discovery-3', (host, goal) => {
  const P = [['Gap', m => m.dst, v => v.toFixed(2), 'Singlet–triplet gap (eV)', .7], ['Brightness', m => m.f, v => v.toFixed(2), 'Oscillator strength f', .8], ['Colour', m => m.nm, v => Math.round(v), 'S₁ wavelength (nm)', 650]]; let p = 0, sel = null, avg;
  const top = el('<div class="row" style="margin-bottom:14px"></div>'), g = el('<div class="two"><div class="scroll"></div><div class="col"></div></div>'); host.append(top, g); const [l, r] = g.children; seg(top, 'Property', P.map(q => q[0]), i => { p = i; draw(); });
  const ch = chart(r, { h: 250, label: 'Spread of the property' }), say = el('<p class="say" aria-live="polite"></p>'); r.append(say);
  const cell = (D, F) => LIB.filter(m => m.D === D && m.fam === F), mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  function draw() { const [, f, fm] = P[p]; avg = DONORS.map((_, D) => FAM.map((_, F) => mean(cell(D, F).map(f)))); const all = avg.flat(), lo = Math.min(...all), hi = Math.max(...all);
    l.innerHTML = `<table class="heat"><thead><tr><th></th>${FAM.map(n => `<th>${n}</th>`).join('')}</tr></thead><tbody>${DONORS.map((d, D) => `<tr><th>${d}</th>${FAM.map((n, F) => { const v = avg[D][F], t = .08 + .87 * (v - lo) / (hi - lo); return `<td><button type="button" data-d="${D}" data-f="${F}" aria-pressed="${!!sel && sel[0] === D && sel[1] === F}" aria-label="${d} with ${n}, average ${fm(v)}" style="background:${rampCss(t)};color:${inkOn(t)}">${fm(v)}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table>`; hist(); }
  function hist() { const [, f, fm, lab, mx] = P[p], lo = p === 2 ? 300 : 0, n = 28, H = L => { const h = Array(n).fill(0); L.forEach(m => h[clamp(Math.floor((f(m) - lo) / (mx - lo) * n), 0, n - 1)]++); return h.flatMap((v, i) => { const y = v / L.length * 100, a = lo + i / n * (mx - lo), b = lo + (i + 1) / n * (mx - lo); return [[a, y], [b, y]]; }); }, A = H(LIB), B = sel ? H(cell(...sel)) : []; const my = Math.max(...A.map(q => q[1]), ...B.map(q => q[1]), 10);
    ch.set({ x: { label: lab, min: lo, max: mx }, y: { label: 'Share of molecules (%)', min: 0, max: Math.ceil(my / 10) * 10 }, lines: [{ name: 'Whole library', p: A, c: '#a79bc2', fill: '#a79bc2', w: 1.5 }, { name: sel ? 'Chosen pairing' : 'Chosen pairing (none yet)', p: B, c: 'var(--a)', fill: 'var(--a)', w: 2 }] });
    if (!sel) { say.textContent = 'Click a square to see how that pairing compares with everything else.'; return; } const L = cell(...sel); say.innerHTML = `<strong>${DONORS[sel[0]]} with ${FAM[sel[1]].toLowerCase()}:</strong> ${L.length} molecules, averaging ${fm(mean(L.map(f)))} against ${fm(mean(LIB.map(f)))} for the library.`; }
  l.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sel = [+b.dataset.d, +b.dataset.f]; draw(); $(`[data-d="${sel[0]}"][data-f="${sel[1]}"]`, l).focus(); const c = DONORS.map((_, D) => FAM.map((_, F) => mean(cell(D, F).map(P[2][1])))); goal(c[sel[0]][sel[1]] === Math.max(...c.flat())); });
  onLib(draw);
});
