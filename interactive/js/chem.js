/* Molecule builder, Hückel + exchange-integral engine, Morgan fingerprints, 2D drawing and a ray-traced 3D viewer. */
const EL = { // Hückel parameters of Van-Catledge (J. Org. Chem. 1980, 45, 4801): h, k (bond to C), pi electrons
  C: { h: 0, k: 1, e: 1, g: 11.13, col: [.36, .33, .45], sym: 'C' }, n: { h: .51, k: 1.02, e: 1, g: 12.34, col: [.2, .42, .95], sym: 'N' },
  N: { h: 1.5, k: .89, e: 2, g: 12.34, col: [.2, .42, .95], sym: 'N' }, O: { h: 2.09, k: .66, e: 2, g: 14, col: [.9, .2, .22], sym: 'O' },
  S: { h: 1.11, k: .69, e: 2, g: 9.8, col: [.88, .68, .1], sym: 'S' }, X: { h: 0, k: 0, e: 0, g: 11, col: [.55, .53, .62], sym: 'CMe₂' }
};
const BL = 1.4;
class Mol {
  constructor(name = '') { this.name = name; this.a = []; this.b = []; this.r = []; }
  atom(el, x, y, frag = 0) { this.a.push({ el, x, y, frag }); return this.a.length - 1; }
  bond(i, j, link = false) { this.b.push({ i, j, link }); }
  nb(i) { return this.b.filter(b => b.i === i || b.j === i).map(b => b.i === i ? b.j : b.i); }
  out(i) { let x = 0, y = 0; for (const j of this.nb(i)) { const dx = this.a[j].x - this.a[i].x, dy = this.a[j].y - this.a[i].y, d = Math.hypot(dx, dy); x -= dx / d; y -= dy / d; } const d = Math.hypot(x, y) || 1; return Math.atan2(y / d, x / d); }
  ring(n = 6) { const R = BL / (2 * Math.sin(Math.PI / n)), ids = range(n).map(k => this.atom('C', R * Math.cos(Math.PI / 2 + k * 2 * Math.PI / n), R * Math.sin(Math.PI / 2 + k * 2 * Math.PI / n))); ids.forEach((i, k) => this.bond(i, ids[(k + 1) % n])); this.r.push(ids); return ids; }
  fuse(i, j, n = 6) { // new ring on the open side of bond i-j; atoms that already exist there are shared
    const A = this.a[i], B = this.a[j], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, L = Math.hypot(B.x - A.x, B.y - A.y); let nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L, s = 0;
    for (const q of [i, j]) for (const k of this.nb(q)) if (k !== i && k !== j) s += (this.a[k].x - mx) * nx + (this.a[k].y - my) * ny;
    if (s > 0) { nx = -nx; ny = -ny; }
    const ap = L / (2 * Math.tan(Math.PI / n)), cx = mx + nx * ap, cy = my + ny * ap, R = L / (2 * Math.sin(Math.PI / n)), a0 = Math.atan2(A.y - cy, A.x - cx), a1 = Math.atan2(B.y - cy, B.x - cx); let d = a1 - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); const ids = [i];
    for (let k = 1; k < n - 1; k++) { const t = a0 - Math.sign(d) * k * 2 * Math.PI / n, x = cx + R * Math.cos(t), y = cy + R * Math.sin(t); const f = this.a.findIndex(q => Math.hypot(q.x - x, q.y - y) < .4); ids.push(f >= 0 ? f : this.atom('C', x, y, A.frag)); }
    ids.push(j); ids.forEach((p, k) => { const q = ids[(k + 1) % n]; if (!this.b.some(b => b.i === p && b.j === q || b.i === q && b.j === p)) this.bond(p, q); }); this.r.push(ids); return ids;
  }
  phenyl(i, ang, len = 1.46, link = false) { const A = this.a[i], c = len + BL, cx = A.x + c * Math.cos(ang), cy = A.y + c * Math.sin(ang), ids = range(6).map(k => this.atom('C', cx + BL * Math.cos(ang + Math.PI + k * Math.PI / 3), cy + BL * Math.sin(ang + Math.PI + k * Math.PI / 3), A.frag)); ids.forEach((p, k) => this.bond(p, ids[(k + 1) % 6])); this.bond(i, ids[0], link); this.r.push(ids); return ids; }
  cyano(i) { const t = this.out(i), A = this.a[i], c = this.atom('C', A.x + 1.44 * Math.cos(t), A.y + 1.44 * Math.sin(t), A.frag), n = this.atom('n', A.x + 2.6 * Math.cos(t), A.y + 2.6 * Math.sin(t), A.frag); this.bond(i, c); this.bond(c, n); this.b.at(-1).triple = true; this.a[c].sp = 1; return this; }
  copy() { const m = new Mol(this.name); m.a = this.a.map(a => ({ ...a })); m.b = this.b.map(b => ({ ...b })); m.r = this.r.map(r => [...r]); m.site = this.site; return m; }
  join(i, o, j, len = 1.43) { // bonds molecule o (atom j) to atom i, as fragment 1
    const m = this.copy(), t = m.out(i), t2 = o.out(j), rot = t + Math.PI - t2, A = m.a[i], P = o.a[j], ox = A.x + len * Math.cos(t), oy = A.y + len * Math.sin(t), n = m.a.length, c = Math.cos(rot), s = Math.sin(rot);
    for (const q of o.a) { const dx = q.x - P.x, dy = q.y - P.y; m.a.push({ ...q, x: ox + dx * c - dy * s, y: oy + dx * s + dy * c, frag: 1 }); }
    for (const b of o.b) m.b.push({ ...b, i: b.i + n, j: b.j + n }); for (const r of o.r) m.r.push(r.map(k => k + n)); m.bond(i, j + n, true); m.ax = [i, j + n]; return m;
  }
  center() { const n = this.a.length, x = this.a.reduce((s, a) => s + a.x, 0) / n, y = this.a.reduce((s, a) => s + a.y, 0) / n; for (const a of this.a) { a.x -= x; a.y -= y; } return this; }
  geom(twist = 0) { // 3D positions and p-orbital axes, fragment 1 turned about the linking bond
    if (!this.ax || !twist) return this.a.map(a => ({ p: [a.x, a.y, 0], n: [0, 0, 1] }));
    const A = this.a[this.ax[0]], B = this.a[this.ax[1]], L = Math.hypot(B.x - A.x, B.y - A.y), u = [(B.x - A.x) / L, (B.y - A.y) / L], c = Math.cos(twist), s = Math.sin(twist);
    return this.a.map(a => { if (!a.frag) return { p: [a.x, a.y, 0], n: [0, 0, 1] }; const dx = a.x - A.x, dy = a.y - A.y, l = dx * u[0] + dy * u[1], q = -dx * u[1] + dy * u[0]; return { p: [A.x + l * u[0] - q * c * u[1], A.y + l * u[1] + q * c * u[0], q * s], n: [s * u[1], -s * u[0], c] }; });
  }
}
/* Cyclic Jacobi diagonalisation of a symmetric matrix; eigenvalues sorted high to low */
function eigen(M) {
  const n = M.length, A = M.map(r => Float64Array.from(r)), V = range(n).map(i => { const r = new Float64Array(n); r[i] = 1; return r; });
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2; if (off < 1e-16 * n) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { const g = A[p][q]; if (Math.abs(g) < 1e-13) continue;
      const th = (A[q][q] - A[p][p]) / (2 * g), t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - s * y; A[k][q] = s * x + c * y; }
      const P = A[p], Q = A[q]; for (let k = 0; k < n; k++) { const x = P[k], y = Q[k]; P[k] = c * x - s * y; Q[k] = s * x + c * y; }
      const a = V[p], b = V[q]; for (let k = 0; k < n; k++) { const x = a[k], y = b[k]; a[k] = c * x - s * y; b[k] = s * x + c * y; } }
  }
  const o = range(n).sort((i, j) => A[j][j] - A[i][i]); return { e: o.map(i => A[i][i]), v: o.map(i => V[i]) };
}
/* Mean of the S1 and T1 energies, fitted to the acenes: E = E0 + B·(gap in units of |beta|). See the check table on the quantum page. */
const CAL = { E0: .861, B: 2.006 };
function huckel(mol, twist = 0, dh = 0) {
  const id = range(mol.a.length).filter(i => mol.a[i].el !== 'X'), ix = new Map(id.map((i, k) => [i, k])), n = id.length, H = range(n).map(() => new Float64Array(n)); let ne = 0;
  id.forEach((i, k) => { const p = EL[mol.a[i].el]; H[k][k] = p.h + (mol.a[i].frag ? dh : 0); ne += p.e; });
  for (const b of mol.b) { const i = ix.get(b.i), j = ix.get(b.j); if (i == null || j == null) continue; const p = EL[mol.a[b.i].el].k * EL[mol.a[b.j].el].k * (b.link ? Math.cos(mol.ax ? twist : 0) : 1); H[i][j] = H[j][i] = p; }
  const { e, v } = eigen(H), ho = Math.ceil(ne / 2) - 1, lu = ho + 1, G = mol.geom(twist), h = v[ho], l = v[lu], R = id.map(i => G[i].p), g = id.map(i => EL[mol.a[i].el].g);
  let K = 0, ov = 0; const mu = [0, 0, 0];
  for (let i = 0; i < n; i++) { const a = h[i] * l[i]; ov += Math.abs(a); for (let c = 0; c < 3; c++) mu[c] += a * R[i][c]; for (let j = 0; j < n; j++) { const d = Math.hypot(R[i][0] - R[j][0], R[i][1] - R[j][1], R[i][2] - R[j][2]); K += a * h[j] * l[j] * 14.397 / (d + 28.794 / (g[i] + g[j])); } }
  const gap = e[ho] - e[lu], m = CAL.E0 + CAL.B * gap, s1 = m + K, t1 = m - K, f = 2 / 3 * s1 / 27.2114 * 2 * mu.reduce((s, c) => s + (c / .529177) ** 2, 0);
  const full = v.map(c => { const o = new Float64Array(mol.a.length); id.forEach((i, k) => { o[i] = c[k]; }); return o; });
  return { e, v: full, ho, lu, gap, K, dst: 2 * K, s1, t1, f, ov, ne };
}
const MOLS = {
  Benzene() { const m = new Mol('Benzene'); m.ring(); return m.center(); },
  Naphthalene() { const m = new Mol('Naphthalene'), r = m.ring(); m.fuse(r[4], r[5]); return m.center(); },
  Anthracene() { const m = new Mol('Anthracene'), r = m.ring(); m.fuse(r[1], r[2]); m.fuse(r[4], r[5]); return m.center(); },
  Tetracene() { const m = new Mol('Tetracene'), r = m.ring(); m.fuse(r[1], r[2]); const q = m.fuse(r[4], r[5]); m.fuse(q[2], q[3]); return m.center(); },
  Phenanthrene() { const m = new Mol('Phenanthrene'), r = m.ring(); m.fuse(r[0], r[1]); m.fuse(r[4], r[5]); return m.center(); },
  Pyrene() { const m = new Mol('Pyrene'), a = m.ring(); m.fuse(a[1], a[2]); m.fuse(a[1], a[0]); m.fuse(a[2], a[3]); return m.center(); },
  Biphenyl() { const m = new Mol('Biphenyl'), r = m.ring(); m.phenyl(r[0], m.out(r[0]), 1.48); return m.center(); },
  Carbazole() { const m = new Mol('Carbazole'), r = m.ring(5); m.a[r[0]].el = 'N'; m.fuse(r[1], r[2]); m.fuse(r[3], r[4]); m.site = r[0]; return m.center(); }
};
/* Diarylamine-type donors joined through nitrogen */
function donor(kind) {
  let m; if (kind === 'Carbazole') m = MOLS.Carbazole();
  else if (kind === 'Diphenylamine') { m = new Mol(kind); const n = m.atom('N', 0, 0); m.phenyl(n, Math.PI / 6, 1.42); m.phenyl(n, 5 * Math.PI / 6, 1.42); m.site = n; }
  else { m = new Mol(kind); const r = m.ring(6); m.a[r[0]].el = 'N'; m.a[r[3]].el = { Phenoxazine: 'O', Phenothiazine: 'S', Dimethylacridan: 'X' }[kind]; m.fuse(r[1], r[2]); m.fuse(r[4], r[5]); m.site = r[0]; }
  m.name = kind; return m;
}
const DONORS = ['Carbazole', 'Diphenylamine', 'Dimethylacridan', 'Phenoxazine', 'Phenothiazine'], DTWIST = [50, 38, 88, 80, 80];

