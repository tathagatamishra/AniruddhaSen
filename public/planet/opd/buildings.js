import { Geo } from './geo.js';
import { P } from './palette.js';
import { SEATS, FOUNTAIN } from './layout.js';

const PI = Math.PI, E = PI / 2;
export const make = (name, fn) => { const g = new Geo(); fn(g); return g.done(name); };

// ---- shared parts. Everything faces +z in its own space.
function pane(g, x, y, z, w, h, o = {}) {
  const f = o.f ?? .1, frame = o.frame ?? P('white'), glass = o.glass ?? P('glass');
  g.box(x, y + f * .6, z - .05, w - f, h - f * 1.2, .1, { r: .005, pal: glass });
  g.box(x - w / 2 + f / 2, y, z, f, h, .16, { r: .02, pal: frame });
  g.box(x + w / 2 - f / 2, y, z, f, h, .16, { r: .02, pal: frame });
  g.box(x, y + h - f, z, w, f, .16, { r: .02, pal: frame });
  g.box(x, y - .02, z + .03, w + .12, f, .24, { r: .025, pal: o.sill ?? frame });
  for (let k = 1; k < (o.cols ?? 1); k++) g.box(x - w / 2 + w * k / o.cols, y, z, f * .6, h, .13, { r: .01, pal: frame });
  for (let k = 1; k < (o.rows ?? 1); k++) g.box(x, y + h * k / o.rows - f * .3, z, w, f * .6, .13, { r: .01, pal: frame });
}
function door(g, x, z, w, h, o = {}) {
  const pal = o.pal ?? P('teal'), fr = o.frame ?? P('white');
  g.box(x, 0, z, w + .24, h + .12, .16, { r: .03, pal: fr });
  if (o.double) {
    for (const s of [-1, 1]) { g.box(x + s * w / 4, .06, z + .05, w / 2 - .05, h - .08, .14, { r: .02, pal: o.glass ?? P('glass') }); g.box(x + s * .1, h * .4, z + .15, .05, .5, .06, { r: .02, pal: P('steel') }); }
    g.box(x, .0, z + .06, .07, h, .15, { r: .01, pal: fr });
  } else {
    g.box(x, .04, z + .05, w, h, .14, { r: .03, pal });
    g.box(x, h * .52, z + .09, w * .58, h * .34, .1, { r: .02, pal: P('glass') });
    g.ball(x + w * .34, h * .44, z + .16, .06, .06, .06, 8, { pal: P('brass') });
  }
}
function awning(g, x, y, z, w, d, a, b, n = 8) {
  const drop = d * .42, step = w / n;
  for (let k = 0; k < n; k++) {
    const x0 = x - w / 2 + k * step, pal = k % 2 ? b : a, t = .05;
    const top = [[x0, y, z], [x0 + step, y, z], [x0 + step, y - drop, z + d], [x0, y - drop, z + d]];
    g.face(top, pal, [0, .92, .39]);
    g.face([...top].reverse().map(q => [q[0], q[1] - t, q[2]]), pal, [0, -.92, -.39]);
    // scalloped valance
    const cx = x0 + step / 2, r = step / 2, pts = [[x0, y - drop, z + d]];
    for (let j = 0; j <= 6; j++) pts.push([cx - Math.cos(j / 6 * PI) * r, y - drop - .12 - Math.sin(j / 6 * PI) * r * .55, z + d]);
    pts.push([x0 + step, y - drop, z + d]);
    g.face(pts, pal, [0, 0, 1]); g.face([...pts].reverse(), pal, [0, 0, -1]);
  }
  for (const s of [-1, 1]) g.face([[x + s * w / 2, y, z], [x + s * w / 2, y - drop, z + d], [x + s * w / 2, y - drop - .05, z + d], [x + s * w / 2, y - .05, z]], a, [s, 0, 0]);
}
function rail(g, x0, z0, x1, z1, y, h, pal, step = .55) {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / step)), yaw = Math.atan2(-(z1 - z0), x1 - x0);
  g.at((x0 + x1) / 2, y, (z0 + z1) / 2, yaw, () => {
    g.box(0, h - .07, 0, l, .07, .07, { r: .02, pal }); g.box(0, h * .42, 0, l, .045, .045, { r: .01, pal });
    for (let k = 0; k <= n; k++) g.box(-l / 2 + l * k / n, 0, 0, .05, h - .04, .05, { r: .01, pal, open: true });
  });
}
function planter(g, x, y, z, w, d, h = .42, pal = P('white')) {
  g.box(x, y, z, w, h, d, { r: .05, pal }); g.box(x, y + h - .05, z, w - .14, .06, d - .14, { r: .01, pal: P('soil') });
}
function acUnit(g, x, y, z, s = 1) {
  g.at(x, y, z, 0, () => {
    g.box(0, .08, 0, 1.1, .62, 1.1, { r: .06, pal: P('white'), open: true });
    g.cyl(0, .7, 0, .42, .42, .05, 14, { pal: P('grey'), b: .015, top: P('charcoal') });
    for (let k = 0; k < 3; k++) g.at(0, .75, 0, k * PI / 3, () => g.box(0, 0, 0, .74, .02, .1, { r: .005, pal: P('grey') }));
    g.box(0, 0, 0, .9, .1, .9, { r: .01, pal: P('charcoal') });
  }, s);
}
const crossPoly = (s, t) => [[-t, s], [t, s], [t, t], [s, t], [s, -t], [t, -t], [t, -s], [-t, -s], [-t, -t], [-s, -t], [-s, t], [-t, t]];
const shift = (poly, x, y) => poly.map(q => [q[0] + x, q[1] + y]);
export const heartPoly = s => Array.from({ length: 22 }, (_, k) => { const t = k / 22 * PI * 2; return [s * .062 * 16 * Math.sin(t) ** 3, s * .062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });

// ---- hospital. Built in world coordinates because the avenue runs straight through its lobby.
export const hospital = () => make('hospital', g => {
  const wall = P('ivory'), trim = P('white'), teal = P('teal'), dark = P('tealDark'), glass = P('glass'), roof = P('roofGrey');
  // plinth
  g.box(-5.6, 0, -14.4, 23.6, .12, 11.6, { r: .05, pal: P('sand') });

  // main ward: three floors
  const wx = -10.9, wz = -14.8, ww = 12.2, wd = 10.8, fh = 2.55, H = fh * 3 + .3;
  g.box(wx, .1, wz, ww, H, wd, { r: .22, pal: wall, top: roof });
  g.box(wx, .1, wz, ww + .24, .7, wd + .24, { r: .08, pal: P('cream') });
  for (let f = 1; f < 3; f++) g.box(wx, .1 + fh * f + .02, wz, ww + .14, .16, wd + .14, { r: .05, pal: trim });
  // parapet
  const py = H + .1;
  for (const s of [-1, 1]) { g.box(wx, py - .22, wz + s * (wd / 2 - .1), ww + .3, .56, .3, { r: .08, pal: trim }); g.box(wx + s * (ww / 2 - .1), py - .22, wz, .3, .56, wd + .3, { r: .08, pal: trim }); }
  // windows south
  for (let f = 0; f < 3; f++) for (let k = 0; k < 5; k++) {
    const x = wx - 4.7 + k * 2.35;
    g.at(x, .1 + fh * f + .82, wz + wd / 2 + .02, 0, () => pane(g, 0, 0, 0, 1.6, 1.36, { cols: 2, sill: f ? trim : teal }));
    if (f && (k + f) % 2 === 0) { planter(g, x, .1 + fh * f + .55, wz + wd / 2 + .28, 1.5, .34, .24, teal); }
  }
  // windows west and a few to the north
  for (let f = 0; f < 3; f++) for (let k = 0; k < 4; k++) g.at(wx - ww / 2 - .02, .1 + fh * f + .82, wz - 3.7 + k * 2.45, -E, () => pane(g, 0, 0, 0, 1.6, 1.36, { cols: 2 }));
  // east face above the lobby
  for (let k = 0; k < 2; k++) g.at(wx + ww / 2 + .02, .1 + fh * 2 + .82, wz + 1.6 + k * 2.3, E, () => pane(g, 0, 0, 0, 1.6, 1.36, { cols: 2 }));
  // teal corner fin with the big cross
  g.box(wx + ww / 2 - 1.1, .1, wz + wd / 2 - .55, 2.7, H + 1.9, 1.5, { r: .16, pal: teal });
  g.box(wx + ww / 2 - 1.1, H + 1.94, wz + wd / 2 - .55, 2.9, .2, 1.7, { r: .06, pal: trim });
  g.extrude(shift(crossPoly(.86, .3), wx + ww / 2 - 1.1, H + .55), wz + wd / 2 + .18, .2, { pal: trim, r: .05 });
  g.at(wx + ww / 2 + .24, 0, wz + wd / 2 - .56, E, () => g.extrude(shift(crossPoly(.5, .18), 0, H + .85), 0, .14, { pal: trim, r: .04 }));
  for (let k = 0; k < 4; k++) g.box(wx + ww / 2 - 1.1, 1 + k * 1.62, wz + wd / 2 + .2, 1.9, .1, .1, { r: .03, pal: dark });

  // helipad on the ward roof
  g.cyl(wx - 2, py + .02, wz + .4, 3.2, 3.2, .42, 36, { pal: trim, top: dark, b: .08 });
  g.cyl(wx - 2, py + .43, wz + .4, 2.72, 2.72, .03, 36, { pal: P('marking'), b: .005 });
  g.cyl(wx - 2, py + .45, wz + .4, 2.52, 2.52, .03, 36, { pal: teal, b: .005 });
  g.at(wx - 2, py + .49, wz + .4, E / 2 * 0, () => { for (const s of [-1, 1]) g.box(s * .78, 0, 0, .46, .04, 2.5, { r: .01, pal: P('marking') }); g.box(0, 0, 0, 1.3, .04, .46, { r: .01, pal: P('marking') }); });
  for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; g.ball(wx - 2 + Math.cos(a) * 3.05, py + .48, wz + .4 + Math.sin(a) * 3.05, .08, .08, .08, 6, { pal: P('lampGlow') }); }
  // rooftop kit
  g.box(wx + 3.6, py - .05, wz - 2.7, 3.2, 1.9, 3, { r: .12, pal: wall, top: roof });
  g.at(wx + 3.6, py + .05, wz - 1.18, 0, () => door(g, 0, 0, .95, 1.45, { pal: teal }));
  g.box(wx + 3.6, py + 1.82, wz - 2.7, 3.5, .18, 3.3, { r: .06, pal: trim });
  acUnit(g, wx + 3, py + 2, wz - 2.9, .85); acUnit(g, wx + 4.3, py + 2, wz - 2.9, .85);
  acUnit(g, wx + 2.7, py, wz + .8); acUnit(g, wx + 4.2, py, wz + .8);
  g.cyl(wx - 5, py, wz - 4.2, .07, .03, 2.7, 6, { pal: P('steel') }); g.ball(wx - 5, py + 2.75, wz - 4.2, .1, .1, .1, 6, { pal: P('sirenRed') });
  for (let k = 0; k < 3; k++) g.at(wx - 3.6 + k * 1.7, py + .25, wz - 4.1, 0, () => g.pitch(.42, () => { g.box(0, 0, 0, 1.55, .07, 1.1, { r: .01, pal: P('white') }); g.box(0, .06, 0, 1.45, .03, 1, { r: .005, pal: P('glassDark') }); }));

  // glass lobby, low so the avenue behind it stays visible
  const lx = .6, lz = -14.2, lw = 10.6, ld = 9.6, lh = 4.3;
  g.box(lx, .1, lz, lw, lh, ld, { r: .14, pal: wall, top: roof });
  for (const s of [-1, 1]) { g.box(lx, lh, lz + s * (ld / 2 - .08), lw + .3, .46, .34, { r: .08, pal: trim }); g.box(lx + s * (lw / 2 - .08), lh, lz, .34, .46, ld + .3, { r: .08, pal: trim }); }
  // curtain wall south, leaving the doorway clear
  for (const [x, w, c] of [[-2.85, 2.9, 2], [3.75, 3.9, 3]]) g.at(x, .5, lz + ld / 2 + .02, 0, () => pane(g, 0, 0, 0, w, 3.1, { cols: c, rows: 2, frame: trim }));
  g.at(0, .1, lz + ld / 2 + .02, 0, () => { door(g, 0, 0, 2.5, 2.5, { double: true, glass: P('glassDark') }); pane(g, 0, 2.72, 0, 2.7, .86, { cols: 2 }); });
  g.at(0, .1, lz - ld / 2 - .02, PI, () => door(g, 0, 0, 2.5, 2.5, { double: true }));
  // canopy
  g.box(.5, 3.02, -8, 9, .3, 3.3, { r: .1, pal: trim, top: P('white') });
  g.box(.5, 2.96, -6.42, 9.1, .42, .16, { r: .05, pal: teal }); for (const s of [-1, 1]) g.box(.5 + s * 4.5, 2.96, -8, .16, .42, 3.3, { r: .05, pal: teal });
  for (const x of [-3.5, 4.5]) { g.cyl(x, .1, -6.85, .17, .17, 2.95, 12, { pal: teal, b: .02 }); g.cyl(x, .1, -6.85, .3, .26, .3, 12, { pal: trim }); }
  for (const x of [-2, .5, 3]) g.box(x, 2.94, -7.8, .9, .08, .5, { r: .02, pal: P('lampGlow') });
  // roof sign
  g.box(.6, lh + .44, -9.72, 9.7, .16, .4, { r: .03, pal: P('steel') });
  g.text('HOSPITAL', .6, lh + .62, -9.86, 1.22, { depth: .28, pal: P('red'), weight: .22, gap: .28 });
  for (let k = 0; k < 6; k++) g.box(-3.6 + k * 1.68, lh + .3, -10.02, .07, 1.5, .07, { r: .01, pal: P('steel') });
  // skylights and a roof garden over the lobby
  for (let k = 0; k < 3; k++) { g.box(-1.6 + k * 2.2, lh + .08, -14.6, 1.5, .34, 2.6, { r: .06, pal: trim }); g.box(-1.6 + k * 2.2, lh + .4, -14.6, 1.24, .08, 2.34, { r: .03, pal: glass }); }
  acUnit(g, 4.6, lh + .1, -17.2, .9); acUnit(g, 3.2, lh + .1, -17.2, .9);

  // emergency wing, east, beside the ambulance bays
  g.box(6.3, 2.6, -14.4, 2.2, .26, 5.4, { r: .08, pal: P('red') }); g.box(7.36, 2.52, -14.4, .14, .42, 5.5, { r: .04, pal: trim });
  for (const z of [-16.8, -12]) g.cyl(7.2, .1, z, .11, .11, 2.5, 10, { pal: trim, b: .01 });
  g.at(5.92, .1, -14.4, E, () => { door(g, 0, 0, 2.2, 2.2, { double: true }); });
  g.at(5.98, 3.12, -14.4, E, () => { g.box(0, -.06, .02, 4.5, .74, .14, { r: .05, pal: P('red') }); g.text('EMERGENCY', 0, .1, .09, .42, { depth: .07, pal: trim, weight: .2 }); });
  for (const z of [-17.6, -11.2]) g.at(5.94, .9, z, E, () => pane(g, 0, 0, 0, 1.3, 1.5, { cols: 1 }));

  // forecourt planters and steps
  for (const [x, w] of [[-6.6, 2.6], [-10.2, 2.6], [-13.8, 2.6]]) planter(g, x, .1, -8.75, w, .8, .46, trim);
  for (const x of [-4.6, 5.8]) planter(g, x, .1, -7.7, .9, 1.9, .5, teal);
});

