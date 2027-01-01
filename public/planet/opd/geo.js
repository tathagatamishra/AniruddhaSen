// Tiny modelling kit. Every model in the district is built from these primitives at load
// time, so there are no model files to download and every LOD comes from the same recipe.
//
// Soft edges use the "face weighted normal" trick: a chamfer costs one strip of triangles,
// but the flat faces keep flat normals, so it shades like a smooth rounded edge.

const mul = (a, b) => {
  const o = new Array(12);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0);
    }
  }
  return o;
};
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const norm3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Geo {
  constructor() {
    this.p = []; this.n = []; this.m = []; this.x = []; this.i = [];
    this.M = IDENTITY; this.stack = [];
    this.pal = 0; this.extra = [0, 0, 0];
  }
  get count() { return this.m.length; }

  // ---- transforms
  push(m) { this.stack.push(this.M); this.M = mul(this.M, m); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  at(x, y, z, yaw, fn, sx = 1, sy = sx, sz = sx) {
    if (typeof yaw === 'function') { fn = yaw; yaw = 0; }
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.push([c * sx, 0, s * sz, x, 0, sy, 0, y, -s * sx, 0, c * sz, z]);
    fn(this);
    return this.pop();
  }
  pitch(a, fn) { const c = Math.cos(a), s = Math.sin(a); this.push([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); fn(this); return this.pop(); }
  roll(a, fn) { const c = Math.cos(a), s = Math.sin(a); this.push([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); fn(this); return this.pop(); }

  // ---- raw
  v(x, y, z, nx = 0, ny = 0, nz = 0, pal = this.pal) {
    const M = this.M;
    this.p.push(M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]);
    // Inverse-transpose for the scaled axes we actually use.
    const sx = M[0] * M[0] + M[4] * M[4] + M[8] * M[8] || 1, sy = M[1] * M[1] + M[5] * M[5] + M[9] * M[9] || 1, sz = M[2] * M[2] + M[6] * M[6] + M[10] * M[10] || 1;
    const a = nx / sx, b = ny / sy, c = nz / sz;
    const n = norm3([M[0] * a + M[1] * b + M[2] * c, M[4] * a + M[5] * b + M[6] * c, M[8] * a + M[9] * b + M[10] * c]);
    this.n.push(n[0], n[1], n[2]);
    this.m.push(pal);
    this.x.push(this.extra[0], this.extra[1], this.extra[2]);
    return this.m.length - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); return this; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); return this; }
  // Flat polygon from points, normal computed from the winding.
  face(points, pal = this.pal, normal) {
    const [a, b, c] = points;
    const n = normal || norm3(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    const ids = points.map(q => this.v(q[0], q[1], q[2], n[0], n[1], n[2], pal));
    for (let k = 1; k < ids.length - 1; k++) this.tri(ids[0], ids[k], ids[k + 1]);
    return this;
  }

  // Runs fn, then replaces its normals with area-weighted smooth normals welded by position.
  smooth(fn, crease = -1) {
    const v0 = this.count, i0 = this.i.length;
    fn(this);
    const p = this.p, sum = new Map(), key = v => Math.round(p[v * 3] * 2e3) + ',' + Math.round(p[v * 3 + 1] * 2e3) + ',' + Math.round(p[v * 3 + 2] * 2e3);
    const keys = [];
    for (let v = v0; v < this.count; v++) keys[v] = key(v);
    for (let k = i0; k < this.i.length; k += 3) {
      const [a, b, c] = [this.i[k], this.i[k + 1], this.i[k + 2]];
      const e = [p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]];
      const f = [p[c * 3] - p[a * 3], p[c * 3 + 1] - p[a * 3 + 1], p[c * 3 + 2] - p[a * 3 + 2]];
      const n = cross(e, f);
      for (const v of [a, b, c]) {
        const s = sum.get(keys[v]) || [0, 0, 0];
        s[0] += n[0]; s[1] += n[1]; s[2] += n[2];
        sum.set(keys[v], s);
      }
    }
    for (let v = v0; v < this.count; v++) {
      const n = norm3(sum.get(keys[v]) || [0, 1, 0]);
      this.n[v * 3] = n[0]; this.n[v * 3 + 1] = n[1]; this.n[v * 3 + 2] = n[2];
    }
    return this;
  }

  // The direction a tube is drawn in decides its winding, so check its volume and flip if needed.
  faceOutward(v0, i0) {
    const p = this.p, i = this.i, c = [0, 0, 0], n = this.count - v0; for (let v = v0; v < this.count; v++) for (let k = 0; k < 3; k++) c[k] += p[v * 3 + k] / n;
    let volume = 0; const at = v => [p[v * 3] - c[0], p[v * 3 + 1] - c[1], p[v * 3 + 2] - c[2]];
    for (let k = i0; k < i.length; k += 3) { const a = at(i[k]), q = cross(at(i[k + 1]), at(i[k + 2])); volume += a[0] * q[0] + a[1] * q[1] + a[2] * q[2]; }
    if (volume < 0) for (let k = i0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; }
  }

  // ---- solids. Boxes sit on y and are centred on x/z.
  box(x, y, z, w, h, d, o = {}) {
    const pal = o.pal ?? this.pal, r = Math.min(o.r ?? 0.05, w / 2.01, h / 2.01, d / 2.01);
    const hx = w / 2, hy = h / 2, hz = d / 2, cy = y + hy;
    const id = [];
    for (let k = 0; k < 8; k++) {
      const sx = k & 1 ? 1 : -1, sy = k & 2 ? 1 : -1, sz = k & 4 ? 1 : -1;
      id.push([
        this.v(x + sx * hx, cy + sy * (hy - r), z + sz * (hz - r), sx, 0, 0, o.side ?? pal),
        this.v(x + sx * (hx - r), cy + sy * hy, z + sz * (hz - r), 0, sy, 0, sy > 0 ? o.top ?? pal : pal),
        this.v(x + sx * (hx - r), cy + sy * (hy - r), z + sz * hz, 0, 0, sz, o.front ?? pal),
      ]);
    }
    const q = (a, b, c, d) => this.quad(a, b, c, d);
    for (const s of [0, 1]) q(id[s][0], id[s + 2][0], id[s + 6][0], id[s + 4][0]);
    if (!o.open) q(id[0][1], id[1][1], id[5][1], id[4][1]);
    q(id[2][1], id[3][1], id[7][1], id[6][1]);
    for (const s of [0, 4]) q(id[s][2], id[s + 1][2], id[s + 3][2], id[s + 2][2]);
    if (r > 1e-4) {
      for (const s of [0, 4]) for (const u of [0, 1]) q(id[s + u][0], id[s + u + 2][0], id[s + u + 2][2], id[s + u][2]);
      for (const s of [0, 4]) for (const u of o.open ? [2] : [0, 2]) q(id[s + u][1], id[s + u + 1][1], id[s + u + 1][2], id[s + u][2]);
      for (const s of [0, 1]) for (const u of o.open ? [2] : [0, 2]) q(id[s + u][0], id[s + u + 4][0], id[s + u + 4][1], id[s + u][1]);
      for (let k = 0; k < 8; k++) if (!o.open || k & 2) this.tri(id[k][0], id[k][1], id[k][2]);
    }
    return this;
  }

  cyl(x, y, z, r0, r1, h, n = 12, o = {}) {
    const pal = o.pal ?? this.pal, top = o.top ?? pal, b = Math.min(o.b ?? 0.04, h / 2.01, (r1 || 1) / 1.5);
    const slope = (r0 - r1) / h, ny = slope / Math.hypot(1, slope), nr = 1 / Math.hypot(1, slope);
    const A = [], B = [], C = [], D = [];
    for (let k = 0; k <= n; k++) {
      const a = k / n * Math.PI * 2 + (o.turn || 0), c = Math.cos(a), s = Math.sin(a);
      const rb = r1 + slope * b;
      A.push(this.v(x + c * r0, y, z + s * r0, c * nr, ny, s * nr, pal));
      B.push(this.v(x + c * rb, y + h - b, z + s * rb, c * nr, ny, s * nr, pal));
      if (r1 > 0) C.push(this.v(x + c * (r1 - b), y + h, z + s * (r1 - b), 0, 1, 0, top));
      if (o.bottom) D.push(this.v(x + c * r0, y, z + s * r0, 0, -1, 0, pal));
    }
    for (let k = 0; k < n; k++) {
      this.quad(A[k], B[k], B[k + 1], A[k + 1]);
      if (r1 > 0) this.quad(B[k], C[k], C[k + 1], B[k + 1]);
    }
    for (let k = 1; k < n - 1; k++) {
      if (r1 > 0) this.tri(C[0], C[k], C[k + 1]);
      if (o.bottom) this.tri(D[0], D[k], D[k + 1]);
    }
    return this;
  }

  // Ellipsoid. from/to are latitudes in 0..1 (0 = top pole).
  ball(x, y, z, rx, ry, rz, n = 12, o = {}) {
    const rows = o.rows ?? Math.max(3, Math.round(n * 0.6)), from = o.from ?? 0, to = o.to ?? 1, pal = o.pal ?? this.pal;
    const ids = [];
    for (let j = 0; j <= rows; j++) {
      const t = (from + (to - from) * j / rows) * Math.PI, st = Math.sin(t), ct = Math.cos(t), row = [];
      for (let k = 0; k <= n; k++) {
        const a = k / n * Math.PI * 2, nx = Math.cos(a) * st, nz = Math.sin(a) * st;
        row.push(this.v(x + nx * rx, y + ct * ry, z + nz * rz, nx / rx, ct / ry, nz / rz, pal));
      }
      ids.push(row);
    }
    for (let j = 0; j < rows; j++) for (let k = 0; k < n; k++) {
      if (j > 0 || from > 0) this.tri(ids[j][k], ids[j][k + 1], ids[j + 1][k + 1]);
      if (j < rows - 1 || to < 1) this.tri(ids[j][k], ids[j + 1][k + 1], ids[j + 1][k]);
    }
    return this;
  }

  // Generalised tube. pts: {p:[x,y,z], r:number|[rx,rz], m?:palette, b?:[boneA,boneB,weight]}
  // m applies to the segment that ENDS at the point.
  tube(pts, n = 8, o = {}) {
    return this.smooth(() => {
      const ref = o.ref || [1, 0, 0], saved = this.extra, e = o.e ?? 1;
      const ring = (q, k, pal) => {
        const a = pts[Math.max(0, k - 1)].p, b = pts[Math.min(pts.length - 1, k + 1)].p;
        const d = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
        const w = norm3(cross(ref, d)), u = cross(d, w);
        const [ra, rb] = Array.isArray(q.r) ? q.r : [q.r, q.r];
        if (q.b) this.extra = q.b;
        const ids = [];
        for (let j = 0; j < n; j++) {
          const t = (j + (o.turn ?? 0)) / n * Math.PI * 2;
          let c = Math.cos(t), s = Math.sin(t);
          if (e !== 1) { c = Math.sign(c) * Math.abs(c) ** e; s = Math.sign(s) * Math.abs(s) ** e; }
          ids.push(this.v(q.p[0] + u[0] * c * ra + w[0] * s * rb, q.p[1] + u[1] * c * ra + w[1] * s * rb, q.p[2] + u[2] * c * ra + w[2] * s * rb, 0, 0, 0, pal));
        }
        return ids;
      };
      const cap = (q, ids, pal, flip) => {
        const c = this.v(...q.p, 0, 0, 0, pal);
        for (let j = 0; j < n; j++) flip ? this.tri(c, ids[(j + 1) % n], ids[j]) : this.tri(c, ids[j], ids[(j + 1) % n]);
      };
      const firstVert = this.count, firstIndex = this.i.length;
      let pal = pts[1].m ?? pts[0].m ?? o.pal ?? this.pal, prev = ring(pts[0], 0, pal);
      if (!o.openStart) cap(pts[0], prev, pal, true);
      for (let k = 1; k < pts.length; k++) {
        const next = pts[k].m ?? pal;
        if (next !== pal) { pal = next; prev = ring(pts[k - 1], k - 1, pal); }
        const ids = ring(pts[k], k, pal);
        for (let j = 0; j < n; j++) this.quad(prev[j], prev[(j + 1) % n], ids[(j + 1) % n], ids[j]);
        prev = ids;
      }
      if (!o.openEnd) cap(pts.at(-1), prev, pal, false);
      this.faceOutward(firstVert, firstIndex);
      this.extra = saved;
    });
  }

  // Rounded box with real curvature and an optional deform, used for car bodies and shoes.
  soft(x, y, z, w, h, d, r, o = {}) {
    const seg = o.seg ?? 2, pal = o.pal ?? this.pal, H = [w / 2, h / 2, d / 2];
    r = Math.min(r, ...H.map(v => v * 0.999));
    const lines = H.map((half, axis) => {
      const inner = half - r, out = [];
      for (let j = seg; j >= 1; j--) out.push(-inner - r * Math.tan(Math.PI / 4 * j / seg));
      const mid = o.mid?.[axis] ?? 1;
      for (let j = 0; j <= mid; j++) out.push(-inner + 2 * inner * j / mid);
      for (let j = 1; j <= seg; j++) out.push(inner + r * Math.tan(Math.PI / 4 * j / seg));
      return out;
    });
    return this.smooth(() => {
      for (let axis = 0; axis < 3; axis++) for (const s of [-1, 1]) {
        if (o.open && axis === 1 && s < 0) continue;
        const U = (axis + 1) % 3, V = (axis + 2) % 3, ids = [];
        for (const a of lines[U]) {
          const row = [];
          for (const b of lines[V]) {
            const q = [0, 0, 0]; q[axis] = s * H[axis]; q[U] = a; q[V] = b;
            const c = q.map((v, i) => Math.max(-(H[i] - r), Math.min(H[i] - r, v)));
            const dir = norm3(q.map((v, i) => v - c[i]));
            let pos = c.map((v, i) => v + dir[i] * r);
            if (o.f) pos = o.f(pos[0], pos[1] + h / 2, pos[2]); else pos[1] += h / 2;
            row.push(this.v(x + pos[0], y + pos[1], z + pos[2], 0, 0, 0, o.paint ? o.paint(pos, axis, s) : pal));
          }
          ids.push(row);
        }
        for (let i = 0; i < ids.length - 1; i++) for (let j = 0; j < ids[0].length - 1; j++) {
          const f = [ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]];
          s > 0 ? this.quad(...f) : this.quad(f[3], f[2], f[1], f[0]);
        }
      }
    });
  }

  // Polygon in the XY plane, extruded towards +z with a small bevel on the front.
  extrude(poly, z, depth, o = {}) {
    const pal = o.pal ?? this.pal, r = o.r ?? 0.02, side = o.sidePal ?? pal;
    let area = 0;
    poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; });
    if (area < 0) poly = [...poly].reverse();
    const N = poly.length, nor = poly.map((a, k) => { const b = poly[(k + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const inset = poly.map((a, k) => {
      const m = nor[(k + N - 1) % N], q = nor[k], dot = 1 + m[0] * q[0] + m[1] * q[1], t = r / Math.max(0.35, dot);
      return [a[0] - (m[0] + q[0]) * t, a[1] - (m[1] + q[1]) * t];
    });
    const front = inset.map(a => this.v(a[0], a[1], z + depth, 0, 0, 1, pal));
    for (const [a, b, c] of triangulate(inset)) this.tri(front[a], front[b], front[c]);
    if (o.back) {
      const back = poly.map(a => this.v(a[0], a[1], z, 0, 0, -1, pal));
      for (const [a, b, c] of triangulate(poly)) this.tri(back[a], back[c], back[b]);
    }
    for (let k = 0; k < N; k++) {
      const a = poly[k], b = poly[(k + 1) % N], q = nor[k];
      const s = [this.v(a[0], a[1], z, q[0], q[1], 0, side), this.v(b[0], b[1], z, q[0], q[1], 0, side),
        this.v(b[0], b[1], z + depth - r, q[0], q[1], 0, side), this.v(a[0], a[1], z + depth - r, q[0], q[1], 0, side)];
      this.quad(...s);
      this.quad(s[3], s[2], front[(k + 1) % N], front[k]);
    }
    return this;
  }

  // Thick polyline in the XY plane, used for the 3D lettering.
  ribbon(points, width, z, depth, pal = this.pal, closed = false) {
    const n = points.length, L = [], R = [], h = width / 2;
    for (let k = 0; k < n; k++) {
      const q = points[k], a = closed ? points[(k + n - 1) % n] : points[Math.max(0, k - 1)], b = closed ? points[(k + 1) % n] : points[Math.min(n - 1, k + 1)];
      const d1 = k || closed ? norm2(q[0] - a[0], q[1] - a[1]) : norm2(b[0] - q[0], b[1] - q[1]);
      const d2 = k < n - 1 || closed ? norm2(b[0] - q[0], b[1] - q[1]) : d1;
      const mx = -(d1[1] + d2[1]), my = d1[0] + d2[0], l = Math.hypot(mx, my) || 1, t = Math.min(1.6, 2 / l) * h;
      const ex = !closed && (k === 0 ? -1 : k === n - 1 ? 1 : 0) * h * 0.98;
      const c = [q[0] + d1[0] * ex, q[1] + d1[1] * ex];
      L.push([c[0] + mx / l * t, c[1] + my / l * t]); R.push([c[0] - mx / l * t, c[1] - my / l * t]);
    }
    const last = closed ? n : n - 1, zf = z + depth;
    for (let k = 0; k < last; k++) {
      const j = (k + 1) % n;
      this.face([[...L[k], zf], [...R[k], zf], [...R[j], zf], [...L[j], zf]], pal, [0, 0, 1]);
      this.face([[...L[k], z], [...L[k], zf], [...L[j], zf], [...L[j], z]], pal);
      this.face([[...R[j], z], [...R[j], zf], [...R[k], zf], [...R[k], z]], pal);
    }
    if (!closed) {
      this.face([[...R[0], z], [...R[0], zf], [...L[0], zf], [...L[0], z]], pal);
      this.face([[...L[n - 1], z], [...L[n - 1], zf], [...R[n - 1], zf], [...R[n - 1], z]], pal);
    }
    return this;
  }

  // 3D text on the XY plane, centred on x, baseline at y.
  text(str, x, y, z, size, o = {}) {
    const gap = (o.gap ?? 0.26) * size, weight = (o.weight ?? 0.19) * size, depth = o.depth ?? 0.08, pal = o.pal ?? this.pal;
    const glyphs = [...str].map(c => GLYPHS[c] || GLYPHS[' ']);
    const width = glyphs.reduce((s, g) => s + g.w * size + gap, -gap);
    let cx = x - width / 2;
    for (const g of glyphs) {
      for (const s of g.s) {
        const closed = s.closed, pts = s.map(q => [cx + q[0] * size, y + q[1] * size]);
        this.ribbon(pts, weight, z, depth, pal, closed);
      }
      cx += g.w * size + gap;
    }
    return this;
  }

  // Gable roof: ridge along x.
  gable(x, y, z, w, h, d, o = {}) {
    const pal = o.pal ?? this.pal, t = o.t ?? 0.16, end = o.end ?? pal, hw = w / 2, hd = d / 2;
    const len = Math.hypot(hd, h), ny = hd / len, nz = h / len;
    for (const s of [-1, 1]) {
      const e = z + s * hd, up = [0, ny * t, s * nz * t];
      const a = [x - hw, y, e], b = [x + hw, y, e], c = [x + hw, y + h, z], q = [x - hw, y + h, z];
      const T = v => [v[0], v[1] + up[1], v[2] + up[2]], R = v => [v[0], v[1] + t / ny, v[2]];
      const f = (pts, p2, n) => this.face(s > 0 ? pts : [...pts].reverse(), p2, n);
      f([T(a), T(b), R(c), R(q)], pal, [0, ny, s * nz]);
      f([a, b, T(b), T(a)], o.trim ?? pal, [0, 0.2, s]);
      f([q, c, b, a], o.trim ?? pal, [0, -ny, -s * nz]);
      this.face(s > 0 ? [b, c, R(c), T(b)] : [T(b), R(c), c, b], o.trim ?? pal, [1, 0, 0]);
      this.face(s > 0 ? [T(a), R(q), q, a] : [a, q, R(q), T(a)], o.trim ?? pal, [-1, 0, 0]);
    }
    if (o.end !== undefined) {
      const i = o.inset ?? 0.3, w2 = hw - i, k = (hd - i) / hd;
      for (const s of [-1, 1]) {
        const pts = [[x + s * w2, y, z + s * hd * k], [x + s * w2, y, z - s * hd * k], [x + s * w2, y + h * k, z]];
        this.face(pts, end, [s, 0, 0]);
      }
    }
    return this;
  }

  // ---- finalise: fixes winding against the shading normals and packs typed arrays.
  done(name = '') {
    const { p, n, i } = this;
    for (let k = 0; k < i.length; k += 3) {
      const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3;
      const e = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], f = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
      const g = cross(e, f);
      const s = g[0] * (n[a] + n[b] + n[c]) + g[1] * (n[a + 1] + n[b + 1] + n[c + 1]) + g[2] * (n[a + 2] + n[b + 2] + n[c + 2]);
      if (s < 0) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; }
    }
    const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    for (let k = 0; k < p.length; k++) { const a = k % 3; if (p[k] < min[a]) min[a] = p[k]; if (p[k] > max[a]) max[a] = p[k]; }
    return {
      name, pos: new Float32Array(p), nor: new Float32Array(n), pal: new Uint8Array(this.m), ext: new Uint8Array(this.x),
      ao: new Uint8Array(this.m.length).fill(255), idx: new Uint32Array(i), min, max, tris: i.length / 3, verts: this.m.length,
    };
  }
}

