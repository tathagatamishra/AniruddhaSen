// The district plan. North is -z, east is +x, one unit is roughly one metre.
//
// The patient network is a direct trace of MyIdea/NewLayout.jpg. The middle block used to be
// about twice as wide as it was deep; here it is 39 x 29 so it reads as a square loop, and the
// success avenue sits on a compact hospital spine. A ring street wraps the campus so cars never
// share space with patients except at four signalled zebra crossings, one at each gate.

export const LAND = 0.16;                       // pavement height above the asphalt
export const RING = { hx: 28, hz: 40, r: 11, w: 6.6 };
export const WORLD = { x: 54, z: 66, fade0: 13, fade1: 25 };

export const NODES = {
  arrive: [0, 58], booking: [0, 29], confirmation: [-9.5, 14.5], reschedule: [9.5, 14.5],
  waiting: [0, 0], attendance: [0, -13], prescription: [0, -25.5], success: [0, -32.5],
  cancelWest: [-19.5, 14.5], cancelEast: [19.5, 14.5],
  north: [0, -58], west: [-46, 14.5], east: [46, 14.5],
};

export const STAGES = {
  booking: { label: 'Booking Done', color: '3b82d6', icon: 'calendar' },
  confirmation: { label: 'Confirmation', color: '17a398', icon: 'check' },
  reschedule: { label: 'Reschedule', color: '8b6fe0', icon: 'swap' },
  waiting: { label: 'Waiting', color: 'f0a11a', icon: 'clock' },
  attendance: { label: 'Attendance Marked', color: '1f8fc4', icon: 'plus' },
  prescription: { label: 'Prescription Upload', color: '5566d6', icon: 'doc' },
  success: { label: 'Appointment Success', color: '3fae5a', icon: 'heart' },
  cancelWest: { label: 'Cancelled', color: 'ee6352', icon: 'cross' },
  cancelEast: { label: 'Cancelled', color: 'ee6352', icon: 'cross' },
};

// ---- curves
export function rounded(points, r) {
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ua = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], uc = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
    const cosA = ua[0] * uc[0] + ua[1] * uc[1];
    if (cosA < -0.999) { out.push(b); continue; }
    const half = Math.acos(Math.max(-1, Math.min(1, cosA))) / 2;
    const want = Array.isArray(r) ? r[i - 1] : r, t = Math.min(want / Math.tan(half), la * (i === 1 ? 1 : .5), lc * (i === points.length - 2 ? 1 : .5)), rad = t * Math.tan(half);
    const mid = [(ua[0] + uc[0]), (ua[1] + uc[1])], lm = Math.hypot(...mid), d = rad / Math.sin(half);
    const o = [b[0] + mid[0] / lm * d, b[1] + mid[1] / lm * d];
    const p0 = [b[0] + ua[0] * t, b[1] + ua[1] * t], p1 = [b[0] + uc[0] * t, b[1] + uc[1] * t];
    let a0 = Math.atan2(p0[1] - o[1], p0[0] - o[0]), a1 = Math.atan2(p1[1] - o[1], p1[0] - o[0]), da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const n = Math.max(3, Math.ceil(Math.abs(da) * rad / 0.45));
    for (let k = 0; k <= n; k++) out.push([o[0] + Math.cos(a0 + da * k / n) * rad, o[1] + Math.sin(a0 + da * k / n) * rad]);
  }
  out.push(points.at(-1));
  return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-4);
}