// Chunky 3D icons stand on the roofs so each checkpoint reads from the far view.
function icon(g, kind, pal) {
  if (kind === 'check') g.ribbon([[-.62, .55], [-.18, .1], [.68, 1.05]], .34, -.14, .28, pal);
  if (kind === 'check') { g.at(0, 0, 0, PI, () => g.ribbon([[.62, .55], [.18, .1], [-.68, 1.05]], .34, -.14, .28, pal)); }
  if (kind === 'swap') {
    const f = [[-.78, .92], [.12, .92], [.12, .72], [.8, 1.1], [.12, 1.48], [.12, 1.26], [-.78, 1.26]];
    g.extrude(f, -.13, .26, { pal, back: true, r: .04 });
    g.extrude(f.map(q => [-q[0], q[1] - .72]), -.13, .26, { pal: P('white'), back: true, r: .04 });
  }
  if (kind === 'doc') {
    g.box(0, 0, 0, 1.02, 1.36, .2, { r: .06, pal: P('white') });
    for (const [y, w] of [[1.02, .6], [.78, .6], [.54, .38]]) for (const s of [1, -1]) g.box(s > 0 ? -(.6 - w) / 2 : (.6 - w) / 2, y, s * .1, w, .09, .05, { r: .01, pal });
    g.at(.3, .2, .16, 0, () => g.extrude(crossPoly(.2, .07), -.04, .08, { pal: P('red'), r: .015 }));
  }
}

