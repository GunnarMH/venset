// The haunted night (HUNT.md; the rules agreed are in HAUNTINGS.md): the museum's own house after dark, now and then something in it, and three medallions to find.
// app.js fetches this module as somebody comes up to the back door by the utility room, and calls begin() on Shift+H or the round button there. From then on it has what the museum keeps
// empty by day (guest, near the end of app.js): a step before each picture, a way of drawing it, the menu's rows, a touch. The end - Shift+H anywhere, the menu's own row, the third
// medallion - gives all of it back, and nothing of this file is left in the house.
// In this file: the rules (HUNT) and the places where a medallion may lie (POOL) - the study's figure and smear - how they are laid into the house, for one eye or two - the acting -
// where one may stand - the dice and the clock - the medallions, and the sight of one taken - the sounds: of the apparitions, and the quiet ones with their own dice - the attack and the
// return - the card, the menu, the beginning and the end - the hooks for the tests.
// The house's metres are x east, y north, z up, as everywhere in the viewer; three.js has (x, z, -y). Names ending in 3 are in the latter.
import * as THREE from './vendor/three.module.js';
import { T, onSpeak } from './words.js';
import { GOLD, STIR, motesOver, risers, stir } from './marks.js';

// ---------------------------------------------------------------- the rules: HAUNTINGS.md sections 1 to 3, all in one table

const HUNT = {
  // One chance in so many: on entering a major room, and for every half minute in the house. As the night begins it is one in from, and for every so many seconds of the night one less, until it is one in to, at fifteen minutes, where it
  // stays (owner, 2026-12-29: "to increase urgency"). In the yard, on entering a zone of it and for every half minute out there, always yard times as many. Picking up the first and the second medallion is one in medallion from first to last.
  // HUNT.odds, under the table, is what these come to at this moment
  rise: { from: 35, to: 5, every: 30, yard: 4, medallion: 2 },
  every: 30,                                                // seconds of lingering, walking or still
  rest: { manifestation: 120, scare: 20 },                  // seconds without a roll, a pickup's too: after any manifestation, and after a scare (the attack, the watcher's passing through, the frightened one's start)
  smear: .75,                                               // the share of smears; the rest are persons, and of the persons
  // so they fall while the odds are one in at or worse: the first line until the second is reached, there at once the second, and from there evenly, step by step, to the third. HUNT.persons is what holds at this moment
  mix: [{ at: 35, frightened: .80, watcher: .10, dark: .10 }, { at: 20, frightened: .50, watcher: .30, dark: .20 }, { at: 5, frightened: .34, watcher: .33, dark: .33 }],
  // Where it may stand, tried from the top: from .. to metres from the visitor, clear metres off walls and furniture. The visitor's own room has no say (owner, 2026-12-29):
  // the spot is the first that answers to the line - 2.5 to 5 m off in the house, 4 to 8 m in the open, clear of walls, before the eyes and in their clear sight. All on the floor.
  places: {
    house: [
      { from: 2.5, to: 5, clear: .6 },
      { from: 2.5, to: 5, clear: .45 },
      { from: 2.5, to: 5, clear: .35 },       // the hem is about .31 m from the middle: it still touches nothing
      { from: 1.6, to: 2.5, clear: .45, only: ['smear'] },       // no person: so near, the frightened one would go before it had come, and the other two would take it for an advance
    ],
    outside: [{ from: 4, to: 8, clear: .6 }, { from: 2.5, to: 8, clear: .6 }],       // the second is for the veranda, which is 3.6 m deep
  },
  // nothing is there, and nothing acts, unseen (owner, 2026-12-29). It comes only where the visitor is looking, this many degrees to either side, with a clear line to the eyes; a throw that was won waits until there is such a place,
  // in this room or the next. And no nearness counts through a wall: at least this share of it must be in sight before it flares, comes or closes
  ahead: 40, sight: .4,
  never: ['utility', 'bathroom'],                           // nothing ever stands in these
  frightened: { flares: 9.6, near: 2 },                     // it gathers (the study's 2.2 s) and stays faintly until here, then flares and is gone 1.2 s later, at 10.8 s; at once if one comes nearer than this
  watcher: { there: 2.4, closing: 1, within: 2, near: 2, stays: 30 },       // it can be advanced on once it has gathered: 1 m nearer within 2 s, or nearer than 2 m; then it comes, passes through, and dissolves. Otherwise it is gone at 30 s
  dark: { there: 2.9, pace: .25, near: 3, soonest: 4.7, stays: 30 },       // from 2.9 s it comes nearer, m/s; within 3 m it closes, though not before the study's 4.7 s; if it never gets there it is gone at 30 s
  attack: { black: 10.5, back: 2 },                         // seconds the black holds - as long as haunt_melody.mp3, which plays in it (TUNE in sounds/make_ghosts.py) - and that the view takes to come back
  hill: { x: 8.3, y: 43.2, z: -7.154, to: [0, -1, 2.6] },    // the road shoulder at the foot of the drive (x and y the brief's, the ground read off the walking map), and what one looks up at: the house
  // three lie in the house and the yard, no two in one room or zone nor within so many metres of each other. One is taken by looking at it for so many seconds on end from so near it (owner, 2026-12-29: walking past took it, and that was
  // too easy), its middle within so many degrees of the middle of the picture; or by a click or the trigger within reach, at once
  medallions: {
    many: 3, apart: 2, take: .9, look: 2, cone: { page: 12, headset: 20 }, reach: 1.5,
    glint: { full: 1.6, gone: 5 },                          // metres from the eyes within which it has all its strength, and at which there is none
    motes: { house: 2, outside: 5 },                        // metres from the eyes within which a few glowing motes rise from it
  },
  // one that was taken is held up before the eyes: metres ahead, times life size, seconds in all, and of these to come and to go. Nothing that was won appears before it is over, and the third ends the night then
  shown: { ahead: .5, size: 2, seconds: 1.8, rise: .25, gone: .45 },
  // What an apparition is heard to do. gain: every file has its peak at -3 dBFS; it holds within ref metres and falls with the distance beyond; up: metres over its feet. The melody has no place, it is in the black
  sounds: {
    gasp: { file: 'haunt_gasp', gain: .08, ref: 2.5, up: 1.5 },       // the white one, as its flare begins
    hiss: { file: 'haunt_hiss', gain: .08, ref: 2.5, up: 1.5 },       // the grey one, as it begins to come: strongest where the lean becomes the rush
    moan: { file: 'haunt_moan', gain: .07, ref: 2.5, up: 1.5 },       // the black one, as it begins to close; the last of it lies in the black
    melody: { file: 'haunt_melody', gain: .06 },
  },
  // The quiet sounds, heard and not found. Thrown for every half minute of the night, one at a time, and never in the first ten seconds of it
  events: {
    every: 30, first: 10, odds: { house: 1 / 4, outside: 1 / 4 },
    from: 3, to: 8, roll: .5,                               // metres from the visitor; and how the loudness falls beyond the first of them: 5 dB less at 8 m
    wall: { gain: .7, cut: 1500 },                          // in another room or behind something: so much of it, and nothing above so many Hz
    // two that are seen, not heard (owner, 2026-12-29): the screen dims to so much of itself (by), or is drawn that share of the way to grey (pull), for so many seconds, easing in and out
    visual: { dim: { by: .82, seconds: 3 }, grey: { pull: .45, seconds: 3 } },
    // house, outside: the weight there, 0 never; gain as above, up to 3 m; up: metres over the floor. The steps go on the floor above, where there is one; the radio plays where it stands, for so many seconds, within so many metres of it
    list: {
      whisper: { files: ['haunt_whisper'], house: 1, outside: 1, gain: .026, up: 1.5 },
      laugh: { files: ['haunt_laugh'], house: 1, outside: 1, gain: .039, up: 1.4 },
      cry: { files: ['haunt_cry'], house: 1, outside: 1, gain: .052, up: 1.2 },
      sigh: { files: ['haunt_sigh'], house: 1, outside: 1, gain: .032, up: 1.4 },
      knock: { files: ['haunt_knock'], house: 1, outside: 1, gain: .034, up: 1.1 },
      chair: { files: ['haunt_chair'], house: 1, outside: 0, gain: .050, up: .45 },
      door: { files: ['haunt_door'], house: 1, outside: 1, gain: .039, up: 1 },
      steps: { files: ['steps_above_01', 'steps_above_02', 'steps_above_03'], house: 2, outside: 0, gain: .038, above: true },
      radio: { house: 1, outside: 0, seconds: [5, 9], within: 9 },
      owl: { files: ['haunt_owl'], house: 0, outside: 1, gain: .015, up: 3.4 },
      far_cry: { files: ['haunt_far_cry'], house: 0, outside: 1, gain: .017, up: 2.6 },
      dim: { house: 1, outside: 1, visual: 'dim' },
      grey: { house: 1, outside: 1, visual: 'grey' },
    },
  },
  radio: { loud: .1, swell: 1.5 },                          // the set in the living room, playing by itself: of its full loudness, and the seconds it takes to come and to go
  major: ['living', 'kitchen', 'entry', 'hall', 'landing', 'storage', 'rose', 'red'],
  // read off the walking map: x0, x1, y0, y1. The strips between them are doorways and borders: there one is still where one was
  rooms: {
    ground: { living: [[-8.3, -1.3, -4.45, -.2], [-1.1, 1.2, -4.1, -2.2]], entry: [[-1.9, -.95, .05, 1.85], [-.75, .6, .15, 1.85]], hall: [[-1.05, 1.15, -1.4, -.2]], kitchen: [[1.5, 4.5, -3.4, .05]], utility: [[.35, 3.25, -6, -3.75]], bathroom: [[3.5, 4.75, -6, -4.15]] },
    first: { storage: [[-4.65, -1.3, -4.1, -.25]], landing: [[-1.05, 1.15, -4.1, -2.75]], rose: [[-.2, 1.25, -2.5, -.1]], red: [[1.5, 4.5, -3.65, -.1]] },
  },
  yard: { road: [[-44, 28, 30.5, 46]], drive: [[-44, 28, 9.5, 29.5]], yard: [[-44, 28, .45, 8.5], [-44, -9.4, -7, .45]], back: [[-44, 28, -29, -8], [5.8, 28, -8, -.5], [-9, 5.8, -8, -4.4]] },       // and the veranda, which is a floor of its own
};

// What the table comes to at a second of the night, by the clock the quiet sounds go by too
const late = (seconds = night.quiet) => Math.max(HUNT.rise.to, HUNT.rise.from - Math.floor(seconds / HUNT.rise.every + 1e-9));       // one in so many
const oddsAt = seconds => { const { yard, medallion } = HUNT.rise, n = late(seconds); return { 'enter-room': 1 / n, linger: 1 / n, yard: 1 / (yard * n), 'linger-yard': 1 / (yard * n), medallion: 1 / medallion }; };
const personsAt = seconds => { const n = late(seconds), [early, turn, last] = HUNT.mix, k = (turn.at - n) / (turn.at - last.at); return Object.fromEntries(['frightened', 'watcher', 'dark'].map(who => [who, n > turn.at ? early[who] : turn[who] + (last[who] - turn[who]) * k])); };
// always the truth of the moment, to be read like any other part of the table; what is written into them stays as it was written, for the tests and for trying things out
const living = (names, at) => Object.defineProperties({}, Object.fromEntries(names.map(n => [n, { enumerable: true, configurable: true, get: () => at()[n], set(value) { Object.defineProperty(this, n, { value, writable: true, enumerable: true, configurable: true }); } }])));
HUNT.odds = living(['enter-room', 'linger', 'yard', 'linger-yard', 'medallion'], oddsAt); HUNT.persons = living(['frightened', 'watcher', 'dark'], personsAt);

// Where a medallion may lie: 24 places in the house, 14 about the yard. at: its middle, metres; from: a floor under the feet from which it is in plain sight and in reach; turn: degrees, which
// way its ribbon points as it lies; hangs: it hangs by the ribbon instead, and its face looks that way. Surveyed on the meshes and the walking map; test/hunt.mjs proves every one (HUNT.md section 4)
const POOL = [
  ['the coffee table', 'living', [-6.14, -2.52, .638], [-5.89, -2.51, .14], 60], ['the sill behind the television', 'living', [-3.11, -.20, .649], [-3.16, -.96, -.06], 0], ['the pine bench by the stove', 'living', [-1.31, -3.73, .570], [-1.30, -3.47, -.06], 180],
  ['the east window sill', 'kitchen', [4.52, -2.00, .668], [4.19, -2.09, .01], 75], ['the stool', 'kitchen', [2.16, -2.24, .529], [2.42, -2.18, .01], 120], ['the table', 'kitchen', [3.36, -.66, .735], [3.47, -1.13, .01], 0],
  ['the painted chest', 'entry', [.76, 1.60, .621], [.26, 1.48, .01], 30], ['the window sill', 'entry', [.14, 1.86, .806], [.08, 1.56, .01], 0],
  ['the telephone shelf', 'hall', [.56, -.29, 1.291], [.11, -.29, .01], 0], ['the corner of the rug', 'hall', [-.95, -1.30, .009], [-.94, -1.17, .01], 0],
  ['the dresser', 'landing', [.41, -3.77, 2.923], [.54, -3.50, 2.27], 0], ['the floor by the dresser', 'landing', [.75, -4.00, 2.271], [.75, -3.92, 2.27], 0],
  ['a tread', 'stairs', [1.02, -2.02, .624], [1.01, -2.00, .62], 0],
  ['the sewing box', 'storage', [-2.26, -3.37, 2.644], [-2.25, -3.12, 2.25], 0], ['the low chest', 'storage', [-4.20, -.84, 2.618], [-3.93, -.86, 2.25], 45], ['the window sill', 'storage', [-2.84, -.26, 2.949], [-3.39, -.50, 2.25], 0],
  ['the chest of drawers', 'rose', [.03, -.43, 2.771], [.12, -.71, 2.25], 0], ['the window sill', 'rose', [-.27, -.09, 2.938], [.05, -.74, 2.25], 0], ['the ledge', 'rose', [.53, -1.99, 3.042], [.29, -1.88, 2.25], 60],
  ['the stool', 'red', [4.08, -2.99, 2.670], [3.80, -2.94, 2.19], 0], ['the chest', 'red', [4.18, -.90, 2.787], [3.89, -.83, 2.21], 0], ['the shelf', 'red', [2.11, -2.55, 3.065], [2.09, -2.85, 2.19], 0],
  ['the table', 'utility', [2.32, -5.98, .914], [2.15, -5.60, .06], 0], ['the rim of the bath', 'bathroom', [4.09, -5.87, .625], [3.80, -5.63, .09], 75],
  ['the front steps', 'yard', [-3.23, 1.10, -.202], [-3.25, 1.15, -.20], 0], ['the storehouse doorway', 'yard', [-15.60, -2.87, -.459], [-15.65, -2.85, -.69], 0], ['the storehouse bench', 'yard', [-13.07, -2.05, -.257], [-13.05, -1.65, -.74], 0],
  ['the storehouse window', 'yard', [-14.40, -2.50, .261], [-14.45, -2.25, -.70], 0], ['a rail of the barn', 'yard', [-21.62, .25, .762], [-21.25, .55, -.78], 75], ['the barn\'s upper doorway', 'yard', [-22.99, -2.96, -.527], [-22.95, -3.65, -.49], 0],
  ['the north corner', 'veranda', [-8.16, .28, 2.559], [-8.15, .25, 2.56], 0], ['the south corner', 'veranda', [-8.20, -4.18, 2.559], [-8.15, -4.15, 2.56], 0],
  ['the lid of the bin', 'back', [-7.50, -4.90, .216], [-7.95, -4.85, -.43], 0], ['the foot of the birch', 'back', [24.02, -3.66, -.838], [23.70, -3.55, -.83], 180],
  ['the lower stone', 'drive', [10.56, 22.10, -5.258], [10.55, 22.15, -5.41], 120], ['the upper stone', 'drive', [1.72, 18.28, -4.317], [1.75, 18.25, -4.46], 90],
  ['the power pole', 'road', [17.907, 33.546, -5.73], [17.65, 33.55, -7.085], 140, true], ['the guard rail', 'road', [13.85, 43.798, -6.49], [13.85, 43.55, -7.159], -90, true],
].map(([name, room, at, from, turn, hangs = false]) => ({ name, room, area: room in HUNT.yard || room === 'veranda' ? 'outside' : 'house', at, from, turn, hangs }));

