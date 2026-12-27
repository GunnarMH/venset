// Keeps the visitor on the floors and off the furniture, on the maps made by scripts/nav.py.
// Everything here is in house metres: x east, y north, z up.
export const BODY = .18;        // half the width of the visitor; the bathroom door leaves 0.27 on each side
const REACH = .46;              // how far the floor may lie from the feet after 2 cm of walking; the maps count all beyond 0.45 as in the way

export class Nav {
  constructor(layers, buffer) {
    this.layers = layers.map(l => ({ ...l, floor: new Int16Array(buffer, l.floor, l.w * l.h), clear: new Uint8Array(buffer, l.clear, l.w * l.h), head: new Uint8Array(buffer, l.head, l.w * l.h) }));
  }
  // value between the four cells round a point; 0 where there is no cell
  between(l, data, x, y) {
    const c = (x - l.x0) / l.cell - .5, r = (l.y1 - y) / l.cell - .5, c0 = Math.floor(c), r0 = Math.floor(r), u = c - c0, v = r - r0;
    const at = (i, j) => i < 0 || j < 0 || i >= l.h || j >= l.w ? 0 : data[i * l.w + j];
    return (at(r0, c0) * (1 - u) + at(r0, c0 + 1) * u) * (1 - v) + (at(r0 + 1, c0) * (1 - u) + at(r0 + 1, c0 + 1) * u) * v;
  }
  cell(l, x, y) {
    const c = Math.floor((x - l.x0) / l.cell), r = Math.floor((l.y1 - y) / l.cell);
    return c < 0 || r < 0 || c >= l.w || r >= l.h || l.floor[r * l.w + c] === -32768 ? -1 : r * l.w + c;
  }
  // the floor nearest in height to z: { l, z, head } or null
  floor(x, y, z, reach = REACH) {
    let best = null, d = reach;
    for (const l of this.layers) {
      const i = this.cell(l, x, y);
      if (i < 0) continue;
      const f = l.floor[i] / 1000;
      if (Math.abs(f - z) <= d) { d = Math.abs(f - z); best = { l, z: f, head: l.head[i] / 100 }; }
    }
    return best;
  }
  // off the walls again: the point pushed out along the slope of the distance map, or null if there is no room
  settle(x, y, z) {
    for (let n = 0; n < 5; n++) {
      const f = this.floor(x, y, z);
      if (!f) return null;
      const l = f.l, c = this.between(l, l.clear, x, y) / 200;
      if (c >= BODY - .004) return { x, y, z: f.z, head: f.head };
      const e = l.cell * 1.5, gx = this.between(l, l.clear, x + e, y) - this.between(l, l.clear, x - e, y), gy = this.between(l, l.clear, x, y + e) - this.between(l, l.clear, x, y - e), g = Math.hypot(gx, gy);
      if (!g) return null;
      x += gx / g * (BODY - c + .001); y += gy / g * (BODY - c + .001);
    }
    return null;
  }
  // p: { x, y, z, head } walks (dx, dy), sliding along what stands in the way; changes p
  walk(p, dx, dy) {
    const n = Math.ceil(Math.hypot(dx, dy) / .02);
    for (let i = 0; i < n; i++) { const q = this.settle(p.x + dx / n, p.y + dy / n, p.z); if (!q) return; Object.assign(p, q); }
  }
  // the nearest free standing place to a wished one
  stand(x, y, z) {
    for (let r = 0; r < 1; r += .03) for (let a = 0; a < 12; a++) { const q = this.settle(x + r * Math.cos(a * Math.PI / 6), y + r * Math.sin(a * Math.PI / 6), z); if (q) return q; }
    return null;
  }
}