// Evenly resampled polyline with O(1) lookup, the backbone of people and traffic motion.
export class Track {
  constructor(points, closed = false) {
    if (closed) points = [...points, points[0]];
    const cum = [0];
    for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    this.length = cum.at(-1); this.closed = closed;
    this.n = Math.max(2, Math.ceil(this.length / 0.25)); this.step = this.length / this.n;
    this.x = new Float32Array(this.n + 1); this.z = new Float32Array(this.n + 1);
    this.tx = new Float32Array(this.n + 1); this.tz = new Float32Array(this.n + 1);
    let j = 0;
    for (let i = 0; i <= this.n; i++) {
      const s = Math.min(this.length, i * this.step);
      while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
      this.x[i] = points[j][0] + (points[j + 1][0] - points[j][0]) * t;
      this.z[i] = points[j][1] + (points[j + 1][1] - points[j][1]) * t;
    }
    for (let i = 0; i <= this.n; i++) {
      let a = Math.max(0, i - 1), b = Math.min(this.n, i + 1);
      if (closed) { a = (i - 1 + this.n) % this.n; b = (i + 1) % this.n; }
      const dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], l = Math.hypot(dx, dz) || 1;
      this.tx[i] = dx / l; this.tz[i] = dz / l;
    }
  }
  at(s, out) {
    if (this.closed) s = ((s % this.length) + this.length) % this.length;
    const f = Math.max(0, Math.min(this.n, s / this.step)), i = Math.min(this.n - 1, f | 0), t = f - i;
    out[0] = this.x[i] + (this.x[i + 1] - this.x[i]) * t; out[1] = this.z[i] + (this.z[i + 1] - this.z[i]) * t;
    out[2] = this.tx[i] + (this.tx[i + 1] - this.tx[i]) * t; out[3] = this.tz[i] + (this.tz[i + 1] - this.tz[i]) * t;
    return out;
  }
  nearest(x, z) {
    let best = 0, d = 1e9;
    for (let i = 0; i <= this.n; i++) { const q = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (q < d) { d = q; best = i; } }
    return best * this.step;
  }
}

// ---- patient network (NewLayout.jpg)
const N = NODES;
const twin = 1.55;                              // half the gap between the two Confirm / Reschedule lanes
export const PATHS = {
  'arrive-booking': { pts: [N.arrive, N.booking], flow: 'booking', w: 3.4 },
  'booking-confirmation': { pts: rounded([N.booking, [-9.5, 29], N.confirmation], 7), flow: 'confirmation', w: 3 },
  'booking-reschedule': { pts: rounded([N.booking, [0, 21.8], [9.5, 21.8], N.reschedule], 4.7), flow: 'reschedule', w: 3 },
  'booking-cancelEast': { pts: rounded([N.booking, [19.5, 29], N.cancelEast], 7.5), flow: 'cancelEast', w: 3 },
  'confirmation-cancelWest': { pts: [N.confirmation, N.cancelWest], flow: 'cancelWest', w: 3 },
  'confirmation-waiting': { pts: rounded([N.confirmation, [-9.5, 7.2], [0, 7.2], N.waiting], 4.7), flow: 'waiting', w: 3 },
  'confirmation-reschedule': { pts: rounded([N.confirmation, [-7.8, 14.5 - twin], [7.8, 14.5 - twin], N.reschedule], 2), flow: 'reschedule', w: 2.5 },
  'reschedule-confirmation': { pts: rounded([N.reschedule, [7.8, 14.5 + twin], [-7.8, 14.5 + twin], N.confirmation], 2), flow: 'confirmation', w: 2.5 },
  'reschedule-cancelEast': { pts: [N.reschedule, N.cancelEast], flow: 'cancelEast', w: 3 },
  'waiting-cancelWest': { pts: rounded([N.waiting, [-19.5, 0], N.cancelWest], 7.5), flow: 'cancelWest', w: 3 },
  'waiting-reschedule': { pts: rounded([N.waiting, [9.5, 0], N.reschedule], 6), flow: 'reschedule', w: 3 },
  'waiting-attendance': { pts: [N.waiting, N.attendance], flow: 'attendance', w: 3.4 },
  'attendance-prescription': { pts: [N.attendance, N.prescription], flow: 'prescription', w: 3.4 },
  'prescription-success': { pts: [N.prescription, N.success], flow: 'success', w: 3.4 },
  'success-north': { pts: [N.success, N.north], flow: 'success', w: 3.4 },
  'cancelWest-west': { pts: [N.cancelWest, N.west], flow: 'cancelWest', w: 3 },
  'cancelEast-east': { pts: [N.cancelEast, N.east], flow: 'cancelEast', w: 3 },
};