const V = window.venset, { me, renderer, scene, camera, rig = camera.parent, areas, files, mood, guest } = V;

// ---------------------------------------------------------------- small helpers
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const sway = (t, s) => Math.sin(t * 1.31 + s * 7.7) * .5 + Math.sin(t * 2.17 + s * 3.1) * .3 + Math.sin(t * 3.73 + s * 11.3) * .2;
const turned = a => Math.atan2(Math.sin(a), Math.cos(a));
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };       // mulberry32
// four streams, so that neither looking for a place nor laying out the medallions nor the quiet sounds ever change the next roll; told, foretold: values the tests want to see first, of the dice and of the quiet sounds' dice
const rnd = { seed: 0, die: null, place: null, lay: null, hear: null, told: [], foretold: [] };
function reseed(seed = crypto.getRandomValues(new Int32Array(1))[0]) { Object.assign(rnd, { seed, die: dice(seed), place: dice(seed ^ 0x9E3779B9), lay: dice(seed ^ 0x51ED270B), hear: dice(seed ^ 0x2545F491), told: [], foretold: [] }); }
const die = () => rnd.told.length ? rnd.told.shift() : rnd.die(), hear = () => rnd.foretold.length ? rnd.foretold.shift() : rnd.hear();
const headUp = () => renderer.xr.isPresenting ? rig.position.y + camera.position.y : me.foot + me.eye;       // how high the eyes are, in the house

// ---------------------------------------------------------------- the study's figure and smear, word for word from hauntings/ghost.js
// A copy, for the study is a page of its own outside the ship folder. test/hunt.mjs compares the two texts: what is redrawn there must be brought here, and the other way about.
const N = {
  eye: 1.6, far: 3.5, near: 1.5, sheet: 2.75, fov: 50,       // metres, metres, metres, metres (the comparison's camera), degrees
  reach: 1.6,                                               // metres at which the lamp about the visitor has lost half, as in the viewer
  grain: .024,                                              // of full scale on the screen, one standard deviation
  smear: { small: .5, large: 1.2, seconds: 3.2, light: .40 },
  exposures: 16, shutter: .22,                              // pictures laid together; the seconds they span
};
// The three treatments. rest/peak: strength at rest and at its clearest (light added on a scale where 1 is white paper; share of the room covered; share of the
// room's light taken). fine, wide: the two blurs, one standard deviation in metres at the figure. bloom: how much of the wide blur is laid on top.
// face: how much of the face the light finds. grain: how coarse its own light is. glow, gloom: what it gives the floor and wall about it, or takes.
const TREAT = {
  frightened: { way: 'add', tint: [1.00, .78, .50], hot: [1.00, .90, .69], rest: .026, peak: .78, fine: .0068, wide: .066, bloom: .70, face: .62, grain: .085, glow: .80, gloom: 0, rim: 0 },
  watcher: { way: 'cover', tint: [.66, .86, .73], hot: [.66, .86, .73], rest: .54, peak: .85, fine: .0042, wide: .030, bloom: .10, face: .55, grain: .06, glow: 0, gloom: 0, rim: 0 },
  dark: { way: 'take', tint: [.34, .56, .86], hot: [.34, .56, .86], rest: 1, peak: 1, fine: .0100, wide: .115, bloom: 0, face: .0, grain: .05, glow: 0, gloom: 1, rim: .062 },
};
const MAX = 16;
const NOISE = `
  float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float vnoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { return vnoise(p) * .55 + vnoise(p * 2.03 + 7.) * .29 + vnoise(p * 4.1 + 19.) * .16; }`;
// Metres; the feet at the origin; it faces +z. Parts: 0 the long veil, open before the face; 1 the gown; 2 the face; 3 the two forearms and the folded hands.
// at: x y z weight · turn: yaw of the body, yaw of the hem (cloth comes after), pitch of the whole about the feet, the cloth's clock. There is nothing else to set.
const FIG = { at: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, turn: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, eye: { value: new THREE.Vector3() }, whole: { value: 1 }, clock: { value: 0 } };
const figureVertex = `
  uniform vec4 at[${MAX}], turn[${MAX}]; varying vec3 p, n, l; varying vec2 q; varying float w;
  const float CROWN = 1.665, BOW = .30, TILT = .11, STOOP = .055;        // the pose: head bowed, a little aside, the back a little bent
  float folds(float a, float t, float s) { a += .35 * sin(2. * a + s) + .16 * sin(3. * a + 1.7 * s + t * .21);
    return .52 * sin(9. * a + s + .5 * sin(t * .37)) + .30 * sin(14. * a + 2.1 * s - .4 * sin(t * .53 + 1.)) + .34 * sin(5. * a - s) + .10 * sin(27. * a + 3. * s); }
  vec3 spin(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x); }
  vec3 tip(vec3 v, vec2 o, float a) { float c = cos(a), s = sin(a); vec2 d = v.yz - o; return vec3(v.x, o.x + c * d.x - s * d.y, o.y + s * d.x + c * d.y); }
  vec3 cant(vec3 v, float o, float a) { float c = cos(a), s = sin(a), y = v.y - o; return vec3(c * v.x + s * y, o + c * y - s * v.x, v.z); }
  float blob(vec2 d, vec2 r) { d /= r; return exp(-dot(d, d)); }
  vec3 shape(vec2 u, float t) {
  #if PART == 0
    float h = CROWN * pow(u.y, 1.2), y = CROWN - h, dome = sqrt(1. - exp(-h / .036));
    float open = mix(.10, .82, smoothstep(.030, .085, h)); open = mix(open, .43, smoothstep(.20, .42, h)); open = mix(open, .30, smoothstep(.9, 1.6, h)); open += .05 * sin(h * 4.1 + 1.) * smoothstep(.3, .6, h) * (u.x < .5 ? 1. : -.6);
    float a = mix(open, 6.2831853 - open, u.x);
    float rx = .100 * dome + .018 * smoothstep(.15, .27, h) + .098 * smoothstep(.20, .43, h) + .022 * smoothstep(.42, .68, h) - .010 * smoothstep(.72, 1.0, h) + .085 * smoothstep(.95, 1.66, h);
    float rz = .122 * dome + .030 * smoothstep(.22, .45, h) + .045 * smoothstep(.45, 1., h) + .070 * smoothstep(1., 1.66, h);
    float f = 1. + mix(.022 * smoothstep(.02, .10, h), .15, smoothstep(.22, 1.0, h)) * folds(a, t, 6.4) + .014 * sin(h * 9. + a * 3. + t * .8) * smoothstep(.3, 1., h);
    vec3 v = vec3(rx * f * sin(a), y, rz * f * cos(a) + .020 * smoothstep(.2, .02, h) * max(cos(a), 0.));
    v.xz += vec2(-.17, -.34) * pow(smoothstep(1.02, 1.665, h), 1.7) * (.40 + .60 * cos(a + 2.2)); v.x += .012 * sin(t * .9 + y * 2.3) * h; return v;
  #elif PART == 1
    float a = (u.x - .5) * 6.2831853, y = 1.40 * (1. - u.y);
    float r = mix(.045, .160, smoothstep(1.40, 1.29, y)); r -= .046 * smoothstep(1.27, 1.04, y); r += .060 * smoothstep(1.02, .80, y) + .100 * smoothstep(.85, 0., y);
    r *= 1. + mix(.03, .20, smoothstep(1.1, .35, y)) * folds(a + .7, t * .6, 3.7);
    vec3 v = vec3(r * sin(a), y, r * mix(.62, .85, smoothstep(1.2, .3, y)) * cos(a)); v.xz += vec2(-.09, -.12) * pow(smoothstep(.55, 0., y), 1.6) * (.5 + .5 * cos(a + 2.2)); return v;
  #elif PART == 2
    float a = (u.x - .5) * 2.7, b = (u.y - .5) * -2.8; vec3 d = vec3(sin(a) * cos(b), sin(b), cos(a) * cos(b)); d.x *= mix(1., .74, smoothstep(-.1, -.95, d.y)); vec3 v = d * vec3(.071, .110, .088); vec2 f = v.xy, m = vec2(abs(f.x), f.y);
    float z = -.017 * blob(m - vec2(.031, .016), vec2(.017, .012)) + .005 * blob(m - vec2(.030, .036), vec2(.022, .008)) + .006 * blob(m - vec2(.043, -.012), vec2(.016, .014));
    z += mix(.005, .021, smoothstep(.022, -.022, f.y)) * blob(vec2(f.x, max(0., abs(f.y) - .024)), vec2(.0095, .008)); z += .005 * blob(f - vec2(0., -.047), vec2(.020, .010)) + .007 * blob(f - vec2(0., -.088), vec2(.018, .014));
    z -= .004 * blob(f - vec2(0., -.053), vec2(.013, .003)); v.z += z; return v + vec3(0., 1.505, .010);
  #else
    // from the elbow under the veil to the hands, one laid over the other before the waist
    float a = u.x * 6.2831853, k = u.y; vec3 E = vec3(SIDE * .178, 1.085, -.005), H = vec3(SIDE * -.022, .935 + SIDE * .010, .165), D = normalize(H - E), A = normalize(cross(D, vec3(0., 1., 0.))), B = cross(A, D);
    float hand = smoothstep(.70, .76, k), r = mix(mix(.050, .043, k / .72) + .010 * smoothstep(.55, .71, k), .031, hand) * sqrt(max(0., 1. - pow(max(0., k - .80) / .20, 2.))) * (1. + .07 * (1. - hand) * folds(a, t * .5, SIDE + 2.));
    vec3 v = mix(E, H, k) + vec3(0., -.030 * sin(k * 3.1416), 0.); return v + (A * cos(a) * mix(1., .72, hand) + B * sin(a) * mix(1.15, 1., hand)) * r;
  #endif
  }
  vec3 posed(vec2 u, vec4 A, vec4 T) {
    vec3 v = shape(u, T.w); float y = v.y, top = smoothstep(1.25, 1.46, y);
    v = mix(v, cant(tip(v, vec2(1.40, -.02), BOW), 1.40, TILT), top); v = mix(v, tip(v, vec2(.85, 0.), STOOP), smoothstep(.55, 1.15, y));
    v = tip(v, vec2(0.), T.z * smoothstep(-.2, .9, y)); return spin(v, mix(T.y, T.x, smoothstep(.05, 1.15, y))) + A.xyz;
  }
  void main() {
    q = uv; vec4 A = at[gl_InstanceID], T = turn[gl_InstanceID]; w = A.w; l = shape(uv, T.w);
    vec2 d = vec2(.0016); float su = uv.x > .99 ? -1. : 1., sv = uv.y > .99 ? -1. : 1.; p = posed(uv, A, T);
    n = su * sv * cross(posed(uv + vec2(0., d.y * sv), A, T) - p, posed(uv + vec2(d.x * su, 0.), A, T) - p); n = n / max(length(n), 1e-9);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
// out: r light through the cloth, g how much is covered, b the face and hands alone, a the cover again, but only of the upper body
const figureFragment = `
  varying vec3 p, n, l; varying vec2 q; varying float w; uniform vec3 eye; uniform float whole, clock;
  ${NOISE}
  float blob(vec2 d, vec2 r) { d /= r; return exp(-dot(d, d)); }
  void main() {
    vec3 N = normalize(n), V = normalize(eye - p); float f = dot(N, V), thin = 1. / max(abs(f), .075); vec3 F = f < 0. ? -N : N;
    float s = dot(F, normalize(vec3(.80, .38, .42))) * .5 + .5, light = 0., cover = 0., skin = 0., y = l.y;
  #if PART == 0
    float rim = min(q.x, 1. - q.x); light = .070 * thin * (.22 + 1.15 * s * s) * (1. + 3.4 * exp(-rim / .006)); light *= mix(.45, 1., smoothstep(.02, .50, y)) * mix(.80, 1., smoothstep(1.2, 1.5, y)) * smoothstep(-.01, .16, y); cover = smoothstep(-.01, .16, y);
  #elif PART == 1
    float front = smoothstep(0., .25, f); light = .42 * front * (.10 + 1.15 * s * s * s) * mix(.22, 1., smoothstep(1.20, .50, y)) * smoothstep(-.02, .30, y); cover = smoothstep(-.01, .16, y);
  #elif PART == 2
    vec2 m = l.xy - vec2(0., 1.505), e = vec2(abs(m.x), m.y); float front = smoothstep(.10, .55, f), key = max(dot(F, normalize(vec3(-.38, .62, .70))), 0.);
    skin = front * (.14 + .95 * pow(key, 1.3)); skin *= 1. - .95 * blob(e - vec2(.030, .012), vec2(.0205, .0140)); skin *= 1. - .70 * blob(m - vec2(0., -.0540), vec2(.019, .0065)); skin *= 1. - .30 * blob(e - vec2(.008, -.030), vec2(.005, .004));
    skin *= smoothstep(.105, .050, m.y) * smoothstep(-.118, -.080, m.y); cover = front;
  #else
    float hand = smoothstep(.70, .76, q.y), front = smoothstep(0., .3, f); light = (1. - hand) * smoothstep(.0, .35, q.y) * (.075 * front * (.15 + 1.1 * s * s) + .016 * thin); skin = hand * front * (.08 + .34 * s * s); cover = front;
  #endif
    // it gathers out of patches and goes the same way
    float patches = smoothstep(1. - whole * 1.35, 1.35 - whole * 1.35, fbm(vec3(l.xy * 3.4, l.z * 2. + clock * .35) + 1.3));
    gl_FragColor = vec4(min(light, 2.6), cover, skin, cover * smoothstep(.35, 1.35, y)) * w * patches;
  }`;
const SMEAR = { eye: FIG.eye, centre: { value: new THREE.Vector3() }, size: { value: 1 }, age: { value: 0 }, seed: { value: 1 }, light: { value: 1 } };
const SEEDS = [6.48, 16.04, 1.7, 11.26, 4.09];              // the clouds that tear well; one after another
// torn wisps in a small cloud of air, marched through; no figure in it
const smearVertex = 'uniform vec3 centre; uniform float size; varying vec3 p; void main() { vec4 c = viewMatrix * vec4(centre, 1.); c.xy += position.xy * size * 1.05; p = (inverse(viewMatrix) * c).xyz; gl_Position = projectionMatrix * c; }';
const smearFragment = `uniform vec3 eye, centre; uniform float size, age, seed, light; varying vec3 p; ${NOISE}
      // a = the place within the cloud, about -1 to 1. Threads are where a slow noise crosses its middle; the air turns them over as it ages.
      float dense(vec3 a) {
        vec3 o = a * vec3(1.35, 1.0, .5) + seed * 7.1, k = vec3(vnoise(o + vec3(0., -age * .35, 0.)), vnoise(o + vec3(17.3, age * .22, 4.)), vnoise(o + vec3(41., 3., -age * .3))) - .5;
        vec3 b = a + k * (1.05 + .34 * age); vec3 k2 = vec3(vnoise(b * 2.7 + seed + age * .2), vnoise(b * 2.7 + 9. - age * .2), 0.) - .5; b += k2 * .42;
        float lean = b.x + .42 * b.y, body = exp(-(lean * lean * 5.0 + b.y * b.y * 1.7 + b.z * b.z * 26.));
        float n = fbm(vec3(lean * 3.4, b.y * 1.0, b.z * .5) + seed * 3.3), n2 = vnoise(vec3(lean * 8.5 + 3., b.y * 1.7, b.z * .6) + seed), thread = pow(1. - abs(2. * n - 1.), 16.) + .35 * pow(1. - abs(2. * n2 - 1.), 12.) * smoothstep(.3, .6, n), haze = smoothstep(.35, .75, n);
        return body * (thread * 1.9 + haze * .22) * smoothstep(1.05, .62, length(a)); }
      void main() {
        vec3 d = normalize(p - eye), c = eye - centre; float b = dot(c, d), q = b * b - dot(c, c) + size * size; if (q <= 0.) discard; q = sqrt(q);
        const int S = 40; float t0 = -b - q, h = 2. * q / float(S), sum = 0., j = hash(vec3(gl_FragCoord.xy, 3.));
        for (int i = 0; i < S; i++) sum += dense((c + d * (t0 + h * (float(i) + j))) / size); gl_FragColor = vec4(sum * h / size * light, 0., 0., 1.); }`;
const full = 'varying vec2 uv_; void main() { uv_ = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const blurMaterial = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, step_: { value: new THREE.Vector2() }, sigma: { value: 1 } }, vertexShader: full,
  fragmentShader: `varying vec2 uv_; uniform sampler2D map; uniform vec2 step_; uniform float sigma;
    void main() { vec4 c = texture2D(map, uv_); float t = 1., g = max(sigma, .01), m = max(1., g * 2.6 / 26.); for (int i = 1; i <= 26; i++) { float x = float(i) * m; float k = exp(-.5 * x * x / (g * g)); if (k < .002) break; c += k * (texture2D(map, uv_ + step_ * x) + texture2D(map, uv_ - step_ * x)); t += 2. * k; } gl_FragColor = c / t; }` });


// ---------------------------------------------------------------- into the house
// What the study's dark stage did not have: things that stand before the figure, and a room with a light of its own. The picture of the house is taken as always, but into
// a texture, with its depth; the figure is laid down behind whatever is nearer, blurred, and developed over the house by the study's three ways, in linear light.

// How the study's strengths are fitted to this house at night. The study's wall stood at 24 of 255; the rooms here lie between about 25 and 70, and the brightest thing in them sets the ceiling.
const HOUSE = {
  most: .27,                                                // linear: added light gives in towards this and never passes it, so that nothing outshines the house's own night, whose brightest patches lie at .29 to .33 (146 to 155 of 255 on the screen)
  frightened: { rest: 1.6, peak: .34 },                     // times TREAT's: more at rest, to be seen at all on a paler wall; a third at its clearest, for these rooms are small and one stands near
  smear: { light: 1 },                                      // the study's own
  watcher: { own: 5.8, least: .010, most: .085 },           // it has only the room's light: so many times what the wall behind it gives, linear, within bounds
  headset: .6,                                              // the flare in a headset, times the page's: there it fills the sight, and nothing beside it is bright [I: tried in no headset]
  glow: 2.4, sink: .55,                                     // what the frightened one's light does to floor and wall; how much of the dark one's sinking lamp reaches what is near, besides the lamp itself
  thin: [.45, 1.1],                                         // metres: light thins as one walks into it, and is not there at all at the first
};
const PASS = { rise: .30, veil: .70 };                      // the watcher going through the visitor: how far it lifts, so that the veil and not the crown goes by the eyes, metres; how much of the picture its cloth lies over as it does

const DEEP = `uniform highp sampler2D depth; uniform vec2 range;
  float away(float d) { return range.x * range.y / (range.y - d * (range.y - range.x)); }`;       // away: metres before the camera, along its axis, from what the depth picture holds
const EYE = FIG.eye, DEPTH = { value: null }, RANGE = { value: new THREE.Vector2() }, PIXELS = { value: new THREE.Vector2() }, UNCUT = { value: 0 }, AXIS = { value: new THREE.Vector3() };       // EYE: the camera, in the metres of three.js; UNCUT 1: nothing stands before it any more, it is at the eye
const HIDE = `\n${DEEP}\nuniform vec2 pixels; uniform float uncut; varying float deep;\n`, LAID = { depth: DEPTH, range: RANGE, pixels: PIXELS, uncut: UNCUT };
const swap = (text, from, to) => { if (!text.includes(from)) throw new Error(`the study's shader has changed: ${from}`); return text.replace(from, to); };
const grid = (x, y) => { const g = new THREE.PlaneGeometry(1, 1, x, y), i = new THREE.InstancedBufferGeometry(); i.index = g.index; i.setAttribute('position', g.attributes.position); i.setAttribute('uv', g.attributes.uv); i.instanceCount = N.exposures; return i; };
const sum = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation };
const figure = new THREE.Scene(), smear = new THREE.Scene();
for (const [part, side, x, y] of [[0, 1, 260, 150], [1, 1, 200, 110], [2, 1, 80, 100], [3, 1, 36, 60], [3, -1, 36, 60]]) {
  const m = new THREE.Mesh(grid(x, y), new THREE.ShaderMaterial({ ...sum, uniforms: { ...FIG, ...LAID }, defines: { PART: part, SIDE: side.toFixed(1) },
    vertexShader: 'varying float deep;' + swap(figureVertex, 'gl_Position = projectionMatrix', 'deep = -(viewMatrix * vec4(p, 1.)).z; gl_Position = projectionMatrix'),
    fragmentShader: HIDE + swap(figureFragment, '* w * patches;', '* w * patches * max(uncut, smoothstep(-.05, .03, away(texture2D(depth, gl_FragCoord.xy / pixels).r) - deep));') }));
  m.frustumCulled = false; figure.add(m);
}
{
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...sum, uniforms: { ...SMEAR, ...LAID, axis: AXIS }, vertexShader: smearVertex,
    fragmentShader: `${DEEP} uniform vec2 pixels; uniform vec3 axis;\n` + swap(swap(smearFragment, 'const int S = 40;', 'const int S = 40; float wall = away(texture2D(depth, gl_FragCoord.xy / pixels).r) / max(dot(d, axis), .1);'),
      'sum += dense((c + d * (t0 + h * (float(i) + j))) / size);', '{ float t = t0 + h * (float(i) + j); if (t < wall && t > .05) sum += dense((c + d * t) / size); }') }));
  m.frustumCulled = false; smear.add(m);
}

