sim('ai-1', (host, goal) => {
  const NAMES = ['Naphthalene', 'Anthracene', 'Phenanthrene', 'Pyrene', 'Biphenyl', 'Carbazole', 'Phenoxazine', 'Phenothiazine', 'Diphenylamine'];
  const make = n => n in MOLS ? MOLS[n]() : donor(n).center(), M = NAMES.map(make), BITS = 256, pick = [5, 6]; let rad = 1, at = 0;
  const g = el('<div class="two"><div class="col"><div class="two even" id="pair" style="gap:14px"></div></div><div class="col"></div></div>'); host.append(g); const [l, r] = g.children, pair = $('#pair', g);
  const box = [0, 1].map(k => { const d = el(`<div class="col"><select class="btn" aria-label="Molecule ${k ? 'B' : 'A'}">${NAMES.map((n, i) => `<option value="${i}" ${i === pick[k] ? 'selected' : ''}>${n}</option>`).join('')}</select><div></div></div>`); $('select', d).onchange = e => { pick[k] = +e.target.value; if (!k) at = 0; draw(true); }; pair.append(d); return d.lastElementChild; });
  slider(l, { label: 'How far each atom looks around', min: 0, max: 3, val: 1, fmt: v => v + (v === 1 ? ' bond' : ' bonds'), on: v => { rad = v; draw(true); } });
  r.append(el('<p class="cap">The fingerprint: 256 switches, turned on by the patterns found</p>')); const bits = el('<div class="bits" role="img" aria-label="Fingerprint bits"></div>'); r.append(bits); bits.innerHTML = '<i></i>'.repeat(BITS);
  r.append(el('<p class="cap"><span class="sw" style="background:var(--a)"></span>only A &nbsp; <span class="sw" style="background:var(--b)"></span>only B &nbsp; <span class="sw" style="background:var(--deep)"></span>both</p>'));
  const st = stats(r, ['Patterns in A', 'Patterns in B', 'Similarity']), say = el('<p class="say" aria-live="polite"></p>'); r.append(say); onAtom(box[0], i => { at = i; draw(); });
  const fp = m => { const L = morgan(m, rad), s = new Set(); L.forEach(a => a.forEach(h => s.add(h % BITS))); return s; };
  function draw(user) {
    const [A, B] = pick.map(i => M[i]), a = fp(A), b = fp(B), env = envAtoms(A, at, rad), now = morgan(A, rad)[rad][at] % BITS;
    box[0].innerHTML = draw2D(A, { size: 230, hi: env, focus: at, tone: '#f59e0b', pick: i => `${EL[A.a[i].el].sym} atom ${i + 1}` }); box[1].innerHTML = draw2D(B, { size: 230 });
    [...bits.children].forEach((e, i) => { e.className = (a.has(i) ? b.has(i) ? 'pq' : 'p' : b.has(i) ? 'q2' : '') + (i === now ? ' now' : ''); });
    const c = [...a].filter(x => b.has(x)).length, t = c / (a.size + b.size - c); st(a.size, b.size, Math.round(t * 100) + '%');
    say.innerHTML = `The highlighted atom of A sees ${env.size} atom${env.size > 1 ? 's' : ''} and switches on bit ${now + 1}. Click other atoms to compare: atoms in the same surroundings switch on the same bit.`;
    if (user) goal(pick[0] !== pick[1] && rad >= 2 && t >= .5);
  }
  draw();
});