// Zebra crossings where the network meets the ring street. axis: the direction people walk.
export const CROSSINGS = [
  { id: 'south', x: 0, z: RING.hz, axis: 'z', w: 4.2 }, { id: 'north', x: 0, z: -RING.hz, axis: 'z', w: 4.2 },
  { id: 'west', x: -RING.hx, z: 14.5, axis: 'x', w: 4 }, { id: 'east', x: RING.hx, z: 14.5, axis: 'x', w: 4 },
];

// ---- streets. Side streets join the ring away from the gates, pinwheel fashion.
export const SIDE_STREETS = [
  { id: 'S', from: [13.5, RING.hz], to: [13.5, 70] }, { id: 'W', from: [-RING.hx, -8], to: [-60, -8] },
  { id: 'N', from: [-13.5, -RING.hz], to: [-13.5, -70] }, { id: 'E', from: [RING.hx, -17], to: [60, -17] },
];
export const BAYS = {                            // kerbside lay-bys on the campus side of the ring
  south: { x: -9.5, z: 35.6, yaw: Math.PI / 2, len: 9 }, north: { x: 10, z: -35.6, yaw: -Math.PI / 2, len: 9 },
  west: { x: -23.6, z: 4.5, yaw: 0, len: 8 }, east: { x: 23.6, z: 24, yaw: Math.PI, len: 8 },
};
export const LOT = { x0: 7, x1: 21, z0: -20.4, z1: -9.6 };

// ---- buildings and plazas: [centre x, centre z, half w, half d]
export const PLAZAS = {
  booking: [0, 32, 5.4, 3.2], confirmation: [-12.4, 12.3, 4.9, 4.2], reschedule: [6.9, 12, 4.8, 3.9],
  waiting: [0, -1.6, 9.6, 5.2], hospital: [-5.4, -13.8, 12.4, 7.2], prescription: [-3.2, -26, 4.2, 2.9],
  success: [0, -33, 4.8, 2.2], cancelWest: [-20.6, 14.5, 2.3, 3.6], cancelEast: [20.6, 14.5, 2.3, 3.6],
  pond: [-13.6, 26.2, .1, .1],
};
export const POND = { x: -16.2, z: 25.4, rx: 4.3, rz: 3.3 };
export const FOUNTAIN = [4.4, 7.4];

// Neighbourhood lots outside the ring: [kind, x, z, yaw]
const E = Math.PI / 2;
export const NEIGHBOURS = [
  ['apartments', -25.2, -52, 0], ['cafe', 9, -50.5, 0], ['cottage', 19, -51.5, 0, 'roofRed', 'butter'],
  ['shop', -39.5, 3.5, E, 'BAKERY', 'peach', 'coral'], ['cottage', -39.8, -18, E, 'roofBrown', 'siding'],
  ['cottage', -39.5, 26, E, 'roofTeal', 'ivory'], ['shop', -39.5, -28.5, E, 'BOOKS', 'lilac', 'violet'],
  ['cottage', 40.5, 2.5, 0, 'roofViolet', 'cream'], ['shop', 41, -28.5, 0, 'FLORIST', 'mint', 'pink'], ['cottage', 41, 27, 0, 'roofRed', 'sidingBlue'],
  ['cottage', -14, 51.6, E, 'roofBrown', 'butter'], ['cottage', 23, 51.6, E, 'roofTeal', 'rose'],
];

// ---- signed distances, used to paint the ground, raise the kerbs and keep trees off the paths
const seg = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
const boxSd = (x, z, cx, cz, hx, hz, r) => {
  const qx = Math.abs(x - cx) - hx + r, qz = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k / 6; };

export const ringSd = (x, z) => boxSd(x, z, 0, 0, RING.hx, RING.hz, RING.r);