const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
// The house, drawn with the very shaders of the screen: three.js asks a target for its own colours only if it is told that it is a headset's, and would else compile every material anew, in linear light, with the look laid on the wrong numbers.
function pictured(w, h, samples) {
  const t = new THREE.WebGLRenderTarget(w, h, { samples, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
  t.isXRRenderTarget = true; return t;
}
const rt = { fig: target(), fine1: target(), fine2: target(), wide1: target(), wide2: target() }, house = pictured(4, 4, renderer.getContext().getParameter(renderer.getContext().SAMPLES));
// Headset or page, all but the last stroke is drawn as on the page: three.js would else put its own two eyes in place of the camera it is given. work gets the picture that is being made, null for the page's own
const flatly = work => { const to = renderer.getRenderTarget(), xr = renderer.xr.enabled; renderer.xr.enabled = false; try { return work(to); } finally { renderer.xr.enabled = xr; renderer.setRenderTarget(to); } };
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sheetScene = new THREE.Scene(); sheet.frustumCulled = false; sheetScene.add(sheet);
const through = (material, to) => { sheet.material = material; renderer.setRenderTarget(to); renderer.render(sheetScene, flat); };

const PIC = { house: { value: house.texture }, depth: DEPTH, range: RANGE, fine: { value: rt.fine2.texture }, wide: { value: rt.wide2.texture }, size: { value: new THREE.Vector2() }, frame: { value: 0 }, grain: { value: N.grain }, most: { value: HOUSE.most }, black: { value: 0 }, fill: { value: 0 },
  add: { value: 0 }, cover: { value: 0 }, take: { value: 0 }, tint: { value: new THREE.Vector3() }, hot: { value: new THREE.Vector3() }, bloom: { value: 0 }, face: { value: 0 }, coarse: { value: 0 }, rim: { value: 0 },
  back: { value: new THREE.Matrix4() }, half_: { value: new THREE.Vector2() }, skew: { value: new THREE.Vector2() }, ghost: { value: new THREE.Vector3() }, glow: { value: new THREE.Vector3() }, gloom: { value: 0 }, dim: { value: 1 }, spine: { value: Array.from({ length: 5 }, () => new THREE.Vector2()) }, own: { value: new THREE.Vector3() } };
const pictureMaterial = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: PIC,
  // the watcher is lit by what light the room has: the mean of the wall behind it, read once for the whole picture
  vertexShader: `varying vec2 uv_; varying float lit; uniform sampler2D house; uniform vec2 spine[5]; uniform vec3 own;
    void main() { uv_ = uv; gl_Position = vec4(position.xy, 0., 1.); float s = 0.;
      for (int i = 0; i < 5; i++) for (int k = -4; k < 5; k++) { vec3 c = textureLod(house, clamp(spine[i] + vec2(float(k) * .012, float(k * k - 7) * .0016), 0., 1.), 0.).rgb; s += dot(pow(c, vec3(2.2)), vec3(.3, .59, .11)); }
      lit = clamp(s / 45. * own.x, own.y, own.z); }`,
  fragmentShader: `varying vec2 uv_; varying float lit; uniform sampler2D house, fine, wide; uniform vec2 size, half_, skew; uniform float most, frame, grain, black, fill, add, cover, take, bloom, face, coarse, rim, gloom, dim; uniform vec3 tint, hot, ghost, glow; uniform mat4 back;
    ${DEEP} ${NOISE}
    float h12(vec2 p, float s) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973) + s * .06711056); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float bell(vec2 c, float s) { return (h12(c, s) + h12(c + 71.7, s + 3.) + h12(c + 13.1, s + 7.) + h12(c + 151.3, s + 11.) - 2.) * 1.732; }
    float film(vec2 x, float s) { vec2 i = floor(x), f = fract(x); return mix(mix(bell(i, s), bell(i + vec2(1, 0), s), f.x), mix(bell(i + vec2(0, 1), s), bell(i + 1., s), f.x), f.y) * 1.45; }
    vec3 screen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031308)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    vec3 linear_(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
    void main() {
      vec2 px = uv_ * size / (size.y / 720.); float s = mod(frame, 4096.), g = film(px / 1.15, s) * .9 + film(px / 2.6 + 40., s + 17.) * .28, slow = film(px / 5. + 9., s + 29.);
      vec3 c = linear_(texture2D(house, uv_).rgb); vec4 m = texture2D(fine, uv_), w = texture2D(wide, uv_);
      // what it gives floor and wall about it, or takes: found from where each point of the picture lies in the house
      float z = away(texture2D(depth, uv_).r); vec3 p = (back * vec4((uv_ * 2. - 1. + skew) * half_ * z, -z, 1.)).xyz, G = vec3(ghost.x, clamp(p.y, ghost.y + .25, ghost.y + 1.5), ghost.z) - p;
      c *= 1. + glow * .34 / (dot(G, G) + .22);
      vec2 foot = p.xz - ghost.xz; c *= 1. - gloom * .80 * exp(-dot(foot, foot) / mix(.40, 1.7, smoothstep(.05, .35, p.y - ghost.y))); c *= mix(dim, 1., smoothstep(9., 40., z));
      float C = 1. - (1. - fill) * exp(-3. * m.g), L = m.r + face * m.b + bloom * (w.r + face * w.b); L = max(0., L * (1. + coarse * (g + .6 * slow)));       // a faint exposure is made of few grains
      // the watcher going through one: its cloth before the eyes, folds that run by; this alone is not the study's, which ended in black here
      if (cover * fill > 0.) { float run = frame * .045, x = uv_.x * size.x / size.y + .13 * vnoise(vec3(uv_ * 1.7, run)); L += fill * (.52 * smoothstep(.38, .78, fbm(vec3(x * 8., uv_.y * .8 - run, 5.))) + .42 * pow(1. - abs(2. * vnoise(vec3(x * 23., uv_.y * .7 - run, 8.)) - 1.), 5.)) * mix(.25, 1., vnoise(vec3(uv_ * vec2(3.1, 1.6), run + 9.))); }
      // one: light added; the film takes it up, gives in at the top, and burns paler as it does
      float e = add * L, left = max(0., most - dot(c, vec3(.3, .59, .11))); vec3 more = mix(tint, hot, clamp(e * 1.5, 0., 1.)) * e / (1. + .55 * e); c += more * left / (left + dot(more, vec3(.3, .59, .11)) + 1e-5);
      // two: thin cloth before the wall, lit only by what light the room has
      float cloth = cover * C * clamp(.34 + .75 * L, 0., 1.); c = mix(c, tint * lit * (.42 + 1.45 * L), cloth);
      // three: the room put out, within the outline and a little beyond it; where the lamplight fails a cold line stands, broken, strongest about the head and shoulders
      float gone = 1. - exp(-take * (5.5 * C + 1.3 * w.g)); c *= 1. - gone; float high = clamp(m.a / max(m.g, 1e-3), 0., 1.), edge = pow(clamp(4. * C * (1. - C), 0., 1.), 1.6) * mix(.06, 1., high * high) * smoothstep(.30, .72, fbm(vec3(px * vec2(.040, .022), frame * .010))) * (.35 + 1.3 * smoothstep(.05, .60, L)); c += tint * rim * (1. - fill) * (edge + .035 * L) * (1. + coarse * 2. * g);
      c *= 1. - black;
      // the grain of the old photograph lies on the apparition alone: the house is clean, and stays as it was wherever nothing is
      vec3 d = screen(c); float y = dot(d, vec3(.3, .59, .11)), here = clamp(min(1., 14. * e) + cloth + gone, 0., 1.); d += g * grain * here * (.34 + 1.5 * y * (1.2 - y)) * (1. - black);
      gl_FragColor = vec4(d, 1.);
    }` });

