// Plane geometry for the simulation: shapes, collision, line of sight and a
// grid A* for anything that has to find its way round things. No three.js here,
// so the whole game can be played headlessly by the tests.
//
// Shapes:  { x, z, r }                 a circle
//          { x, z, w, d, rot? }        a box, rotated about its centre
//          { a: [x, z], b: [x, z], w } a capsule (a branch, a channel)
// Yaw 0 faces -z (north); yaw grows anticlockwise seen from above.

export const dist = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);
export const fwd = (yaw) => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });
export const yawTo = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az));
export function wrap(a) {
  a %= Math.PI * 2;
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Closest point on a shape's outline/body to (x, z), and whether (x, z) is inside.
function boxLocal(s, x, z) {
  const c = Math.cos(s.rot || 0), sn = Math.sin(s.rot || 0);
  const dx = x - s.x, dz = z - s.z;
  return { lx: dx * c - dz * sn, lz: dx * sn + dz * c, c, sn };
}

function segClosest(ax, az, bx, bz, x, z) {
  const vx = bx - ax, vz = bz - az;
  const l2 = vx * vx + vz * vz || 1e-9;
  const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2));
  return { x: ax + vx * t, z: az + vz * t, t };
}

// Signed distance from (x, z) to the shape: negative inside.
export function sdf(s, x, z) {
  if (s.a) {
    const c = segClosest(s.a[0], s.a[1], s.b[0], s.b[1], x, z);
    return dist(x, z, c.x, c.z) - s.w / 2;
  }
  if (s.w !== undefined) {
    const { lx, lz } = boxLocal(s, x, z);
    const qx = Math.abs(lx) - s.w / 2, qz = Math.abs(lz) - s.d / 2;
    const out = Math.hypot(Math.max(qx, 0), Math.max(qz, 0));
    return out + Math.min(Math.max(qx, qz), 0);
  }
  return dist(x, z, s.x, s.z) - s.r;
}

export const inShape = (s, x, z, pad = 0) => sdf(s, x, z) < pad;

// Push a circle of radius r at (x, z) out of a solid shape. Returns the new
// position, or null if it was not touching.
export function pushOut(s, x, z, r) {
  const d = sdf(s, x, z);
  if (d >= r) return null;
  // numeric gradient of the sdf: works for every shape the same way
  const e = 0.01;
  let gx = sdf(s, x + e, z) - sdf(s, x - e, z);
  let gz = sdf(s, x, z + e) - sdf(s, x, z - e);
  let gl = Math.hypot(gx, gz);
  if (gl < 1e-6) { gx = x - (s.x ?? s.a[0]); gz = z - (s.z ?? s.a[1]); gl = Math.hypot(gx, gz) || 1; if (gl < 1e-6) { gx = 1; gz = 0; gl = 1; } }
  const k = (r - d) / gl;
  return { x: x + gx * k, z: z + gz * k };
}

// Does the segment a→b pass through the shape (grown by pad)?
export function segHits(s, ax, az, bx, bz, pad = 0) {
  const L = dist(ax, az, bx, bz);
  const n = Math.max(2, Math.ceil(L / 0.35));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (sdf(s, ax + (bx - ax) * t, az + (bz - az) * t) < pad) return true;
  }
  return false;
}

export function inBounds(b, x, z, pad = 0) {
  if (b.r !== undefined) return Math.hypot(x, z) <= b.r - pad;
  return x >= b.x0 + pad && x <= b.x1 - pad && z >= b.z0 + pad && z <= b.z1 - pad;
}

export function clampBounds(b, x, z, pad = 0) {
  if (b.r !== undefined) {
    const d = Math.hypot(x, z), m = b.r - pad;
    return d > m ? { x: (x / d) * m, z: (z / d) * m } : { x, z };
  }
  return { x: Math.min(b.x1 - pad, Math.max(b.x0 + pad, x)), z: Math.min(b.z1 - pad, Math.max(b.z0 + pad, z)) };
}

export function boundsRect(b) {
  return b.r !== undefined ? { x0: -b.r, x1: b.r, z0: -b.r, z1: b.r } : b;
}