const kiosk = (name, roof, accent, sign, kind) => make(name, g => {
  const wall = P('ivory'), trim = P('white'), a = P(accent);
  g.box(0, 0, 0, 5.3, .16, 4, { r: .05, pal: P('sand') });
  g.box(0, .14, -.35, 4.6, 2.75, 2.9, { r: .16, pal: wall });
  g.box(0, .14, -.35, 4.72, .62, 3.02, { r: .06, pal: a });
  // service window with a warm interior
  g.box(.42, 1.08, 1.06, 2.9, 1.34, .12, { r: .02, pal: P('glassDark') });
  g.box(.42, 1.02, 1.3, 3.3, .13, .72, { r: .05, pal: P('woodLight') });
  g.box(.42, .16, 1.18, 3, .88, .16, { r: .04, pal: P('wood') });
  for (const x of [-1.08, 1.92]) g.box(x, 1.08, 1.12, .12, 1.4, .18, { r: .02, pal: trim });
  g.box(.42, 2.42, 1.12, 3.12, .12, .18, { r: .02, pal: trim });
  // clerk behind the counter
  g.tube([{ p: [.1, 1.1, 1.17], r: [.24, .14] }, { p: [.1, 1.5, 1.17], r: [.22, .14], m: a }, { p: [.1, 1.6, 1.17], r: [.1, .08] }], 8, { ref: [1, 0, 0] });
  g.ball(.1, 1.86, 1.2, .22, .23, .2, 10, { pal: P('skin3') }); g.ball(.1, 1.93, 1.15, .24, .22, .2, 10, { pal: P('hair1'), to: .55 });
  g.box(1.05, 1.14, 1.28, .5, .34, .05, { r: .02, pal: P('charcoal') }); g.box(1.05, 1.17, 1.31, .43, .27, .03, { r: .005, pal: P('screen') });
  g.box(-.62, 1.14, 1.34, .26, .1, .2, { r: .03, pal: P('honey') });
  awning(g, .42, 2.72, 1.1, 3.4, 1.15, a, trim, 8);
  // side window, door
  g.at(2.32, 1.02, -.4, E, () => pane(g, 0, 0, 0, 1.4, 1.2, { cols: 2 }));
  g.at(-1.72, .14, 1.12, 0, () => door(g, 0, 0, .86, 1.95, { pal: a }));
  // pillow roof
  g.soft(0, 2.86, -.32, 5.5, .62, 3.9, .28, { pal: roof, seg: 2 });
  g.box(0, 2.78, -.32, 5.2, .16, 3.6, { r: .04, pal: trim });
  g.cyl(-1.55, 3.4, -1.2, .16, .16, .4, 10, { pal: trim }); g.cyl(-1.55, 3.76, -1.2, .24, .2, .1, 10, { pal: a });
  // icon totem
  g.at(.35, 3.46, -.2, E / 2, () => { g.box(0, 0, 0, 1.3, .12, .7, { r: .04, pal: trim }); g.at(0, .1, 0, 0, () => icon(g, kind, a)); }, 1.12);
  // fascia sign
  g.box(.42, 2.92, 1.68, 3.3, .46, .1, { r: .05, pal: a }); g.text(sign, .42, 3.03, 1.72, .26, { depth: .05, pal: trim, weight: .2 });
  // pots
  for (const x of [-2.35, 2.5]) { g.cyl(x, .14, 1.66, .2, .28, .42, 12, { pal: a, top: P('soil') }); }
  // queue posts
  for (const x of [2.45, 3.3]) g.cyl(x, .0, 2.4, .05, .05, .72, 8, { pal: P('brass') });
  g.box(2.87, .58, 2.4, .85, .07, .03, { r: .01, pal: a });
});
export const confirmation = () => kiosk('confirmation', P('roofTeal'), 'teal', 'CONFIRM', 'check');
export const reschedule = () => kiosk('reschedule', P('roofViolet'), 'violet', 'RESCHEDULE', 'swap');

