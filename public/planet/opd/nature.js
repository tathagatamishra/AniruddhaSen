import { Geo, rng } from './geo.js';
import { P } from './palette.js';

const PI = Math.PI;
// extra bytes for plants: [bend 0..255, flutter 0..255, leaf variation]
const make = (name, fn) => { const g = new Geo(); fn(g); return g.done(name); };

// A leafy volume: a dark core plus real leaf shapes sitting on its surface. No alpha textures,
// so the silhouettes are anti-aliased geometry and there is no transparent overdraw.
function clump(g, r, x, y, z, rx, ry, rz, count, size, pals, core, top, detail) {
  const bendAt = yy => Math.round(Math.min(1, Math.max(0, yy / top)) * 255);
  g.extra = [bendAt(y), 0, 128];
  const n = detail > .7 ? 9 : 7;
  g.ball(x, y, z, rx * .86, ry * .86, rz * .86, n, { pal: core, rows: detail > .7 ? 6 : 4 });
  const golden = PI * (3 - Math.sqrt(5));
  for (let k = 0; k < count; k++) {
    const v = 1 - 2 * (k + .5) / count, a = k * golden + r() * .5, s = Math.sqrt(1 - v * v);
    if (v < -.72) continue;
    const nx = Math.cos(a) * s, ny = v, nz = Math.sin(a) * s;
    const lift = .93 + r() * .13;
    const px = x + nx * rx * lift, py = y + ny * ry * lift, pz = z + nz * rz * lift;
    // Leaves droop outward like shingles, so light catches their tips.
    const down = [nx * ny, -(1 - ny * ny) - .02, nz * ny]; let l = Math.hypot(...down) || 1;
    const tw = (r() - .5) * 1.3, side = [ny * down[2] / l - nz * down[1] / l, nz * down[0] / l - nx * down[2] / l, nx * down[1] / l - ny * down[0] / l];
    const d = [0, 1, 2].map(i => down[i] / l * Math.cos(tw) + side[i] * Math.sin(tw)), w = [0, 1, 2].map(i => side[i] * Math.cos(tw) - down[i] / l * Math.sin(tw));
    const out = [nx, ny, nz], sz = size * (.8 + r() * .5), pal = pals[ny > .35 ? (r() < .72 ? 1 : 0) : ny > -.2 ? (r() < .3 ? 1 : 0) : (r() < .4 ? 2 : 0)];
    const P3 = (u, vv, o) => [px + d[0] * u * sz + w[0] * vv * sz + out[0] * o * sz, py + d[1] * u * sz + w[1] * vv * sz + out[1] * o * sz, pz + d[2] * u * sz + w[2] * vv * sz + out[2] * o * sz];
    const jitter = [(r() - .5) * .5, (r() - .5) * .5, (r() - .5) * .5];
    const N = o => { const q = [out[0] + jitter[0] + d[0] * o, out[1] + jitter[1] + d[1] * o + .12, out[2] + jitter[2] + d[2] * o]; const m = Math.hypot(...q); return q.map(t => t / m); };
    const tone = Math.round(r() * 255), b = bendAt(py);
    g.extra = [b, 30, tone]; const A = g.v(...P3(-.55, 0, -.05), ...N(-.25), pal);
    g.extra = [b, 130, tone]; const B = g.v(...P3(.05, .42, .10), ...N(0), pal), C = g.v(...P3(.05, -.42, .10), ...N(0), pal);
    g.extra = [b, 255, tone]; const D = g.v(...P3(.72, 0, .26), ...N(.35), pal);
    g.tri(A, B, D); g.tri(A, D, C);
  }
  g.extra = [0, 0, 128];
}
function trunk(g, pts, n, pal, top) {
  g.tube(pts.map(q => ({ p: q.slice(0, 3), r: q[3], b: [Math.round(Math.min(1, q[1] / top) * 255), 0, 128] })), n, { pal, ref: [1, 0, 0] });
}

const LEAF = () => [P('leafA'), P('leafB'), P('leafC')];
const LIME = () => [P('limeA'), P('limeB'), P('leafA')];
const PINE = () => [P('pineA'), P('pineB'), P('pineCore')];
const BLOSSOM = () => [P('blossomA'), P('blossomB'), P('blossomA')];