const shape = { w: 0, h: 0 }, buffer = new THREE.Vector2(), ink = new THREE.Color();
function sizeTo(w, h) {
  if (w === shape.w && h === shape.h) return; Object.assign(shape, { w, h }); house.setSize(w, h); PIC.size.value.set(w, h);
  const k = Math.min(1, 720 / h); for (const [name, t] of Object.entries(rt)) { const d = /wide/.test(name) ? 4 : 1; t.setSize(Math.ceil(w * k / d), Math.ceil(h * k / d)); }       // soft pictures need no more than the study's 720 lines, whatever the screen
  PIXELS.value.set(rt.fig.width, rt.fig.height);
}

// ---------------------------------------------------------------- the acting: the study's, with the visitor walking and the figure in a real room

const QUICK = .5;                                           // the flare takes half the study's time (owner, 2026-12-29: "the flash could be 50% faster"); the gathering and the lingering before it are the study's
const TICK = 1 / 120, START = -1.05, SHOCK = 1.3 * QUICK, LUNGE = { wait: .70, rush: .50 }, RUSH = 1.35;       // the study's times. SHOCK: from the first of the flare to the start backwards (there 2.70 and 4.0)
const GONE = { smear: 3.2, frightened: 2.4 * QUICK, watcher: 1.6, dark: 2.5, passed: 1.2 };       // how long each takes to be gone: the smear from its birth, the frightened one from the first of its flare (there 2.70 and 5.10, and here half of it), the two others when left alone; passed: the watcher behind one's back
let ghost = null;                                           // the living manifestation: kind, t its age, go when it began to come, flare when it began to flare, left when it was left alone (null until then), way what it and the visitor did in every tick of the study's clock
const eyes = () => ({ x: me.x, y: me.y, z: headUp(), floor: me.z });
const met = g => g.kind === 'watcher' && g.go !== null ? g.go + LUNGE.wait + LUNGE.rush : Infinity;       // when the watcher is where the visitor is

function arise(kind, place, room, tier) {
  const e = eyes(), a = Math.atan2(e.x - place.x, place.y - e.y), body = a + (kind === 'watcher' ? START : 0);       // the watcher stands turned away; the others have you already
  ghost = { kind, t: 0, go: null, flare: null, left: null, rushed: false, room, tier, area: me.area, held: false, born: Math.floor(rnd.place() * 1000), far: Math.hypot(e.x - place.x, e.y - place.y), at: { ...place }, turn: 0, way: [{ x: place.x, y: place.y, z: place.z, body, hem: body, eye: e }] };
  return ghost;
}
// what does not hang on the clock alone - the turning after the visitor, the dark one's coming nearer, whether somebody comes near or advances - is reckoned in even ticks, so that a slow machine sees the same
function live(g, until) {
  const e = eyes(), R = HUNT[g.kind]; let sight = null; const seen = () => sight ??= sees(g.at).all >= HUNT.sight;       // asked only when it matters, and once a picture
  for (let i = g.way.length; i * TICK <= until + 1e-6; i++) {
    const now = i * TICK, was = g.way[i - 1], far = Math.hypot(e.x - g.at.x, e.y - g.at.y), to = Math.atan2(e.x - g.at.x, g.at.y - e.y), wake = g.kind === 'watcher' ? ease(now, 1.5, 2.3) : 1, waits = g.go === null && g.flare === null && g.left === null; g.t = now;
    let { body, hem } = was; g.turn += (clamp(turned(to - body) * 1.7, -.62, .62) - g.turn) * 3.2 * TICK; body += g.turn * TICK * wake; hem += turned(body - hem) * 2.6 * TICK;
    if (waits && g.kind === 'frightened' && (now >= R.flares || (far < R.near && seen()))) g.flare = now;
    if (waits && g.kind === 'watcher') {
      const first = Math.max(Math.round(R.there / TICK), i - Math.round(R.within / TICK)); let most = 0; if (now > R.there) for (let k = first; k < i; k += 6) { const q = g.way[k]; most = Math.max(most, Math.hypot(q.eye.x - q.x, q.eye.y - q.y)); }
      if (now > R.there && (far < R.near || most - far >= R.closing) && seen()) comes(g, now); else if (now >= R.stays - GONE.watcher) g.left = now;
    }
    if (waits && g.kind === 'dark') {
      if (now > R.there && far > R.near - .05) { const by = R.pace * ease(now, R.there, R.there + 1) * TICK / far; areas[me.area].nav.walk(g.at, (e.x - g.at.x) * by, (e.y - g.at.y) * by); }       // nearer, without a step, and round nothing: what stands in its way stops it
      if (now >= R.soonest && far <= R.near && seen()) comes(g, now); else if (now >= R.stays - GONE.dark) g.left = now;
    }
    if (g.kind === 'watcher' && g.go !== null && !g.rushed && now >= g.go + LUNGE.wait) { g.rushed = true; if (!seen()) { g.go = null; g.left = now; } }       // the visitor slipped behind a wall while it leaned back: it does not come through it
    g.way.push({ x: g.at.x, y: g.at.y, z: g.at.z, body, hem, eye: e });
  }
  g.t = until;                                              // its age is the clock's, not the last tick's: what is left over of every picture would add up to a slow ghost
}
function comes(g, now) { if (!V.busy && !night.dawn) g.go = now; }        // not while the visitor is between two areas, nor with the third medallion in hand

const past = (g, t) => g.way[clamp(Math.round(t / TICK), 0, g.way.length - 1)];
// Nothing here is sudden (owner, 2026-12-28: "No jump scares!"): the glow swells, the lunge is seen coming, the engulfing is a slow fade, and the camera never shakes.
function root(g, t) {                                       // the study's root(), with +z the way towards the visitor and the place a real one
  const m = met(g), q = past(g, Math.min(t, m)), a = Math.atan2(q.eye.x - q.x, q.y - q.eye.y), far = Math.hypot(q.eye.x - q.x, q.eye.y - q.y), P = { x: .008 * sway(t * .7, 1), y: 0, z: 0, yaw: q.body, hem: q.hem, pitch: 0 };
  if (g.kind === 'frightened') { const s = g.flare === null ? 0 : Math.max(0, t - g.flare - SHOCK), back = 1 - Math.exp(-s / QUICK * 5), shake = s > 0 ? Math.exp(-s / QUICK * 4.4) : 0; P.z = -.30 * back; P.pitch = -.05 * back; P.x += shake * .034 * Math.sin(s * 74); const y = shake * .09 * Math.sin(s * 59 + 1); P.yaw += y; P.hem += y * .3; }
  else if (g.go !== null && g.kind === 'watcher') {        // the study's lunge, but it does not stop before the eyes: it goes on through them, and a step and a half beyond. It follows the visitor until it is there, and no longer
    const k = clamp((t - g.go - LUNGE.wait) / LUNGE.rush), r = k * k * k; P.pitch = -.03 * ease(t, g.go + .05, g.go + LUNGE.wait) + .20 * ease(k, 0, .7) * (1 - ease(t, m, m + .5)); P.z = far * r + (t > m ? 1.2 * (1 - Math.exp(-(t - m) * 5)) : 0); P.y = PASS.rise * ease(k, .5, 1); P.x *= 1 - r;
  } else if (g.go !== null) { const k = clamp((t - g.go) / RUSH), r = k * k * (.45 + .55 * k); P.pitch = .12 * ease(k, 0, .7); P.z = Math.max(0, far - .20) * r; P.y = .42 * ease(k, .45, 1); P.x *= 1 - r; }      // it rises as it closes, so that it stands over the eye
  const lift = g.go !== null && far > .2 ? (q.eye.floor - q.z) * clamp(P.z / far) : 0;       // over a step or down a slope it comes to the visitor's own floor
  return { x: q.x + Math.cos(a) * P.x + Math.sin(a) * P.z, y: q.y + Math.sin(a) * P.x - Math.cos(a) * P.z, z: q.z + P.y + lift, yaw: P.yaw, hem: P.hem, pitch: P.pitch, aside: a };
}
// how it is lit at a moment, as the study has it. force: how much of its way it does; focus: 0 lost, 1 as sharp as its treatment allows; uncut: it stands at the eye, and nothing before it
function light(g, t) {
  const S = { force: 0, focus: 1, whole: 1, black: 0, lamp: 1, spread: 1, fill: 0, rim: 1, uncut: 0 }, T = TREAT[g.kind], off = g.left === null ? 1 : 1 - ease(t, g.left, g.left + GONE[g.kind]);
  if (g.kind === 'frightened') {
    const s = g.flare === null ? -1 : (t - g.flare) / QUICK, rise = ease(t, .15, 2.2), glow = ease(s, 0, .5), shock = SHOCK / QUICK, gone = Math.max(0, s - shock), out = Math.exp(-gone * 4.2) * (1 - ease(gone, .6, 1.1));
    S.force = mix(T.rest * HOUSE.frightened.rest * rise, T.peak * HOUSE.frightened.peak * (renderer.xr.isPresenting ? HOUSE.headset : 1) * (1 - .12 * ease(s, .6, shock)), glow) * out; S.whole = mix(mix(.40, 1, rise), 1, glow) * mix(1, .50, ease(gone, .05, .8)); S.focus = mix(mix(.10, .45, rise), 1, glow) * mix(1, .05, ease(gone, 0, .55));
  } else if (g.kind === 'watcher') {
    const rise = ease(t, .15, 2.4); S.force = T.rest * rise * off; S.whole = mix(.40, 1, rise) * mix(.45, 1, off); S.focus = mix(.25, 1, rise) * mix(.3, 1, off);
    // never black (owner, 2026-12-29: it only scares off): its cloth goes over the eyes like a veil, and thins to nothing
    if (g.go !== null) { const k = (t - g.go - LUNGE.wait) / LUNGE.rush, gone = Math.max(0, t - met(g)), out = 1 - ease(gone, .1, GONE.passed); S.force = mix(S.force, T.peak, ease(k, 0, .8)) * out; S.whole *= mix(.35, 1, out); S.fill = PASS.veil * ease(k, .72, 1.2) * out; S.spread = 1 + 2.4 * ease(k, .5, 1.2); S.uncut = ease(k, .4, .9) * (1 - ease(gone, .1, .4)); }
  } else {
    const rise = ease(t, .15, 2.9), near = ease(t, HUNT.dark.there, HUNT.dark.soonest), k = g.go === null ? 0 : (t - g.go) / RUSH; S.force = T.rest * rise * off; S.whole = mix(.45, 1, ease(t, .1, 2.5)) * mix(.45, 1, off); S.focus = mix(.05, 1, rise) * mix(.3, 1, off); S.spread = 1 + 1.6 * ease(k, .3, 1); S.fill = ease(k, .86, 1.5); S.rim = 1 - ease(k, .08, .5);
    S.lamp = 1 - (.12 * rise + .20 * near + .10 * near * Math.max(0, sway(t * 5.5, 9))) * off - .45 * ease(k, .7, 1.5); S.black = ease(k, .95, 1.7); S.uncut = ease(k, .5, .95);
  }
  return S;
}
// is it over? The dark one's coming ends otherwise: in the black
const done = g => g.kind === 'smear' ? g.t >= GONE.smear : g.left !== null ? g.t >= g.left + GONE[g.kind] : g.kind === 'frightened' ? g.flare !== null && g.t >= g.flare + GONE.frightened : g.t >= met(g) + GONE.passed;

// ---------------------------------------------------------------- one picture, or in a headset two

function blur(from, a, b, metres, perMetre) {
  const s = Math.min(metres * perMetre * a.height, a.height * .16), u = blurMaterial.uniforms; u.sigma.value = s;
  u.map.value = from.texture; u.step_.value.set(1 / a.width, 0); through(blurMaterial, a); u.map.value = a.texture; u.step_.value.set(0, 1 / a.height); through(blurMaterial, b);
}
function expose(g, t) {                                     // lay the figure down along its last movement
  const n = N.exposures; let total = 0;
  for (let i = 0; i < n; i++) {                             // every fourth is a second, weaker image beside the first, as when the plate was exposed twice; the rest tremble
    const k = i / (n - 1), P = root(g, Math.max(0, t - N.shutter * k)), second = i % 4 === 3, w = second ? .55 : 1, by = .0045 * sway(i * 1.9, 6) + (second ? -.044 : 0); total += w;
    FIG.at.value[i].set(P.x + Math.cos(P.aside) * by, P.z + (second ? .010 : 0), -(P.y + Math.sin(P.aside) * by), w); FIG.turn.value[i].set(P.yaw + (second ? -.07 : 0), P.hem, P.pitch, t + g.born * 3.1 - N.shutter * k * 2 + .04 * i);
  }
  for (const v of FIG.at.value) v.w /= total; FIG.clock.value = t;
}
const setLamp = share => { V.LAMP.lamp.value.y = mood.now[10] * share; };
const at3 = new THREE.Vector3();
let black = 0;                                              // over everything, 1 while the visitor is carried to the foot of the hill
// The eye a picture is taken with: on the page the camera itself, in a headset a plain camera that stands where three.js has put that eye, with that eye's own picture frame
const looking = [0, 1].map(() => Object.assign(new THREE.PerspectiveCamera(), { matrixAutoUpdate: false, matrixWorldAutoUpdate: false }));
function standIn(v, eye) { for (const m of ['matrixWorld', 'matrixWorldInverse', 'projectionMatrix', 'projectionMatrixInverse']) v[m].copy(eye[m]); return v; }
// both eyes go to the headset in one stroke, each from its own print: a Quest throws away what it has not yet put together after every stroke, and the first eye would go with it
const prints = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false })), pair = new THREE.Scene();
for (const t of prints) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: t.texture }, part: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 uv_; uniform vec4 part; void main() { uv_ = uv; gl_Position = vec4((part.xy + uv * part.zw) * 2. - 1., 0., 1.); }', fragmentShader: 'varying vec2 uv_; uniform sampler2D map; void main() { gl_FragColor = vec4(texture2D(map, uv_).rgb, 1.); }' })); m.frustumCulled = false; pair.add(m); }