export const prescription = () => make('prescription', g => {
  const trim = P('white'), a = P('blue');
  g.box(0, 0, 0, 5.2, .16, 4.4, { r: .05, pal: P('sand') });
  g.box(-.3, .14, -.2, 4.2, 2.95, 3.4, { r: .16, pal: P('sky') }); g.box(-.3, .14, -.2, 4.32, .6, 3.52, { r: .06, pal: a });
  // serves the avenue on its east side
  g.at(1.82, .14, -.2, E, () => {
    g.box(0, .92, -.02, 2.4, 1.35, .12, { r: .02, pal: P('glassDark') }); g.box(0, .86, .24, 2.8, .13, .66, { r: .05, pal: P('woodLight') });
    g.box(-.66, 1, .1, .62, .5, .06, { r: .03, pal: P('charcoal') }); g.box(-.66, 1.04, .13, .54, .4, .04, { r: .005, pal: P('screen') });
    awning(g, 0, 2.62, .0, 2.9, 1, a, trim, 7);
  });
  g.at(-.4, 0, 1.52, 0, () => { pane(g, .8, 1.05, 0, 1.6, 1.3, { cols: 2 }); g.at(-1, .14, 0, 0, () => door(g, 0, 0, .9, 1.95, { pal: a })); });
  g.box(-.3, 3.04, -.2, 4.7, .3, 3.9, { r: .1, pal: trim, top: P('roofGrey') });
  g.box(-.3, 3.3, 1.64, 3.8, .58, .14, { r: .05, pal: a }); g.text('PHARMACY', -.3, 3.44, 1.7, .32, { depth: .06, pal: trim, weight: .2 });
  // pill bottle on the roof
  g.at(-.5, 3.32, -.5, 0, () => { g.cyl(0, 0, 0, .62, .62, 1.05, 18, { pal: P('honey'), b: .1 }); g.cyl(0, .22, 0, .64, .64, .56, 18, { pal: trim, b: .01 }); g.cyl(0, 1.03, 0, .7, .7, .3, 18, { pal: trim, b: .07 });
    g.at(0, .5, .62, 0, () => g.extrude(crossPoly(.2, .07), 0, .06, { pal: P('red'), r: .015 })); g.at(.62, .5, 0, E, () => g.extrude(crossPoly(.2, .07), 0, .06, { pal: P('red'), r: .015 })); });
  acUnit(g, 1, 3.32, -1.3, .75);
  g.box(2.35, .14, 1.75, .5, .5, .5, { r: .06, pal: P('green'), top: P('soil') });
});

// ---- gates: rounded piers, a coloured beam and low fences either side
const gate = (name, color, sign, extra) => make(name, g => {
  const c = P(color), w = P('white');
  for (const s of [-1, 1]) {
    g.box(s * 2.5, 0, 0, .82, .3, .82, { r: .06, pal: P('sand') });
    g.box(s * 2.5, .26, 0, .6, 3.4, .6, { r: .12, pal: P('ivory') });
    g.box(s * 2.5, 1.1, 0, .64, .2, .64, { r: .04, pal: c });
    g.box(s * 4.75, 0, 0, .44, 1.25, .44, { r: .1, pal: P('ivory') }); g.ball(s * 4.75, 1.36, 0, .2, .2, .2, 10, { pal: c });
    g.at(s * 3.68, .1, 0, 0, () => { for (const y of [.18, .86]) g.box(0, y, 0, 1.76, .09, .08, { r: .02, pal: c }); for (let k = -3; k <= 3; k++) g.box(k * .26, .1, 0, .07, .95, .07, { r: .02, pal: c }); });
  }
  g.soft(0, 3.56, 0, 6.2, .78, .82, .3, { pal: c, seg: 2 });
  g.box(0, 3.6, 0, 5, .5, .92, { r: .06, pal: w });
  g.text(sign, 0, 3.7, .45, .32, { depth: .05, pal: c, weight: .21 });
  g.at(0, 0, 0, PI, () => g.text(sign, 0, 3.7, .45, .32, { depth: .05, pal: c, weight: .21 }));
  extra?.(g, c, w);
});
export const gateBooking = () => gate('gateBooking', 'blue', 'BOOKING', (g, c, w) => {
  g.at(0, 4.34, 0, 0, () => { g.box(0, 0, 0, 1.25, 1.14, .3, { r: .1, pal: w }); g.box(0, .82, 0, 1.29, .36, .34, { r: .08, pal: c });
    for (const s of [1, -1]) for (let k = 0; k < 6; k++) g.box(-.36 + k % 3 * .36, .16 + (k / 3 | 0) * .3, s * .15, .2, .18, .05, { r: .02, pal: k === 2 ? P('coral') : P('sky') });
    for (const x of [-.34, .34]) g.box(x, 1.06, 0, .1, .26, .12, { r: .03, pal: P('navy') }); });
  g.box(2, 0, 1.3, .7, 1.24, .5, { r: .1, pal: c }); g.at(2, 1.1, 1.32, 0, () => g.pitch(-.5, () => { g.box(0, 0, 0, .62, .46, .1, { r: .04, pal: w }); g.box(0, .05, .05, .5, .36, .04, { r: .01, pal: P('screen') }); }));
  g.box(-2, 0, 1.3, .7, 1.24, .5, { r: .1, pal: c }); g.at(-2, 1.1, 1.32, 0, () => g.pitch(-.5, () => { g.box(0, 0, 0, .62, .46, .1, { r: .04, pal: w }); g.box(0, .05, .05, .5, .36, .04, { r: .01, pal: P('screen') }); }));
});
export const gateSuccess = () => gate('gateSuccess', 'green', 'GET WELL', (g, c, w) => {
  for (const s of [0, PI]) g.at(0, 5.05, 0, s, () => g.extrude(heartPoly(.95), 0, .2, { pal: P('coral'), r: .06 }));
  const colors = ['coral', 'honey', 'teal', 'pink', 'violet'];
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const a = k * 1.9, x = s * 2.5 + Math.cos(a) * .42, y = 4.7 + (k % 3) * .36, z = Math.sin(a) * .42;
    g.ball(x, y, z, .28, .33, .28, 10, { pal: P(colors[k]) }); g.tube([{ p: [x, y - .32, z], r: .012 }, { p: [s * 2.5, 4.2, 0], r: .012 }], 3, { ref: [0, 0, 1] }); }
});
export const gateCancel = () => gate('gateCancel', 'coral', 'CANCELLED', g => {
  for (const s of [0, PI]) g.at(0, 4.94, 0, s, () => { for (const a of [PI / 4, -PI / 4]) g.roll(a, () => g.box(0, -.52, 0, .26, 1.04, .26, { r: .08, pal: P('coral') })); });
});