sim('ai-2', (host, goal) => {
  const g = el('<div class="two"><div class="col"></div><div class="col"></div></div>'); host.append(g); const [l, r] = g.children;
  // Ground truth: carbazole joined to a phenyl acceptor, solved by the quantum engine for each twist and acceptor strength
  const D = donor('Carbazole'), A = MOLS.Naphthalene(), mol = D.join(D.site, A, 2), GX = 13, GY = 9, T = range(GY).map(j => range(GX).map(i => huckel(mol, i / (GX - 1) * Math.PI / 2, .2 + j / (GY - 1) * .8).dst));
  const truth = (u, v) => { const x = clamp(u, 0, 1) * (GX - 1), y = clamp(v, 0, 1) * (GY - 1), i = Math.min(GX - 2, x | 0), j = Math.min(GY - 2, y | 0); return lerp(lerp(T[j][i], T[j][i + 1], x - i), lerp(T[j + 1][i], T[j + 1][i + 1], x - i), y - j); }, MAX = Math.max(...T.flat());
  let view = 0, data, val, net, ep, hist, R; const W = 56, H = 40, off = document.createElement('canvas'); off.width = W; off.height = H; const ox = off.getContext('2d');
  seg(l, 'Map to show', ['What the network thinks', 'The true answer', 'Its mistakes'], i => { view = i; st.draw(); });
  const st = stage(l, .72, (x, w, h) => {
    const im = ox.createImageData(W, H), P = 30; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i / (W - 1), v = 1 - j / (H - 1), t = truth(u, v) / MAX, p = view === 1 ? t : net.f(u, v), c = view === 2 ? [[255, 255, 255], [226, 59, 78]].reduce((a, b) => a.map((q, k) => Math.round(lerp(q, b[k], clamp(Math.abs(p - t) * 6, 0, 1))))) : ramp(p), k = (j * W + i) * 4; im.data.set([...c, 255], k); }
    ox.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(off, P, 0, w - P, h - P);
    for (const d of data) { x.beginPath(); x.arc(P + d.u * (w - P), (1 - d.v) * (h - P), 5, 0, 7); x.fillStyle = rampCss(clamp(d.y, 0, 1)); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(); x.strokeStyle = '#1e1040'; x.lineWidth = 1.2; x.stroke(); }
    x.fillStyle = '#1e1040'; x.font = '500 13px Inter,system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('Twist between the two halves (0° to 90°)', P + (w - P) / 2, h - 9); x.save(); x.translate(18, (h - P) / 2); x.rotate(-Math.PI / 2); x.fillText('Electron pull of the acceptor', 0, 0); x.restore();
  }, 'Map of the predicted energy gap'); st.c.classList.add('pale'); st.c.style.background = '#fff';
  l.append(el(`<p class="cap"><span style="display:inline-block;width:110px;height:10px;border-radius:9px;vertical-align:0;background:linear-gradient(90deg,${range(6).map(i => rampCss(i / 5)).join()})"></span> singlet–triplet gap, 0 to ${MAX.toFixed(2)} eV. Dots are the training molecules.</p>`));
  const sn = slider(r, { label: 'Molecules to learn from', min: 6, max: 120, step: 2, val: 20, on: reset }), sh = slider(r, { label: 'Neurons in each hidden layer', min: 2, max: 16, val: 8, on: reset }), sz = slider(r, { label: 'Measurement noise', min: 0, max: .2, step: .01, val: .06, fmt: v => v.toFixed(2) + ' eV', on: reset });
  const row = el('<div class="row"></div>'); r.append(row); let go;
  const ch = chart(r, { h: 210, label: 'Error during training' }), sd = stats(r, ['Passes over the data', 'Error on training data', 'Error on new molecules']);
  class Net { // two hidden layers, tanh, trained with Adam
    constructor(h, r) { this.s = [2, h, h, 1]; this.w = range(3).map(l => Float64Array.from({ length: (this.s[l] + 1) * this.s[l + 1] }, () => gauss(r) * Math.sqrt(1.6 / this.s[l]))); this.m = this.w.map(w => new Float64Array(w.length)); this.q = this.w.map(w => new Float64Array(w.length)); this.t = 0; }
    fwd(u, v) { let a = [u * 2 - 1, v * 2 - 1]; this.a = [a]; for (let l = 0; l < 3; l++) { const n = this.s[l], o = []; for (let j = 0; j < this.s[l + 1]; j++) { let s = this.w[l][j * (n + 1) + n]; for (let i = 0; i < n; i++) s += this.w[l][j * (n + 1) + i] * a[i]; o.push(l < 2 ? Math.tanh(s) : s); } a = o; this.a.push(a); } return a[0]; }
    f(u, v) { return this.fwd(u, v); }
    step(D, lr = .012) { const G = this.w.map(w => new Float64Array(w.length)); for (const d of D) { let e = [2 * (this.fwd(d.u, d.v) - d.y) / D.length]; for (let l = 2; l >= 0; l--) { const n = this.s[l], a = this.a[l], p = new Float64Array(n); e.forEach((g, j) => { for (let i = 0; i < n; i++) { G[l][j * (n + 1) + i] += g * a[i]; p[i] += g * this.w[l][j * (n + 1) + i]; } G[l][j * (n + 1) + n] += g; }); e = [...p].map((q, i) => q * (1 - a[i] ** 2)); } }
      this.t++; this.w.forEach((w, l) => { for (let i = 0; i < w.length; i++) { const g = G[l][i], m = this.m[l][i] = .9 * this.m[l][i] + .1 * g, q = this.q[l][i] = .999 * this.q[l][i] + .001 * g * g; w[i] -= lr * m / (1 - .9 ** this.t) / (Math.sqrt(q / (1 - .999 ** this.t)) + 1e-8); } }); }
  }
  const err = D => Math.sqrt(D.reduce((s, d) => s + (net.f(d.u, d.v) - d.y) ** 2, 0) / D.length) * MAX;
  function reset() { R = rng(7); const mk = z => { const u = R(), v = R(); return { u, v, y: truth(u, v) / MAX + z * gauss(R) / MAX }; }; data = range(sn.v).map(() => mk(sz.v)); val = range(150).map(() => mk(0)); net = new Net(sh.v, rng(3)); ep = 0; hist = []; log(); show(); }
  const log = () => hist.push([ep + 1, err(data), err(val)]);
  function show() { st.draw(); ch.set({ x: { label: 'Passes over the data', min: 1, max: 5000, log: true }, y: { label: 'Error (eV)', min: .005, max: 1, log: true }, lines: [{ name: 'Training data', p: hist.map(h => [h[0], h[1]]), c: 'var(--b)' }, { name: 'New molecules', p: hist.map(h => [h[0], h[2]]), c: 'var(--a)' }] }); const h = hist.at(-1); sd(ep, h[1].toFixed(3) + ' eV', h[2].toFixed(3) + ' eV'); }
  reset();
  const pl = player(host, () => { if (ep >= 5000) { pl.on = false; go.textContent = 'Train'; return; } for (let k = 0; k < 12; k++) { net.step(data); ep++; } log(); show(); goal(hist.at(-1)[2] < .03); }, false);
  go = btn(row, 'Train', () => { if (ep >= 5000) reset(); pl.on = !pl.on; go.textContent = pl.on ? 'Pause' : 'Train'; }, 'main'); btn(row, 'Start again', () => { pl.on = false; go.textContent = 'Train'; reset(); });
});