// takes the place of the plain picture while something is there; false: nothing is, let the house draw itself
function draw() {
  const g = ghost, xr = renderer.xr.isPresenting; if (!g && !black) return false; renderer.getClearColor(ink); const clear = renderer.getClearAlpha();
  if (black >= 1) { renderer.setClearColor(0, 1); renderer.clear(); renderer.setClearColor(ink, clear); return true; }
  if (xr) { scene.updateMatrixWorld(); renderer.xr.updateCamera(camera); } else renderer.getDrawingBufferSize(buffer);
  if (g && g.kind !== 'smear') expose(g, g.t);
  flatly(to => {
    if (!xr) { sizeTo(buffer.x, buffer.y); picture(g, camera); through(pictureMaterial, to); return; }
    const eyes_ = renderer.xr.getCamera().cameras; pair.children.forEach((m, i) => { m.visible = i < eyes_.length; });
    eyes_.forEach((eye, i) => { const { x, y, z: w, w: h } = eye.viewport; sizeTo(w, h); prints[i].setSize(w, h); picture(g, standIn(looking[i], eye)); through(pictureMaterial, prints[i]); pair.children[i].material.uniforms.part.value.set(x / to.width, y / to.height, w / to.width, h / to.height); });
    renderer.setRenderTarget(to); renderer.render(pair, flat);
  });
  renderer.setClearColor(ink, clear); return true;
}
// the house as this eye sees it, and what is in it, ready to be laid together by pictureMaterial
function picture(g, view) {
  const u = PIC, S = !g ? { black: 0, lamp: 1, fill: 0 } : g.kind === 'smear' ? { black: 0, lamp: 1, fill: 0, uncut: 0 } : light(g, g.t); renderer.setClearColor(ink, 1);
  setLamp(S.lamp); renderer.setRenderTarget(house); renderer.render(scene, view); setLamp(1); const P4 = view.projectionMatrix.elements, tall = 1 / P4[5];       // tall: half the height of the picture at one metre
  EYE.value.setFromMatrixPosition(view.matrixWorld); AXIS.value.set(0, 0, -1).transformDirection(view.matrixWorld); DEPTH.value = house.depthTexture; RANGE.value.set(P4[14] / (P4[10] - 1), P4[14] / (P4[10] + 1)); u.back.value.copy(view.matrixWorld); u.half_.value.set(1 / P4[0], tall); u.skew.value.set(P4[8], P4[9]);
  for (const k of ['add', 'cover', 'take', 'gloom', 'rim', 'bloom', 'face']) u[k].value = 0; u.glow.value.set(0, 0, 0); u.fill.value = S.fill; u.black.value = Math.max(black, S.black); u.dim.value = 1 - (1 - S.lamp) * HOUSE.sink; u.own.value.set(HOUSE.watcher.own, HOUSE.watcher.least, HOUSE.watcher.most); if (!g) return;
  renderer.setClearColor(0, 0); u.frame.value = Math.floor(g.t * 24 + 1e-4) + g.born * 97; const smeared = g.kind === 'smear', P = smeared ? null : root(g, g.t), here = smeared ? g.at : P, d = Math.max(.3, Math.hypot(EYE.value.x - here.x, EYE.value.z + here.y)), per = 1 / (2 * d * tall), thin = smeared || g.kind === 'frightened' ? clamp((d - HOUSE.thin[0]) / (HOUSE.thin[1] - HOUSE.thin[0])) : 1;
  u.ghost.value.set(here.x, here.z, -here.y); if (g.go === null || d > 1) for (let i = 0; i < 5; i++) { at3.set(here.x, here.z + .25 + .32 * i, -here.y).project(view); u.spine.value[i].set(at3.x * .5 + .5, at3.y * .5 + .5); }       // when it is upon one, it keeps the light it had
  if (smeared) {
    const M = N.smear, k = clamp(g.t / M.seconds), size = mix(M.small, M.large, 1 - Math.pow(1 - k, 1.4)), f = M.light * HOUSE.smear.light * ease(g.t, 0, .55) * (1 - ease(k, .45, 1)) * (M.small / size) ** 2 * thin, a = g.way[0].body, x = .06 * Math.sin(g.born * 2) + .06 * g.t;
    SMEAR.age.value = .3 + g.t * 1.1; SMEAR.size.value = size * .63; SMEAR.seed.value = SEEDS[g.born % SEEDS.length]; SMEAR.centre.value.set(here.x + Math.cos(a) * x, here.z + 1.14 + .06 * g.t, -(here.y + Math.sin(a) * x)); SMEAR.light.value = f > 0 ? 3.2 : 0; UNCUT.value = 0;
    renderer.setRenderTarget(rt.fig); renderer.render(smear, view); blur(rt.fig, rt.fine1, rt.fine2, mix(.007, .020, k), per); blur(rt.fine2, rt.wide1, rt.wide2, .085, per);
    u.glow.value.set(.86, .95, 1).multiplyScalar(f * .5 * HOUSE.glow); u.tint.value.set(.84, .94, 1); u.hot.value.set(1, 1, .97); u.add.value = f; u.bloom.value = .85; u.coarse.value = .08;
  } else {
    const T = TREAT[g.kind], f = S.force * thin, hot = clamp(f / T.peak), loose = 1 - S.focus; FIG.whole.value = S.whole; UNCUT.value = S.uncut; renderer.setRenderTarget(rt.fig); renderer.render(figure, view);
    blur(rt.fig, rt.fine1, rt.fine2, (T.fine + .030 * loose * loose) * (T.way === 'take' ? Math.sqrt(S.spread) : S.spread), per); blur(rt.fine2, rt.wide1, rt.wide2, T.wide * S.spread, per);
    if (T.way === 'add') u.glow.value.set(...T.tint.map((v, i) => f * T.glow * HOUSE.glow * mix(v, T.hot[i], hot))); u.gloom.value = T.gloom * f * (1 - S.uncut); u[T.way].value = f; u.tint.value.set(...T.tint); u.hot.value.set(...T.hot);
    u.bloom.value = T.bloom; u.face.value = T.face * mix(.35, 1, S.focus); u.coarse.value = T.grain; u.rim.value = T.rim * f * S.focus * S.rim;
  }
}

// ---------------------------------------------------------------- where the visitor is, and where something may stand

const within = (lists, x, y) => { for (const [name, boxes] of Object.entries(lists)) if (boxes.some(([a, b, c, d]) => x >= a && x <= b && y >= c && y <= d)) return name; return null; };
// the room or the zone at a point; null in a doorway or on a border, where one still is where one was
function roomAt(area, x, y, z) {
  if (area === 'outside') return z > 2.3 && z < 2.9 && x > -8.7 && x < -4.6 && y > -4.9 && y < .7 ? 'veranda' : within(HUNT.yard, x, y);
  return z > 1.6 ? within(HUNT.rooms.first, x, y) : z > .2 && x > .4 && x < 1.3 && y < -1.3 ? 'stairs' : within(HUNT.rooms.ground, x, y);
}
const spot = { room: null, area: null };                    // where the visitor is taken to be
const where = () => ({ area: me.area, room: roomAt(me.area, me.x, me.y, me.z) ?? spot.room, x: me.x, y: me.y, z: me.z });
const clearAt = (nav, f, x, y) => nav.between(f.l, f.l.clear, x, y) / 200;

// Is there a clear line from the eyes to it? The house's shapes lie in the graphics card and nowhere else, so the card is asked: a small picture from the visitor's eyes towards the
// place, and the depth in it at fifteen points of the figure. All from the waist up must be seen, and thirteen of the fifteen.
const PROBE = { w: 64, h: 128 }, asked = pictured(PROBE.w, PROBE.h, 0), told = new THREE.WebGLRenderTarget(15, 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), answer = new Uint8Array(60), scout = new THREE.PerspectiveCamera(40, PROBE.w / PROBE.h, .05, 200);
const probeMaterial = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { depth: { value: asked.depthTexture }, range: { value: new THREE.Vector2() }, points: { value: Array.from({ length: 15 }, () => new THREE.Vector3()) } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `${DEEP} uniform vec3 points[15]; void main() { vec3 q = points[int(gl_FragCoord.x)]; gl_FragColor = vec4(step(q.z - .10, away(texture2D(depth, q.xy).r))); }` });       // q: where the point falls in the small picture, and how far off it is
function sees(p) {
  const e = eyes(), d = Math.hypot(e.x - p.x, e.y - p.y), a = Math.atan2(e.x - p.x, p.y - e.y), u = probeMaterial.uniforms; scout.near = areas[me.area].near; scout.far = areas[me.area].far; scout.fov = 2 * Math.atan(1.15 / d) * 180 / Math.PI; scout.position.set(e.x, e.z, -e.y); scout.lookAt(p.x, p.z + .85, -p.y); scout.updateMatrixWorld(); scout.updateProjectionMatrix();
  const f = new THREE.Vector3(0, 0, -1).transformDirection(scout.matrixWorld); let i = 0; for (const h of [.12, .5, .95, 1.3, 1.58]) for (const s of [-1, 0, 1]) { const by = s * (h > 1.5 ? .07 : h > 1.2 ? .16 : .2), q = u.points.value[i++].set(p.x + Math.cos(a) * by, p.z + h, -(p.y + Math.sin(a) * by)), far = (q.x - e.x) * f.x + (q.y - e.z) * f.y + (q.z + e.y) * f.z; q.project(scout); q.set(q.x * .5 + .5, q.y * .5 + .5, far); }
  const seen = asks(); return { all: seen.filter(Boolean).length / 15, up: seen.slice(6).every(Boolean) };
}
function asks() {                                           // which of the fifteen points does the scout see?
  const u = probeMaterial.uniforms; u.range.value.set(scout.near, scout.far); flatly(() => { renderer.setRenderTarget(asked); renderer.render(scene, scout); through(probeMaterial, told); renderer.readRenderTargetPixels(told, 0, 0, 15, 1, answer); });
  return Array.from({ length: 15 }, (_, k) => answer[k * 4] > 127);
}
// and to a small thing: fifteen points on a ring of 3 cm about it, seen from the eyes or from another place (house metres). The share of them in sight
function glimpse([x, y, z], from = eyes()) {
  scout.near = areas[me.area].near; scout.far = areas[me.area].far; scout.fov = 8; scout.position.set(from.x, from.z, -from.y); scout.lookAt(x, z, -y); scout.updateMatrixWorld(); scout.updateProjectionMatrix(); const f = new THREE.Vector3(0, 0, -1).transformDirection(scout.matrixWorld), far = Math.hypot(x - from.x, y - from.y, z - from.z);
  const right = new THREE.Vector3().setFromMatrixColumn(scout.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(scout.matrixWorld, 1); probeMaterial.uniforms.points.value.forEach((q, i) => { const a = i / 15 * 2 * Math.PI, r = i ? .03 : 0; q.set(x, z, -y).addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).project(scout); q.set(q.x * .5 + .5, q.y * .5 + .5, far); });
  return asks().filter(Boolean).length / 15;
}

// can one walk there in a straight line? Then it is most likely in sight too, also through a doorway: cheap to ask, and it only says which places are looked at first
const straight = (nav, e, x, y, z) => { const far = Math.hypot(x - e.x, y - e.y), n = Math.ceil(far / .1); let h = me.z; for (let i = 1; i < n; i++) { const f = nav.floor(e.x + (x - e.x) * i / n, e.y + (y - e.y) * i / n, h); if (!f) return false; h = f.z; } return Math.abs(h - z) < .5; };
// the places that would do, by the walking map alone: those in a straight line first, among them those before the visitor; each lot shuffled
function* places(kind, anywhere) {
  const { nav } = areas[me.area], out = me.area === 'outside', e = eyes(), step = out ? .45 : .16;
  for (const [tier, T] of HUNT.places[me.area].entries()) {
    if (T.only && !T.only.includes(kind)) continue; const list = [];
    for (let dx = -T.to; dx <= T.to; dx += step) for (let dy = -T.to; dy <= T.to; dy += step) {
      const x = e.x + dx + (rnd.place() - .5) * step, y = e.y + dy + (rnd.place() - .5) * step, far = Math.hypot(x - e.x, y - e.y); if (far < T.from || far > T.to) continue;
      const f = nav.floor(x, y, me.z, out ? 3 : .4); if (!f || f.head < 1.8 || clearAt(nav, f, x, y) < T.clear) continue;
      const room = roomAt(me.area, x, y, f.z); if (!room || HUNT.never.includes(room)) continue;
      const off = before({ x, y }); if (off > HUNT.ahead && !anywhere) continue; list.push({ x, y, z: f.z, tier, room, order: rnd.place() + (off <= HUNT.ahead ? 0 : 1) + (straight(nav, e, x, y, f.z) ? 0 : 2) });
    }
    list.sort((a, b) => a.order - b.order); yield* list.slice(0, 24);
  }
}
// two places a picture are looked at, no more, so that nothing is felt of the search. The visitor may have walked or turned since the list was made: what no longer fits is passed over
let sought = null;                                          // what was won and has no place yet: kind, the places to try, when to look again, and whether behind the back will do
const before = p => Math.abs(turned(Math.atan2(-(p.x - me.x), p.y - me.y) - me.yaw)) * 180 / Math.PI;       // degrees off where the visitor looks
function seek(dt, tries = 2) {
  const s = sought; if (V.busy) return null; if (!s.list) { if ((s.again -= dt) > 0) return null; s.list = places(s.kind, s.anywhere); }
  while (tries > 0) {
    const { value: p, done } = s.list.next(); if (done) { s.list = null; s.again = .7; return null; }
    const T = HUNT.places[me.area][p.tier], far = Math.hypot(p.x - me.x, p.y - me.y); if (!T || far < T.from || far > T.to || (!s.anywhere && before(p) > HUNT.ahead)) continue;
    tries--; const q = sees(p); if (q.up && q.all >= .86) { sought = null; note({ came: s.kind, room: p.room, tier: p.tier }); return arise(s.kind, { x: p.x, y: p.y, z: p.z }, p.room, p.tier); }
  }
  return null;
}

// ---------------------------------------------------------------- the dice and the clock

const night = { phase: 'off', rest: 0, scare: 0, linger: 0, black: 0, back: 0, placed: false, quiet: 0, dawn: false };       // off, card (the opening card lies open), night, black, back, won; rest and scare: seconds still without a roll; linger: since the last half minute; black, back: how far those two have got; quiet: seconds of this night, from its beginning to its end, by which the quiet sounds go and the odds rise; dawn: the third is being looked at, and then it is day
const log = [], note = o => { log.push({ at: Math.round(performance.now()), ...o }); if (log.length > 200) log.shift(); };
// the dice alone, without looking at the night
function toss(name) { if (!(name in HUNT.odds)) throw new Error(`no such roll: ${name}`); const first = die(), won = first < HUNT.odds[name]; if (!won) return { name, first, won, kind: null }; if (die() < HUNT.smear) return { name, first, won, kind: 'smear' }; let d = die(); for (const [kind, share] of Object.entries(HUNT.persons)) if ((d -= share) < 0) return { name, first, won, kind }; return { name, first, won, kind: 'frightened' }; }
const barred = () => night.phase !== 'night' ? night.phase : night.dawn ? 'the third medallion' : ghost || sought ? 'something is there' : night.rest > 0 ? 'cooldown' : night.scare > 0 ? 'after a scare' : null;
function roll(name) { const why = barred(); if (why) { note({ name, room: spot.room, why }); return { name, won: false, kind: null, why }; } const r = toss(name); note({ ...r, room: spot.room }); if (r.won) sought = { kind: r.kind, again: 0, list: null }; return r; }

function time(dt) {                                         // while somebody walks in the night
  night.rest = Math.max(0, night.rest - dt); night.scare = Math.max(0, night.scare - dt); night.linger += dt;
  while (night.linger >= HUNT.every) { night.linger -= HUNT.every; roll(me.area === 'outside' ? 'linger-yard' : 'linger'); }
}
function arrive() {                                         // has the visitor come into another room, or another part of the yard?
  const now = roomAt(me.area, me.x, me.y, me.z); if (!now || (now === spot.room && me.area === spot.area)) return; const from = spot.room; Object.assign(spot, { room: now, area: me.area }); if (from === null) return;
  if (me.area === 'outside') roll('yard'); else if (HUNT.major.includes(now)) roll('enter-room');
}
function over(scared) { note({ gone: ghost.kind, scared }); ghost = null; night.rest = HUNT.rest.manifestation; if (scared) night.scare = HUNT.rest.scare; }

