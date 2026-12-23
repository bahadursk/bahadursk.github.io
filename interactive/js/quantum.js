sim('quantum-1', (host, goal) => {
  const NAMES = ['Benzene', 'Naphthalene', 'Anthracene', 'Tetracene', 'Phenanthrene', 'Pyrene', 'Biphenyl', 'Carbazole']; let mol, res, cur, ref;
  const top = el('<div class="row" style="margin-bottom:18px"></div>'), g = el('<div class="two"><div class="col"></div><div class="col"></div></div>'); host.append(top, g); const [l, r] = g.children;
  seg(top, 'Molecule', NAMES, i => load(i), 2);
  const v3 = new Mol3D(l, 'Orbital in three dimensions', .66), cap = el('<p class="say" aria-live="polite"></p>'); l.append(cap);
  const duo = el('<div class="two even" style="gap:14px"><div class="col"><p class="cap">Energy levels. Pick one.</p><div></div></div><div class="col"><p class="cap">Tap a carbon to swap it for nitrogen.</p><div></div></div></div>'); r.append(duo); const lad = duo.children[0].lastElementChild, map = duo.children[1].lastElementChild;
  const st = stats(r, ['S₁ energy', 'Absorbs near', 'LUMO shift']);
  onAtom(map, i => { mol.a[i].el = mol.a[i].el === 'C' ? 'n' : 'C'; solve(true); });
  function load(i) { mol = MOLS[NAMES[i]](); ref = huckel(mol); cur = null; solve(); }
  function solve(user) { res = huckel(mol); cur ??= res.ho; ladder(); map.innerHTML = draw2D(mol, { size: 230, pick: i => mol.nb(i).length === 2 && 'CnN'.includes(mol.a[i].el) && mol.a[i].el !== 'N' ? `Atom ${i + 1}, now ${EL[mol.a[i].el].sym}. Swap` : '' });
    const d = -(res.e[res.lu] - ref.e[ref.lu]) * CAL.B; st(`${res.s1.toFixed(2)} eV`, `<span class="sw" style="background:${nmCss(EV / res.s1)}"></span>${Math.round(EV / res.s1)} nm`, (d < -.005 ? '−' : '') + Math.abs(d).toFixed(2) + ' eV'); if (user) goal(d <= -.5); orb(); }
  function ladder() { const e = res.e, lo = e.at(-1), hi = e[0], H = 270, W = 170, Y = v => 16 + (hi - v) / (hi - lo) * (H - 34), used = []; let o = '';
    e.forEach((v, i) => { const y = H - Y(v), n = e.filter(q => Math.abs(q - v) < .02), k = e.slice(0, i).filter(q => Math.abs(q - v) < .02).length, w = 84 / n.length, x = 14 + k * w, occ = i <= res.ho; o += `<g data-i="${i}" role="button" tabindex="0" aria-label="Orbital ${i + 1}, ${occ ? 'filled' : 'empty'}" style="cursor:pointer"><rect x="${x}" y="${y - 7}" width="${w}" height="14" fill="transparent"/><path d="M${x + 2} ${y}h${w - 5}" stroke="${i === cur ? '#f59e0b' : occ ? '#1e1040' : '#a79bc2'}" stroke-width="${i === cur ? 6 : 3}"/>${occ ? `<circle cx="${x + w / 2 - 5}" cy="${y}" r="3.4" fill="#c2255c"/><circle cx="${x + w / 2 + 5}" cy="${y}" r="3.4" fill="#c2255c"/>` : ''}</g>`; });
    for (const [i, t] of [[res.ho, 'HOMO'], [res.lu, 'LUMO']]) o += `<text x="106" y="${H - Y(e[i]) + 4}" style="font:600 12.5px Inter,system-ui,sans-serif;fill:#1e1040">${t}</text>`;
    lad.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-height:270px" role="group" aria-label="Energy levels">${o}</svg>`; }
  const pickL = e => { const t = e.target.closest('g[data-i]'); if (!t || e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); cur = +t.dataset.i; ladder(); orb(); if (e.type === 'keydown') $(`g[data-i="${cur}"]`, lad).focus(); }; lad.addEventListener('click', pickL); lad.addEventListener('keydown', pickL);
  function orb() { const c = res.v[cur], d = cur - res.ho, n = d === 0 ? 'the HOMO, the highest filled level' : d === 1 ? 'the LUMO, the lowest empty level' : d < 0 ? `HOMO−${-d}, a filled level` : `LUMO+${d - 1}, an empty level`; let nodes = mol.b.filter(b => c[b.i] * c[b.j] < -1e-4).length; v3.set(mol, mol.geom(), c, .011); cap.innerHTML = `You are looking at ${n}. Pink and blue mark opposite phases of the electron wave. The phase flips across <strong>${nodes}</strong> bond${nodes === 1 ? '' : 's'}: more flips mean higher energy.`; }
  load(2);
});

sim('quantum-2', (host, goal) => {
  const ACC = { 'Dicyanobenzene'() { const m = MOLS.Benzene(); m.cyano(2); m.cyano(4); m.site = 0; return m; }, 'Triazine'() { const m = MOLS.Benzene(); for (const i of [1, 3, 5]) m.a[i].el = 'n'; m.site = 0; return m; }, 'Quinoxaline'() { const m = new Mol(), r = m.ring(), q = m.fuse(r[4], r[5]); m.a[r[0]].el = m.a[r[3]].el = 'n'; m.site = q[2]; return m; } };
  let D = 0, A = 0, orb = 0, mol, curve;
  const g = el('<div class="two"><div class="col"></div><div class="col"></div></div>'); host.append(g); const [l, r] = g.children;
  seg(l, 'Orbital', ['HOMO: where the electron starts', 'LUMO: where it lands'], i => { orb = i; draw(); }); const v3 = new Mol3D(l, 'Donor and acceptor', .7); v3.q = [-.75, .5];
  const tw = slider(l, { label: 'Twist between donor and acceptor', min: 0, max: 90, val: 20, fmt: v => v + '°', on: () => { draw(); goal(cur.dst < .1 && cur.f > .01); } });
  r.append(el('<p class="cap">Donor, the half that gives an electron</p>')); seg(r, 'Donor', DONORS, i => { D = i; build(); }); r.append(el('<p class="cap">Acceptor, the half that takes it</p>')); seg(r, 'Acceptor', Object.keys(ACC), i => { A = i; build(); });
  const ch = chart(r, { h: 230, label: 'Gap and brightness against twist' }), st = stats(r, ['Singlet–triplet gap', 'Oscillator strength', 'S₁ energy']), say = el('<p class="say" aria-live="polite"></p>'); r.append(say); let cur;
  function build() { const d = donor(DONORS[D]), a = Object.values(ACC)[A](); mol = d.join(d.site, a, a.site).center(); curve = range(31).map(i => [i * 3, huckel(mol, i * 3 * Math.PI / 180)]); draw(); }
  function draw() { const t = tw.v * Math.PI / 180; cur = huckel(mol, t); v3.set(mol, mol.geom(t), cur.v[orb ? cur.lu : cur.ho], .010); const fm = Math.max(...curve.map(c => c[1].f), .01), gm = Math.max(...curve.map(c => c[1].dst), .1);
    ch.set({ x: { label: 'Twist (degrees)', min: 0, max: 90, tip: v => Math.round(v) + '°' }, y: { label: 'Relative to flat molecule', min: 0, max: 1.05, tip: v => Math.round(v * 100) + '%' }, lines: [{ name: 'Singlet–triplet gap', p: curve.map(c => [c[0], c[1].dst / gm]), c: 'var(--a)' }, { name: 'Brightness (f)', p: curve.map(c => [c[0], c[1].f / fm]), c: 'var(--b)' }], marks: [{ x: tw.v }], dots: [{ x: tw.v, y: cur.dst / gm, c: '#c2255c' }, { x: tw.v, y: cur.f / fm, c: '#1f6fd1' }] });
    st(cur.dst.toFixed(3) + ' eV', cur.f.toFixed(3), cur.s1.toFixed(2) + ' eV'); say.textContent = tw.v > 86 ? 'Fully twisted: the two orbitals no longer touch. The gap closes, but the light goes out too.' : cur.dst < .1 ? 'The gap is small enough for heat to rescue dark triplets, and the molecule can still shine.' : 'The orbitals overlap. The molecule can shine, but the gap is wide, so triplets stay trapped.'; }
  build();
});

sim('quantum-3', (host, goal) => {
  const g = el('<div class="two"><div class="col"></div><div class="col"></div></div>'); host.append(g); const [l, r] = g.children, KB = 8.617e-5, HB = 6.582e-16, W = .17;
  // Marcus–Levich–Jortner rate; dE is final minus initial energy
  const rate = (dE, soc, lam, S, T) => { let s = 0, f = 1; for (let n = 0; n < 40; n++) { if (n) f *= S / n; s += f * Math.exp(-((dE + lam + n * W) ** 2) / (4 * lam * KB * T)); } return 2 * Math.PI / HB * (soc * 1.2398e-4) ** 2 / Math.sqrt(4 * Math.PI * lam * KB * T) * Math.exp(-S) * s; };
  const ch = chart(l, { h: 330, label: 'Spin-flip rates against the gap' }), upd = () => { draw(); goal(now >= 1e6 && T.v <= 300); }; let now;
  const E = slider(r, { label: 'Singlet–triplet gap', min: 0, max: .6, step: .01, val: .3, fmt: v => v.toFixed(2) + ' eV', on: upd }), V = slider(r, { label: 'Spin–orbit coupling (heavy atoms help)', min: .1, max: 100, log: true, val: .5, fmt: v => (v < 10 ? v.toFixed(1) : Math.round(v)) + ' cm⁻¹', on: upd }), Lm = slider(r, { label: 'Reorganisation energy (floppiness)', min: .05, max: .5, step: .01, val: .15, fmt: v => v.toFixed(2) + ' eV', on: upd }), T = slider(r, { label: 'Temperature', min: 77, max: 400, step: 1, val: 298, fmt: v => `${v} K (${Math.round(v - 273)} °C)`, on: upd });
  const st = stats(r, ['Up: triplet → singlet', 'Down: singlet → triplet', 'Typical wait before going up']), say = el('<p class="say" aria-live="polite"></p>'); l.append(say);
  const tm = s => s > 3.15e7 ? 'over a year' : s >= 1 ? (s < 100 ? s.toFixed(1) + ' s' : sci(s) + ' s') : s >= 1e-3 ? (s * 1e3).toFixed(1) + ' ms' : s >= 1e-6 ? (s * 1e6).toFixed(1) + ' µs' : (s * 1e9).toFixed(1) + ' ns';
  function draw() { const p = (d, sg) => rate(sg * d, V.v, Lm.v, .3, T.v), xs = range(61).map(i => i / 100); now = p(E.v, 1); const dn = p(E.v, -1);
    ch.set({ x: { label: 'Singlet–triplet gap (eV)', min: 0, max: .6, tip: v => v.toFixed(2) + ' eV' }, y: { label: 'Rate (per second)', min: 1e-2, max: 1e12, log: true, fmt: v => pow10(Math.round(Math.log10(v))), tip: v => sci(v) + ' s⁻¹' }, bands: [], lines: [{ name: 'Up (RISC)', p: xs.map(x => [x, p(x, 1)]), c: 'var(--a)', w: 3 }, { name: 'Down (ISC)', p: xs.map(x => [x, p(x, -1)]), c: 'var(--b)', w: 3 }, { name: 'Goal', p: [[0, 1e6], [.6, 1e6]], c: '#8a7ea6', w: 1.5, dash: 1 }], dots: [{ x: E.v, y: now, c: '#c2255c', r: 8 }, { x: E.v, y: dn, c: '#1f6fd1', r: 8 }] });
    st(sci(now) + ' s⁻¹', sci(dn) + ' s⁻¹', tm(1 / now)); say.textContent = now >= 1e6 ? 'Triplets climb back in about a microsecond or less, quickly enough for a bright, efficient display.' : now > 1e3 ? 'Triplets do climb back, but slowly. In a working OLED they would pile up and be lost.' : 'Triplets are stuck here. Close the gap, warm it up or strengthen the spin–orbit coupling.'; }
  draw();
});