sim('ai-3', (host, goal) => {
  const GX = 34, GY = 24, N = 10; let seed = 11, truth, you, ai, over, best;
  const g = el('<div class="two even"><div class="col"><p class="cap" style="min-height:2.9em"><b>You.</b> Click or tap the map to make a molecule and measure it.</p></div><div class="col"><p class="cap" style="min-height:2.9em"><b>The AI.</b> It moves when you do. Dark areas are where it expects brightness.</p></div></div>'); host.append(g); const [l, r] = g.children;
  const P = (x, w, h, d, f, stars) => { const cw = w / GX, chh = h / GY; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const v = f(i, j); x.fillStyle = v == null ? '#efe9f8' : rampCss(v); { const X = Math.floor(i * cw), Y = Math.floor(j * chh); x.fillRect(X, Y, Math.ceil((i + 1) * cw) - X, Math.ceil((j + 1) * chh) - Y); }; }
    d.forEach((p, k) => { const X = (p.i + .5) * cw, Y = (p.j + .5) * chh; x.beginPath(); x.arc(X, Y, 14, 0, 7); x.fillStyle = rampCss(p.y); x.fill(); x.lineWidth = k === d.length - 1 ? 4 : 2; x.strokeStyle = k === d.length - 1 ? '#f59e0b' : '#fff'; x.stroke(); x.fillStyle = inkOn(p.y); x.font = '600 11.5px Inter,system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(Math.round(p.y * 100), X, Y + 4); });
    if (stars) { const X = (best.i + .5) * cw, Y = (best.j + .5) * chh; x.beginPath(); x.arc(X, Y, 21, 0, 7); x.strokeStyle = '#f59e0b'; x.lineWidth = 3; x.setLineDash([5, 4]); x.stroke(); x.setLineDash([]); } };
  const A = stage(l, .7, (x, w, h) => truth && P(x, w, h, you, (i, j) => over ? truth[j][i] : null, over), 'Your experiments'), B = stage(r, .7, (x, w, h) => truth && P(x, w, h, ai, (i, j) => over ? truth[j][i] : clamp(gp.mu[j * GX + i], 0, 1), over), 'The AI’s experiments and its prediction'); A.c.classList.add('draw'); A.c.tabIndex = 0; let cur = [17, 12];
  const st1 = stats(l, ['Experiments left', 'Your best']), st2 = stats(r, ['Best found by the AI']), row = el('<div class="row"></div>'), say = el('<p class="say" aria-live="polite"></p>'); l.append(say); r.append(row); btn(row, 'New hidden landscape', () => { seed += 17; start(); });
  let gp; const kern = (a, b) => Math.exp(-(((a.i - b.i) / GX) ** 2 + ((a.j - b.j) / GY * .72) ** 2) / (2 * .15 ** 2));
  function fit() { const n = ai.length, m = ai.reduce((s, p) => s + p.y, 0) / n, K = range(n).map(i => range(n).map(j => kern(ai[i], ai[j]) + (i === j ? 1e-3 : 0))), L = range(n).map(() => new Float64Array(n)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = K[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j]; }
    const fw = b => { const y = []; for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y.push(s / L[i][i]); } return y; }, z = fw(ai.map(p => p.y - m)); gp = { mu: [], sd: [] };
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const v = fw(ai.map(p => kern(p, { i, j }))); gp.mu.push(m + v.reduce((s, q, k) => s + q * z[k], 0)); gp.sd.push(Math.sqrt(Math.max(0, 1 - v.reduce((s, q) => s + q * q, 0))) * .28); } }
  function aiMove() { let b = -1, bi = 0; const k = ai.length < 7 ? 2 : .8; gp.mu.forEach((m, q) => { const i = q % GX, j = q / GX | 0; if (ai.some(p => p.i === i && p.j === j)) return; const a = m + k * gp.sd[q]; if (a > b) { b = a; bi = q; } }); const i = bi % GX, j = bi / GX | 0; ai.push({ i, j, y: truth[j][i] }); fit(); }
  function start() { const R = rng(seed), c = range(5).map((_, k) => [R() * .8 + .1, R() * .8 + .1, k ? .35 + .4 * R() : 1, .1 + .1 * R()]); truth = range(GY).map(j => range(GX).map(i => c.reduce((s, [a, b, h, w]) => s + h * Math.exp(-((i / GX - a) ** 2 + ((j / GY - b) * .72) ** 2) / (2 * w * w)), 0))); const mx = Math.max(...truth.flat()); best = { y: 0 }; truth = truth.map((r, j) => r.map((v, i) => { const y = v / mx * .97; if (y > best.y) best = { i, j, y }; return y; }));
    const s = range(2).map(() => { const i = R() * GX | 0, j = R() * GY | 0; return { i, j, y: truth[j][i] }; }); you = [...s]; ai = [...s]; over = false; fit(); show(); }
  const top = d => Math.max(...d.map(p => p.y));
  function show() { A.draw(); B.draw(); const y = top(you), a = top(ai), left = N + 2 - you.length; st1(left, Math.round(y * 100) + '%'); st2(Math.round(a * 100) + '%'); say.textContent = !over ? `Two molecules are already measured. Numbers are brightness in percent. ${left} to go.` : `The dashed ring marks the true best, ${Math.round(best.y * 100)}%. ` + (y > a + .005 ? 'You beat the AI.' : y > a - .005 ? 'You tied with the AI.' : 'The AI won this round. Try a new landscape.'); }
  function play(i, j) { if (over || you.some(p => p.i === i && p.j === j)) return; you.push({ i, j, y: truth[j][i] }); aiMove(); over = you.length >= N + 2; show(); if (over) goal(top(you) >= top(ai) - .005); }
  A.c.addEventListener('click', e => { const [x, y] = A.at(e); play(clamp(x / A.w * GX | 0, 0, GX - 1), clamp(y / A.h * GY | 0, 0, GY - 1)); });
  A.c.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); cur = [clamp(cur[0] + k[0], 0, GX - 1), clamp(cur[1] + k[1], 0, GY - 1)]; A.draw(); const X = (cur[0] + .5) * A.w / GX, Y = (cur[1] + .5) * A.h / GY; A.x.strokeStyle = '#c2255c'; A.x.lineWidth = 3; A.x.strokeRect(X - 9, Y - 9, 18, 18); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(...cur); } });
  start();
});