let last = 0;
function step(now) {
  const dt = Math.min(.25, Math.max(0, now - last) / 1000); last = now; if (!V.walking) return;
  if (faint > 0 && (faint -= dt) <= 0) hushRadio();
  if (night.phase === 'night' && !V.busy) { arrive(); time(dt); if (!night.dawn) search(dt); } if (sought && night.phase === 'night' && !shown.on) seek(dt); shine(now);
  if (shown.on) { present(dt); if (night.phase === 'won') return; } quietly(dt); follow(); if (wash) washGrade(dt); else if (night.phase === 'night') V.GRADE.grade.value.set(...V.mood.now.slice(0, 9));
  const g = ghost; if (g && !g.still) {
    if (me.area !== g.area) { over(false); return; }        // through a door: what was in the other world stays there
    const { flare, go } = g; live(g, g.t + dt); if (flare === null && g.flare !== null) utter('gasp', g); if (g.kind === 'watcher' && go === null && g.go !== null) utter('hiss', g); if (done(g)) { over(g.flare !== null || g.go !== null); return; }
    if (g.kind === 'dark' && g.go !== null) {               // the attack, and no other comes to this
      if (!g.held) { if (V.busy) { g.go = null; g.left = g.t; } else { g.held = V.busy = true; utter('moan', g); } }       // from here the visitor stands, and only looks
      if (g.held && light(g, g.t).black >= 1) { black = 1; Object.assign(night, { phase: 'black', black: 0 }); over(true); hushRadio(); deal(tokens.map(t => t.place)); }       // and the game begins anew: none in hand, three others somewhere else
    }
  }
  if (night.phase === 'black') carry(dt); else if (night.phase === 'back') { night.back += dt; black = 1 - ease(night.back, 0, HUNT.attack.back); if (night.back >= HUNT.attack.back) { black = 0; V.busy = false; night.phase = 'night'; Object.assign(night, { rest: HUNT.rest.manifestation, scare: HUNT.rest.scare, linger: 0 }); } }
}

// ---------------------------------------------------------------- the three medallions

// A small worn disc of brass with an eight-petalled rose [I], four centimetres across, on a ribbon that has been red. Drawn from numbers alone. In its own metres: the middle at the origin,
// the face towards +z, the eye and the ribbon towards +y; so the place of the eyes, brought into the same measure, does for the light too, for the lamp is carried at the eyes.
const tokenVertex = 'varying vec3 q, n, look; void main() { q = position; n = normal; look = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position; vec3 transformed = position;\n#include <project_vertex>\n}';
const brassFragment = `varying vec3 q, n, look; ${NOISE}
  float relief(vec2 p) {                                    // metres; the high parts are rubbed flat
    float r = length(p) / .0155, a = atan(p.y, p.x), petal = .34 + .52 * pow(abs(cos(a * 4.)), .7), h = .0011 * smoothstep(0., .22, petal - r) * (1. - .45 * smoothstep(.30, .02, abs(sin(a * 4.)) * r)); h = max(h, .0014 * smoothstep(.24, .12, r));
    h += .0005 * smoothstep(.35, .75, cos(a * 28.)) * smoothstep(.05, .02, abs(r - .93)); return min(h, .00095) + .00018 * vnoise(vec3(p * 900., 2.)); }
  void main() {
    vec3 N = normalize(n), L = normalize(look); float high = .6, face = step(.9, N.z) * step(length(q.xy), .0160);
    if (face > 0.) { vec2 e = vec2(.0003, 0.); float h = relief(q.xy); N = normalize(vec3(h - relief(q.xy + e.xy), h - relief(q.xy + e.yx), e.x)); high = h / .001; }
    float on = max(dot(N, L), 0.), old = fbm(vec3(q.xy * 260., 5.)); vec3 metal = mix(vec3(.20, .17, .11), vec3(.88, .70, .38), clamp(.25 + .75 * high - .55 * smoothstep(.45, .75, old), 0., 1.));
    gl_FragColor = vec4(metal * (.22 + .78 * on) + vec3(1., .86, .58) * .9 * pow(on, 38.) * (.4 + .6 * high), 1.); }`;
const clothFragment = `varying vec3 q, n, look; ${NOISE}
  void main() { float on = abs(dot(normalize(n), normalize(look))), weave = .86 + .14 * sin(q.y * 5200.), old = fbm(vec3(q.xy * 120., 1.)); gl_FragColor = vec4(mix(vec3(.46, .10, .09), vec3(.50, .27, .20), old) * weave * (.35 + .65 * on), 1.); }`;
const brass = V.graded(new THREE.ShaderMaterial({ vertexShader: tokenVertex, fragmentShader: brassFragment }), 'lit'), cloth = V.graded(new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: tokenVertex, fragmentShader: clothFragment }), 'lit');
// the glint: what the lamp strikes out of it, seen from further off than the thing itself. Light added, softly pointed; walls and leaves hide it, but not the board it lies on
const sparkVertex = 'uniform float size; varying vec2 p; void main() { p = position.xy; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); c.xyz *= 1. - .05 / max(length(c.xyz), .1); c.xy += position.xy * size; gl_Position = projectionMatrix * c; }';
const sparkFragment = 'uniform float power; varying vec2 p; void main() { float r = length(p), k = exp(-r * r * 60.) + .30 * exp(-r * r * 7.) + .35 * exp(-abs(p.x) * 40. - r * 3.) + .35 * exp(-abs(p.y) * 40. - r * 3.); gl_FragColor = vec4(vec3(1., .84, .56) * k * power * smoothstep(1., .55, r), 1.); }';
function strike(brass, cloth) {                             // the thing itself, of whatever stuff it is given
  const body = new THREE.Group(), add = (g, m) => body.add(new THREE.Mesh(g, m)), v2 = list => list.map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(v2([[0, -.0014], [.0188, -.0014], [.02, -.0008], [.02, .0008], [.0189, .0019], [.0168, .0019], [.0160, .0010], [.0159, .0010], [0, .0010]]), 48).rotateX(Math.PI / 2), brass); add(new THREE.TorusGeometry(.0036, .0008, 8, 20).translate(0, .0228, 0), brass);
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(.0095, .066, 2, 14).translate(0, .033, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setXYZ(i, x * (.45 + .55 * ease(y, 0, .012)) + s * (.0010 + y * .13 + .0022 * Math.sin(y * 70 + s)), y + .0245, .0004 + .0014 * Math.sin(y * 95 + s * 1.3) ** 2 + (s > 0 ? .0006 : 0)); } g.computeVertexNormals(); add(g, cloth); }
  return body;
}
// a few glowing motes that rise from it (marks.js), as from any magic thing: one drawing for each, and one picture-free stuff for all of them
const above3 = motesOver([[0, 0, 0]], { many: 12, spread: [.008, .05], up: [.22, .4], wide: [.03, .055] });
function mint() {
  const all = new THREE.Group(), body = strike(brass, cloth), spark = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { size: { value: .06 }, power: { value: 0 } }, vertexShader: sparkVertex, fragmentShader: sparkFragment })); spark.frustumCulled = false; spark.renderOrder = 900; const motes = risers(above3, V.graded);
  all.add(body, spark, motes); all.visible = false; return { all, body, spark, motes, place: null, taken: false, fade: 0, warm: 0 };
}
const tokens = []; let found = 0;                           // the three, made at the first night; how many are in hand
const toThree = (d, z = 0) => new THREE.Vector3(Math.cos(d * Math.PI / 180), z, -Math.sin(d * Math.PI / 180)), upward = new THREE.Vector3(0, 1, 0);
function put(t, place) {                                    // lies flat with its ribbon along turn, or hangs with its face along it
  const { at, turn, hangs } = place, z = hangs ? toThree(turn) : upward, y = hangs ? upward : toThree(turn), x = new THREE.Vector3().crossVectors(y, z), lift = hangs ? .0015 : .0022; t.all.position.set(at[0], at[2], -at[1]).addScaledVector(z, lift); t.all.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); Object.assign(t, { place, taken: false, fade: 0, warm: 0 }); gaze.on = null; gaze.t = 0; t.body.visible = true;
}
const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const fair = lot => new Set(lot.map(p => p.room)).size === lot.length && new Set(lot.map(p => p.area)).size === 2 && lot.every((p, i) => lot.slice(i + 1).every(q => metres(p.at, q.at) >= HUNT.medallions.apart));
function draws(but = []) { let lot; do lot = Array.from({ length: HUNT.medallions.many }, () => POOL[Math.floor(rnd.lay() * POOL.length)]); while (!fair(lot) || lot.some(p => but.includes(p))); return lot; }       // whole lots until one is right, so that every right lot is as likely as any other
function deal(but) { found = 0; count(); const lot = draws(but); while (tokens.length < lot.length) tokens.push(mint()); lot.forEach((p, i) => { put(tokens[i], p); scene.add(tokens[i].all); }); note({ laid: lot.map(p => `${p.room}: ${p.name}`) }); return lot; }

const flat2 = p => Math.hypot(p.at[0] - me.x, p.at[1] - me.y), level = p => me.area === p.area && Math.abs(me.z - p.from[2]) < 1;       // metres over the floor to it; is one on its floor at all?
const lying = () => tokens.filter(t => t.place && !t.taken);
// not through a wall: one can walk straight to where it is in reach, or one sees it
function open(p) { const q = { x: me.x, y: me.y, z: me.z, head: 2 }; areas[me.area].nav.walk(q, p.from[0] - q.x, p.from[1] - q.y); return Math.hypot(p.from[0] - q.x, p.from[1] - q.y) < .35 || glimpse(p.at) >= .4; }
const glint = far => { const { full, gone } = HUNT.medallions.glint; return (1 - ease(far, full, gone)) ** 1.4; };       // the share of its strength at so many metres from the eyes: 1 up to 1.6, .52 at 3, 0 at 5
function shine(now) {
  for (const t of tokens) {
    if (!t.place) continue; const [x, y, z] = t.place.at, far = Math.hypot(x - me.x, y - me.y, z - headUp()); if (t.taken) t.fade = Math.max(0, t.fade - .05); const near = level(t.place) || (me.area === t.place.area && Math.abs(me.z - t.place.from[2]) < 1.9);
    t.all.visible = near && far < 8 && (!t.taken || t.fade > 0) && (t.place.area === 'outside' || me.z < 1.6 && t.place.from[2] < 1.6 || !!files.first.root); if (!t.all.visible) continue;
    const u = t.spark.material.uniforms, turning = V.CALM ? .85 : .78 + .22 * Math.sin(now / 1000 * 2.3 + x * 7) * Math.sin(now / 1000 * .9 + y * 5); u.size.value = Math.max(.055, far * .021); u.power.value = (t.taken ? t.fade : 1) * SPARK * glint(far) * turning * mix(.35 + .65 * ease(far, .5, 1.3), 2, t.warm); t.spark.visible = u.power.value > .002;
    t.warm += ((t === gaze.on ? gaze.t / HUNT.medallions.look : 0) - t.warm) * .15; u.size.value *= 1 + .8 * t.warm;       // it comes up while one looks at it, to twice its strength and nearly twice its breadth
    t.motes.visible = !t.taken && level(t.place) && far <= HUNT.medallions.motes[t.place.area]; if (t.motes.visible) stir(now, V.tall(), HUNT.medallions.motes[t.place.area], V.CALM);
  }
}
const SPARK = .62;                                          // the glint at its strongest, of full white
// The gaze that takes one: from so near it, on its own floor and not through a wall, with its middle near enough the middle of the picture, for two seconds on end. Whoever looks away, steps back or turns to another begins anew.
// Nothing is said and no key is needed. The walls are asked about as the gaze begins and once more as it is fulfilled
const gaze = { on: null, t: 0, wait: 0 }, fore = new THREE.Vector3();       // the one that is looked at; for how long; seconds until a wall is asked about again
function search(dt) {
  const M = HUNT.medallions, e = camera.matrixWorld.elements; fore.set(0, 0, -1).transformDirection(camera.matrixWorld); gaze.wait -= dt;
  let best = null, off = Math.cos(M.cone[renderer.xr.isPresenting ? 'headset' : 'page'] * Math.PI / 180);
  for (const t of tokens) { if (!t.place || t.taken || !level(t.place) || flat2(t.place) > M.take) continue; const [x, y, z] = t.place.at, k = at3.set(x - e[12], z - e[13], -y - e[14]).normalize().dot(fore); if (k > off) { best = t; off = k; } }
  if (best !== gaze.on) { gaze.on = null; gaze.t = 0; if (!best || gaze.wait > 0) return; if (open(best.place)) gaze.on = best; else gaze.wait = .15; return; }
  if (!best || (gaze.t += dt) < M.look) return; gaze.on = null; gaze.t = 0; if (open(best.place)) pick(best);
}
// The one roll of a pickup is an ordinary roll: within 120 s of a manifestation, 20 s of a scare, or while something is there, there is none. The third medallion rolls nothing: once it has been looked at it is day
function pick(t) {
  t.taken = true; t.fade = 1; t.body.visible = false; found++; note({ took: t.place.name, room: t.place.room, found }); count(); show();
  if (found >= HUNT.medallions.many) { night.dawn = true; sought = null; if (ghost?.go === null && ['watcher', 'dark'].includes(ghost.kind)) ghost.left ??= ghost.t; return null; }       // what stands there goes away
  return roll('medallion');
}
// a click or a tap at a point of the page, the trigger where one looks: what lies there, within reach, is taken. true: it was
function touch(px, py) {
  if (night.phase !== 'night' || V.busy || night.dawn) return false; const vr = renderer.xr.isPresenting, from = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), way = vr || px === undefined ? new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld) : new THREE.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(camera).sub(from).normalize();
  let best = null, off = Math.cos((vr ? 20 : 6) * Math.PI / 180); for (const t of lying()) { if (!level(t.place) || flat2(t.place) > HUNT.medallions.reach) continue; const [x, y, z] = t.place.at, k = at3.set(x, z, -y).sub(from).normalize().dot(way); if (k > off && open(t.place)) { best = t; off = k; } }
  if (best) pick(best); return !!best;
}

// ---------------------------------------------------------------- the sight of one taken, and how many are in hand