// A cell grid over the bounds; blocked(x, z) decides which cells are solid.
// Paths come back as a list of world points, already smoothed so they do not
// zig-zag cell to cell.
export class NavGrid {
  constructor(bounds, blocked, cell = 1) {
    const r = boundsRect(bounds);
    this.cell = cell;
    this.x0 = r.x0; this.z0 = r.z0;
    this.w = Math.ceil((r.x1 - r.x0) / cell);
    this.h = Math.ceil((r.z1 - r.z0) / cell);
    this.solid = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) {
      for (let i = 0; i < this.w; i++) {
        const { x, z } = this.centre(i, j);
        this.solid[j * this.w + i] = blocked(x, z) ? 1 : 0;
      }
    }
  }

  centre(i, j) { return { x: this.x0 + (i + 0.5) * this.cell, z: this.z0 + (j + 0.5) * this.cell }; }
  cellOf(x, z) { return { i: Math.floor((x - this.x0) / this.cell), j: Math.floor((z - this.z0) / this.cell) }; }
  ok(i, j) { return i >= 0 && j >= 0 && i < this.w && j < this.h && !this.solid[j * this.w + i]; }

  // nearest open cell to (i, j), searching outwards
  nearestOpen(i, j, max = 6) {
    if (this.ok(i, j)) return { i, j };
    for (let r = 1; r <= max; r++) {
      let best = null, bd = 1e9;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !this.ok(i + di, j + dj)) continue;
        const d = di * di + dj * dj;
        if (d < bd) { bd = d; best = { i: i + di, j: j + dj }; }
      }
      if (best) return best;
    }
    return null;
  }

  lineClear(ax, az, bx, bz) {
    const L = dist(ax, az, bx, bz), n = Math.max(1, Math.ceil(L / (this.cell * 0.4)));
    for (let k = 0; k <= n; k++) {
      const { i, j } = this.cellOf(ax + (bx - ax) * (k / n), az + (bz - az) * (k / n));
      if (!this.ok(i, j)) return false;
    }
    return true;
  }

  path(ax, az, bx, bz, maxNodes = 12000) {
    const a0 = this.cellOf(ax, az), b0 = this.cellOf(bx, bz);
    const a = this.nearestOpen(a0.i, a0.j), b = this.nearestOpen(b0.i, b0.j, 10);
    if (!a || !b) return null;
    const W = this.w, key = (i, j) => j * W + i;
    const g = new Map(), from = new Map();
    const open = new Heap();
    open.push(0, a.i, a.j);
    g.set(key(a.i, a.j), 0);
    const hx = (i, j) => { const dx = Math.abs(i - b.i), dz = Math.abs(j - b.j); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    let found = false, n = 0;
    const closed = new Set();
    while (open.size && n++ < maxNodes) {
      const [, i, j] = open.pop();
      const ck = key(i, j);
      if (closed.has(ck)) continue;
      closed.add(ck);
      if (i === b.i && j === b.j) { found = true; break; }
      const gc = g.get(ck);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (!this.ok(ni, nj)) continue;
        if (di && dj && (!this.ok(i + di, j) || !this.ok(i, j + dj))) continue; // no corner cutting
        const ng = gc + (di && dj ? 1.414 : 1);
        const k = key(ni, nj);
        if (ng < (g.get(k) ?? Infinity)) { g.set(k, ng); from.set(k, ck); open.push(ng + hx(ni, nj), ni, nj); }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let k = key(b.i, b.j); k !== undefined; k = from.get(k)) cells.push(k);
    cells.reverse();
    let pts = cells.map((k) => this.centre(k % W, Math.floor(k / W)));
    pts[pts.length - 1] = this.ok(b0.i, b0.j) ? { x: bx, z: bz } : pts[pts.length - 1];
    // string-pull: skip points while the straight line stays clear
    const out = [];
    let cur = { x: ax, z: az };
    for (let k = 0; k < pts.length;) {
      let far = k;
      for (let m = pts.length - 1; m > k; m--) if (this.lineClear(cur.x, cur.z, pts[m].x, pts[m].z)) { far = m; break; }
      out.push(pts[far]);
      cur = pts[far];
      k = far + 1;
    }
    return out;
  }
}

// A minimal binary min-heap of [priority, i, j].
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(p, i, j) {
    const a = this.a;
    a.push([p, i, j]);
    let k = a.length - 1;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (a[up][0] <= a[k][0]) break;
      [a[up], a[k]] = [a[k], a[up]];
      k = up;
    }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === k) break;
        [a[m], a[k]] = [a[k], a[m]];
        k = m;
      }
    }
    return top;
  }
}