// q = detail 0..1. The same recipe produces every LOD.
export const roundTree = (kind = 'leaf', q = 1) => make('roundTree-' + kind, g => {
  const r = rng(11), pals = kind === 'lime' ? LIME() : kind === 'blossom' ? BLOSSOM() : LEAF(), core = P(kind === 'lime' ? 'limeCore' : kind === 'blossom' ? 'blossomCore' : 'leafCore');
  const bark = P(kind === 'blossom' ? 'woodDark' : 'bark'), top = 4.6, s = .325 / Math.sqrt(q), c = n => Math.round(n * q);
  trunk(g, [[0, 0, 0, .34], [0, .22, 0, .21], [.03, 1, 0, .17], [.02, 1.9, .02, .14], [0, 2.7, 0, .09]], 8, bark, top);
  trunk(g, [[.02, 1.35, 0, .1], [.42, 1.95, .12, .07], [.72, 2.4, .2, .05]], 6, bark, top);
  trunk(g, [[.02, 1.5, 0, .09], [-.4, 2, -.12, .06], [-.66, 2.4, -.2, .05]], 6, bark, top);
  clump(g, r, 0, 3.35, 0, 1.28, 1.18, 1.28, c(190), s, pals, core, top, q);
  clump(g, r, .86, 2.72, .3, .84, .74, .84, c(98), s, pals, core, top, q);
  clump(g, r, -.82, 2.78, -.22, .88, .78, .86, c(102), s, pals, core, top, q);
  clump(g, r, -.18, 2.66, .84, .78, .68, .74, c(84), s, pals, core, top, q);
});
export const columnTree = (q = 1) => make('columnTree', g => {
  const r = rng(5); trunk(g, [[0, 0, 0, .2], [0, .9, 0, .15]], 8, P('bark'), 4.4);
  clump(g, r, 0, 2.35, 0, .84, 1.92, .84, Math.round(260 * q), .27 / Math.sqrt(q), LEAF(), P('leafCore'), 4.4, q);
});
export const pineTree = (q = 1) => make('pineTree', g => {
  const r = rng(8), top = 5; trunk(g, [[0, 0, 0, .24], [0, 1.2, 0, .17]], 8, P('bark'), top);
  const tiers = [[.75, 1.42, 1.5], [1.75, 1.14, 1.35], [2.68, .86, 1.2], [3.5, .56, 1.15]], n = q > .7 ? 13 : 9;
  tiers.forEach(([y, rad, h], t) => {
    // skirt of overlapping needle leaves on a cone
    const b = Math.round(y / top * 255);
    g.extra = [b, 0, 128]; g.cyl(0, y + .12, 0, rad * .84, 0, h, 10, { pal: P('pineCore'), bottom: true });
    for (let row = 0; row < 3; row++) { const m = Math.round((n - row * 3) * (1 - t * .13)); for (let k = 0; k < m; k++) {
      const a = (k + row * .5 + r() * .25) / m * PI * 2, f = row / 3, R = rad * (1 - f * .82), yy = y + .14 + h * f * .8, c = Math.cos(a), s = Math.sin(a), len = .66 * (1 - f * .2) * (rad * .45 + .4), w = 3.6 * R / m * .62 + .06;
      const tone = Math.round(r() * 255), pal = r() < .45 ? P('pineB') : P('pineA');
      const I = [c * R * .55, yy + .34 * h * .4, s * R * .55], T = [c * (R + len * .3), yy - .16 + r() * .06, s * (R + len * .3)], M = [c * R * .9, yy + .1, s * R * .9];
      const nr = [c * .72, .7, s * .72];
      g.extra = [b, 20, tone]; const A = g.v(...I, ...nr, pal); g.extra = [b, 110, tone];
      const B = g.v(M[0] - s * w, M[1] - .04, M[2] + c * w, c * .7 - s * .45, .6, s * .7 + c * .45, pal), C = g.v(M[0] + s * w, M[1] - .04, M[2] - c * w, c * .7 + s * .45, .6, s * .7 - c * .45, pal);
      g.extra = [b, 240, tone]; const D = g.v(...T, c * .9, .42, s * .9, pal); g.tri(A, B, D); g.tri(A, D, C);
    } }
  });
  g.extra = [0, 0, 128];
});
export const palmTree = () => make('palmTree', g => {
  const top = 5, r = rng(3), pts = [];
  for (let k = 0; k <= 9; k++) { const t = k / 9; pts.push([.75 * t * t, t * 4.1, .12 * Math.sin(t * 3), .2 - t * .075 + (k % 2 ? .022 : 0) + (k === 0 ? .1 : 0)]); }
  trunk(g, pts, 9, P('barkLight'), top);
  const [cx, cy, cz] = [.75, 4.12, .02];
  g.extra = [210, 0, 128]; for (let k = 0; k < 3; k++) g.ball(cx + Math.cos(k * 2.1) * .17, cy - .1, cz + Math.sin(k * 2.1) * .17, .13, .14, .13, 7, { pal: P('woodDark') });
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * PI * 2 + r() * .3, up = k % 2 ? .62 : .3, len = 1.9 + r() * .35, c = Math.cos(a), s = Math.sin(a), pal = k % 2 ? P('palmB') : P('palmA'); let prev = null; const seg = 6, tone = Math.round(r() * 255);
    for (let j = 0; j <= seg; j++) { const t = j / seg, R = len * t * (1 - .12 * t), y = cy + up * t * 1.5 - 1.75 * t * t, w = .36 * Math.sin(Math.min(1, t * 1.25 + .12) * PI) ** .7 * (1 - t * .25) + .015;
      const m = [cx + c * R, y, cz + s * R], fl = Math.round(40 + 190 * t); g.extra = [215, fl, tone];
      const M = g.v(...m, c * .25, 1, s * .25, pal), L = g.v(m[0] - s * w, y - w * .55, m[2] + c * w, -s * .55, .8, c * .55, pal), Q = g.v(m[0] + s * w, y - w * .55, m[2] - c * w, s * .55, .8, -c * .55, pal);
      if (prev) { g.quad(prev[0], M, L, prev[1]); g.quad(prev[0], prev[2], Q, M); } prev = [M, L, Q]; }
  }
  g.extra = [0, 0, 128];
});
export const bush = (kind = 'leaf', q = 1) => make('bush-' + kind, g => {
  const r = rng(21), pals = kind === 'lime' ? LIME() : kind === 'blossom' ? BLOSSOM() : LEAF(), core = P(kind === 'lime' ? 'limeCore' : kind === 'blossom' ? 'blossomCore' : 'leafCore'), s = .26 / Math.sqrt(q), c = n => Math.round(n * q);
  clump(g, r, 0, .42, 0, .66, .56, .62, c(84), s, pals, core, 3, q); clump(g, r, .52, .3, .2, .42, .38, .42, c(40), s, pals, core, 3, q); clump(g, r, -.46, .32, -.12, .46, .4, .44, c(42), s, pals, core, 3, q);
});
export const ballBush = (q = 1) => make('ballBush', g => clump(g, rng(31), 0, .62, 0, .7, .7, .7, Math.round(170 * q), .21 / Math.sqrt(q), LEAF(), P('leafCore'), 4, q));
// One metre of clipped hedge.
export const hedge = (q = 1) => make('hedge', g => {
  const r = rng(41), pals = LEAF(); g.extra = [0, 0, 128]; g.box(0, 0, 0, 1.02, .62, .56, { r: .08, pal: P('leafCore'), open: true });
  const leaf = (x, y, z, n, u, v) => { const s = .17 * (.85 + r() * .5), pal = pals[n[1] > .5 ? (r() < .7 ? 1 : 0) : (r() < .7 ? 0 : 2)], t = Math.round(r() * 255), a = r() * 6.28, c = Math.cos(a), q2 = Math.sin(a), X = u.map((e, i) => e * c + v[i] * q2), Y = u.map((e, i) => -e * q2 + v[i] * c);
    const pt = (i, j, o) => [x + X[0] * i * s + Y[0] * j * s + n[0] * o * s, y + X[1] * i * s + Y[1] * j * s + n[1] * o * s, z + X[2] * i * s + Y[2] * j * s + n[2] * o * s], N = [n[0] + (r() - .5) * .6, n[1] + (r() - .5) * .6, n[2] + (r() - .5) * .6];
    g.extra = [4, 60, t]; const A = g.v(...pt(-.6, 0, 0), ...N, pal), B = g.v(...pt(0, .42, .15), ...N, pal), C = g.v(...pt(0, -.42, .15), ...N, pal), D = g.v(...pt(.7, 0, .3), ...N, pal); g.tri(A, B, D); g.tri(A, D, C); };
  const m = Math.round(38 * q); for (let k = 0; k < m; k++) leaf((r() - .5) * 1, .62, (r() - .5) * .54, [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  for (const s of [-1, 1]) for (let k = 0; k < m * .8; k++) leaf((r() - .5) * 1, .06 + r() * .54, s * .28, [0, 0, s], [1, 0, 0], [0, 1, 0]);
  g.extra = [0, 0, 128];
});
// Grass tuft: five curved blades, two triangles each.
export const tuft = (blades = 5) => make('tuft', g => {
  const r = rng(77); for (let k = 0; k < blades; k++) { const a = k / blades * PI * 2 + r(), c = Math.cos(a), s = Math.sin(a), h = .26 + r() * .24, w = .026 + r() * .014, lean = .09 + r() * .12, x = c * .05, z = s * .05, pal = r() < .5 ? P('bladeA') : P('bladeB'), t = Math.round(r() * 255);
    g.extra = [0, 0, t]; const A = g.v(x - s * w, 0, z + c * w, c * .3, .9, s * .3, pal), B = g.v(x + s * w, 0, z - c * w, c * .3, .9, s * .3, pal);
    g.extra = [150, 60, t]; const C = g.v(x - s * w * .7 + c * lean * .4, h * .6, z + c * w * .7 + s * lean * .4, c * .3, .9, s * .3, pal), D = g.v(x + s * w * .7 + c * lean * .4, h * .6, z - c * w * .7 + s * lean * .4, c * .3, .9, s * .3, pal);
    g.extra = [255, 160, t]; const T = g.v(x + c * lean, h, z + s * lean, c * .3, .9, s * .3, pal); g.quad(A, B, D, C); g.tri(C, D, T); } g.extra = [0, 0, 128]; });
export const flower = pal => make('flower-' + pal, g => {
  const r = rng(9); for (let j = 0; j < 3; j++) { const x = (r() - .5) * .34, z = (r() - .5) * .34, h = .22 + r() * .16; g.extra = [40, 0, 90]; g.face([[x - .015, 0, z + .015], [x + .015, 0, z - .015], [x, h, z]], P('bladeA'), [.4, .8, .4]); g.extra = [90, 30, 128];
    for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2, c = Math.cos(a), s = Math.sin(a), R = .1, A = g.v(x, h, z, 0, 1, 0, P(pal)), B = g.v(x + c * R * .7 - s * .045, h + .035, z + s * R * .7 + c * .045, c * .3, 1, s * .3, P(pal)), C = g.v(x + c * R * 1.15, h + .02, z + s * R * 1.15, c * .3, 1, s * .3, P(pal)), D = g.v(x + c * R * .7 + s * .045, h + .035, z + s * R * .7 - c * .045, c * .3, 1, s * .3, P(pal)); g.quad(A, B, C, D); }
    for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2, b = (k + 1) / 4 * PI * 2; g.face([[x, h + .05, z], [x + Math.cos(a) * .042, h + .012, z + Math.sin(a) * .042], [x + Math.cos(b) * .042, h + .012, z + Math.sin(b) * .042]], P('honey'), [0, 1, 0]); } } g.extra = [0, 0, 128]; });
