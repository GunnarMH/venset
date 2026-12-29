// The marks in the grass for the framed cards of the yard (CARDS.md): a dark stake a metre high with a small framed card on top, 30 x 22 cm, one for each card out of doors. Drawn from numbers like
// the album. Mere dressing: nobody bumps into it, nothing asks the walking map about it, and a click goes through it. All of them are one mesh with one picture. The viewer has no lamps, so the light
// is reckoned here and laid on the corners, as it is painted on everything else.
import * as THREE from './vendor/three.module.js';

const W = .30, H = .22, FRAME = .02, DEEP = .022, POLE = .036, UP = .93, SUNK = .22, LEAN = 11 * Math.PI / 180;       // metres; UP: the card's lower edge over the ground; SUNK: how far the stake goes into it, for the slopes
const SUN = new THREE.Vector3(.45, .5, .74).normalize(), GLOW = .12;       // in house metres, x east, y north, z up: the shadows in the yard fall to the south-west. GLOW: what the paper has of its own, to be seen in the barn's shadow
// Where people come from: the drive, the yard before the house, the gap between storehouse and barn. A card looks at the nearest of these that is more than five metres off
const WAYS = [[9.3, 35], [8.9, 28], [8, 20], [5, 14.5], [-2, 10.5], [-10, 5.5], [-16, 4], [-19.5, -1]];
export function looks(x, y) { const far = ([a, b]) => Math.hypot(a - x, b - y), [a, b] = WAYS.filter(w => far(w) > 5).sort((p, q) => far(p) - far(q))[0], d = Math.hypot(a - x, b - y); return [(a - x) / d, (b - y) / d]; }

const PX = 256, PAPER = 188;                                // the picture: the card's face above, wood below
function picture() {
  const c = Object.assign(document.createElement('canvas'), { width: PX, height: PX }), g = c.getContext('2d'); let seed = 1911; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#e9dfc4'; g.fillRect(0, 0, PX, PAPER); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120, 90, 50, ${.05 * rnd()})`; g.beginPath(); g.arc(PX * rnd(), PAPER * rnd(), 3 + 16 * rnd(), 0, 7); g.fill(); }
  // five strokes where the lines of writing would be; no words, so that nobody comes near only to find that it cannot be read
  g.strokeStyle = '#4a3a2a'; g.lineCap = 'round'; g.lineWidth = 8; [[70, 186], [38, 216], [38, 208], [38, 218], [38, 132]].forEach(([a, b], i) => { const y = 34 + i * 30; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke(); });
  g.fillStyle = '#54402d'; g.fillRect(0, PAPER, PX, PX - PAPER); for (let y = PAPER; y < PX; y++) { g.fillStyle = `rgba(${rnd() < .5 ? '20, 12, 6' : '150, 120, 90'}, ${.22 * rnd()})`; g.fillRect(0, y, PX, 1); }
  return c;
}

// places: x, y, z, the last the ground there. dress: what every material of the house goes through (graded in app.js)
export function makeStakes(places, dress, sharp = 4) {
  const at = [], uv = [], light = [], index = [], n = new THREE.Vector3();
  // four corners against the clock as one sees them, in house metres, with their spots in the picture in pixels
  const face = (corners, spots, own = 0, dim = 1, shade = .46) => {
    const [a, b, , d] = corners, from = at.length / 3; n.crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize(); const l = dim * (shade + (1 - shade) * Math.max(0, n.dot(SUN))) + own;
    corners.forEach((p, i) => { at.push(p.x, p.z, -p.y); uv.push(spots[i][0] / PX, 1 - spots[i][1] / PX); light.push(l, l, l); }); index.push(from, from + 1, from + 2, from, from + 2, from + 3);
  };
  for (const { x, y, z } of places) {
    const [nx, ny] = looks(x, y), s = Math.sin(LEAN), c = Math.cos(LEAN);
    // r: to the right of one who reads it, f: towards the reader, u: up; leaning: turned back about the card's lower edge
    const spot = (r, f, u, leaning) => { if (leaning) [f, u] = [f * c - u * s, UP + u * c + f * s]; return new THREE.Vector3(x - ny * r + nx * f, y + nx * r + ny * f, z + u); };
    const block = (r0, r1, f0, f1, u0, u1, leaning, dim = 1) => {
      const p = (r, f, u) => spot(r, f, u, leaning), long = Math.max(r1 - r0, u1 - u0) / 1.2 * PX, wide = u1 - u0 > r1 - r0, wood = wide ? [[250, 252], [250, 222], [250 - Math.min(240, long), 222], [250 - Math.min(240, long), 252]] : [[4, 252], [4 + Math.min(240, long), 252], [4 + Math.min(240, long), 222], [4, 222]];
      for (const q of [[p(r0, f1, u0), p(r1, f1, u0), p(r1, f1, u1), p(r0, f1, u1)], [p(r1, f0, u0), p(r0, f0, u0), p(r0, f0, u1), p(r1, f0, u1)], [p(r1, f1, u0), p(r1, f0, u0), p(r1, f0, u1), p(r1, f1, u1)], [p(r0, f0, u0), p(r0, f1, u0), p(r0, f1, u1), p(r0, f0, u1)], [p(r0, f1, u1), p(r1, f1, u1), p(r1, f0, u1), p(r0, f0, u1)], [p(r0, f0, u0), p(r1, f0, u0), p(r1, f1, u0), p(r0, f1, u0)]]) face(q, wood, 0, dim);
    };
    const w = W / 2, e = FRAME, k = POLE / 2; block(-k, k, -POLE - .004, -.004, -SUNK, UP + .012, false, .8);                              // the stake: it ends just behind the card's lower edge, or the leaning card would run into it
    block(-w, w, 0, DEEP, 0, e, true); block(-w, w, 0, DEEP, H - e, H, true); block(-w, -w + e, 0, DEEP, e, H - e, true); block(w - e, w, 0, DEEP, e, H - e, true);       // the frame
    const p = (r, f, u) => spot(r, f, u, true), i = w - e; face([p(-i, .012, e), p(i, .012, e), p(i, .012, H - e), p(-i, .012, H - e)], [[2, PAPER - 2], [PX - 2, PAPER - 2], [PX - 2, 2], [2, 2]], GLOW, 1, .62); face([p(i, .002, e), p(-i, .002, e), p(-i, .002, H - e), p(i, .002, H - e)], [[4, 252], [200, 252], [200, 200], [4, 200]], 0, .8);       // the paper, and the board behind it
  }
  const map = new THREE.CanvasTexture(picture()); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = sharp; const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(light), 3)); g.setIndex(index); g.computeBoundingBox(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, dress(new THREE.MeshBasicMaterial({ map, vertexColors: true }), 'lit')); m.name = 'outside/card_stakes'; m.matrixAutoUpdate = false; m.visible = false; return m;
}