// ---- waiting court
export const chair = () => make('chair', g => { g.at(0, 0, 0, 0, () => {
  const c = P('teal'), m = P('pole');
  g.soft(0, .5, .02, .84, .13, .78, .06, { pal: c }); g.pitch(-.14, () => g.soft(0, .6, -.45, .84, .74, .12, .055, { pal: c }));
  for (const x of [-.36, .36]) for (const z of [-.3, .32]) g.cyl(x, 0, z, .035, .035, .52, 6, { pal: m, b: .005 });
  for (const x of [-.45, .45]) { g.box(x, .78, -.02, .08, .06, .56, { r: .025, pal: P('woodLight') }); g.box(x, .52, .2, .05, .28, .05, { r: .01, pal: m }); }
}, 1, .72, 1); });
export const waitingCourt = () => make('waitingCourt', g => {
  const wood = P('woodLight'), teal = P('teal'), w = P('white');
  // timber decks under each seat bank
  for (const s of [-1, 1]) {
    g.box(s * 5.42, 0, -3.95, 6.3, .1, 4.3, { r: .04, pal: wood });
    planter(g, s * 8.85, 0, -4, .62, 4.2, .52, w);
    // pergola behind the seats gives shade without hiding anyone from the camera
    for (const x of [2.7, 8.1]) g.box(s * x, 0, -6.35, .2, 3, .2, { r: .04, pal: w });
    g.box(s * 5.4, 2.94, -6.35, 6, .2, .22, { r: .05, pal: teal });
    for (let k = 0; k < 9; k++) g.box(s * (2.76 + k * .66), 3.1, -6.05, .11, .14, 1.5, { r: .03, pal: wood });
  }
  // token display
  g.box(-5.4, 1.35, -6.32, 3, 1.4, .18, { r: .07, pal: P('navy') }); g.box(-5.4, 1.45, -6.22, 2.76, 1.2, .05, { r: .01, pal: P('screen') });
  g.box(5.4, 1.35, -6.32, 3, 1.4, .18, { r: .07, pal: w }); g.text('WAITING', 5.4, 1.88, -6.23, .36, { depth: .05, pal: P('honey'), weight: .2 });
  // side tables with plants
  for (const s of [-1, 1]) { g.cyl(s * 8.05, .1, -2.3, .05, .05, .5, 8, { pal: P('pole') }); g.cyl(s * 8.05, .58, -2.3, .38, .38, .07, 16, { pal: w }); g.cyl(s * 8.05, .64, -2.3, .1, .14, .18, 10, { pal: P('coral') }); }
  g.box(2.1, 0, -6.2, .62, 1.3, .5, { r: .08, pal: w }); g.cyl(2.1, 1.28, -6.2, .2, .2, .5, 12, { pal: P('sky'), b: .06 });
});

