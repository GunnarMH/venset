// The photograph album on the kitchen table (SIDEQUESTS.md section 9): 26 x 20 x 3 cm, drawn from numbers after refs/album_photographs_reference.png. Olive-drab cloth boards, a thin double
// rule, PHOTOGRAPHS in outlined capitals in a ruled panel, BRITISH MADE small at the foot, pale leaves, a yellow ribbon tied at the left. One picture of 1024 x 1024 and two meshes: the album, and
// the soft shadow it throws on the table. The viewer has no lamps, so the light from above and from the window is reckoned here and laid on the corners, as it is painted on everything else.
import * as THREE from './vendor/three.module.js';

const W = .26, D = .20, H = .03, PX = 1024, COVER = 788;    // metres; the picture's side, and how much of it the cover takes (26 : 20)
const HINGE = .024, HOLE = [-W / 2 + .0145, .046];          // the strip by the spine up to its crease; the two holes the ribbon goes through, at +y and -y
const WINDOW = new THREE.Vector3(.15, .5, .85).normalize(); // where the light comes from, in the house: above, and the window behind the table

// ---------------------------------------------------------------- the picture

function picture() {
  const c = Object.assign(document.createElement('canvas'), { width: PX, height: PX }), g = c.getContext('2d', { willReadFrequently: true });
  let seed = 1922; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // blotches: a coarse lattice of chance, read smoothly
  const lattice = n => { const v = Float32Array.from({ length: (n + 2) ** 2 }, rnd); return (x, y) => { const u = x * n, w = y * n, i = u | 0, j = w | 0, s = u - i, t = w - j, a = s * s * (3 - 2 * s), b = t * t * (3 - 2 * t), q = j * (n + 2) + i; return (v[q] * (1 - a) + v[q + 1] * a) * (1 - b) + (v[q + n + 2] * (1 - a) + v[q + n + 3] * a) * b; }; };
  const wide = lattice(5), mid = lattice(19), fine = lattice(90), im = g.createImageData(PX, PX), d = im.data, set = (i, r, q, b) => { d[i] = r; d[i + 1] = q; d[i + 2] = b; d[i + 3] = 255; };
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const i = (y * PX + x) * 4, u = x / PX, v = y / PX, n = rnd();
    if (y < 800 || y >= 868 && y < 944) {                   // cloth: weave, blotches, and rubbed pale along the edges of the board
      const edge = y < 800 ? Math.min(x, PX - 1 - x, y, COVER - 1 - y) : 40, rub = Math.max(0, 1 - Math.max(0, edge) / (5 + 22 * mid(u, v) ** 2)), corner = y < 800 ? Math.max(0, 1 - Math.hypot(Math.min(x, PX - x), Math.min(y, Math.abs(COVER - y))) / 70) : 0;
      const k = 1 + .10 * (wide(u, v) - .5) + .13 * (mid(u, v) - .5) + .10 * (fine(u, v) - .5) + .15 * (n - .5) + ((x + y) % 2 ? .025 : -.025) + .30 * rub * fine(v, u) + .34 * corner * mid(v, u);
      set(i, 111 * k, 100 * k, 68 * k);
    } else if (y < 868) {                                   // the leaves, seen from the side
      const leaf = Math.sin((y - 800) * 1.45 + .8 * mid(u, .5)), k = .86 + .10 * (leaf > -.35) + .07 * (n - .5) + .10 * (mid(u, v) - .5); set(i, 226 * k, 212 * k, 178 * k);
    } else { const k = .9 + .12 * (y % 4 < 2) + .10 * (n - .5) + .16 * (mid(u, v) - .5) + (y < 954 || y > 1012 ? .1 : 0); set(i, 172 * k, 127 * k, 36 * k); }       // silk, with its selvedges
  }
  g.putImageData(im, 0, 0);
  const ink = a => `rgba(38, 33, 22, ${a})`, X = m => (m + W / 2) / W * PX, line = (w, a) => { g.lineWidth = w; g.strokeStyle = ink(a); };
  // the crease of the hinge, the stains and the cracks
  const crease = g.createLinearGradient(X(-W / 2 + HINGE) - 9, 0, X(-W / 2 + HINGE) + 9, 0); for (const [at, a] of [[0, 0], [.42, .42], [.55, .5], [.7, .1], [1, 0]]) crease.addColorStop(at, ink(a)); g.fillStyle = crease; g.fillRect(X(-W / 2 + HINGE) - 9, 0, 18, COVER);
  for (const [x, y, r, a] of [[430, 236, 17, .22], [642, 164, 7, .3], [236, 636, 22, .13], [828, 548, 30, .10], [560, 700, 9, .16]]) { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, ink(a)); s.addColorStop(1, ink(0)); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  line(1.4, .35); for (let k = 0; k < 9; k++) { let x = PX - 4 - 6 * rnd(), y = 90 + k * 78 * (.8 + .3 * rnd()); g.beginPath(); g.moveTo(PX, y); for (let q = 0; q < 4; q++) g.lineTo(x -= 5 + 9 * rnd(), y += 10 * (rnd() - .35)); g.stroke(); }
  // the double rule
  const L = X(-W / 2 + HINGE) + 34, R = PX - 58, T = 40, B = COVER - 44; line(3, .78); g.strokeRect(L, T, R - L, B - T); line(1.6, .7); g.strokeRect(L + 9, T + 9, R - L - 18, B - T - 18);
  // the panel: a ruled box with a skyline at its foot and clouds at its head, and over them the word, cloth-coloured in a dark line
  const px = L + (R - L) * .165, pw = (R - L) * .67, py = COVER * .385, ph = 118, box = (e, r) => { g.beginPath(); g.roundRect(px + e, py + e, pw - 2 * e, ph - 2 * e, r); };
  box(0, 9); line(4, .85); g.stroke(); box(7, 6); line(1.6, .7); g.stroke(); g.save(); box(8, 5); g.clip(); g.fillStyle = ink(.82);
  const ragged = (base, sign, tall) => { g.beginPath(); g.moveTo(px, base); for (let x = px; x <= px + pw + 6; x += 6) g.lineTo(x, base + sign * tall((x - px) / pw)); g.lineTo(px + pw, base); g.fill(); };
  ragged(py + ph - 7, -1, u => 6 + 17 * mid(u * .9, .3) + 9 * rnd() * (mid(u, .7) > .45)); ragged(py + 7, 1, u => 22 * Math.max(0, mid(u * .8, .6) - .3) * (1 - .55 * u) + 3 * rnd()); g.restore();
  const word = 'PHOTOGRAPHS', size = 84; g.font = `700 ${size}px Georgia, 'Times New Roman', serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const wide_ = [...word].map(q => g.measureText(q).width), room = pw - 62, squeeze = Math.min(1, room / wide_.reduce((a, b) => a + b) * .97), gap = (room - wide_.reduce((a, b) => a + b) * squeeze) / (word.length - 1);
  let at = px + 31; [...word].forEach((q, i) => { const w = wide_[i] * squeeze; g.save(); g.translate(at + w / 2, py + ph / 2 + 3); g.scale(squeeze, 1); g.lineWidth = 8; g.strokeStyle = 'rgb(40, 35, 24)'; g.strokeText(q, 0, 0); g.fillStyle = 'rgb(126, 114, 80)'; g.fillText(q, 0, 0); g.restore(); at += w + gap; });
  g.font = '700 13px Georgia, serif'; g.fillStyle = ink(.85); [...'BRITISH MADE'].forEach((q, i) => g.fillText(q, R - 172 + i * 12.6, B - 25));
  for (const s of [1, -1]) { const x = X(HOLE[0]), y = COVER / 2 - s * HOLE[1] / D * COVER, q = g.createRadialGradient(x, y, 2, x, y, 13); q.addColorStop(0, ink(.95)); q.addColorStop(.5, ink(.7)); q.addColorStop(1, ink(0)); g.fillStyle = q; g.fillRect(x - 13, y - 13, 26, 26); }
  return c;
}

// ---------------------------------------------------------------- the thing

// Corners, faces and light, gathered part by part in the album's own frame: x along the cover from the spine, y up the page, z up from the table
class Clay {
  constructor(turn) { this.at = []; this.uv = []; this.light = []; this.index = []; this.turn = turn; }
  // a sheet of n x m corners: where(s, t) gives the place, uv(s, t) the spot in the picture in pixels; shade darkens it. The light falls by the sheet's own slope; both of its sides are the same
  sheet(n, m, where, uv, shade = () => 1, flat = false) {
    const from = this.at.length / 3, e = 1e-3, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const s = i / n, t = j / m, p = where(s, t), [u, v] = uv(s, t); this.at.push(...p); this.uv.push(u / PX, 1 - v / PX);
      const s1 = Math.max(0, s - e), s2 = Math.min(1, s + e), t1 = Math.max(0, t - e), t2 = Math.min(1, t + e); a.fromArray(where(s2, t)).sub(b.fromArray(where(s1, t))); const c = new THREE.Vector3().fromArray(where(s, t2)).sub(b.fromArray(where(s, t1))), way = a.clone().cross(c).normalize(); if (flat ? way.dot(new THREE.Vector3(...flat)) < 0 : way.z < 0) way.negate();
      way.applyAxisAngle(new THREE.Vector3(0, 0, 1), this.turn); this.light.push((.50 + .62 * Math.max(0, way.dot(WINDOW))) * shade(s, t, p));
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = from + j * (n + 1) + i; this.index.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
  }
  geometry(place) {
    const g = new THREE.BufferGeometry(), at = new Float32Array(this.at.length), c = Math.cos(this.turn), s = Math.sin(this.turn);
    for (let i = 0; i < at.length; i += 3) { const [x, y, z] = [this.at[i], this.at[i + 1], this.at[i + 2]]; at[i] = place.x + c * x - s * y; at[i + 1] = place.top + z; at[i + 2] = -(place.y + s * x + c * y); }       // house metres, laid out as glTF has them
    g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.light.flatMap(l => [l, l, l])), 3)); g.setIndex(this.index); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}

// the outline of a board with worn, rounded corners: s runs round it once. in: how far inside the full size it lies
const outline = (s, inside = 0, r = .006) => {
  const w = W / 2 - inside, h = D / 2 - inside, sides = [[-w, -h, w, -h], [w, -h, w, h], [w, h, -w, h], [-w, h, -w, -h]], q = Math.min(3, s * 4 | 0), t = s * 4 - q, [a, b, c, d] = sides[q]; return rounded(a + (c - a) * t, b + (d - b) * t, w, h, r);
};
const rounded = (x, y, w, h, r) => { const dx = Math.abs(x) - (w - r), dy = Math.abs(y) - (h - r); if (dx > 0 && dy > 0) { const far = Math.hypot(dx, dy); if (far > r) { x = Math.sign(x) * (w - r + dx / far * r); y = Math.sign(y) * (h - r + dy / far * r); } } return [x, y]; };
const TOP = H - .0035;                                      // the cover's upper side; it is warped a little, and sinks along the hinge and between the ribbon's holes
const cover = (x, y) => TOP + .0032 * Math.max(0, x / (W / 2)) ** 3 * (.35 + .65 * Math.max(0, -y / (D / 2))) - .0016 * Math.exp(-(((x + W / 2 - HINGE) / .0032) ** 2)) - .0008 * Math.exp(-(((x - HOLE[0]) / .006) ** 2)) - .0006 * Math.cos(y / D * 6);

function boards(clay) {
  const cloth = (s, t) => [30 + 960 * (s * 4 % 1), 874 + 60 * t], low = (s, t, p) => .62 + .38 * Math.min(1, p[2] / .02);       // darker towards the table
  clay.sheet(64, 1, (s, t) => { const [x, y] = outline(s); return [x, y, .0026 * t]; }, cloth, low, [0, 0, 0]);
  clay.sheet(8, 6, (s, t) => [...rounded((s - .5) * W, (t - .5) * D, W / 2, D / 2, .006), .0026], (s, t) => [30 + 900 * s, 876 + 60 * t], () => .55);
  // the leaves, in five gatherings that do not lie quite true
  [.0052, .0044, .0060, .0047, .0056].forEach((inside, k) => { const z0 = .0026 + k * .0043, z1 = z0 + .0043; clay.sheet(48, 1, (s, t) => { const [x, y] = outline(s, inside, .002); return [Math.max(x, -W / 2 + .003), y, z0 + (z1 - z0) * t]; }, (s, t) => [20 + 980 * (s * 4 % 1), 864 - (k + t) * 12], (s, t, p) => (.66 + .34 * Math.min(1, p[2] / .02)) * (p[2] > .022 ? .8 : 1), [0, 0, 0]); });
  // the cloth over the spine, and the front board with its thickness
  clay.sheet(16, 5, (s, t) => [-W / 2 - .0012 * Math.sin(Math.PI * t), (s - .5) * (D - .006), .001 + (TOP - .002) * t], (s, t) => [30 + 900 * s, 876 + 60 * t], (s, t) => .55 + .45 * t, [-1, 0, 0]);
  clay.sheet(64, 1, (s, t) => { const [x, y] = outline(s); return [x, y, cover(x, y) - .0024 * (1 - t)]; }, cloth, () => .92, [0, 0, 0]);
  clay.sheet(52, 24, (s, t) => { const [x, y] = rounded((s - .5) * W, (t - .5) * D, W / 2, D / 2, .006); return [x, y, cover(x, y)]; }, (s, t) => [1 + s * (PX - 2), COVER - 1 - t * (COVER - 2)]);
}

// a ribbon along a soft curve. path: x, y, z and the way its broad side looks there, x, y, z
function ribbon(clay, path, wide = .0088, n = 28) {
  const line = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(p[0], p[1], p[2]))), looks = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(p[3], p[4], p[5])));
  const across = s => { const t = line.getTangent(s), l = looks.getPoint(s).normalize(); return l.cross(t).normalize(); };
  clay.sheet(n, 2, (s, t) => { const p = line.getPoint(s), a = across(s), k = (t - .5) * wide; return [p.x + a.x * k, p.y + a.y * k, Math.max(.0007, p.z + a.z * k + .0006 * Math.sin(Math.PI * t))]; }, (s, t) => [20 + 980 * s, 950 + 66 * t], (s, t, p) => .8 + .2 * Math.min(1, p[2] / .02));
}
function bow(clay) {
  const [x, y] = HOLE, z = TOP + .0012, k = x - .0045, L = -W / 2;       // the knot lies a little towards the spine
  ribbon(clay, [[x + .001, y, z - .002, 0, 0, 1], [x, y * .72, z + .0012, .1, 0, 1], [k + .002, .008, z + .0022, .2, 0, 1], [k, 0, z + .0025, .2, 0, 1]], .0062, 14);
  ribbon(clay, [[x + .001, -y, z - .002, 0, 0, 1], [x + .0008, -y * .68, z + .0012, 0, 0, 1], [k + .003, -.009, z + .002, .2, 0, 1], [k, 0, z + .0025, .2, 0, 1]], .0062, 14);
  // two loops and two ends; they lean over the spine, and the ends come to lie on the table
  ribbon(clay, [[k, .001, z + .003, .3, .2, 1], [L - .006, .014, z + .008, .2, .3, 1], [L - .030, .027, z - .006, -.7, .1, .7], [L - .036, .021, z - .013, -.8, -.5, .1], [L - .018, .009, z - .005, -.1, -.7, .5], [k, 0, z + .0035, .1, -.2, 1]], .0098, 34);
  ribbon(clay, [[k, -.001, z + .003, .2, -.2, 1], [L + .002, -.016, z + .009, .1, -.3, 1], [L - .010, -.034, z + .002, -.5, -.5, .7], [L - .013, -.031, z - .006, -.9, .2, .2], [L - .004, -.014, z + .001, -.5, .6, .6], [k, 0, z + .003, 0, .2, 1]], .0098, 34);
  ribbon(clay, [[k, .002, z + .002, .1, .1, 1], [L - .004, .020, z + .002, -.3, .1, 1], [L - .017, .036, .012, -.8, .1, .5], [L - .031, .046, .0035, -.3, 0, 1], [L - .047, .052, .0012, 0, 0, 1]], .0096, 26);
  ribbon(clay, [[k, -.002, z + .002, .1, -.1, 1], [k - .002, -.022, z + .003, 0, 0, 1], [L - .003, -.040, z + .001, -.4, 0, 1], [L - .013, -.052, .010, -.9, 0, .4], [L - .019, -.066, .0012, -.2, 0, 1]], .0096, 26);
  clay.sheet(12, 8, (s, t) => { const a = s * 2 * Math.PI, b = (t - .5) * Math.PI; return [k + .0062 * Math.cos(b) * Math.cos(a), .0074 * Math.cos(b) * Math.sin(a), z + .0032 + .0034 * Math.sin(b)]; }, (s, t) => [100 + 300 * s, 956 + 54 * t], () => 1, [0, 0, 0]);
}

// place: x, y in house metres, top: the height of the table, turn: radians, counted from above against the clock. dress: what every material of the house goes through (graded in app.js)
export function makeAlbum(place, dress, sharp = 4) {
  const clay = new Clay(place.turn); boards(clay); bow(clay); const map = new THREE.CanvasTexture(picture()); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = sharp;
  const book = new THREE.Mesh(clay.geometry(place), dress(new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide }), 'lit')); book.material.forceSinglePass = true; book.name = 'kitchen/album';
  const s = 128, c = Object.assign(document.createElement('canvas'), { width: s, height: s }), g = c.getContext('2d'); g.filter = 'none'; const im = g.createImageData(s, s), wide = W + .07, deep = D + .07;
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const x = ((i + .5) / s - .5) * wide, y = ((j + .5) / s - .5) * deep, off = Math.hypot(Math.max(0, Math.abs(x) - W / 2 + .004), Math.max(0, Math.abs(y) - D / 2 + .004)), q = (j * s + i) * 4; im.data.set([30, 24, 18, 255 * .62 * Math.max(0, 1 - off / .034) ** 2.2], q); }
  g.putImageData(im, 0, 0); const flat = new Clay(place.turn); flat.sheet(1, 1, (a, b) => [(a - .5) * wide + .004, (b - .5) * deep - .005, .0005], (a, b) => [a * PX, (1 - b) * PX]); const soft = new THREE.CanvasTexture(c); soft.colorSpace = THREE.SRGBColorSpace;      // it falls away from the window
  const shadow = new THREE.Mesh(flat.geometry(place), dress(new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 'lit')); shadow.name = 'kitchen/album_shadow';
  return [book, shadow];
}