const norm2 = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

function triangulate(poly) {
  const idx = poly.map((_, k) => k), out = [];
  const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 2000) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
      const a = poly[i0], b = poly[i1], c = poly[i2];
      if (area(a, b, c) <= 1e-9) continue;
      if (idx.some(q => q !== i0 && q !== i1 && q !== i2 && area(a, b, poly[q]) >= 0 && area(b, c, poly[q]) >= 0 && area(c, a, poly[q]) >= 0)) continue;
      out.push([i0, i1, i2]); idx.splice(k, 1); cut = true; break;
    }
    if (!cut) idx.splice(0, 1);
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

// ---- stroke font. Unit height, so the lettering stays razor sharp at any zoom.
const arc = (cx, cy, rx, ry, a0, a1, n = 7) => Array.from({ length: n + 1 }, (_, k) => {
  const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
});
const loop = pts => { const q = pts.slice(0, -1); q.closed = true; return q; };
const W = 0.62;
export const GLYPHS = {
  ' ': { w: 0.3, s: [] },
  '-': { w: 0.4, s: [[[0.05, 0.5], [0.35, 0.5]]] },
  '+': { w: 0.6, s: [[[0, 0.5], [0.6, 0.5]], [[0.3, 0.2], [0.3, 0.8]]] },
  '&': { w: 0.7, s: [[[0.68, 0], [0.14, 0.72], [0.2, 0.95], [0.38, 1], [0.5, 0.85], [0.42, 0.65], [0.08, 0.38], [0.06, 0.12], [0.26, 0], [0.48, 0.06], [0.66, 0.36]]] },
  A: { w: 0.7, s: [[[0, 0], [0.35, 1], [0.7, 0]], [[0.13, 0.32], [0.57, 0.32]]] },
  B: { w: W, s: [loop([[0, 0], [0, 1], [0.34, 1], ...arc(0.34, 0.76, 0.22, 0.24, 90, -90, 5), [0.36, 0.52], ...arc(0.36, 0.26, 0.26, 0.26, 90, -90, 5), [0, 0]]), [[0, 0.52], [0.36, 0.52]]] },
  C: { w: W, s: [arc(0.34, 0.5, 0.34, 0.5, 48, 312, 12)] },
  D: { w: W, s: [loop([[0, 0], [0, 1], [0.24, 1], ...arc(0.24, 0.5, 0.38, 0.5, 90, -90, 8), [0, 0]])] },
  E: { w: 0.54, s: [[[0.54, 1], [0, 1], [0, 0], [0.54, 0]], [[0, 0.51], [0.44, 0.51]]] },
  F: { w: 0.52, s: [[[0.52, 1], [0, 1], [0, 0]], [[0, 0.51], [0.42, 0.51]]] },
  G: { w: 0.68, s: [[...arc(0.35, 0.5, 0.35, 0.5, 48, 325, 12), [0.68, 0.46], [0.4, 0.46]]] },
  H: { w: W, s: [[[0, 0], [0, 1]], [[W, 0], [W, 1]], [[0, 0.5], [W, 0.5]]] },
  I: { w: 0.04, s: [[[0.02, 0], [0.02, 1]]] },
  J: { w: 0.48, s: [[[0.48, 1], [0.48, 0.24], ...arc(0.24, 0.24, 0.24, 0.24, 0, -180, 6)]] },
  K: { w: 0.62, s: [[[0, 0], [0, 1]], [[0.6, 1], [0.04, 0.44]], [[0.2, 0.58], [0.62, 0]]] },
  L: { w: 0.5, s: [[[0, 1], [0, 0], [0.5, 0]]] },
  M: { w: 0.78, s: [[[0, 0], [0, 1], [0.39, 0.42], [0.78, 1], [0.78, 0]]] },
  N: { w: W, s: [[[0, 0], [0, 1], [W, 0], [W, 1]]] },
  O: { w: 0.7, s: [loop(arc(0.35, 0.5, 0.35, 0.5, 0, 360, 16))] },
  P: { w: 0.58, s: [[[0, 0], [0, 1], [0.32, 1], ...arc(0.32, 0.74, 0.26, 0.26, 90, -90, 6), [0, 0.48]]] },
  Q: { w: 0.7, s: [loop(arc(0.35, 0.5, 0.35, 0.5, 0, 360, 16)), [[0.44, 0.24], [0.7, -0.03]]] },
  R: { w: 0.6, s: [[[0, 0], [0, 1], [0.32, 1], ...arc(0.32, 0.74, 0.26, 0.26, 90, -90, 6), [0, 0.48]], [[0.3, 0.48], [0.6, 0]]] },
  S: { w: 0.56, s: [[...arc(0.28, 0.75, 0.28, 0.25, 35, 270, 9), ...arc(0.28, 0.25, 0.28, 0.25, 90, -145, 9).slice(1)]] },
  T: { w: 0.62, s: [[[0, 1], [0.62, 1]], [[0.31, 1], [0.31, 0]]] },
  U: { w: W, s: [[[0, 1], [0, 0.31], ...arc(0.31, 0.31, 0.31, 0.31, 180, 360, 8), [W, 1]]] },
  V: { w: 0.66, s: [[[0, 1], [0.33, 0], [0.66, 1]]] },
  W: { w: 0.92, s: [[[0, 1], [0.22, 0], [0.46, 0.7], [0.7, 0], [0.92, 1]]] },
  X: { w: 0.62, s: [[[0, 0], [0.62, 1]], [[0, 1], [0.62, 0]]] },
  Y: { w: 0.64, s: [[[0, 1], [0.32, 0.48], [0.64, 1]], [[0.32, 0.48], [0.32, 0]]] },
  Z: { w: 0.58, s: [[[0, 1], [0.58, 1], [0, 0], [0.58, 0]]] },
};