/* Morgan (ECFP-style) environments: ids[r][atom] */
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 13; return h >>> 0; };
function morgan(mol, rad) { const inR = new Set(mol.r.flat()), L = [mol.a.map((a, i) => hash([a.el, mol.nb(i).length, +inR.has(i)].join()))]; for (let r = 1; r <= rad; r++) { const p = L[r - 1]; L.push(p.map((h, i) => hash(r + '|' + h + '|' + mol.nb(i).map(j => p[j]).sort((x, y) => x - y).join()))); } return L; }
const canon = mol => hash(morgan(mol, 7).at(-1).slice().sort((a, b) => a - b).join());
function envAtoms(mol, i, r) { let s = new Set([i]); while (r-- > 0) for (const j of [...s]) for (const k of mol.nb(j)) s.add(k); return s; }

/* SVG structure drawing. pick(i) makes atoms into buttons */
function draw2D(mol, { size = 260, hi = new Set(), focus = -1, pick, tone = 'var(--c)', pad = 1.1, label } = {}) {
  const xs = mol.a.map(a => a.x), ys = mol.a.map(a => a.y), x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad, P = i => [mol.a[i].x, y0 + y1 - mol.a[i].y];
  let o = ''; for (const i of hi) { const [x, y] = P(i); o += `<circle cx="${x}" cy="${y}" r=".62" fill="${tone}" opacity="${i === focus ? .85 : .3}"/>`; }
  for (const b of mol.b) { const [a, c] = P(b.i), [d, e] = P(b.j); o += `<path d="M${a} ${c}L${d} ${e}" class="bd${b.link ? ' lk' : ''}"/>`; if (b.triple) { const L = Math.hypot(d - a, e - c), u = (e - c) / L * .17, v = -(d - a) / L * .17; o += `<path d="M${a + u} ${c + v}L${d + u} ${e + v}M${a - u} ${c - v}L${d - u} ${e - v}" class="bd"/>`; } }
  for (const r of mol.r) if (r.length === 6 && r.every(i => mol.a[i].el === 'C' || mol.a[i].el === 'n')) { const c = r.map(P).reduce((s, p) => [s[0] + p[0] / 6, s[1] + p[1] / 6], [0, 0]); o += `<circle cx="${c[0]}" cy="${c[1]}" r=".78" class="ar"/>`; }
  mol.a.forEach((a, i) => { const [x, y] = P(i), s = EL[a.el].sym, on = a.el !== 'C'; if (on) o += `<circle cx="${x}" cy="${y}" r=".44" class="hole${hi.has(i) ? ' h' : ''}"/><text x="${x}" y="${y + .27}" class="at ${s[0]}">${s === 'CMe₂' ? 'C' : s}</text>`; if (pick && pick(i)) o += `<circle cx="${x}" cy="${y}" r=".68" class="hit" tabindex="0" role="button" data-i="${i}" aria-label="${pick(i)}"/>`; });
  return `<svg class="mol2" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" style="max-height:${size}px" role="${pick ? 'group' : 'img'}" aria-label="${label || mol.name || 'Molecule'}">${o}</svg>`;
}
function onAtom(host, fn) { const f = e => { const t = e.target.closest?.('.hit'); if (!t) return; if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); } const i = +t.dataset.i; fn(i); if (e.type === 'keydown') $(`.hit[data-i="${i}"]`, host)?.focus(); }; host.addEventListener('click', f); host.addEventListener('keydown', f); }