// The same medallion, larger, held up before the eyes; it stops nothing, and nothing is said. It has its own light and not the night's, and is pressed to the front of the depth, so that no wall
// one stands against cuts through it. It is a thing of the scene like any other: so it comes to both eyes of a headset, and into the picture the apparitions are laid over, without a stroke of its own. The ribbon fades out upwards, for nobody holds it
const THERE = { value: 0 }, before3 = 'gl_Position.z = .01 * gl_Position.z - .99 * gl_Position.w;', held = (fragment, side, there) => new THREE.ShaderMaterial({ transparent: true, side, uniforms: { there: THERE }, vertexShader: swap(tokenVertex, '#include <project_vertex>', `#include <project_vertex>\n${before3}`), fragmentShader: 'uniform float there;\n' + fragment.replace(/, 1\.\); }$/, `, ${there}); }`) });
const sight = new THREE.Group(), sightBody = strike(held(brassFragment, THREE.FrontSide, 'there'), held(clothFragment, THREE.DoubleSide, 'there * smoothstep(.0900, .068, q.y)')), shown = { on: false, t: 0, size: 0 }; sight.add(sightBody); sightBody.position.y = -.031; sightBody.traverse(o => { o.renderOrder = 1650; o.frustumCulled = false; });       // its middle, ribbon and all, is where one looks
function show() { Object.assign(shown, { on: true, t: 0 }); rig.add(sight); hold(1); }
function hold(k) {                                          // k: how much of the way to where the eyes are now. On the page all of it; in a headset it comes along softly, for a thing nailed to the head is unpleasant there
  const S = HUNT.shown, at = shown.t / S.seconds; at3.set(0, 0, -S.ahead).applyQuaternion(camera.quaternion).add(camera.position); sight.position.lerp(at3, k); sight.quaternion.slerp(camera.quaternion, k);
  THERE.value = ease(shown.t, 0, S.rise) * (1 - ease(shown.t, S.seconds - S.gone, S.seconds)); sight.scale.setScalar(S.size * (.92 + .08 * ease(shown.t, 0, S.rise))); sightBody.rotation.y = V.CALM ? -.2 : mix(-.75, .55, at);       // it turns by 75 degrees, slowly, and the light goes over the rose
}
function present(dt) { shown.t += dt; if (shown.t < HUNT.shown.seconds) { hold(renderer.xr.isPresenting ? 1 - Math.exp(-dt * 9) : 1); return; } away(); if (night.dawn) win(); }
function away() { shown.on = false; THERE.value = 0; sight.removeFromParent(); }
// a line in the menu, and in the headset a small plate over its panel. Neither can be chosen
const tally = Object.assign(document.createElement('p'), { id: 'tally' }), plaque = new THREE.Mesh(new THREE.PlaneGeometry(.52, .52 * 150 / 1024), V.graded(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 1024, height: 150 })), transparent: true, depthTest: false, depthWrite: false }))); plaque.material.map.colorSpace = THREE.SRGBColorSpace; plaque.renderOrder = 1701; plaque.frustumCulled = false; plaque.position.set(0, .52 * (229 + 10 + 75) / 1024, 0);       // 229: half the height of the panel with two rows, in its own points
function count() {
  tally.textContent = T('night.found', 'Medallions {n} of {all}', { n: found, all: HUNT.medallions.many }); const c = plaque.material.map.image.getContext('2d'); c.clearRect(0, 0, 1024, 150); c.fillStyle = '#0c1113e8'; c.beginPath(); c.roundRect(0, 0, 1024, 150, 24); c.fill(); c.fillStyle = '#d9d3c6'; c.textBaseline = 'middle'; c.font = '84px Georgia, serif'; c.fillText(tally.textContent, 84, 80); plaque.material.map.needsUpdate = true;
}

// ---------------------------------------------------------------- the sounds (HUNT.md section 7)

// Fetched as the night begins, let go as it ends, and never put among the museum's own: by day the page knows of none of them. Everything goes through the museum's one volume, so Sound off silences it all
const tapes = {}, ringing = new Set(), TAPES = [...Object.values(HUNT.sounds).map(s => s.file), ...Object.values(HUNT.events.list).flatMap(e => e.files ?? [])]; let reel = 0;
function wind() {
  const { ctx } = V.sound, run = ++reel; if (!ctx) return;
  for (const name of TAPES) fetch(`audio/${name}.mp3`).then(r => { if (!r.ok) throw new Error(`${r.status} ${r.statusText}`); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).then(b => { if (run === reel) tapes[name] = b; }).catch(e => console.warn(name, e));
}
function unwind() { reel++; for (const name in tapes) delete tapes[name]; }
// at: where in the house, or null for no place at all; of: the apparition it belongs to and goes along with. null: there is no sound here, or the file has not come yet. The last: into what; the tests have it reckoned beside the clock
function sing(name, { gain, at = null, ref = 1, roll = 1, cut = 0, of = null }, { ctx, master } = V.sound) {
  const buffer = tapes[name]; if (!ctx || !buffer) return null;
  const source = new AudioBufferSourceNode(ctx, { buffer }), level = new GainNode(ctx, { gain }), v = { name, source, level, of, at: null, gain, seconds: buffer.duration, began: ctx.currentTime }; let end = source.connect(level);
  if (cut) end = end.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: cut })); if (at) { v.at = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: ref, rolloffFactor: roll }); lead(v, ...at); end = end.connect(v.at); }
  end.connect(master); source.onended = () => { end.disconnect(); ringing.delete(v); }; source.start(); ringing.add(v); return v;
}
function lead(v, x, y, z) { v.at.positionX.value = x; v.at.positionY.value = z; v.at.positionZ.value = -y; }
function silence(v, seconds = .3) { if (v.ending) return; v.ending = true; const t = V.sound.ctx.currentTime; v.level.gain.setValueAtTime(v.level.gain.value, t); v.level.gain.linearRampToValueAtTime(0, t + seconds); v.source.stop(t + seconds + .02); }
// the three, at the figure
function utter(name, g) { const S = HUNT.sounds[name], P = root(g, g.t); const v = sing(S.file, { gain: S.gain, ref: S.ref, at: [P.x, P.y, P.z + S.up], of: g }); note({ uttered: name, kind: g.kind, t: g.t, away: Math.hypot(me.x - P.x, me.y - P.y), played: !!v }); return v; }
// they go where it goes. The moan runs on into the black, and there the visitor is carried off from under it: it stays at the ears. Whatever else has lost its figure - it was driven off, or left behind a door - breaks off
function follow() {
  for (const v of ringing) {
    if (!v.of) continue; if (v.of === ghost && !(ghost.kind === 'watcher' && ghost.left !== null)) { const P = root(ghost, ghost.t); lead(v, P.x, P.y, P.z + HUNT.sounds.gasp.up); }
    else if (night.phase === 'black' && v.of.held) lead(v, me.x, me.y, headUp()); else silence(v, .15);
  }
}

// ---------------------------------------------------------------- the quiet ones, and their dice

let heard = null, lastHeard = null;                         // the one that sounds now: its name, the seconds it still has, its voice; and the name of the last, which is not called twice running
const above = () => me.area === 'house' && me.z < 1.6;      // is there a floor above?
// why there is none to be now; null: there may be one
const unfit = () => night.phase !== 'night' ? night.phase : night.quiet < HUNT.events.first ? 'too early' : night.dawn ? 'the third medallion' : !V.sound.on ? 'sound off' : !choices.hidden || V.panel.visible ? 'menu' : V.photo.open ? 'photograph' : ghost ? 'something is there' : night.scare > 0 ? 'after a scare' : V.busy ? 'between two areas' : heard ? 'one at a time' : null;
function quietly(dt) {                                      // the clock of them: it goes from the night's first second to its last, whatever else is going on. What it threw, if it threw
  if (heard && (heard.left -= dt) <= 0) { if (heard.name === 'radio') hushRadio(); heard = null; } if (heard && (ghost || night.phase !== 'night')) breakOff();
  const { every } = HUNT.events, was = Math.floor(night.quiet / every + 1e-9); night.quiet += dt; return Math.floor(night.quiet / every + 1e-9) > was ? chance() : null;
}
function breakOff(seconds = .4) { if (!heard) return; if (heard.name === 'radio') hushRadio(seconds); else if (heard.voice) silence(heard.voice, seconds); else if (heard.visual && wash) wash.leaving = true; heard = null; }
function chance() {
  const E = HUNT.events, why = unfit(); if (why) { note({ event: null, why }); return { event: null, why, second: night.quiet }; }
  const first = hear(), won = first < E.odds[me.area]; if (!won) { note({ event: null, first }); return { event: null, first, won, second: night.quiet }; }
  const may = Object.entries(E.list).filter(([name, e]) => e[me.area] > 0 && name !== lastHeard && (!e.above || above()) && (!e.within || Math.hypot(me.x - RADIO[0], me.y - RADIO[1], me.z - RADIO[2]) <= e.within)); let d = hear() * may.reduce((s, [, e]) => s + e[me.area], 0);
  const name = (may.find(([, e]) => (d -= e[me.area]) < 0) ?? may.at(-1))[0]; return { ...occur(name), first, won, second: night.quiet };
}
const RADIO = [-7.589, -3.997, .849];                       // where it stands: RADIO_AT in app.js
// The two that are seen and not heard: the screen dims, or its colour is drawn a share of the way to grey, for a few seconds, easing in and out. A wash over the night's own grade, set every picture
let wash = null;                                            // { kind, t, seconds, leaving }
const GREY = [.299, .587, .114];                            // how much of each colour there is in brightness
function washGrade(dt) {
  if (wash) { wash.t += dt; if (wash.leaving) wash.seconds = Math.min(wash.seconds, wash.t + .3); if (wash.t >= wash.seconds) wash = null; }
  const B = V.mood.now.slice(0, 9), out = B.slice();
  if (wash) {
    const c = HUNT.events.visual[wash.kind], a = Math.max(0, Math.min(1, wash.t / .45, (wash.seconds - wash.t) / .45)), k = a * a * (3 - 2 * a);
    if (wash.kind === 'dim') { const m = 1 - (1 - c.by) * k; for (let i = 0; i < 9; i++) out[i] = B[i] * m; }
    else { const s = 1 - (1 - c.pull) * k, w = [0, 1, 2].map(r => [0, 1, 2].map(col => (r === col ? s : 0) + (1 - s) * GREY[col]));
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out[r * 3 + c] = w[r][0] * B[c] + w[r][1] * B[3 + c] + w[r][2] * B[6 + c]; }       // rows of this multiply the graded colour on the left
  }
  V.GRADE.grade.value.set(...out);
}
// A place for it, 3 to 8 m off: in another room, or with something between, wherever the house or the yard has such a place; else anywhere so far away. overhead: on the floor above
function somewhere(overhead) {
  const E = HUNT.events, { nav } = areas[me.area], e = eyes(), rooms = me.area === 'outside' ? null : HUNT.rooms[overhead || me.z > 1.6 ? 'first' : 'ground'], here = where().room; let spare = null;
  for (let i = 0; i < 300; i++) {                           // from the far corner of the living room only one throw in forty falls into another room
    const a = rnd.hear() * 2 * Math.PI, far = mix(E.from, E.to, rnd.hear()), x = me.x + Math.cos(a) * far, y = me.y + Math.sin(a) * far, room = rooms && within(rooms, x, y); if (rooms && !room) continue;
    if (overhead) return { x, y, z: 2.26, far, room, beyond: true }; const p = { x, y, z: me.z, far, room, beyond: rooms ? room !== here : !straight(nav, e, x, y, me.z) }; if (p.beyond) return p; spare ??= p;
  }
  return overhead ? null : spare ?? { x: me.x + E.from, y: me.y, z: me.z, far: E.from, room: null, beyond: false };
}
// that file at that place, as loud as the table has it; on the floor above the boards have muffled it already
const cast = (e, file, { x, y, z, beyond }, into) => { const E = HUNT.events, wall = beyond && !e.above; return sing(file, { gain: e.gain * (wall ? E.wall.gain : 1), cut: wall ? E.wall.cut : 0, ref: E.from, roll: E.roll, at: [x, y, z + (e.up ?? 0)] }, into); };
function occur(name) {                                      // that one, now, whatever the dice and the bars say. Another that still sounds gives way
  const E = HUNT.events, e = E.list[name]; if (!e) throw new Error(`no such event: ${name}`); if (night.phase !== 'night') return { event: null, why: night.phase }; breakOff(.1); let o;
  if (e.visual) { const v = E.visual[e.visual], seconds = v.seconds; wash = { kind: e.visual, t: 0, seconds }; heard = { name, left: seconds, voice: null, visual: true }; o = { event: name, seconds, visual: e.visual, played: true }; }
  else if (!e.files) { const seconds = mix(...e.seconds, rnd.hear()); radio(seconds); heard = { name, left: seconds + HUNT.radio.swell, voice: null }; o = { event: name, seconds, x: RADIO[0], y: RADIO[1], z: RADIO[2], away: Math.hypot(me.x - RADIO[0], me.y - RADIO[1]), played: V.radio.on }; }
  else {
    const p = e.above && !above() ? null : somewhere(e.above); if (!p) return { event: null, why: 'no floor above' }; const file = e.files[Math.floor(rnd.hear() * e.files.length)], voice = cast(e, file, p), seconds = voice?.seconds ?? 0; if (voice) heard = { name, left: seconds, voice }; o = { event: name, file, seconds, x: p.x, y: p.y, z: p.z + (e.up ?? 0), away: p.far, room: p.room, beyond: p.beyond, played: !!voice };
  }
  lastHeard = name; note(o); return o;
}

// ---------------------------------------------------------------- the radio, as one of the night's incidents

let faint = 0;                                              // seconds it still plays by itself
// Very faintly, for so many seconds: the waltzes, from the set in the living room. Sound off silences it like everything else
function radio(seconds = 8) { if (night.phase !== 'night' || !(seconds > 0)) return false; faint = seconds; V.tune(true, 0, HUNT.radio.loud, HUNT.radio.swell); note({ radio: seconds }); return true; }
function hushRadio(swell = HUNT.radio.swell) { faint = 0; if (V.radio.on) V.tune(false, 0, 0, swell); }

// ---------------------------------------------------------------- the attack's end: black, silence, and the foot of the hill

function carry(dt) {
  if (!night.black) {
    const { file, gain } = HUNT.sounds.melody; note({ uttered: 'melody', played: !!sing(file, { gain }) });      // the small sad air begins with the black, and the black holds as long as it lasts. Nothing else is heard in it, for outside there is no step and no clock
    if (files.outside.root) toHill(); else V.load('outside').then(toHill, e => { console.error(e); V.put('house', V.doors[1].at); night.placed = true; });       // not there yet: the bar shows on the black. If it cannot be had, one wakes in the entry
  }
  night.black += dt; if (night.black >= HUNT.attack.black && night.placed) Object.assign(night, { phase: 'back', back: 0, placed: false });
}
const hillPlace = () => { const { x, y, z, to } = HUNT.hill; return { x, y, z, yaw: Math.atan2(-(to[0] - x), to[1] - y), pitch: Math.atan2(to[2] - z - me.eyeHeight, Math.hypot(to[0] - x, to[1] - y)) }; };
function toHill() { if (night.phase !== 'black') return; V.put('outside', hillPlace()); Object.assign(spot, { room: 'road', area: 'outside' }); night.placed = true; }

// ---------------------------------------------------------------- the opening card