// ---- neighbourhood
export const cottage = (roof, wallName) => make('cottage-' + roof + wallName, g => {
  const wall = P(wallName), w = P('white');
  g.box(0, 0, 0, 6.2, .24, 5, { r: .05, pal: P('rockDark') });
  g.box(0, .2, 0, 5.6, 2.5, 4.4, { r: .08, pal: wall });
  for (const x of [-2.78, 2.78]) for (const z of [-2.18, 2.18]) g.box(x, .2, z, .22, 2.5, .22, { r: .03, pal: w });
  g.gable(0, 2.66, 0, 6.6, 2.05, 5.5, { pal: P(roof), trim: w, end: wall, inset: .5, t: .2 });
  g.box(0, 4.72, 0, 6.7, .16, .3, { r: .06, pal: w });
  g.box(-1.6, 3.6, -1, .72, 1.75, .72, { r: .05, pal: P('brick') }); g.box(-1.6, 5.3, -1, .9, .16, .9, { r: .04, pal: w });
  g.at(-1.2, .2, 2.22, 0, () => door(g, 0, 0, .95, 1.85, { pal: P('teal') })); g.at(1.2, 1, 2.22, 0, () => { pane(g, 0, 0, 0, 1.7, 1.15, { cols: 2, rows: 2, f: .08 }); planter(g, 0, -.32, .22, 1.7, .36, .26, P('woodLight')); });
  for (const z of [-1, 1]) g.at(2.82, 1, z, E, () => pane(g, 0, 0, 0, 1.1, 1.15, { cols: 2, rows: 2, f: .08 }));
  g.at(2.62, 3.3, 0, E, () => { pane(g, 0, 0, -.18, .8, .8, { cols: 2, rows: 2, f: .07 }); });
  g.box(-1.2, 0, 3, 1.8, .16, 1.3, { r: .04, pal: P('woodLight') });
  for (const x of [-1.98, -.42]) g.box(x, .1, 3.5, .1, 2.2, .1, { r: .02, pal: w });
  g.push([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]); g.pitch(.22, () => g.box(-1.2, 2.2, 2.4, 2, .12, 1.7, { r: .03, pal: P(roof) })); g.pop();
});
export const shop = (sign, wallName, accent) => make('shop-' + sign, g => {
  const a = P(accent), w = P('white');
  g.box(0, 0, 0, 7, .14, 5.4, { r: .04, pal: P('sand') });
  g.box(0, .1, -.2, 6.5, 3.6, 4.6, { r: .14, pal: P(wallName), top: P('roofGrey') });
  for (const s of [-1, 1]) { g.box(0, 3.6, -.2 + s * 2.2, 6.7, .5, .3, { r: .08, pal: w }); g.box(s * 3.2, 3.6, -.2, .3, .5, 4.7, { r: .08, pal: w }); }
  pane(g, 1.05, .75, 2.12, 3.6, 1.6, { cols: 3 }); g.at(-2, .1, 2.12, 0, () => door(g, 0, 0, 1.05, 2.1, { pal: a }));
  g.box(1.05, .16, 2.14, 3.7, .5, .14, { r: .04, pal: a });
  awning(g, 0, 2.95, 2.1, 6.2, 1.35, a, w, 12);
  g.box(0, 3.02, 2.14, 5.4, .78, .16, { r: .07, pal: a }); g.text(sign, 0, 3.2, 2.22, .44, { depth: .08, pal: w, weight: .2 });
  for (const z of [-1.2, .9]) g.at(3.27, 1.1, z, E, () => pane(g, 0, 0, 0, 1.3, 1.4, { cols: 2 }));
  acUnit(g, 1.6, 3.72, -1.2, .9); g.box(-1.6, 3.7, -1, 1.6, .7, 1.2, { r: .06, pal: w });
  for (const x of [-3, 3.05]) g.cyl(x, .1, 2.75, .22, .3, .46, 12, { pal: w, top: P('soil') });
  g.box(.2, .14, 2.9, 1.2, .42, .5, { r: .04, pal: P('wood') });
});
export const cafe = () => make('cafe', g => {
  const w = P('white'), a = P('teal');
  g.box(0, 0, .4, 9, .12, 6.6, { r: .04, pal: P('woodLight') });
  g.box(-1.4, .1, -.9, 5.6, 3.1, 3.7, { r: .14, pal: P('butter'), top: P('roofGrey') }); g.soft(-1.4, 3.12, -.9, 6.2, .5, 4.3, .22, { pal: P('roofTeal') });
  pane(g, -.5, .75, .98, 3, 1.6, { cols: 3 }); g.at(-3.1, .1, .98, 0, () => door(g, 0, 0, 1, 2.05, { pal: P('coral') }));
  awning(g, -1.4, 2.8, .95, 5.4, 1.2, P('coral'), w, 10);
  g.at(1.42, 1.05, -.8, E, () => pane(g, 0, 0, 0, 1.6, 1.3, { cols: 2 }));
  // giant cup
  g.at(-1.2, 3.6, -.9, .5, () => { g.cyl(0, 0, 0, .52, .74, 1.05, 20, { pal: w, b: .05, top: P('woodDark') }); g.tube(Array.from({ length: 8 }, (_, k) => ({ p: [.62 + Math.sin(k / 7 * PI) * .38, .22 + k / 7 * .6, 0], r: .09 })), 8, { ref: [0, 0, 1] }); g.box(0, .3, .62, .5, .4, .06, { r: .05, pal: P('coral') }); });
  for (const [x, z, c] of [[2.9, 1.5, 'coral'], [3, -1.2, 'teal']]) parasol(g, x, z, c);
});
function parasol(g, x, z, c) {
  g.at(x, .1, z, 0, () => {
    g.cyl(0, 0, 0, .3, .3, .06, 12, { pal: P('white') }); g.cyl(0, 0, 0, .04, .04, 2.3, 8, { pal: P('white') }); g.cyl(0, .72, 0, .52, .52, .07, 16, { pal: P('white') });
    for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2, b = (k + 1) / 8 * PI * 2, r = 1.3, pal = k % 2 ? P('white') : P(c), m = (a + b) / 2, n = [Math.cos(m) * .5, .86, Math.sin(m) * .5];
      const f = [[0, 2.75, 0], [Math.cos(a) * r, 2.12, Math.sin(a) * r], [Math.cos(b) * r, 2.12, Math.sin(b) * r]]; g.face(f, pal, n); g.face(f.map(q => [q[0], q[1] - .04, q[2]]), pal, n.map(v => -v));
      g.face([f[1], f[2], [f[2][0], 1.98, f[2][2]], [f[1][0], 1.98, f[1][2]]], pal, [Math.cos(m), 0, Math.sin(m)]); }
    g.ball(0, 2.78, 0, .07, .07, .07, 8, { pal: P('white') });
    for (const a of [.6, 2.7, 4.8]) { g.cyl(Math.cos(a) * .95, 0, Math.sin(a) * .95, .05, .05, .42, 6, { pal: P('white') }); g.cyl(Math.cos(a) * .95, .4, Math.sin(a) * .95, .24, .24, .08, 12, { pal: P(c) }); }
  });
}
export const picnic = () => make('picnic', g => parasol(g, 0, 0, 'honey'));
export const apartments = () => make('apartments', g => {
  const w = P('white');
  const block = (x, z, W, D, floors, wall, trim) => {
    const h = floors * 2.35 + .3; g.box(x, .1, z, W, h, D, { r: .14, pal: wall, top: P('roofGrey') }); g.box(x, .1, z, W + .16, .8, D + .16, { r: .05, pal: trim });
    for (const s of [-1, 1]) { g.box(x, h - .1, z + s * (D / 2 - .08), W + .24, .5, .28, { r: .07, pal: w }); g.box(x + s * (W / 2 - .08), h - .1, z, .28, .5, D + .24, { r: .07, pal: w }); }
    const n = Math.round(W / 2.1), m = Math.round(D / 2.3);
    for (let f = 0; f < floors; f++) {
      for (let k = 0; k < n; k++) { const wx = x - W / 2 + W * (k + .5) / n; if (f === 0 && k === (n >> 1)) { g.at(wx, .1, z + D / 2 + .02, 0, () => door(g, 0, 0, 1.1, 1.95, { pal: trim })); continue; }
        g.at(wx, .92 + f * 2.35, z + D / 2 + .02, 0, () => { pane(g, 0, 0, 0, 1.2, 1.25, { cols: 2 }); if (f && (k + f) % 2) { g.box(0, -.22, .42, 1.6, .12, .84, { r: .03, pal: w }); rail(g, -.75, .8, .75, .8, -.12, .62, trim, .25); } }); }
      for (let k = 0; k < m; k++) g.at(x + W / 2 + .02, .92 + f * 2.35, z - D / 2 + D * (k + .5) / m, E, () => pane(g, 0, 0, 0, 1.2, 1.25, { cols: 2 }));
    }
    return h;
  };
  g.box(0, 0, 0, 13, .14, 6.4, { r: .04, pal: P('sand') });
  const a = block(-3, -.3, 6.3, 5.2, 4, P('brick'), P('cream')), b = block(3.2, 0, 5.6, 4.8, 3, P('lilac'), P('violet'));
  acUnit(g, -4, a + .1, -1); acUnit(g, 3.8, b + .1, -.8); g.cyl(-1.6, a, -1.3, .8, .8, 1.3, 16, { pal: P('woodDark'), top: P('roofGrey') }); g.cyl(-1.6, a + 1.3, -1.3, .95, .05, .6, 16, { pal: P('grey') });
});