export function roadSd(x, z) {
  let d = Math.abs(ringSd(x, z)) - RING.w / 2;
  for (const s of SIDE_STREETS) d = smin(d, seg(x, z, s.from, s.to) - 2.9, 3.4);
  for (const b of Object.values(BAYS)) { const along = Math.abs(Math.sin(b.yaw)) > .5; d = smin(d, boxSd(x, z, b.x, b.z, along ? b.len / 2 : 1.25, along ? 1.25 : b.len / 2, .8), 1.8); }
  d = smin(d, boxSd(x, z, (LOT.x0 + LOT.x1) / 2, (LOT.z0 + LOT.z1) / 2, (LOT.x1 - LOT.x0) / 2, (LOT.z1 - LOT.z0) / 2, 1), .5);
  d = smin(d, seg(x, z, [18, -11.6], [27, -11.6]) - 1.7, 2.2);
  d = smin(d, seg(x, z, [18, -18.4], [27, -18.4]) - 1.7, 2.2);
  return d;
}
// Ring street plus lay-bys only: the edge a pedestrian on the campus pavement has to respect.
export function kerbSd(x, z) {
  let d = Math.abs(ringSd(x, z)) - RING.w / 2;
  for (const b of Object.values(BAYS)) { const along = Math.abs(Math.sin(b.yaw)) > .5; d = smin(d, boxSd(x, z, b.x, b.z, along ? b.len / 2 : 1.25, along ? 1.25 : b.len / 2, .8), 1.8); }
  return d;
}
export const pondSd = (x, z) => {
  const a = Math.atan2(z - POND.z, x - POND.x), wob = 1 + .09 * Math.sin(a * 2 + 1) + .06 * Math.sin(a * 3 + 2.2);
  return (Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) / wob - 1) * Math.min(POND.rx, POND.rz);
};
export function plazaSd(x, z) {
  let d = 1e9;
  for (const [cx, cz, hx, hz] of Object.values(PLAZAS)) if (hx > .5) d = Math.min(d, boxSd(x, z, cx, cz, hx, hz, .9));
  return Math.min(d, Math.hypot(x - FOUNTAIN[0], z - FOUNTAIN[1]) - 2.6);
}
const pathSegs = Object.values(PATHS).map(({ pts, w }) => {
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  return { pts, w: w / 2, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
});
export function pathSd(x, z, scale = 1) {
  let d = 1e9;
  for (const s of pathSegs) {
    // Cheap reject against the path's bounding box before the exact distance.
    if (Math.max(s.x0 - x, x - s.x1, s.z0 - z, z - s.z1) - s.w > Math.min(d + 1, 8)) continue;
    let q = 1e9; for (let i = 1; i < s.pts.length; i++) q = Math.min(q, seg(x, z, s.pts[i - 1], s.pts[i]));
    q -= s.w * scale; d = d > 50 ? q : smin(d, q, .9);
  }
  return Math.min(d, 8);
}

// One texel is 25 cm, but linear filtering of a distance field keeps every edge perfectly sharp.
export function bakeFields(pathScale = 1) {
  const cell = .25, w = Math.round(WORLD.x * 2 / cell), h = Math.round(WORLD.z * 2 / cell), data = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + .5) * cell - WORLD.x, z = (j + .5) * cell - WORLD.z, k = (j * w + i) * 4;
    data[k] = roadSd(x, z); data[k + 1] = pathSd(x, z, pathScale); data[k + 2] = plazaSd(x, z); data[k + 3] = pondSd(x, z);
  }
  return { w, h, cell, data };
}
export const fadeAt = (x, z) => { const t = Math.max(0, Math.min(1, (ringSd(x, z) - WORLD.fade0) / (WORLD.fade1 - WORLD.fade0))); return t * t * (3 - 2 * t); };

// ---- waiting court seats: two banks either side of the avenue
export const SEATS = [];
for (const side of [-1, 1]) for (const [row, z] of [[0, -5.1], [1, -3.1]]) for (let k = 0; k < 5; k++) SEATS.push({ x: side * (3.1 + k * 1.16), z, yaw: 0, row, side });
export const SEAT_AISLE = { x: 2.1, front: .95 };