export const rock = seed => make('rock' + seed, g => {
  const r = rng(seed * 13 + 1), n = 7, rows = 4, R = [.62, .42, .5]; const pts = [];
  for (let j = 0; j <= rows; j++) for (let k = 0; k < n; k++) { const t = j / rows * PI * .62, a = (k + (j % 2) * .5) / n * PI * 2, w = .86 + r() * .3; pts.push([Math.cos(a) * Math.sin(t) * R[0] * w, Math.cos(t) * R[1] * (.92 + r() * .16), Math.sin(a) * Math.sin(t) * R[2] * w]); }
  const at = (j, k) => pts[j * n + (k % n + n) % n]; for (let j = 0; j < rows; j++) for (let k = 0; k < n; k++) { const o = j % 2; const a = at(j, k), b = at(j, k + 1), c = at(j + 1, k + o), d = at(j + 1, k + o + 1), pal = P(r() < .5 ? 'rock' : 'rockDark');
    const f = q => { const m = [(q[0][0] + q[1][0] + q[2][0]), (q[0][1] + q[1][1] + q[2][1]), (q[0][2] + q[1][2] + q[2][2])], e = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], h = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]], N = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]]; if (N[0] * m[0] + N[1] * m[1] + N[2] * m[2] < 0) N.forEach((_, i) => N[i] *= -1); const l = Math.hypot(...N); if (l > 1e-6) g.face(q, pal, N.map(v => v / l)); };
    if (j) f([a, b, o ? d : c]); if (o) f([a, c, d]); else { f([b, c, d]); } }
});
export const reeds = () => make('reeds', g => { const r = rng(17); for (let k = 0; k < 9; k++) { const x = (r() - .5) * .7, z = (r() - .5) * .5, h = .8 + r() * .7, l = (r() - .5) * .25; g.extra = [70, 20, 120]; g.tube([{ p: [x, 0, z], r: .028 }, { p: [x + l * .5, h * .6, z], r: .022 }, { p: [x + l, h, z], r: .01 }], 4, { pal: P(k % 2 ? 'leafA' : 'limeA'), ref: [1, 0, 0] }); if (k % 3 === 0) { g.extra = [80, 20, 120]; g.cyl(x + l, h - .05, z, .05, .045, .26, 6, { pal: P('woodDark') }); } } g.extra = [0, 0, 128]; });
export const lily = () => make('lily', g => { const r = rng(4); for (const [x, z, s] of [[0, 0, .34], [.5, .2, .24], [.12, .52, .2]]) { const a0 = r() * 6; const c = g.v(x, .03, z, 0, 1, 0, P('leafB')); let p = null; for (let k = 0; k <= 11; k++) { const a = a0 + k / 11 * PI * 1.8, v = g.v(x + Math.cos(a) * s, .03, z + Math.sin(a) * s, 0, 1, 0, P('leafA')); if (p !== null) g.tri(c, p, v); p = v; } } for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; g.ball(Math.cos(a) * .07, .1, Math.sin(a) * .07, .06, .08, .06, 6, { pal: P('flowerPink') }); } });
export const duck = () => make('duck', g => { g.ball(0, .13, 0, .2, .16, .3, 12, { pal: P('white') }); g.ball(0, .2, -.27, .08, .08, .13, 8, { pal: P('white') }); g.ball(0, .42, .24, .125, .125, .125, 12, { pal: P('white') }); g.tube([{ p: [0, .18, .17], r: .09 }, { p: [0, .36, .23], r: .07 }], 8, { pal: P('white') }); g.soft(0, .37, .38, .1, .04, .14, .018, { pal: P('honey') }); for (const s of [-1, 1]) { g.ball(s * .1, .46, .3, .02, .026, .02, 6, { pal: P('eye') }); g.ball(s * .18, .17, -.03, .05, .1, .2, 8, { pal: P('ivory') }); } });
export const bird = () => make('bird', g => { const w = P('white'), c = P('charcoal'); g.extra = [0, 0, 0]; g.ball(0, 0, 0, .1, .09, .27, 7, { pal: w, rows: 5 }); g.face([[-.08, .01, -.22], [.08, .01, -.22], [.11, .01, -.46], [-.11, .01, -.46]], w, [0, 1, 0]); g.ball(0, .03, .3, .025, .025, .07, 4, { pal: P('honey'), rows: 3 });
  for (const s of [-1, 1]) { const v = (x, z, b, pal) => { g.extra = [b, 0, 0]; return g.v(s * x, .03, z, 0, 1, 0, pal); }; const a = v(.05, .14, 0, w), b = v(.05, -.15, 0, w), d = v(.44, .12, 150, w), e = v(.44, -.12, 150, w), f = v(.86, -.08, 255, c), h = v(.44, .12, 150, c), i = v(.44, -.12, 150, c); g.quad(a, d, e, b); g.tri(h, f, i); } g.extra = [0, 0, 0]; });