// ---- street furniture
export const lamp = () => make('lamp', g => {
  const c = P('pole'); g.cyl(0, 0, 0, .19, .13, .3, 10, { pal: P('teal') }); g.cyl(0, .26, 0, .065, .05, 3.6, 8, { pal: c, b: .01 });
  g.tube([{ p: [0, 3.8, 0], r: .05 }, { p: [0, 4.05, .06], r: .05 }, { p: [0, 4.2, .26], r: .05 }, { p: [0, 4.2, .62], r: .05 }], 7, { pal: c, ref: [1, 0, 0] });
  g.soft(0, 4.06, .82, .34, .16, .74, .07, { pal: c }); g.box(0, 4.02, .84, .24, .06, .56, { r: .02, pal: P('lampGlow') });
});
export const bench = () => make('bench', g => {
  for (const z of [-.18, 0, .18]) g.box(0, .46, z, 1.9, .07, .15, { r: .025, pal: P('wood') });
  g.pitch(-.2, () => { for (const y of [.66, .86]) g.box(0, y, -.2, 1.9, .15, .06, { r: .025, pal: P('wood') }); });
  for (const x of [-.72, .72]) { g.box(x, 0, 0, .1, .48, .5, { r: .03, pal: P('charcoal') }); g.box(x, .4, -.31, .08, .6, .07, { r: .02, pal: P('charcoal') }); }
});
export const bin = () => make('bin', g => { g.cyl(0, 0, 0, .24, .28, .78, 12, { pal: P('teal'), top: P('charcoal') }); g.cyl(0, .76, 0, .31, .27, .12, 12, { pal: P('white') }); });
export const signpost = () => make('signpost', g => {
  g.cyl(0, 0, 0, .07, .06, 2.7, 8, { pal: P('pole') }); g.ball(0, 2.75, 0, .1, .1, .1, 8, { pal: P('teal') });
  for (const [y, yaw, c, t] of [[2.2, -E, 'teal', 'HOSPITAL'], [1.78, 0, 'blue', 'BOOKING'], [1.36, PI, 'violet', 'PARK']]) g.at(0, y, 0, yaw, () => {
    const f = [[.02, 0], [1.36, 0], [1.56, .16], [1.36, .32], [.02, .32]]; g.extrude(f, -.04, .08, { pal: P(c), back: true, r: .015 }); g.text(t, .72, .085, .04, .15, { depth: .025, pal: P('white') }); });
});
export const signal = () => make('signal', g => {
  g.cyl(0, 0, 0, .13, .1, .3, 8, { pal: P('charcoal') }); g.cyl(0, .2, 0, .055, .05, 2.7, 8, { pal: P('charcoal') });
  g.box(0, 2.2, .1, .38, 1.02, .3, { r: .08, pal: P('charcoal') });
  for (const [y, c] of [[2.95, 'signalRed'], [2.64, 'signalAmber'], [2.33, 'signalGreen']]) g.at(0, y, .24, 0, () => { g.ball(0, .07, 0, .105, .105, .05, 10, { pal: P(c) }); g.box(0, .16, .05, .26, .04, .14, { r: .01, pal: P('charcoal') }); });
});
export const busStop = () => make('busStop', g => {
  const c = P('teal'); g.box(0, 0, 0, 3.6, .08, 1.5, { r: .02, pal: P('sand') });
  for (const x of [-1.65, 1.65]) g.box(x, 0, -.55, .1, 2.3, .1, { r: .02, pal: c });
  g.soft(0, 2.28, -.05, 3.9, .16, 1.6, .07, { pal: c }); g.box(0, .5, -.58, 3.2, 1.6, .04, { r: .005, pal: P('glass') });
  g.box(-.3, .45, -.25, 2.2, .09, .42, { r: .03, pal: P('wood') }); for (const x of [-1.1, .5]) g.box(x, 0, -.25, .08, .46, .34, { r: .02, pal: P('charcoal') });
  g.box(1.62, .5, .1, .1, 1.5, .9, { r: .03, pal: P('honey') });
  g.cyl(2.2, 0, .5, .05, .05, 2.6, 8, { pal: P('pole') }); g.box(2.2, 2.3, .5, .62, .62, .08, { r: .12, pal: P('blue') }); g.text('BUS', 2.2, 2.51, .54, .19, { depth: .03, pal: P('white') });
});
export const bikes = () => make('bikes', g => {
  for (let k = 0; k < 3; k++) g.at(k * .62 - .62, 0, 0, 0, () => {
    for (const z of [-.5, .5]) { const pts = Array.from({ length: 13 }, (_, j) => ({ p: [0, .34 + Math.sin(j / 12 * PI * 2) * .3, z + Math.cos(j / 12 * PI * 2) * .3], r: .035 })); g.tube(pts, 5, { pal: P('tyre'), ref: [1, 0, 0], openStart: true, openEnd: true }); }
    const c = P(['coral', 'teal', 'honey'][k]); const L = (a, b) => g.tube([{ p: a, r: .03 }, { p: b, r: .03 }], 5, { pal: c, ref: [1, 0, 0] });
    L([0, .34, -.5], [0, .72, -.2]); L([0, .34, -.5], [0, .34, 0]); L([0, .34, 0], [0, .78, -.22]); L([0, .34, 0], [0, .76, .36]); L([0, .7, -.18], [0, .76, .36]); L([0, .34, .5], [0, .95, .33]);
    g.box(0, .8, -.24, .12, .06, .26, { r: .025, pal: P('charcoal') }); g.box(0, .94, .32, .44, .05, .05, { r: .02, pal: P('charcoal') });
  });
});
export const hydrant = () => make('hydrant', g => { const c = P('red'); g.cyl(0, 0, 0, .17, .15, .1, 10, { pal: c }); g.cyl(0, .08, 0, .12, .11, .42, 10, { pal: c }); g.ball(0, .5, 0, .14, .13, .14, 10, { pal: c, to: .5 }); g.cyl(0, .6, 0, .04, .04, .07, 6, { pal: P('honey') }); g.box(0, .3, 0, .4, .11, .11, { r: .03, pal: P('honey') }); });
export const planterBox = () => make('planterBox', g => planter(g, 0, 0, 0, 1.8, .8, .5, P('white')));
export const parkSign = () => make('parkSign', g => { g.cyl(0, 0, 0, .05, .05, 2.2, 8, { pal: P('pole') }); g.box(0, 1.7, 0, .74, .74, .08, { r: .1, pal: P('blue') }); g.ribbon([[-.12, 1.86], [-.12, 2.28], [.08, 2.28], [.18, 2.17], [.08, 2.06], [-.12, 2.06]], .08, .04, .03, P('white')); });
export const barrier = () => make('barrier', g => { g.box(0, 0, 0, .3, .9, .3, { r: .06, pal: P('honey') }); for (let k = 0; k < 6; k++) g.box(.3 + k * .5, .72, 0, .5, .13, .1, { r: .02, pal: k % 2 ? P('white') : P('red') }); });
export const statue = () => make('statue', g => { g.box(0, 0, 0, 1.2, .7, 1.2, { r: .08, pal: P('ivory') }); g.at(0, 1.45, 0, E / 2, () => { for (const s of [0, PI]) g.at(0, 0, 0, s, () => g.extrude(crossPoly(.62, .22), 0, .22, { pal: P('teal'), r: .05 })); }); });
export const fountain = () => make('fountain', g => {
  const w = P('ivory'), water = P('water'); const [x, z] = [0, 0];
  g.cyl(x, 0, z, 1.85, 1.8, .46, 28, { pal: w, b: .07 }); g.cyl(x, .4, z, 1.58, 1.58, .08, 28, { pal: water, b: .005 });
  g.cyl(x, .3, z, .3, .24, .8, 14, { pal: w }); g.cyl(x, .98, z, .5, 1, .24, 24, { pal: w, b: .05 }); g.cyl(x, 1.18, z, .82, .82, .06, 24, { pal: water, b: .005 });
  g.cyl(x, 1.1, z, .14, .12, .55, 10, { pal: w }); g.cyl(x, 1.56, z, .2, .46, .16, 18, { pal: w, b: .04 }); g.cyl(x, 1.69, z, .34, .34, .05, 18, { pal: water, b: .005 }); g.ball(x, 1.82, z, .11, .14, .11, 8, { pal: P('teal') });
});
export const bridge = () => make('bridge', g => { for (let k = 0; k < 11; k++) { const t = k / 10 * 2 - 1; g.box(t * 2.2, .1 + .45 * (1 - t * t), 0, .4, .1, 1.3, { r: .03, pal: P('wood') }); } for (const z of [-.62, .62]) { g.tube(Array.from({ length: 9 }, (_, k) => { const t = k / 8 * 2 - 1; return { p: [t * 2.2, .85 + .45 * (1 - t * t), z], r: .05 }; }), 6, { pal: P('white'), ref: [0, 0, 1] }); for (let k = 0; k < 5; k++) { const t = k / 4 * 2 - 1; g.box(t * 2.1, .1 + .4 * (1 - t * t), z, .09, .78, .09, { r: .02, pal: P('white') }); } } });
export const jetty = () => make('jetty', g => { for (let k = 0; k < 7; k++) g.box(0, .06, k * .34, 1.5, .08, .3, { r: .02, pal: P('woodLight') }); for (const x of [-.7, .7]) for (const z of [.1, 2]) g.cyl(x, -.4, z, .08, .08, .85, 8, { pal: P('woodDark') }); });
export const swing = () => make('swing', g => { const c = P('coral'), d = P('honey');
  for (const x of [-1.5, 1.5]) for (const s of [-1, 1]) g.tube([{ p: [x, 0, s * .8], r: .06 }, { p: [x, 2.3, 0], r: .06 }], 6, { pal: c, ref: [1, 0, 0] });
  g.tube([{ p: [-1.6, 2.3, 0], r: .07 }, { p: [1.6, 2.3, 0], r: .07 }], 8, { pal: c, ref: [0, 0, 1] });
  for (const x of [-.65, .65]) { for (const s of [-.2, .2]) g.box(x + s, .6, 0, .02, 1.7, .02, { r: .004, pal: P('grey') }); g.box(x, .55, 0, .52, .06, .26, { r: .025, pal: d }); } });