/* Ray-traced ball-and-stick model with orbital isosurfaces (WebGL). Drag or use the arrow keys to turn. */
const NA = 30, NB = 34;
const FS = `precision highp float;uniform vec2 R;uniform float Z,W,ISO,bound;uniform mat3 V;uniform vec4 A[${NA}];uniform vec4 Q[${NA}];uniform vec3 C[${NA}];uniform vec4 B0[${NB}];uniform vec3 B1[${NB}];uniform vec3 PP,PM,BG;
float psi(vec3 p){float s=0.;for(int i=0;i<${NA};i++){vec3 d=p-A[i].xyz;float c=A[i].w;if(c!=0.)s+=c*dot(d,Q[i].xyz)*exp(-2.1*length(d));}return s;}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y*Z;vec3 o=V*vec3(u,40.),d=V*vec3(0.,0.,-1.);float t=1e3;vec3 n=vec3(0.),col=vec3(0.);
for(int i=0;i<${NA};i++){float r=Q[i].w;if(r<=0.)continue;vec3 q=o-A[i].xyz;float b=dot(q,d),h=b*b-dot(q,q)+r*r;if(h>0.){float s=-b-sqrt(h);if(s<t){t=s;n=(q+s*d)/r;col=C[i];}}}
for(int i=0;i<${NB};i++){float r=B0[i].w;if(r<=0.)continue;vec3 pa=B0[i].xyz,ba=B1[i]-pa,oa=o-pa;float bb=dot(ba,ba),bd=dot(ba,d),bo=dot(ba,oa),a=bb-bd*bd,b=bb*dot(d,oa)-bo*bd,c=bb*dot(oa,oa)-bo*bo-r*r*bb,h=b*b-a*c;if(h>0.){float s=(-b-sqrt(h))/a,y=bo+s*bd;if(y>0.&&y<bb&&s<t){t=s;n=(oa+s*d-ba*y/bb)/r;col=vec3(.62,.6,.72);}}}
vec3 l=normalize(V*vec3(-.45,.75,.75)),f=BG;if(t<1e2){float k=max(dot(n,l),0.),sp=pow(max(dot(reflect(d,n),l),0.),40.);f=col*(.38+.75*k)+.45*sp;}
if(ISO>0.){float b=dot(o,d),h=b*b-dot(o,o)+bound*bound;if(h>0.){float s0=-b-sqrt(h),s1=min(-b+sqrt(h),t),ds=2.*bound/72.,s=s0,pv=0.;bool hit=false;for(int i=0;i<72;i++){if(s>s1)break;float v=psi(o+d*s);if(abs(v)>ISO){hit=true;pv=v;break;}s+=ds;}
if(hit){float a=s-ds,c=s;for(int i=0;i<6;i++){float m=.5*(a+c);if(abs(psi(o+d*m))>ISO)c=m;else a=m;}vec3 p=o+d*c;float g=sign(pv);vec2 e=vec2(.02,0.);vec3 gn=-normalize(g*vec3(psi(p+e.xyy)-psi(p-e.xyy),psi(p+e.yxy)-psi(p-e.yxy),psi(p+e.yyx)-psi(p-e.yyx))+1e-9);float k=max(dot(gn,l),0.),rim=pow(1.-max(-dot(gn,d),0.),2.5),sp=pow(max(dot(reflect(d,gn),l),0.),50.);vec3 lc=(g>0.?PP:PM)*(.42+.72*k)+.5*sp+rim*.22;f=mix(f,lc,.86);}}}
gl_FragColor=vec4(f,1.);}`;
class Mol3D {
  constructor(host, label, ratio = .72) {
    this.c = el(`<canvas class="stage grab" tabindex="0" role="img" aria-label="${label}. Drag or use arrow keys to turn it."></canvas>`); host.append(this.c); this.ratio = ratio;
    this.q = [-1.0, .35]; this.zoom = 1; this.iso = 0; this.cols = [[.98, .36, .5], [.2, .62, .98]]; this.bg = [.071, .04, .16];
    const g = this.g = this.c.getContext('webgl', { antialias: false, preserveDrawingBuffer: true });
    if (g) { const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; }; const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(p, 'p'), 2, g.FLOAT, false, 0, 0); this.u = n => g.getUniformLocation(p, n); this.loc = {}; }
    else this.x = this.c.getContext('2d');
    let d = null; this.c.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY]; this.c.setPointerCapture(e.pointerId); this.fast = true; });
    this.c.addEventListener('pointermove', e => { if (!d) return; this.q[1] += (e.clientX - d[0]) * .01; this.q[0] = clamp(this.q[0] + (e.clientY - d[1]) * .01, -Math.PI, Math.PI); d = [e.clientX, e.clientY]; this.draw(); });
    const up = () => { if (d) { d = null; this.fast = false; this.draw(); } }; this.c.addEventListener('pointerup', up); this.c.addEventListener('pointercancel', up);
    this.c.addEventListener('keydown', e => { const k = { ArrowLeft: [0, -.15], ArrowRight: [0, .15], ArrowUp: [-.15, 0], ArrowDown: [.15, 0] }[e.key]; if (k) { e.preventDefault(); this.q[0] += k[0]; this.q[1] += k[1]; this.draw(); } });
    this.ro = new ResizeObserver(() => { if (this.c.clientWidth !== this.w) this.draw(); }); this.ro.observe(this.c);
  }
  set(mol, geom, coef, iso = .012) { this.m = mol; const n = geom.length, c = [0, 1, 2].map(k => geom.reduce((s, a) => s + a.p[k], 0) / n); this.p = geom.map(a => a.p.map((v, k) => v - (this.fix ? 0 : c[k]))); this.n = geom.map(a => a.n); this.coef = coef; this.iso = coef ? iso : 0; this.rad = Math.max(...this.p.map(p => Math.hypot(...p))); this.draw(); }
  rot() { const [a, b] = this.q, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); return [cb, sb, 0, -sb * ca, cb * ca, sa, sb * sa, -cb * sa, ca]; } // columns: screen x, y, z in model space
  draw() { if (!this.pend) this.pend = requestAnimationFrame(() => { this.pend = 0; this.paint(); }); }
  paint() {
    if (!this.p) return; const w = this.w = this.c.clientWidth; if (!w) return; const h = Math.round(w * this.ratio), k = this.fast ? .75 : Math.min(1.5, devicePixelRatio || 1) * (this.big || 1); this.c.style.height = h + 'px';
    const cw = Math.round(w * k), ch = Math.round(h * k); if (this.c.width !== cw || this.c.height !== ch) { this.c.width = cw; this.c.height = ch; }
    const R = this.rot(), Z = 2 * (this.view || this.rad + 1.5) * Math.min(1, this.ratio * 1.25) / this.zoom, g = this.g;
    if (!g) return this.flat(w, h, R, Z);
    const U = (n, f, ...a) => { const l = this.loc[n] ??= this.u(n); g[f](l, ...a); }, F = (n, k, f) => { const o = new Float32Array(n * k); for (let i = 0; i < n; i++) { const v = f(i); if (v) o.set(v, i * k); } return o; };
    g.viewport(0, 0, cw, ch); U('R', 'uniform2f', cw, ch); U('Z', 'uniform1f', Z); U('ISO', 'uniform1f', this.iso); U('bound', 'uniform1f', this.rad + 2.2); U('V', 'uniformMatrix3fv', false, new Float32Array(R)); U('BG', 'uniform3fv', this.bg); U('PP', 'uniform3fv', this.cols[0]); U('PM', 'uniform3fv', this.cols[1]);
    const a = this.m.a, b = this.m.b;
    U('A[0]', 'uniform4fv', F(NA, 4, i => a[i] && [...this.p[i], this.coef ? this.coef[i] : 0])); U('Q[0]', 'uniform4fv', F(NA, 4, i => a[i] && [...this.n[i], a[i].el === 'C' ? .27 : .34])); U('C[0]', 'uniform3fv', F(NA, 3, i => a[i] && EL[a[i].el].col));
    U('B0[0]', 'uniform4fv', F(NB, 4, i => b[i] && [...this.p[b[i].i], .1])); U('B1[0]', 'uniform3fv', F(NB, 3, i => b[i] && this.p[b[i].j])); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  flat(w, h, R, Z) { // plain drawing where WebGL is missing
    const x = this.x, s = h / Z * (this.c.width / w), cx = this.c.width / 2, cy = this.c.height / 2, P = p => [cx + s * (p[0] * R[0] + p[1] * R[1] + p[2] * R[2]), cy - s * (p[0] * R[3] + p[1] * R[4] + p[2] * R[5])]; x.fillStyle = `rgb(${this.bg.map(v => v * 255).join()})`; x.fillRect(0, 0, this.c.width, this.c.height); x.lineWidth = s * .16; x.strokeStyle = '#a9a3bd';
    for (const b of this.m.b) { x.beginPath(); x.moveTo(...P(this.p[b.i])); x.lineTo(...P(this.p[b.j])); x.stroke(); }
    this.p.forEach((p, i) => { const c = this.coef ? this.coef[i] : 0; for (const g of [1, -1]) { const q = P(p.map((v, k) => v + g * .7 * this.n[i][k])); x.globalAlpha = .75; x.fillStyle = `rgb(${this.cols[c * g > 0 ? 0 : 1].map(v => v * 255).join()})`; x.beginPath(); x.arc(...q, s * Math.sqrt(Math.abs(c)) * .95, 0, 7); if (Math.abs(c) > .03) x.fill(); } x.globalAlpha = 1; x.fillStyle = `rgb(${EL[this.m.a[i].el].col.map(v => v * 255).join()})`; x.beginPath(); x.arc(...P(p), s * .25, 0, 7); x.fill(); });
  }
}