const CARD = ['There are strange things walking the house. You may finish your quest without even seeing one, but if you do, know that they are mostly harmless.. mostly.', 'Three medallions lie hidden, in the house and about the yard. Find them all and the night will end.'];       // the English; the first is the owner's, word for word. What is said is in content/ui.json, night.*
const said = () => [T('night.owner', CARD[0]), T('night.quest', CARD[1])];
const element = (tag, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e; };
const card = element('dialog', { id: 'card' }, ...CARD.map(() => element('p')), element('div', {}, element('button', { type: 'button', id: 'cardon' }), element('small', { className: 'mouse' })));
card.querySelector('button').addEventListener('click', () => goOn()); card.addEventListener('close', () => goOn()); document.body.append(card);       // Esc closes it as well
// the headset does not see the page: there it hangs in the room, a little more than a metre before the visitor, and either trigger goes on
const sign = new THREE.Mesh(new THREE.PlaneGeometry(.92, .92 * 560 / 1024), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(element('canvas', { width: 1024, height: 560 })), transparent: true, depthTest: false, depthWrite: false })); sign.renderOrder = 1720; sign.frustumCulled = false; sign.material.map.colorSpace = THREE.SRGBColorSpace;
function letter() {
  const c = sign.material.map.image.getContext('2d'); c.clearRect(0, 0, 1024, 560); c.textAlign = 'left'; c.fillStyle = '#0c1113e8'; c.beginPath(); c.roundRect(0, 0, 1024, 560, 24); c.fill(); c.fillStyle = '#c9c2b4'; c.font = '38px Georgia, serif'; let y = 84;
  for (const text of said()) { let line = ''; for (const word of text.split(' ')) { if (c.measureText(line + word).width > 904) { c.fillText(line.trim(), 60, y); y += 53; line = ''; } line += word + ' '; } c.fillText(line.trim(), 60, y); y += 53 + 26; }
  c.fillStyle = '#2b3a40'; c.beginPath(); c.roundRect(60, 446, 210, 74, 10); c.fill(); c.fillStyle = '#e4ddcf'; c.textAlign = 'center'; c.fillText(T('night.on', 'Go on'), 165, 495); sign.material.map.needsUpdate = true;
}
function openCard() {
  night.phase = 'card'; guest.still = stand; V.keys.clear();
  if (renderer.xr.isPresenting) { const h = camera.position, w = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), a = Math.atan2(-w.x, -w.z); sign.position.set(h.x - Math.sin(a) * 1.25, h.y - .08, h.z - Math.cos(a) * 1.25); sign.rotation.set(0, a, 0); rig.add(sign); }
  else { V.freeMouse(); card.showModal(); }
}
let stood = 0;                                              // pictures drawn under the card
function stand() { if (++stood === 3) warm(); shine(0); renderer.render(scene, camera); }       // the house waits: it is drawn, and nothing in it moves
function goOn() {
  if (night.phase !== 'card') return; guest.still = null; night.phase = 'night'; last = performance.now(); sign.removeFromParent(); if (card.open) card.close(); warm();
  if (!renderer.xr.isPresenting) { renderer.domElement.focus(); if (V.mouseHeld) V.lock(); }
}
// every shader once, under the card, so that nothing stumbles when the first of them comes: a picture of each kind, painted over in the same breath
let cold = true;
function warm() {
  if (!cold) return; cold = false; const e = eyes(), was = ghost, lit = tokens.map(t => t.all.visible); for (const kind of ['smear', 'watcher']) { ghost = { kind, t: 1, go: null, flare: null, left: null, born: 0, at: { x: e.x + 1, y: e.y, z: me.z }, way: [{ x: e.x + 1, y: e.y, z: me.z, body: 0, hem: 0, eye: e }] }; draw(); }
  ghost = was; sees({ x: e.x + 1, y: e.y, z: me.z }); const t = tokens[0]; THERE.value = .01; sight.position.set(0, 0, -.5).applyQuaternion(camera.quaternion).add(camera.position); sight.scale.setScalar(1); rig.add(sight); if (t) { const p = t.all.position.clone(); t.all.position.set(0, 0, -1).applyMatrix4(camera.matrixWorld); t.all.visible = t.spark.visible = t.motes.visible = true; renderer.render(scene, camera); t.all.position.copy(p); t.all.visible = lit[0]; } away(); renderer.render(scene, camera);
}

// ---------------------------------------------------------------- the beginning and the end

const style = element('link', { rel: 'stylesheet', href: new URL('haunt.css', import.meta.url).href }), styled = new Promise(done => { style.onload = style.onerror = done; }); document.head.append(style); await styled;
const choices = document.getElementById('choices'), way = element('button', { type: 'button', id: 'endnight' }, element('span'), ' ', element('kbd', { textContent: 'Shift H' })); way.setAttribute('aria-keyshortcuts', 'Shift+H'); way.addEventListener('click', () => end());
const ROWS = [['sound', () => T('menu.sound', 'Sound'), () => V.hush()], ['endnight', () => T('night.end', 'End the night'), () => end()]];       // all there is on the headset's panel
// its words, in the tongue of the museum as the night begins. The menu does not offer the other one out here; should it be changed all the same, they follow
function reword() { const all = said(); card.querySelectorAll('p').forEach((p, i) => { p.textContent = all[i]; }); card.setAttribute('aria-label', T('night.before', 'Before you go on')); card.querySelector('button').textContent = T('night.on', 'Go on'); card.querySelector('small').textContent = T('night.keys', 'Shift+H ends the night'); way.firstChild.textContent = ROWS[1][1](); letter(); count(); }
onSpeak(() => { if (guest.asleep) reword(); });

// the night, where the visitor stands: a new game
export function begin({ seed, card: first = true } = {}) {
  if (guest.asleep || !V.walking) return false; reseed(seed); V.shutMenu(false); V.panel_(false); if (V.radio.on) V.tune(false);
  Object.assign(guest, { asleep: true, step, draw, touch, end, goOn, choices: ROWS }); document.body.classList.add('haunted'); choices.prepend(tally); choices.append(way); V.panel.add(plaque); wind(); V.wear('night'); mood.t = .9999;       // no dusk: the next picture is night
  STIR.gold.value.set(...GOLD).applyMatrix3(new THREE.Matrix3().set(...mood.to.slice(0, 9)).invert());       // the motes stay golden in it: what the night takes from every colour is given to theirs beforehand
  Object.assign(night, { phase: 'night', rest: 0, scare: 0, linger: 0, black: 0, back: 0, placed: false, quiet: 0, dawn: false }); ghost = sought = heard = lastHeard = null; black = 0; log.length = 0; Object.assign(spot, { room: roomAt(me.area, me.x, me.y, me.z), area: me.area }); last = performance.now(); stood = 0;
  deal(); reword(); V.lay(); V.seek(); V.label(); if (first) openCard(); else warm(); return true;
}
// day again where one stands, and all of this gone at once: what is there, what lies hidden, the card, the faint radio. The look alone takes the museum's own 0.8 s, for full daylight in one picture would be a blow to the eyes
function leave(phase) {
  if (!guest.asleep) return; if (night.phase === 'black' && !night.placed && files.outside.root) toHill(); if (ghost?.held || night.phase === 'black' || night.phase === 'back') V.busy = false;
  ghost = sought = heard = null; wash = null; black = 0; night.phase = phase; night.dawn = false; note({ [phase]: true }); setLamp(1); hushRadio(.25); for (const v of ringing) silence(v, .25); unwind(); away(); gaze.on = null; STIR.gold.value.set(...GOLD); for (const t of tokens) { t.place = null; t.all.removeFromParent(); }
  Object.assign(guest, { asleep: false, step: null, draw: null, still: null, touch: null, end: null, goOn: null }); V.shutMenu(); V.panel_(false); guest.choices = null; way.remove(); tally.remove(); plaque.removeFromParent(); sign.removeFromParent(); if (card.open) card.close(); document.body.classList.remove('haunted');
  for (const t of [house, asked, told, ...Object.values(rt), ...prints]) t.dispose(); shape.w = 0;       // pictures as large as the screen, and by day nobody needs them; three.js makes them anew for the next night
  V.wear('day'); V.lay(); V.seek(); V.label(); if (!renderer.xr.isPresenting && !document.activeElement?.closest('dialog')) renderer.domElement.focus();
}
const end = () => leave(night.dawn ? 'won' : 'off');       // Shift+H, or the menu's row; with the third in hand it is won all the same
const win = () => leave('won');                             // the third medallion, once it has been looked at: nothing more is rolled, nothing waits

// ---------------------------------------------------------------- for test/hunt.mjs and for trying things out: venset.hunt in the console. Nobody is told of it in the house

//   await venset.haunting(); venset.hunt.begin({ seed: 1, card: false }); await venset.hunt.go('living'); venset.hunt.force('watcher')
const STARTS = { door: [1.3, -5.46, -.39, -90, 0, 1], house: null, outside: null, hill: null, veranda: null, living: [-2.2, -1.4, 0, 100, 0], kitchen: [2.4, -1.2, 0, 200, 0], entry: [-.2, 1.2, 0, 180, 0], hall: [.9, -1, 0, 90, 0], utility: [2, -4.2, 0, 160, 0], landing: [.9, -3.3, 2.27, 90, 0], storage: [-1.7, -2.7, 2.26, 90, 0], rose: [.3, -2, 2.24, 0, 0], red: [2, -3.1, 2.2, -80, 0] };
async function go(name) {                                   // any of these, or x,y,z,yaw,pitch in metres and degrees, with ,1 at the end for the yard
  const p = STARTS[name] ?? (name.includes(',') ? name.split(',').map(Number) : null), out = ['outside', 'hill', 'veranda'].includes(name) || (p && p[5] === 1);
  if (out) await V.load('outside'); else if (p && p[2] > 1) await V.load('first');
  if (name === 'hill') V.put('outside', hillPlace());
  else if (name === 'outside') V.put('outside', V.doors[0].at); else if (name === 'veranda') V.put('outside', V.doors[2].at); else if (!p) V.put('house', V.doors[1].at); else V.put(out ? 'outside' : 'house', { x: p[0], y: p[1], z: p[2], yaw: (p[3] ?? 0) * Math.PI / 180, pitch: (p[4] ?? 0) * Math.PI / 180 });
  Object.assign(spot, { room: roomAt(me.area, me.x, me.y, me.z), area: me.area }); return where();
}
function force(kind) {                                      // now, whatever the dice and the cooldown say, behind the visitor's back too; the whole search in one go. null: there is no place for it here
  if (!(kind === 'smear' || kind in TREAT)) throw new Error(`no such manifestation: ${kind}`); if (night.phase !== 'night') return null; ghost = null; sought = { kind, again: 0, list: null, anywhere: true }; seek(0, 1e3); sought = null; return active();
}
// playtesting (owner, 2026-12-29): 1 to 4 while the night is on call the four kinds at once - the smear, then the white, the grey and the black in the order they were designed.
// Before the visitor's eyes if there is a place there; failing that, wherever there is one, as force() does
const ONES = ['smear', 'frightened', 'watcher', 'dark'];
function atOnce(kind) {
  if (night.phase !== 'night') return null; ghost = null; sought = { kind, again: 0, list: null }; seek(0, 1e3);
  if (ghost) { sought = null; return active(); }
  sought = null; return force(kind);
}
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || night.phase !== 'night') return;
  const k = /^Digit([1-4])$/.exec(e.code); if (!k) return; e.preventDefault(); atOnce(ONES[+k[1] - 1]);
});
const active = () => { const g = ghost; if (!g) return null; const P = g.kind === 'smear' ? g.at : root(g, g.t), e = eyes(); return { kind: g.kind, t: g.t, go: g.go, flare: g.flare, left: g.left, held: g.held, room: g.room, tier: g.tier, first: g.far, x: P.x, y: P.y, z: P.z, yaw: P.yaw, away: Math.hypot(e.x - P.x, e.y - P.y), light: g.kind === 'smear' ? null : light(g, g.t) }; };
const told_ = t => ({ name: t.place.name, room: t.place.room, area: t.place.area, at: t.place.at, from: t.place.from, taken: t.taken });
V.hunt = {
  HUNT, HOUSE, TREAT, N, POOL, night, log, CARD, begin, force, roll, toss, where, win, end, go, roomAt, root, sees, glimpse, glint, radio, tokens, fair, GONE, SHOCK, QUICK, LUNGE, RUSH, PASS, SPARK, tapes, TAPES, ringing, shown, sight, plaque, unfit, somewhere, sing, cast, show, late, oddsAt, personsAt, gaze,
  get seed() { return rnd.seed; }, get active() { return active(); }, get sought() { return sought?.kind ?? null; }, get black() { return black; }, get faint() { return faint; },
  // the medallions: the three places of this game; how many are in hand; the nearest that still lies in this part, with its metres; take: that one, or by its number; place: three others, from a number; draws: a lot on paper only
  get places() { return tokens.filter(t => t.place).map(told_); }, get found() { return found; },
  here() { const t = lying().filter(t => t.place.area === me.area).sort((a, b) => flat2(a.place) - flat2(b.place))[0]; return t ? { ...told_(t), away: flat2(t.place), open: level(t.place) && open(t.place) } : null; },
  take(i) { if (night.phase !== 'night') return null; const t = i === undefined ? lying().sort((a, b) => (a.place.area !== me.area) - (b.place.area !== me.area) || flat2(a.place) - flat2(b.place))[0] : tokens[i]; if (!t || t.taken) return null; const { name } = t.place; return { took: name, roll: pick(t), found }; },
  place(seed) { if (night.phase === 'off' || night.phase === 'won') return null; rnd.lay = dice(seed); return deal().map(p => p.name); }, draws(seed, n = 1) { const was = rnd.lay; rnd.lay = dice(seed); const all = Array.from({ length: n }, () => draws().map(p => POOL.indexOf(p))); rnd.lay = was; return all; },
  lay(i, name, room) { put(tokens[i], POOL.find(p => p.name === name && (!room || p.room === room))); shine(performance.now()); return told_(tokens[i]); },       // that one there, for the proofs and the pictures
  // looks on for so many seconds, as one stands and looks now, without waiting for them; says how long that one has been looked at then, 0 once it is taken
  look(seconds) { for (let s = seconds; s > 1e-9; s -= .02) search(Math.min(.02, s)); return gaze.t; },
  // the quiet sounds. event: that one, at once, whatever else is; events: lets their clock run on by so many seconds, with the dice told beforehand, and says what it threw; sounding: the one that is heard now
  event: occur, events(seconds, ...dice) { rnd.foretold = dice; const all = []; for (let s = seconds; s > 1e-9; s -= .25) { const r = quietly(Math.min(.25, s)); if (r) all.push(r); } rnd.foretold = []; return all; }, get sounding() { return heard && { name: heard.name, left: heard.left }; }, get wash() { return wash && { kind: wash.kind, t: wash.t, seconds: wash.seconds, leaving: !!wash.leaving }; },
  cooldown(s = 0) { night.rest = s; }, clear() { ghost = sought = null; wash = null; }, told(...values) { rnd.told = values; }, pass(seconds) { for (let s = seconds; s > 0; s -= 1) if (night.phase === 'night') time(Math.min(1, s)); },
  // holds the living manifestation at a second of its life; the same second is the same picture. null lets it live on. come: when it is to begin to come, or the frightened one to flare
  still(t, come = null) { const g = ghost; if (!g) return null; if (t === null) { g.still = false; return active(); } const { x, y, z, body } = g.way[0]; Object.assign(g, { still: true, t: 0, go: null, flare: null, left: null, rushed: false, turn: 0, at: { x, y, z }, way: [{ x, y, z, body, hem: body, eye: eyes() }] }); if (come !== null) { live(g, Math.min(t, come)); if (t >= come) g[g.kind === 'frightened' ? 'flare' : 'go'] = come; } live(g, t); g.t = t; return active(); },
  // how much of what the figure covers in the last picture is not hidden by anything
  unhidden() { const { width: w, height: h } = rt.fig, b = new Uint16Array(w * h * 4), cover = u => { UNCUT.value = u; renderer.getClearColor(ink); const a = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(rt.fig); renderer.render(figure, camera); renderer.readRenderTargetPixels(rt.fig, 0, 0, w, h, b); renderer.setRenderTarget(null); renderer.setClearColor(ink, a); let s = 0; for (let i = 1; i < b.length; i += 4) s += THREE.DataUtils.fromHalfFloat(b[i]); return s; }; const cut = cover(0), whole = cover(1); return whole ? cut / whole : 0; },
};