export const slide = () => make('slide', g => { const c = P('honey'), t = P('teal');
  for (const x of [-.35, .35]) for (const z of [-1.1, -.5]) g.box(x, 0, z, .09, 2.3, .09, { r: .02, pal: t }); g.box(0, 1.35, -.8, .86, .1, .78, { r: .03, pal: P('woodLight') });
  g.gable(0, 2.25, -.8, 1.1, .5, 1.1, { pal: P('coral'), t: .08 });
  g.tube([[1.4, -.45], [1.2, -.1], [.6, .7], [.22, 1.3], [.16, 1.75]].map(q => ({ p: [0, q[0], q[1]], r: [.36, .05] })), 8, { pal: c, ref: [1, 0, 0] });
  for (const s of [-.36, .36]) g.tube([[1.55, -.45], [1.35, -.1], [.75, .7], [.36, 1.3], [.28, 1.75]].map(q => ({ p: [s, q[0], q[1]], r: .055 })), 6, { pal: c, ref: [1, 0, 0] });
  for (let k = 0; k < 4; k++) g.box(0, .25 + k * .3, -1.16, .7, .06, .06, { r: .015, pal: c }); });
export const fence = () => make('fence', g => { for (const y of [.28, .62]) g.box(0, y, 0, 2, .09, .06, { r: .02, pal: P('white') }); for (let k = 0; k < 5; k++) { g.box(-.8 + k * .4, 0, .04, .17, .84, .06, { r: .02, pal: P('white') }); } });
export const mailbox = () => make('mailbox', g => { g.box(0, 0, 0, .1, .9, .1, { r: .02, pal: P('wood') }); g.soft(0, .86, 0, .3, .34, .5, .12, { pal: P('blue') }); g.box(.17, 1.02, .05, .03, .2, .06, { r: .01, pal: P('red') }); });

export const seatPlacements = () => SEATS;
export const fountainAt = FOUNTAIN;
