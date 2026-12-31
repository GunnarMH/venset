// The light that marks a place. A ring lying on the ground for each framed card of the yard (CARDS.md), and a few glowing motes that rise from it; the same motes rise from the medallions of the haunted
// night (HUNT.md). They took the place of the dark stakes on the owner's word (2026-12-29: "a circle on the ground with particles rising from it"). Everything is drawn from numbers, there is no picture. Mere
// dressing: nobody bumps into it, nothing asks the walking map about it, a click goes through it, and nothing here stands higher than the knee, so that the horizon is free.
import * as THREE from './vendor/three.module.js';

const lots = () => { let seed = 1911; return () => (seed = seed * 16807 % 2147483647) / 2147483647; };

// ---------------------------------------------------------------- the motes

// Where each mote is, is reckoned on the graphics card from the clock alone; nothing is written while they rise. There is one material for all of them, whoever they rise from: the cards by day and the medallions in the
// haunted night are never there together, so whoever is awake sets these. time: seconds; tall: how many lines the picture has; reach: metres from the eyes at which there are none left; gold: their colour before the grade
export const GOLD = [1, .84, .56], STIR = { time: { value: 0 }, tall: { value: 720 }, reach: { value: 5 }, gold: { value: new THREE.Vector3(...GOLD) } };
let light = null;
const moteVertex = `attribute vec4 own; attribute float wide; uniform float time, tall, reach; varying float a;
  void main() {
    vec3 c = (modelMatrix * vec4(position, 1.)).xyz; float here = 1. - smoothstep(reach * .88, reach, distance(c, cameraPosition)), s = own.y * 6.2832;
    float p = fract(own.x + dot(c, vec3(.61, .37, .83)) + time / (1.7 + .8 * own.y));       // how much of its way up it has done, in 1.7 to 2.5 s; no two places alike
    vec3 way = vec3(cos(s) * own.z + .018 * p * sin(time * .9 + s * 3.), own.w * p, sin(s) * own.z + .018 * p * cos(time * .7 + s * 5.));
    vec4 v = viewMatrix * vec4(c + way, 1.); gl_Position = here > 0. ? projectionMatrix * v : vec4(2., 2., 2., 1.);
    gl_PointSize = max(tall / 90., wide * projectionMatrix[1][1] * tall * .5 / max(.05, -v.z));       // far off never smaller than eight points of a picture of 720 lines
    a = here * smoothstep(0., .18, p) * (1. - smoothstep(.45, 1., p)) * smoothstep(.15, .45, -v.z) * (.55 + .45 * fract(own.y * 7.));
  }`;
const moteFragment = 'uniform vec3 gold; varying float a; void main() { float r = 2. * length(gl_PointCoord - .5); gl_FragColor = vec4(gold * a * (exp(-r * r * 16.) + .30 * exp(-r * r * 4.)) * smoothstep(1., .6, r), 1.); }';

// places: [x, y, z] of three.js, each with so many motes, which begin within spread metres of it, climb up[0] to up[1] metres and have a glow wide[0] to wide[1] metres across
export function motesOver(places, { many, spread, up, wide }) {
  const rnd = lots(), at = [], own = [], size = [], g = new THREE.BufferGeometry(), between = ([a, b]) => a + (b - a) * rnd();
  for (const p of places) for (let i = 0; i < many; i++) { at.push(...p); own.push((i + .6 * rnd()) / many, rnd(), between(spread), between(up)); size.push(between(wide)); }
  for (const [name, list, n] of [['position', at, 3], ['own', own, 4], ['wide', size, 1]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), n));
  g.computeBoundingBox(); g.boundingBox.expandByScalar(up[1] + spread[1]); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return g;       // to either side, for a medallion lies turned and its motes rise all the same
}
// dress: what every material of the house goes through (graded in app.js)
export function risers(geometry, dress) {
  light ??= dress(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: STIR, vertexShader: moteVertex, fragmentShader: moteFragment }));
  const m = new THREE.Points(geometry, light); m.name = 'motes'; m.renderOrder = 901; m.visible = false; return m;
}
// before a picture in which some can be seen, and only then. calm: they hang still
export function stir(now, tall, reach, calm) { STIR.tall.value = tall; STIR.reach.value = reach; if (!calm) STIR.time.value = now / 1000; }

// ---------------------------------------------------------------- the rings of the yard's cards

export const RING = { across: .5, sheet: 1.3, lift: .03, motes: { many: 12, spread: [.08, .25], up: [.35, .75], wide: [.09, .16] }, reach: 15 };       // metres: the ring; the sheet it is drawn on, with its glow; over the ground; and how near one must be to see motes over it
const ringVertex = `varying vec2 p; varying float far;
  void main() {
    p = position.xz; vec4 w = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); far = length(w.xyz); gl_Position = projectionMatrix * w;
    vec4 q = projectionMatrix * vec4(w.xyz * (1. - max(.22, min(.32, .9 / far))), 1.); gl_Position.z = q.z / q.w * gl_Position.w;       // measured as if it lay nearer the eye, like the photographs' rings: by .9 m close to, and from 4 m on by .22 of the way, for from 15 m a tuft of grass covers the ground for 3 m behind it. A wall still hides it
  }`;
// far off, where the ring is but a stroke a point or two high, the stroke is drawn so much broader that it stays whole
const ringFragment = `varying vec2 p; varying float far; uniform float breath;
  void main() {
    float r = length(p), R = ${(RING.across / 2).toFixed(3)}, e = fwidth(r), k = (r - R) / .045, line = 1. - smoothstep(.007 + .25 * e, .012 + 1.1 * e, abs(r - R));
    float glow = .46 * exp(-k * k) + .26 * (1. - smoothstep(R * .6, R, r)) + .18 * exp(-pow(max(0., r - R) / .12, 2.));
    gl_FragColor = vec4(mix(vec3(1., .90, .66), vec3(1., .97, .88), line), min(1., line + glow * breath) * smoothstep(${(RING.sheet / 2).toFixed(2)}, .4, r));
  }`;
// places: x, y, z in house metres, z the ground there, and up, which way the ground faces, in three.js; breath: the uniform the photographs' rings breathe by
export function makeMarks(places, dress, breath) {
  const all = new THREE.Group(), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), rings = new THREE.InstancedMesh(new THREE.PlaneGeometry(RING.sheet, RING.sheet).rotateX(-Math.PI / 2), dress(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { breath }, vertexShader: ringVertex, fragmentShader: ringFragment })), places.length);
  places.forEach((p, i) => { o.position.set(p.x, p.z + RING.lift, -p.y); o.quaternion.setFromUnitVectors(up, p.up); o.updateMatrix(); rings.setMatrixAt(i, o.matrix); }); rings.renderOrder = 10; rings.name = 'rings';
  const motes = risers(motesOver(places.map(p => [p.x, p.z + RING.lift, -p.y]), RING.motes), dress); all.add(rings, motes); all.name = 'outside/card_marks'; all.visible = false; return Object.assign(all, { rings, motes, places });
}
