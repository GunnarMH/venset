// Venset, the walkable house. Plain modules, no build step; how it fits together is in VIEWER.md, the three files and their compressed pictures in LITE.md, the photographs to stand in PHOTOGRAPHS.md, night, old time and the dust MODES.md, the one menu MENU.md, steps, creaks, the radio and the wall clock AUDIO.md, the haunted night HUNT.md, the side quests and the album on the kitchen table SIDEQUESTS.md, the framed cards and the rings of light that mark them in the yard CARDS.md, the words in two tongues CONTENT.md.
import * as THREE from './vendor/three.module.js';
import { GLTFLoader, KTX2Loader, MeshoptDecoder } from './vendor/loaders.js';
import { Nav, BODY } from './nav.js';
import { makeAlbum } from './album.js';
import { makeMarks, stir, RING } from './marks.js';
import { T, W, LANG, speak, other, onSpeak, missing } from './words.js';      // T: the words of a key in content/ui.json, with the English beside it should the file not have it; W: those of a card or a photograph

const $ = id => document.getElementById(id);
const canvas = $('view'), start = $('start'), walkButton = $('walk'), vrButton = $('vr');
const ASSETS = document.querySelector('meta[name=assets]').content;
$('asleep').remove();

const WALK = { house: 1.15, outside: 1.7 }, RUN = 2.2;      // m/s, and how many times faster with Shift
const RAD = Math.PI / 180;
const timing = {};                                          // milliseconds after the page was asked for
const mark = k => { timing[k] ??= Math.round(performance.now()); };
const pause = () => new Promise(r => setTimeout(r));
const HAND = matchMedia('(pointer: coarse)').matches;       // a phone, a tablet or a headset: less memory, smaller caches
const damp = (from, to, rate, dt) => to + (from - to) * Math.exp(-rate * dt);

// ---------------------------------------------------------------- the renderer and what is always there

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) { fail(T('fail.webgl', 'This computer or browser cannot show 3D pictures (WebGL 2 is missing or switched off).'), e); }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NoToneMapping;                 // the light is painted in
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.info.autoReset = false;

// three.js leaves out what lies outside the picture by a ball round each mesh; a box fits a wall or a shelf far better
const ball = THREE.Frustum.prototype.intersectsObject, box = new THREE.Box3();
THREE.Frustum.prototype.intersectsObject = function (o) { const b = o.geometry?.boundingBox; return ball.call(this, o) && (!b || this.intersectsBox(box.copy(b).applyMatrix4(o.matrixWorld))); };

// The look of the house: day as it was painted, night, or an old photograph (MODES.md). A look is a handful of numbers, made into one matrix that every
// material lays on its finished sRGB colour. A matrix gives the same whether it comes before or after glass, dust and veil are laid over what lies behind them.
// lift: the lamp about the visitor, how much brighter a thing is right before the eyes; dark: how far the sky picture has turned into a night sky.
const LOOKS = {
  day: { exposure: 1, saturation: 1, sepia: 0, tint: [1, 1, 1], dust: .35, lift: 0, dark: 0 },
  night: { exposure: .34, saturation: .6, sepia: 0, tint: [.82, 1, 1.2], dust: .55, lift: .9, dark: 1 },
  old: { exposure: .97, saturation: .32, sepia: .68, tint: [1, 1, 1], dust: 1, lift: 0, dark: 0 },
};
const PAPER = [1.16, .94, .68], GREY = [.299, .587, .114], LOOK_SECONDS = .8;       // what white and grey become in full sepia; how much each colour counts for brightness
const REACH = 1.6, NIGHT_SKY = { land: [.015, .03, .068], air: [.15, .26, .46] };       // metres at which the lamp has lost half its lift; the colours on the screen of the darkest and the palest in the night sky
const GRADE = { grade: { value: new THREE.Matrix3() } };    // the one uniform all materials share
const LAMP = { eye: { value: new THREE.Vector3() }, lamp: { value: new THREE.Vector2(REACH, 0) } };       // shared by all that stands in house and yard: where the eyes are; reach and lift
const DUSK = { night: { value: 0 }, land: { value: new THREE.Vector3(...NIGHT_SKY.land) }, air: { value: new THREE.Vector3(...NIGHT_SKY.air) } };       // shared by the two skies, the one in the windows and the one over the yard
// as: 'lit' also gets the lamp, 'sky' its own night, which takes the place of the grade; all else (photographs, marks, dust, plate, lid, veil) the grade alone.
const graded = (material, as = 'plain') => {
  material.customProgramCacheKey = () => as;                // or three.js would take the three for one shader
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, GRADE, as === 'lit' && LAMP, as === 'sky' && DUSK); let head = 'uniform mat3 grade;\n', end = 'gl_FragColor.rgb = grade * gl_FragColor.rgb;';
    if (as === 'lit') {
      shader.vertexShader = 'varying vec3 here;\n' + shader.vertexShader.replace('#include <project_vertex>', '$&\nhere = (modelMatrix * vec4(transformed, 1.)).xyz;');
      head += 'uniform vec3 eye; uniform vec2 lamp; varying vec3 here;\n'; end += ' vec3 off = (here - eye) / lamp.x; gl_FragColor.rgb *= 1. + lamp.y / (1. + dot(off, off));';
    }
    // brightness weighed by blue, so that leaves and grass fall dark and air and water stay pale
    if (as === 'sky') { head += 'uniform float night; uniform vec3 land, air;\n'; end = 'vec3 day = gl_FragColor.rgb; gl_FragColor.rgb = mix(grade * day, mix(land, air, pow(dot(day, vec3(.2, .2, .6)), 1.5)), night);'; }
    shader.fragmentShader = head + shader.fragmentShader.replace(/}\s*$/, end + ' }');
  };
  return material;
};
const recipe = ({ exposure, saturation, sepia, tint, dust, lift, dark }) => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => exposure * tint[r] * ((1 - sepia) * (saturation * (r === c) + (1 - saturation) * GREY[c]) + sepia * PAPER[r] * GREY[c]))).concat(dust, lift, dark);       // nine numbers row by row, then the dust, the lamp and the night sky
const mood = { name: 'day', now: recipe(LOOKS.day), from: null, to: null, t: 1 };
function wear(name) {
  Object.assign(mood, { name, from: mood.now, to: recipe(LOOKS[name]), t: 0 });
  for (const k of ['night', 'old']) $(k).setAttribute('aria-pressed', k === name); if (panel.visible) paint();
}
const wearOr = name => wear(mood.name === name ? 'day' : name);        // the key or row of the look one has takes it off
function ease(dt) {
  if (mood.t >= 1) return; mood.t = Math.min(1, mood.t + dt / LOOK_SECONDS); const k = mood.t * mood.t * (3 - 2 * mood.t);
  mood.now = mood.to.map((v, i) => mood.from[i] + (v - mood.from[i]) * k); GRADE.grade.value.set(...mood.now.slice(0, 9)); LAMP.lamp.value.y = mood.now[10]; DUSK.night.value = mood.now[11];
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, .05, 200);
camera.rotation.order = 'YXZ';
const rig = new THREE.Group();                              // stands on the floor under the visitor; turned only in VR
rig.add(camera); scene.add(rig);
scene.onBeforeRender = (_, __, eyes) => { LAMP.eye.value.setFromMatrixPosition(eyes.matrixWorld); };       // the lamp goes where the picture is taken from; in a headset one lamp for both eyes

// The sky is read straight from the equirect picture for every pixel: no cube map, no loss of sharpness.
// u = 0.5 looks along +x of the house and +y (glTF -z) lies a quarter to the left, as world.json records.
const sky = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), graded(new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { ground: { value: null }, first: { value: null }, up: { value: 0 } },
  vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 d; uniform sampler2D ground, first; uniform float up;
    void main() {
      vec3 n = normalize(d); vec2 uv = vec2(atan(n.z, n.x) / 6.28318530718 + .5, .5 - asin(clamp(n.y, -1., 1.)) / 3.14159265359);
      gl_FragColor = vec4(mix(texture2D(ground, uv).rgb, texture2D(first, uv).rgb, up), 1.);
      #include <colorspace_fragment>
    }`,
}), 'sky'));
sky.frustumCulled = false; sky.renderOrder = 1000; sky.visible = false; scene.add(sky);

// a dark sheet before the eyes, for the change of area; drawn in the scene so that it works in the headset too
const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), graded(new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { a: { value: 0 } },
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: 'uniform float a; void main() { gl_FragColor = vec4(.02, .025, .022, a); }',
})));
veil.frustumCulled = false; veil.renderOrder = 2000; veil.visible = false; scene.add(veil);

function resize() { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 78 : 65; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// A photograph to stand in: one shell per eye, read for every pixel like the sky and seen from its middle wherever the head goes, so that far things
// lie far away and near things stand apart only by what the two lenses saw. The screen gets the left eye; layers 1 and 2 are the eyes of a headset.
const shells = ['L', 'R'].map(() => {
  const m = new THREE.Mesh(sky.geometry, graded(new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { picture: { value: null }, turn: { value: new THREE.Matrix3() }, a: { value: 0 } },
    vertexShader: sky.material.vertexShader,
    fragmentShader: `varying vec3 d; uniform sampler2D picture; uniform mat3 turn; uniform float a;
      void main() {
        vec3 n = normalize(turn * d); vec2 uv = vec2(atan(n.x, n.z) / 6.28318530718 + .5, .5 - asin(clamp(n.y, -1., 1.)) / 3.14159265359);
        gl_FragColor = vec4(texture2D(picture, uv).rgb, a);
        #include <colorspace_fragment>
      }`,
  })));
  m.frustumCulled = false; m.renderOrder = 1500; m.visible = false; scene.add(m); return m;
});

// the marks on the floor where the camera stood: a thin ring and a soft dot that breathe a little and fade with distance
const glow = graded(new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { breath: { value: 1 } },
  // in the yard the ring is measured as if it lay up to .9 m nearer the eye, so that grass does not hide it and a wall still does
  vertexShader: `attribute float grass; varying vec2 p; varying float far;
    void main() {
      p = position.xz; vec4 w = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); far = length(w.xyz); gl_Position = projectionMatrix * w;
      vec4 q = projectionMatrix * vec4(w.xyz * (1. - grass * min(.32, .9 / far)), 1.); gl_Position.z = mix(gl_Position.z, q.z / q.w * gl_Position.w, grass); far *= 1. - .4 * grass;
    }`,
  fragmentShader: `varying vec2 p; varying float far; uniform float breath;
    void main() {
      float r = length(p), e = fwidth(r), k = (r - .12) / .032;
      float ring = 1. - smoothstep(.005, .009 + e, abs(r - .12)), spot = 1. - smoothstep(.006, .034 + e, r);
      gl_FragColor = vec4(1., .95, .84, min(1., max(ring * .95, spot * .8) + .32 * exp(-k * k)) * breath * mix(1., .3, smoothstep(2.5, 9., far)));
    }`,
}));
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Dust in the air of the rooms, in every look (faintest by day, full in old time, the owner's word 2026-12-28): each mote has its place in the house and strays a
// little round it, reckoned on the graphics card; nothing here knows of the visitor. ROOMS: the free air, read off the model in house metres, x0, x1, y0, y1, z0, z1; what still falls into a cupboard is hidden by it.
const ROOMS = [
  [-7.9, -1.4, -4, -.4, .3, 2.1], [-.9, 1.1, -3.9, -2.3, .2, 1.9], [-1.2, 1, -1.25, -.2, .2, 2], [-1.7, .95, .25, 1.7, .2, 2],       // living room, by the stove, hall, entry
  [1.55, 4.3, -3.55, -.2, .2, 1.95], [.5, 3, -5.55, -4.55, .2, 1.85], [1.6, 3, -6.25, -5.55, .2, 1.85], [3.5, 4.55, -6.05, -4.6, .2, 1.85],       // kitchen, utility room in two, bathroom
  [-4.4, -1.4, -3.95, -.4, 2.5, 4], [-.85, 1.1, -2.1, -.25, 2.5, 4], [-.85, 1.1, -3.85, -2.7, 2.5, 4], [1.6, 4.3, -3.5, -.25, 2.5, 4],       // storage, rose bedroom, landing, red bedroom
];
const MOTES = 700, motes = (() => {
  let seed = 1938; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, size = ([a, b, c, d, e, f]) => (b - a) * (d - c) * (f - e), all = ROOMS.reduce((n, r) => n + size(r), 0), at = new Float32Array(MOTES * 3), own = new Float32Array(MOTES * 4);
  for (let i = 0; i < MOTES; i++) {
    let n = rnd() * all, k = 0; while (k < ROOMS.length - 1 && (n -= size(ROOMS[k])) > 0) k++; const [a, b, c, d, e, f] = ROOMS[k];
    at.set([a + (b - a) * rnd(), e + (f - e) * rnd(), -c - (d - c) * rnd()], i * 3); own.set([rnd(), rnd(), rnd(), .002 + .003 * rnd() ** 2], i * 4);       // three numbers for its way, and its breadth: 2 to 5 mm
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('own', new THREE.BufferAttribute(own, 4));
  const m = new THREE.Points(g, graded(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, dust: { value: 0 }, tall: { value: 720 } },
    // never smaller than three pixels, but then fainter; and none right before the eyes
    vertexShader: `attribute vec4 own; uniform float time, dust, tall; varying float a;
      void main() {
        vec3 s = own.xyz * 6.2832; float t = time * (.7 + .6 * own.y);
        vec3 way = vec3(.09 * sin(t * .23 + s.x) + .04 * sin(t * .41 + s.y), .05 * sin(t * .19 + s.z) + .02 * sin(t * .37 + s.x), .09 * cos(t * .21 + s.y) + .04 * sin(t * .43 + s.z));       // at most .2 m
        vec4 v = viewMatrix * modelMatrix * vec4(position + way, 1.); gl_Position = projectionMatrix * v;
        float wide = 2. * own.w * projectionMatrix[1][1] * tall * .5 / max(.05, -v.z); gl_PointSize = max(3., wide);
        a = dust * (.45 + .55 * min(1., wide / 3.)) * smoothstep(.2, .7, -v.z) * (.75 + .25 * sin(t * .9 + s.z));
      }`,
    fragmentShader: 'varying float a; void main() { float r = 2. * length(gl_PointCoord - .5); gl_FragColor = vec4(1., .96, .88, a * (1. - smoothstep(.1, 1., r))); }',
  })));
  m.name = 'dust'; m.frustumCulled = false; m.renderOrder = 11; m.visible = false; scene.add(m); return m;
})();
function drift(now) {
  const u = motes.material.uniforms; u.dust.value = mood.now[9]; motes.visible = u.dust.value > 0 && me.area === 'house' && !!files.ground.root && !photo.full; if (!motes.visible) return;
  if (!CALM) u.time.value = now / 1000; u.tall.value = tall();
}
const tall = () => renderer.xr.isPresenting && renderer.xr.getCamera().cameras[0]?.viewport.w || canvas.height;       // how many lines the picture has, in a headset each eye's
// the motes that rise from the rings of the yard's cards: nothing is done for them unless one of the rings is near enough
function glimmer(now) {
  const m = card.marks; if (!m?.visible) return; let near = false; for (const p of m.places) if (Math.hypot(p.x - me.x, p.y - me.y, p.z - me.foot - me.eye) < RING.reach) { near = true; break; }
  m.motes.visible = near; if (near) stir(now, tall(), RING.reach, CALM);
}

// what the headset shows instead of the page: a small plate before the visitor, a little below the eyes; at a mark the round button without words, in a photograph its caption
const plate = new THREE.Mesh(new THREE.PlaneGeometry(.6, .15), graded(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 1024, height: 256 })), transparent: true, depthTest: false, depthWrite: false })));
plate.material.map.colorSpace = THREE.SRGBColorSpace; plate.rotation.order = 'YXZ'; plate.renderOrder = 1600; plate.visible = false; plate.frustumCulled = false; scene.add(plate);
canvas.addEventListener('webglcontextlost', () => fail(T('fail.memory', 'The graphics card dropped the house, most likely for want of memory. Close other programs and load the page again.')));

// ---------------------------------------------------------------- loading

function fail(text, error) {
  start.classList.remove('gone'); $('progress').className = 'failed'; $('progress').querySelector('span').textContent = text; delete $('progress').querySelector('span').dataset.t;
  walkButton.disabled = true; throw error ?? new Error(text);
}

// the bar on the start page, or the small one while walking. words: a function, so that the line can be said again when the tongue is changed meanwhile
let telling = [];
function progress(share, words) {
  const box = start.classList.contains('gone') ? $('loading') : $('progress');
  if (box === $('loading')) box.hidden = share >= 1; else box.classList.toggle('done', share >= 1);
  const line = box.querySelector('span'); telling = [line, words]; delete line.dataset.t; box.querySelector('progress').value = share; line.textContent = words();
}

// a line that breaks, or a small server that is busy for a moment, gets a second and a third try
async function bytes(file, told) {
  for (let n = 0; ; n++) try { return await fetched(file, told); } catch (e) { if (n === 2 || !(e instanceof TypeError)) throw e; await new Promise(r => setTimeout(r, 400 * (n + 1))); }
}
async function fetched(file, told = () => {}) {
  const r = await fetch(file);
  if (!r.ok) throw new Error(`${file}: ${r.status} ${r.statusText}`);
  let all = new Uint8Array(+r.headers.get('content-length') || 1 << 20), got = 0; const total = +r.headers.get('content-length') || 0;       // straight into its final place: the file lies in memory only once
  for (const reader = r.body.getReader(); ;) {
    const { done, value } = await reader.read(); if (done) break;
    if (got + value.length > all.length) { const more = new Uint8Array(Math.max(got + value.length, all.length * 2)); more.set(all.subarray(0, got)); all = more; }       // a host that packs the file once more tells too small a length
    all.set(value, got); got += value.length; told(total ? Math.min(1, got / total) : 0);
  }
  return got === all.length ? all.buffer : all.buffer.slice(0, got);
}

// The pictures come as KTX2 (Basis Universal). Workers turn them into what this graphics card keeps compressed: ASTC and ETC2 on
// phones, headsets and Macs, BC7 on PCs. A card that knows none of these gets plain pixels, and then half the size, so that it takes no more memory.
const ktx2 = new KTX2Loader().setWorkerLimit(HAND ? 2 : 4).detectSupport(renderer);
ktx2.init = () => ktx2.transcoderPending ??= bytes('vendor/basis_transcoder.wasm').then(wasm => ktx2.workerPool.setWorkerCreator(() => {       // the worker is a file of its own; scripts/vendor.sh says why
  const worker = new Worker('vendor/basis_worker.js'), transcoderBinary = wasm.slice(0); worker.postMessage({ type: 'init', config: ktx2.workerConfig, transcoderBinary }, [transcoderBinary]); return worker;
}));
const pictures = new Map();                                 // texture -> { bytes in graphics memory, format }, for the report
const SHARP = Math.min(HAND ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
async function picture(buffer, prepare) {
  const t = await new Promise((done, failed) => ktx2.parse(buffer, done, failed));
  if (t.format === THREE.RGBAFormat && t.mipmaps.length > 1 && Math.max(t.image.width, t.image.height) > 1024) { t.mipmaps.shift(); t.image = { width: t.mipmaps[0].width, height: t.mipmaps[0].height }; }
  t.colorSpace = THREE.SRGBColorSpace; prepare(t); renderer.initTexture(t);
  pictures.set(t, { bytes: t.mipmaps.reduce((n, m) => n + m.data.byteLength, 0), format: t.format }); for (const m of t.mipmaps) m.data = null;       // the card has it
  return t;
}
const skyPicture = async (file, told) => picture(await bytes(ASSETS + file, told), t => { t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; });

// hands the pictures of a GLB to the graphics card as they are ready, a few at a time, instead of holding them all until the last one is there
const hang = (atOnce, told) => parser => {
  let free = atOnce, done = 0; const waiting = [], all = parser.json.textures.length;
  return { name: 'KHR_texture_basisu', async loadTexture(i) {
    const { extensions, sampler } = parser.json.textures[i], { bufferView } = parser.json.images[extensions.KHR_texture_basisu.source], wrap = parser.json.samplers[sampler].wrapS === 33071 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    if (free) free--; else await new Promise(r => waiting.push(r));
    try { return await picture(await parser.getDependency('bufferView', bufferView), t => { t.wrapS = t.wrapT = wrap; t.anisotropy = SHARP; }); }
    finally { told(++done, all); await pause(); if (waiting.length) waiting.shift()(); else free++; }
  } };
};

async function model({ file, what, tell }) {
  let got = await bytes(ASSETS + file, s => tell(s * .8, () => T('load.share', 'Fetching {what}, {share} %', { what, share: Math.round(s * 100) })));
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); loader.register(hang(HAND ? 2 : 4, (n, all) => tell(.8 + .17 * n / all, () => T('load.hanging', 'Hanging the pictures, {n} of {all}', { n, all }))));
  tell(.8, () => T('load.opening', 'Opening {what}', { what })); const opened = loader.parseAsync(got, ''); got = null;
  const root = (await opened).scene, meshes = []; ktx2.workerPool.dispose();      // the workers' memory goes back; new ones start with the next file
  root.updateMatrixWorld(true);
  root.traverse(o => {
    o.matrixAutoUpdate = false;
    if (!o.isMesh) return;
    graded(o.material, o.material.name === 'yard.sky' ? 'sky' : 'lit').forceSinglePass = true; if (o.material.alphaTest) o.material.alphaToCoverage = true;       // soft edges on the leaves instead of flicker
    meshes.push(o);
    for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) a.onUpload(function () { this.array = null; });
  });
  root.matrixWorldAutoUpdate = false;
  // draw everything once into a stamp, so that no first glance has to wait for a mesh
  tell(.98, () => T('load.nearly', 'Nearly there')); await pause();
  const stamp = new THREE.WebGLRenderTarget(8, 8), hidden = scene.children.map(o => o.visible); scene.children.forEach(o => { o.visible = false; });
  root.traverse(o => { o.frustumCulled = false; }); scene.add(root); renderer.setRenderTarget(stamp); renderer.render(scene, camera); renderer.setRenderTarget(null);
  root.traverse(o => { o.frustumCulled = true; }); root.visible = false; scene.children.forEach((o, i) => { if (i < hidden.length) o.visible = hidden[i]; }); stamp.dispose();
  return { root, meshes };
}

// ---------------------------------------------------------------- the world and the visitor

let world, see, doors, storey, first, busy = true, walking = false, shut = false;
const areas = {};                                           // house, outside: { nav, near, far }
const files = { ground: { area: 'house', what: () => T('load.house', 'the house') }, first: { area: 'house', what: () => T('load.first', 'the first floor') }, outside: { area: 'outside', what: () => T('load.yard', 'the farmyard') } };       // and file, root, meshes, loading
const me = { area: 'house', x: 0, y: 0, z: 0, head: 2.5, yaw: 0, pitch: 0, foot: 0, eye: 1.66 };     // z: the floor under the feet; foot and eye follow it softly
const facing = (fx, fy) => Math.atan2(-fx, fy);             // yaw that looks along (fx, fy) of the house

async function describe() {
  const json = async file => JSON.parse(new TextDecoder().decode(await bytes(file)));
  world = await json(ASSETS + 'world.json'); const nav = (await json('nav/nav.json')).areas, maps = await bytes('nav/nav.bin'), A = world.areas, D = world.doors; see = await json('nav/see.json');
  for (const l of see.layers) l.bits = Uint8Array.from(atob(l.mask), c => c.charCodeAt(0)); for (const [k, f] of Object.entries(files)) f.file = world.areas[k].glb;
  first = A.first.floor_z; storey = first;
  areas.house = { nav: new Nav(nav.house, maps), near: .05, far: 200 };
  areas.outside = { nav: new Nav(nav.outside, maps), near: .1, far: Math.max(4000, A.outside.camera_far_at_least) };
  const or = (file, none) => json(file).catch(e => { console.warn(e); return none; }), [pano, places, cards, pages] = await Promise.all([or(ASSETS + 'pano.json', { photographs: [] }), or('content/photos.json', {}), or('content/cards.json', { cards: [] }), or('content/album.json', { photos: [] })]);       // what can be done without
  me.eyeHeight = world.eye_height.value; Object.assign(photo.places, places); hangPhotographs(pano); hangCards(cards); album.photos = pages.photos;

  // where the two models meet; nothing announces them, one walks into them. in: the way one walks through; at: where one comes out, and what one looks at
  const f = D.front_door, v = D.veranda_door, [vx, vy, vz] = v.house.centre.house_xyz, deck = A.outside.veranda.house_xyz;
  const place = (p, face) => ({ x: p.house_xyz[0], y: p.house_xyz[1], z: p.house_xyz[2] - me.eyeHeight, yaw: facing(face[0], face[1]) });
  doors = [
    { from: 'house', to: 'outside', x: f.house.centre.house_xyz[0], y: f.house.centre.house_xyz[1], z: 0, in: [-1, 0], half: f.house.size.width / 2, at: place(A.outside.spawn, A.outside.spawn.facing_house) },
    { from: 'outside', to: 'house', x: f.outside.centre.house_xyz[0], y: f.outside.centre.house_xyz[1], z: A.outside.floor_plates[0].z, in: [1, 0], half: f.outside.size.width / 2, at: place(A.ground.spawn, [1, 0]) },
    { from: 'house', to: 'outside', x: vx, y: vy, z: first, in: [-1, 0], half: v.house.size.width / 2, at: place(A.outside.veranda, A.outside.veranda.facing_house) },
    { from: 'outside', to: 'house', x: v.outside.wall_x, y: deck[1], z: v.outside.deck_z, in: [1, 0], half: v.house.size.width / 2, at: { x: vx + .85, y: vy, z: first, yaw: facing(1, 0) } },
  ];
}

function put(area, { x, y, z, yaw, pitch = 0 }, anywhere = false) {
  const a = areas[area], q = a.nav.stand(x, y, z) ?? (anywhere ? { x, y, z, head: 2.5 } : null);
  if (!q) throw new Error(`no room to stand at ${area} ${x}, ${y}, ${z}`);
  me.area = area; Object.assign(me, q, { yaw, pitch, foot: q.z, eye: Math.min(me.eyeHeight, q.head - .12) });
  show(me); lay();
  sky.material.uniforms.up.value = me.foot + me.eye > storey ? 1 : 0;
  camera.near = a.near; camera.far = a.far; camera.updateProjectionMatrix(); vr.align = true; speed.x = speed.y = 0; foot.x = null;
}

// what is there to be seen: the area one stands in with its marks, or nothing but the photograph
function lay() {
  for (const [name, f] of Object.entries(files)) { if (f.root) f.root.visible = f.area === me.area && !photo.full; if (photo.marks[name]) photo.marks[name].visible = !!f.root?.visible && mode() === 'museum'; }
  sky.visible = me.area === 'house' && !photo.full; if (photo.full) lid.visible = false; if (card.marks) card.marks.visible = !!files.outside.root?.visible && mode() === 'museum';
}

// One file after the other, so that no two are unpacked at once. Fetched ahead, it says nothing; as soon as somebody waits for it, the bar shows.
let queue = Promise.resolve();
function load(name, ahead = false) {
  const f = files[name]; if (!ahead && !f.root) { f.waited = true; progress(...f.state ?? [0, () => T('load.fetching', 'Fetching {what}', f)]); }
  return f.loading ??= queue = queue.catch(() => {}).then(async () => {
    try {
      if (name === 'first') sky.material.uniforms.first.value = await skyPicture(world.skyboxes.first.file);       // what its windows look out on
      const m = await model({ ...f, tell: (...state) => { f.state = state; if (f.waited) progress(...state); } }); Object.assign(f, m); shown = []; show(me); lay(); mark(name + 'Ready');
      if (f.waited) progress(1, () => '');
    } catch (e) { f.loading = f.state = null; f.waited = false; throw e; }
  });
}

// Only the meshes that can be seen from here are drawn (nav/see.json, made by electron/see.js).
let shown = [], soon = false;
function show({ x, y, z }) {
  if (me.area !== 'house') return;
  const l = see.layers[z < 1.5 ? 0 : 1], c = Math.floor((x - l.x0) / l.cell), r = Math.floor((l.y1 - y) / l.cell), i = c < 0 || r < 0 || c >= l.w || r >= l.h ? -1 : r * l.w + c;
  soon = i >= 0 && l.soon[i] === '1';
  if (i === shown[0] && l === shown[1]) return; shown = [i, l];
  const seen = n => !any || !!(l.bits[i * see.bytes + (n >> 3)] >> (n & 7) & 1), any = i >= 0 && l.bits.subarray(i * see.bytes, (i + 1) * see.bytes).some(b => b);
  for (const [name, from] of Object.entries(see.start)) for (const o of files[name].meshes ?? []) if (o.userData.room !== 'leaf') o.visible = seen(from + o.userData.id);
  if (daily === 'freewalk') for (const o of album.meshes) o.visible = false;       // the bare house: the album is the museum's, not the kitchen's
  lid.visible = false; if (!files.first.root) for (let n = see.start.first; n < see.count && !lid.visible; n++) lid.visible = seen(n);
}
// until the first floor is there, a dark ceiling closes the stairwell
const lid = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), graded(new THREE.MeshBasicMaterial({ color: 0x1c1712, side: THREE.DoubleSide }))); lid.rotation.x = -Math.PI / 2; lid.position.set(0, 2.262, 2.2); lid.visible = false; scene.add(lid);

// what will be needed after a few steps is fetched now: the first floor at the stairs or when somebody makes for them, the farmyard when somebody makes for a door
const STAIRS = [.82, -1.5];                                 // their foot, beside the leaf
function ahead() {
  const quietly = name => { if (files[name].loading) return; load(name, true).catch(e => console.warn(e)); };
  const towards = (x, y, within) => { const dx = x - me.x, dy = y - me.y, far = Math.hypot(dx, dy) || 1; return far < within ? (-Math.sin(me.yaw) * dx + Math.cos(me.yaw) * dy) / far : -1; };
  if (me.area === 'house' && (soon || me.z > 1.5 || towards(...STAIRS, 1.7) > .8)) quietly('first');
  if (!files.outside.root) for (const d of doors) {
    if (d.from !== 'house' || Math.abs(me.z - d.z) > .7) continue;
    if (towards(d.x, d.y, 2.6) < .5) continue;
    const p = { ...me }; for (let n = 0; n < 60; n++) { const dx = d.x - p.x, dy = d.y - p.y, far = Math.hypot(dx, dy); if (far < .5) { quietly('outside'); break; } areas.house.nav.walk(p, dx / far * .05, dy / far * .05); }       // not through a wall
  }
}

async function veiled(to, seconds) {
  const u = veil.material.uniforms.a, from = u.value, t0 = performance.now(); veil.visible = true;
  for (let t = 0; t < 1;) { await new Promise(r => { onFrame = r; }); t = Math.min(1, (performance.now() - t0) / 1000 / seconds); u.value = from + (to - from) * t; }
  veil.visible = to > 0;
}
let onFrame = null;

async function pass(door) {
  busy = true; shut = true;                                 // stand still, and do not walk straight back with the key still down
  try {
    for (const f of door.to === 'outside' ? ['outside'] : door.at.z > 1.5 ? ['ground', 'first'] : ['ground']) if (!files[f].root) await load(f);          // one still sees the room one stands in, with a bar below
    await veiled(1, .3); put(door.to, door.at); mark(door.to + 'Entered'); await veiled(0, .45);
  } catch (e) { $('loading').hidden = true; veil.visible = false; veil.material.uniforms.a.value = 0; say(T('fail.door', 'The other side could not be loaded. Try the door again.'), 6, true); console.error(e); }
  busy = false;
}

async function home() {
  if (busy || photo.open || guest.asleep) return;
  busy = true; await veiled(1, .2); put('house', homePlace()); await veiled(0, .3); busy = false;
}
const homePlace = () => doors[1].at;

// The leaf between hall and kitchen serves two ways and stands in one of them: it swings as in the film (HOUSE.md section 3).
const leaf = { pin: [1.234, -1.377], rest: 57, stairs: 25, kitchen: 86, angle: 57, node: null };
function swing(dt) {
  if (!leaf.node) return;
  const dx = me.x - leaf.pin[0], dy = me.y - leaf.pin[1]; let to = leaf.rest;
  if (me.area === 'house' && Math.hypot(dx, dy) < 1.9 && me.z < 1.5) {
    if (me.z > .15 || (dx < 0 && dy < -.05)) to = leaf.stairs;
    else if (dx > .05) to = leaf.kitchen;
    else {
      const look = [-Math.sin(me.yaw), Math.cos(me.yaw)], towards = (x, y) => (look[0] * (x - me.x) + look[1] * (y - me.y)) / Math.hypot(x - me.x, y - me.y);
      const k = towards(1.55, -1.0) + (leaf.to === leaf.kitchen ? .08 : 0), s = towards(.87, -2.1) + (leaf.to === leaf.stairs ? .08 : 0);
      if (Math.max(k, s) > .55) to = k > s ? leaf.kitchen : leaf.stairs;
    }
  }
  leaf.to = to;
  if (Math.abs(to - leaf.angle) < .05) return;
  leaf.angle += THREE.MathUtils.clamp(to - leaf.angle, -110 * dt, 110 * dt);
  leaf.node.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, leaf.angle * RAD); leaf.node.updateMatrix(); leaf.node.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- the photographs of 15 May 2020, each seen from where it was taken (PHOTOGRAPHS.md)

// spots: the marks, each with its pictures in the order they were taken. near: the one within reach. open: the picture one stands in; full once nothing else is seen;
// glide 0..1: how far the eye has gone over from the visitor to the camera. kept: the textures of the last picture, until one walks off. places: what is said of each, content/photos.json
const photo = { places: {}, spots: [], marks: {}, near: null, spot: null, open: null, going: false, full: false, glide: 0, kept: null, run: 0, sought: 0 };
const MARK_GAP = .95;                                       // photographs taken within this many metres share one ring; N goes round them
const taken = p => new Date(p.date).toLocaleDateString(LANG === 'no' ? 'nb-NO' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), placeOf = p => W(photo.places[p.id]?.place) || p.place;       // 15. mai 2020, 15 May 2020

function hangPhotographs({ photographs }) {
  for (const p of photographs) {
    if (p.held) continue;                                   // waits for the owner's word; its picture is not in the folder
    const area = files[p.floor].area, at = areas[area].nav.stand(p.x, p.y, p.mark_z); if (!at) { console.warn(`no room to stand at the photograph ${p.id}`); continue; }
    p.at = at;                                              // this picture's own camera place: a ring may serve several taken close together
    const s = photo.spots.find(s => s.id === p.spot) || photo.spots.find(s => s.floor === p.floor && Math.hypot(s.x - p.x, s.y - p.y) <= MARK_GAP);
    if (s) { s.pictures.push(p); continue; }
    photo.spots.push({ id: p.spot, floor: p.floor, area, x: p.x, y: p.y, z: p.mark_z, at, pictures: [p] });
  }
  const flat = new THREE.PlaneGeometry(.44, .44).rotateX(-Math.PI / 2), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  for (const floor of Object.keys(files)) {
    const here = photo.spots.filter(s => s.floor === floor), m = photo.marks[floor] = new THREE.InstancedMesh(flat.clone(), glow, here.length), grass = new Float32Array(here.length);
    here.forEach((s, i) => {
      const wild = floor === 'outside' && s.z < -.1;        // in the yard it lies along the slope, a little higher for the grass
      o.position.set(s.x, s.z + (wild ? .03 : .01), -s.y); o.quaternion.setFromUnitVectors(up, wild ? facingUp(s.area, s.x, s.y, s.z) : up); o.updateMatrix(); m.setMatrixAt(i, o.matrix); grass[i] = +wild;
    });
    m.geometry.setAttribute('grass', new THREE.InstancedBufferAttribute(grass, 1));
    m.visible = false; m.renderOrder = 10; scene.add(m);
  }
}

// which way the ground faces there, for three.js
function facingUp(area, x, y, z, e = .2) { const h = (dx, dy) => areas[area].nav.floor(x + dx, y + dy, z)?.z ?? z; return new THREE.Vector3((h(-e, 0) - h(e, 0)) / (2 * e), 1, (h(0, e) - h(0, -e)) / (2 * e)).normalize(); }

// the nearest mark within nine tenths of a metre that one could step onto from here: a wall between keeps it silent
function seek() {
  let near = null, best = .9; const awake = walking && mode() === 'museum';       // in the bare house, and in the haunted one, nothing is offered
  if (awake) for (const s of photo.spots) {
    const far = Math.hypot(s.x - me.x, s.y - me.y); if (s.area !== me.area || far > best || Math.abs(me.z - s.z) > .7 || !files[s.floor].root) continue;
    const p = { ...me }; areas[s.area].nav.walk(p, s.at.x - p.x, s.at.y - p.y); if (Math.hypot(p.x - s.at.x, p.y - s.at.y) < .35) { near = s; best = far; }
  }
  photo.near = near; if (photo.kept && !photo.open && photo.kept.spot !== near) forget();
  radio.near = awake && !!sound.ctx && me.area === 'house' && me.z < 1.5 && Math.hypot(RADIO_AT[0] - me.x, RADIO_AT[1] - me.y) <= RADIO_REACH;
  book.near = awake && me.area === 'house' ? SHELVES.find(s => Math.abs(me.z - s.z) < .9 && Math.hypot(s.x - me.x, s.y - me.y) <= s.reach) ?? null : null;
  quest.near = awake ? nearest(FINDS) : null; card.near = awake ? nearest(CARDS) : null; album.near = awake && album.photos.length ? nearest([ALBUM]) : null;
  BACK_DOOR.near = awake && atBackDoor(); if (awake && atBackDoor(6)) haunting().catch(e => console.warn(e));
}
const away = t => Math.hypot(t.x - me.x, t.y - me.y);
// the nearest thing of a list within its own reach and on this floor. Like a ring it keeps silent through a wall: one must be able to walk from here to the place before it (the cupboard in the
// utility room hangs on the bathroom's wall, the one in the living room on the entry's). open: nothing but chairs stands about it, and those are no wall
const nearest = list => list.filter(t => (t.area ?? 'house') === me.area && Math.abs(me.z - t.z) < .9 && away(t) <= t.reach && (t.open || before(t))).sort((a, b) => away(a) - away(b))[0] ?? null;
function before(t) { const { nav } = areas[me.area], at = t.at ??= nav.stand(t.x, t.y, t.z), p = { ...me }; nav.walk(p, at.x - p.x, at.y - p.y); return Math.hypot(p.x - at.x, p.y - at.y) < .35; }
function forget() { for (const e of ['L', 'R']) if (photo.kept?.[e]) { pictures.delete(photo.kept[e]); photo.kept[e].dispose(); } photo.kept = null; }

// fetched when it is asked for and not before
async function develop(p, eye, told) {
  const image = await createImageBitmap(new Blob([await bytes(ASSETS + p[eye].replace(/^data\//, ''), told)], { type: 'image/jpeg' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(image); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  renderer.initTexture(t); pictures.set(t, { bytes: image.width * image.height * 4, format: 'photograph' }); image.close(); return t;
}

async function dissolve(to, seconds) {
  const from = photo.glide, t0 = performance.now();
  for (let t = 0; t < 1;) { await new Promise(r => { onFrame = r; }); t = Math.min(1, (performance.now() - t0) / 1000 / seconds); photo.glide = from + (to - from) * t * t * (3 - 2 * t); for (const s of shells) s.material.uniforms.a.value = photo.glide; }
}

async function enter(spot, p) {
  const run = ++photo.run, inVR = renderer.xr.isPresenting, eyes = inVR ? ['L', 'R'] : ['L'], next = { spot, id: p.id }, old = photo.kept; busy = photo.going = true;
  const share = {}; let slow = performance.now() + 250;       // only a slow line gets the bar
  try {
    await Promise.all(eyes.map(async e => { next[e] = old?.id === p.id && old[e] ? old[e] : await develop(p, e, s => { share[e] = s; if (performance.now() > slow) progress(.99 * eyes.reduce((n, e) => n + (share[e] ?? 0), 0) / eyes.length, () => T('load.photograph', 'Fetching the photograph')); }); }));
    slow = Infinity; $('loading').hidden = true;
    if (run !== photo.run) { for (const e of eyes) if (next[e] !== old?.[e]) { pictures.delete(next[e]); next[e].dispose(); } return; }       // the headset was taken off meanwhile
    if (photo.open) await veiled(1, .15);
    if (old && old.id !== p.id) forget(); photo.kept = { ...old?.id === p.id ? old : {}, ...next };
    const [a, b, c, d, e, f, g, h, i] = p.turn; shells.forEach((s, n) => { const u = s.material.uniforms; u.picture.value = next[eyes[n]] ?? null; u.turn.value.set(a, c, -b, d, f, -e, g, i, -h); s.visible = n < eyes.length; s.layers.set(inVR ? n + 1 : 0); });
    const stood = photo.open; photo.open = p; photo.spot = spot; label();
    if (stood) await veiled(0, .25); else await dissolve(1, .5);
    if (run !== photo.run) return;
    photo.full = true; lay(); Object.assign(me, p.at, { foot: p.at.z, eye: Math.min(me.eyeHeight, p.at.head - .12) }); speed.x = speed.y = 0;
    if (inVR) { rig.position.y = p.eye_z - camera.position.y; rigUnderHead(p); }
    mark('photographOpened');
  } catch (e) { $('loading').hidden = true; if (run !== photo.run) return; say(T('fail.photograph', 'The photograph could not be loaded. Try again.'), 5, true); console.error(e); }
  busy = photo.going = false;
}
// back into the house: on the mark, looking the way one looked in the picture
async function leave() {
  if (busy || !photo.open) return;
  const run = ++photo.run; busy = true; photo.full = false; shown = []; show(me); lay();
  if (renderer.xr.isPresenting) { rig.position.y = me.foot; rigUnderHead(); }
  await dissolve(0, .4); if (run === photo.run) { shut = true; close(); }
}
function close() { photo.run++; photo.open = photo.spot = null; photo.full = photo.going = false; photo.glide = 0; for (const s of shells) { s.visible = false; s.material.uniforms.a.value = 0; } if (files.ground.root) { shown = []; show(me); lay(); } busy = false; label(); }
// What there is at hand, the nearest first: a photograph's ring, a shelf, a cupboard with a side quest, a framed card, the album. The round button wears the sign of the first, and Space or a click does
// it; failing all, the radio or the back door. The first of the rest that is a side quest, a card or the album gets the one small button above it. In the headset only the ring, the radio, the door and the card one stands at are offered: the rest are pages the headset cannot show.
const KINDS = { quest: { sign: 'find', does: () => openQuest(quest.near.no - 1), says: () => T('quests.open', 'Open the side quest: {name}', { name: T(`quest.${quest.near.no}`, quest.near.name) }) }, card: { sign: 'card', does: () => openCard(card.near), says: () => T('card.read', 'Read the card: {title}', { title: W(card.near.title) }) }, album: { sign: 'album', does: () => openAlbum(), says: () => T('album.open', 'Open the photograph album') } };
function offers(inVR = renderer.xr.isPresenting) {
  const s = photo.spot ?? photo.near, all = s ? [['photo', away(s)]] : []; for (const [kind, { near }] of Object.entries({ book, quest, card, album })) if (near && (!inVR || kind === 'card')) all.push([kind, away(near)]);
  return all.sort((a, b) => a[1] - b[1]).map(q => q[0]);
}
const offerNow = () => offers()[0] ?? (radio.near ? 'radio' : BACK_DOOR.near ? 'door' : null), offerNext = () => offers().slice(1).find(kind => KINDS[kind]) ?? null;
function toggle() {
  if (busy || !walking) return;
  if (guest.asleep) { guest.touch(); return; }
  if (photo.open) { leave(); return; }
  switch (offerNow()) { case 'photo': enter(photo.near, photo.near.pictures[0]); break; case 'book': openBook(book.at < 0 ? 0 : book.at); break; case 'radio': tune(); break; case 'door': fallNight(); break; case null: break; default: KINDS[offerNow()].does(); }
}
function another() { if (busy || !walking || !(photo.spot?.pictures.length > 1)) return; const all = photo.spot.pictures; enter(photo.spot, all[(all.indexOf(photo.open) + 1) % all.length]); }

// At a mark the round button is the whole prompt, on the page and on the headset's plate; words come only inside a photograph. By the radio, where no ring is near, it carries a loudspeaker; at the back door it is the ring's own sign
let labelled = '';
function label() {
  const p = photo.open, s = photo.spot ?? photo.near, inVR = renderer.xr.isPresenting, offer = p ? 'photo' : offerNow(), shelf = offer === 'book', thing = KINDS[offer], set = offer === 'radio', gate = offer === 'door', cardOffer = offer === 'card', small = p || inVR ? null : KINDS[offerNext()],
    next = (book.at + 1) % BOOKS, now = `${LANG} ${p?.id} ${s?.id} ${offer} ${small?.sign} ${quest.near?.no} ${card.near?.id} ${!!book.near} ${radio.near} ${book.at} ${radio.on} ${radio.station} ${inVR} ${panel.visible} ${cardVR.visible}`; if (now === labelled) return; labelled = now;
  const many = s?.pictures.length > 1, nth = p && many ? T('photo.nth', '{n} of {all}', { n: s.pictures.indexOf(p) + 1, all: s.pictures.length }) : '', what = p && (p.approx ? T('photo.about', 'photograph, {date}, position approximate', { date: taken(p) }) : T('photo.taken', 'photograph, {date}', { date: taken(p) }));
  document.body.classList.toggle('photograph', !!p); $('caption').hidden = !p || inVR; $('shutter').hidden = !p && !offer || inVR; $('shutter').classList.toggle('radio', set); $('shutter').classList.toggle('book', shelf); $('shutter').classList.toggle('on', set && radio.on); $('next').hidden = !p || !many || inVR; $('night').querySelector('kbd').hidden = p && many;       // there N is the next photograph
  $('station').hidden = !radio.near || !radio.on || inVR || !!p || !!s; $('station').textContent = radio.station + 1; $('station').setAttribute('aria-label', T('radio.next', 'Next station: {name}', { name: stationName((radio.station + 1) % RADIO.length) }));
  $('volume').hidden = !book.near || inVR || !!p || !!s; $('volume').textContent = next + 1; $('volume').setAttribute('aria-label', T('library.volume', 'Open volume {n}: {name}', { n: next + 1, name: T(`volume.${next + 1}`, BOOK_NAMES[next]) }));
  $('second').hidden = !small; $('second').setAttribute('aria-label', small?.says() ?? ''); for (const { sign } of Object.values(KINDS)) { $('shutter').classList.toggle(sign, thing?.sign === sign); $('second').classList.toggle(sign, small?.sign === sign); }
  $('shutter').setAttribute('aria-label', p ? T('house.back', 'Back to the house') : shelf ? T('library.open', 'Open the library') : thing ? thing.says() : set ? radio.on ? T('radio.off', 'Turn the radio off') : T('radio.on', 'Turn the radio on') : gate ? T('door.back', 'The back door') : s ? T('photo.here', 'The photograph taken here: {place}', { place: placeOf(s.pictures[0]) }) : '');
  if (p) { const [place, about, keys] = $('caption').children; place.textContent = placeOf(p); about.textContent = what + (nth && `, ${nth}`); const back = me.area === 'house' ? T('photo.back.house', 'Space: back to the house') : T('photo.back.yard', 'Space: back to the yard'); keys.textContent = many ? T('photo.keys', '{back}. N: next photograph', { back }) : back; }
  plate.visible = inVR && (!!s || set || gate || cardOffer) && !panel.visible && !cardVR.visible; if (!plate.visible) return;
  const c = plate.material.map.image.getContext('2d'), words = []; c.clearRect(0, 0, 1024, 256);
  if (p) {
    glass(c, 1024, 256); const line = (text, y, size, ink) => { c.fillStyle = ink; c.textAlign = 'center'; do c.font = `${size}px Georgia, serif`; while (c.measureText(text).width > 960 && --size); c.fillText(text, 512, y); words.push(text); };
    line(placeOf(p), 82, 58, '#f4efe6'); line(what + (nth && `, ${nth}`), 146, 42, '#f4efe6'); line(many ? T('photo.triggers', 'Trigger: back. A: next photograph') : T('photo.trigger', 'Trigger: back'), 210, 42, '#e9c98f');
  } else {                                                  // the same sign as #shutter: a ring, or by the radio the loudspeaker, with two waves while it plays
    const round = (x, r, ink, wide, from = 0, to = 7) => { c.beginPath(); c.arc(x, 128, r, from, to); c.fillStyle = c.strokeStyle = ink; c.lineWidth = wide; if (wide) c.stroke(); else c.fill(); };
    round(512, 118, '#111814cc'); round(512, 118, '#f4efe6', 5); if (cardOffer) { c.strokeStyle = '#fff2d6'; c.lineWidth = 7; c.strokeRect(462, 64, 100, 128); c.fillStyle = '#fff2d6'; for (const [y, w] of [[94, 60], [116, 60], [138, 60], [160, 34]]) c.fillRect(482, y, w, 7); }       // the card sign, as on the page's round button
    else if (!set) { round(512, 66, '#fff2d6', 9); round(512, 22, '#fff2d6'); }
    else { c.beginPath(); for (const [x, y] of [[452, 106], [476, 106], [512, 72], [512, 184], [476, 150], [452, 150]]) c.lineTo(x, y); c.fillStyle = '#fff2d6'; c.fill(); if (radio.on) for (const r of [32, 60]) round(516, r, '#fff2d6', 9, -.85, .85); }
  }
  plate.userData.words = words.join(' / ');
  plate.material.map.needsUpdate = true;
}
function glass(c, w, h) { c.fillStyle = '#111814cc'; c.beginPath(); c.roundRect(0, 0, w, h, 24); c.fill(); }       // dark, like the boxes on the page
function carryPlate(dt) {                                   // follows the head only when it has turned well away
  const off = Math.atan2(Math.sin(me.yaw - plate.rotation.y), Math.cos(me.yaw - plate.rotation.y)), h = camera.position, c = Math.cos(rig.rotation.y), s = Math.sin(rig.rotation.y);
  if (Math.abs(off) > .45) plate.follows = true; if (Math.abs(off) < .04) plate.follows = false; if (plate.follows) plate.rotation.y += off * (1 - Math.exp(-5 * dt));
  plate.rotation.x = -.3; plate.position.set(rig.position.x + c * h.x + s * h.z - Math.sin(plate.rotation.y) * 1.2, rig.position.y + h.y - .42, rig.position.z - s * h.x + c * h.z - Math.cos(plate.rotation.y) * 1.2);
}
$('shutter').addEventListener('click', () => { shutMenu(); toggle(); canvas.focus(); }); $('next').addEventListener('click', () => { another(); canvas.focus(); });
$('station').addEventListener('click', () => { shutMenu(); if (radio.near) pick((radio.station + 1) % RADIO.length); canvas.focus(); }); $('volume').addEventListener('click', () => { shutMenu(); if (book.near) openBook(book.at + 1); canvas.focus(); });
$('second').addEventListener('click', () => { if (!busy) KINDS[offerNext()]?.does(); });

// ---------------------------------------------------------------- the three modes (MODES.md)

// museum: everything there is; freewalk: the bare house, one walks and looks, and nothing in it is a museum's; haunting: the haunted night, which is begun at the back door and named nowhere. The first two are the visitor's
// own choice, the menu's row, and the browser remembers it. Freewalk leaves the looks, the sound of the house, the tongue and the way home; what the museum offers is not hidden there but never sought (seek),
// so that no key, no button and no trigger finds anything to open.
let daily = 'museum'; try { if (localStorage.getItem('venset:mode') === 'freewalk') daily = 'freewalk'; } catch { /* then it is the museum */ }
const mode = () => guest.asleep ? 'haunting' : daily, otherMode = () => daily === 'museum' ? 'freewalk' : 'museum', modeName = m => m === 'museum' ? T('menu.museum', 'Museum') : T('menu.freewalk', 'Freewalk');
function wearMode() { document.body.classList.toggle('freewalk', daily === 'freewalk'); $('mode').firstElementChild.dataset.t = `menu.${otherMode()}`; $('mode').firstElementChild.textContent = modeName(otherMode()); }       // the row bears the name of the one it leads to, like the tongue's; what else the page says and shows in either goes by the body's class (style.css)
function turnMode() {
  if (busy || guest.asleep) return; daily = otherMode(); try { localStorage.setItem('venset:mode', daily); } catch { /* then only as long as the page is open */ }
  if (daily === 'freewalk') { if (radio.on) tune(false); shutCardVR(); if (photo.open) leave(); }
  shown = []; show(me); lay(); seek(); label(); wearMode(); aimed = -1; if (panel.visible) paint();
}

// ---------------------------------------------------------------- the one menu: night, old time, the family tree, sound, museum or freewalk, the other tongue (MENU.md)

// Everything the page offers while one walks lies behind the three lines at the upper right. The keys N, O and T do the same at any time, menu or not;
// S only while the menu is open, for otherwise it walks backwards.
const menu = $('menu'), lines = $('lines'), choices = $('choices');
let mouseHeld = false, ours = false;                        // the mouse was looking round when menu or tree was opened; it is the page that lets it go now, not the visitor
// the pages that can lie over the whole house, and the framed card, behind which it stays in sight
const covered = () => treeBox.open || bookBox.open || questBox.open || albumBox.open, laid = () => covered() || cardBox.open;
const freeMouse = () => { mouseHeld = locked(); if (mouseHeld) { ours = true; document.exitPointerLock(); } };
function openMenu() { if (!walking || !choices.hidden || laid() || renderer.xr.isPresenting) return; freeMouse(); choices.hidden = false; lines.setAttribute('aria-expanded', true); }
function shutMenu(back = true) { if (choices.hidden) return; choices.hidden = true; lines.setAttribute('aria-expanded', false); if (back) { canvas.focus(); if (mouseHeld) lock(); } }       // back: the mouse looks round again if it did before
const turnMenu = () => { if (renderer.xr.isPresenting) summon(); else if (choices.hidden) openMenu(); else shutMenu(); };
const CHOICES = [['night', () => T('menu.night', 'Night'), () => wearOr('night')], ['old', () => T('menu.old', 'Old time'), () => wearOr('old')], ['family', () => T('menu.family', 'Family tree'), openTree], ['sound', () => T('menu.sound', 'Sound'), () => hush()], ['mode', () => modeName(otherMode()), turnMode], ['language', () => T('tongue.other', LANG === 'no' ? 'English' : 'Norsk'), () => speak(other())]];       // the same six on the page and in the headset; the last two bear the name of what they lead to
lines.addEventListener('click', e => { turnMenu(); if (e.detail) canvas.focus(); });      // detail 0: pressed by the keyboard, which then goes on to the choices with Tab
wearMode(); for (const [id, , act] of CHOICES) $(id).addEventListener('click', e => { act(); if (e.detail && !treeBox.open) canvas.focus(); });

// The headset cannot see the page, so there the six choices (in freewalk five, for the family tree is the museum's; in the haunted night its two) are rows on a panel, one metre before the visitor when X calls it. Panel and pointer hang on the
// rig, in the metres of the real room: they come along when the stick walks or turns, and stay in their place when the head moves.
const ROW = 190, EDGE = 26, PANEL = { w: 1024, h: CHOICES.length * (ROW + EDGE) + EDGE }, WIDE = .52, offered = () => guest.choices ?? (daily === 'freewalk' ? CHOICES.filter(([id]) => id !== 'family') : CHOICES), above = () => (CHOICES.length - offered().length) * (ROW + EDGE) / 2, rows = () => offered().map((_, i) => above() + EDGE + i * (ROW + EDGE));       // the picture of the panel in pixels, its breadth in metres
const panel = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, WIDE * PANEL.h / PANEL.w), graded(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: PANEL.w, height: PANEL.h })), transparent: true, depthTest: false, depthWrite: false })));
panel.material.map.colorSpace = THREE.SRGBColorSpace; panel.rotation.order = 'YXZ'; panel.renderOrder = 1700; panel.visible = false; panel.frustumCulled = false; rig.add(panel);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0012, 1, 8).rotateX(Math.PI / 2).translate(0, 0, -.5), graded(new THREE.MeshBasicMaterial({ color: 0xfff2d6, transparent: true, opacity: .75, depthTest: false, depthWrite: false })));       // one metre along -z, drawn out to where it ends
const dot = new THREE.Mesh(new THREE.CircleGeometry(.0055, 20), beam.material); for (const o of [beam, dot]) { o.renderOrder = 1710; o.visible = false; o.frustumCulled = false; } rig.add(beam); panel.add(dot);       // the dot: where it meets the panel
let aimed = -1, gazed = false;                              // the row the pointer meets, or in the haunted night the gaze
function paint() {
  const c = panel.material.map.image.getContext('2d'); c.clearRect(0, 0, PANEL.w, PANEL.h); c.save(); c.translate(0, above()); glass(c, PANEL.w, PANEL.h - 2 * above()); c.restore(); c.textBaseline = 'middle'; const at = rows();
  offered().forEach(([id, name], i) => {
    const y = at[i], on = id === 'sound' ? sound.on : id === mood.name, lit = i === aimed; c.beginPath(); c.roundRect(EDGE, y, PANEL.w - 2 * EDGE, ROW, 14); c.fillStyle = on ? lit ? '#fff9e8' : '#f3e8cd' : lit ? '#5d6b62' : '#1c2620'; c.fill(); c.lineWidth = 3; c.strokeStyle = on ? '#b89b62' : '#f4efe666'; c.stroke(); if (lit) { c.beginPath(); c.roundRect(EDGE + 13, y + 13, PANEL.w - 2 * EDGE - 26, ROW - 26, 8); c.lineWidth = 9; c.strokeStyle = on ? '#a8362a' : '#e9a94f'; c.stroke(); }       // a line inside the row, plain at night too
    c.fillStyle = on ? '#3a2618' : '#f4efe6'; c.textAlign = 'left'; c.font = '92px Georgia, serif'; c.fillText(name(), 84, y + ROW / 2 + 4); c.textAlign = 'right'; c.font = '50px Georgia, serif'; c.fillText(id === 'family' ? T('menu.leaves', 'leaves VR') : on ? T('menu.on', 'on') : '', PANEL.w - 84, y + ROW / 2 + 6);
  });
  panel.material.map.needsUpdate = true;
}
// X: before the eyes, a little below them and tilted up to them; X again, B or Y: away
function summon(on = !panel.visible) {
  if (on === panel.visible) return; if (on) shutCardVR(); panel.visible = on; aimed = -1; beam.visible = dot.visible = false; label(); if (!on) return;
  placeInFront(panel); paint();
}
// the aim of the right hand, met with the panel in the panel's own measure
const aim = { from: new THREE.Vector3(), way: new THREE.Vector3(), back: new THREE.Matrix4() };
function point(source) {
  const at = source && renderer.xr.getFrame()?.getPose(source.targetRaySpace, renderer.xr.getReferenceSpace())?.transform; let row = -1; beam.visible = !!at; dot.visible = gazed = false; aim.back.copy(panel.matrix).invert();
  if (at) { beam.position.copy(at.position); beam.quaternion.copy(at.orientation); beam.scale.z = 1.6; row = meet(at.position, beam.quaternion, far => { beam.scale.z = far; }); }
  if (row < 0 && guest.choices) { row = meet(camera.position, camera.quaternion); gazed = row >= 0; }       // no hand on it: where one looks
  if (row !== aimed) { aimed = row; paint(); }
}
function meet(from, turned, reached = () => {}) {           // the row a ray falls on, -1 for none; the dot goes where it meets the panel
  const o = aim.from.copy(from).applyMatrix4(aim.back), d = aim.way.set(0, 0, -1).applyQuaternion(turned).transformDirection(aim.back), far = -o.z / d.z; if (!(o.z > 0 && far > 0)) return -1;
  const x = o.x + d.x * far, y = o.y + d.y * far, px = (x / WIDE + .5) * PANEL.w, py = PANEL.h / 2 - y / WIDE * PANEL.w; if (!(px >= 0 && px <= PANEL.w && py >= above() && py <= PANEL.h - above())) return -1;
  reached(far); dot.position.set(x, y, 0); dot.visible = true; return px >= EDGE && px <= PANEL.w - EDGE ? rows().findIndex(r => py >= r && py <= r + ROW) : -1;
}
function press(source) { if ((source.handedness === 'right' || gazed) && aimed >= 0) offered()[aimed][2](); }       // the trigger, while the panel is there

// The card in the headset: the same few lines, on parchment a metre before the eyes where the menu panel stands. The trigger reads the card one stands at (offers gives it only there) and puts it away
// again; B or Y puts it away too, and the stick does not walk while it is there. Its pictures, if it has any, are fetched when it is opened and drawn under the words when they come.
const cardVR = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), graded(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 })), transparent: true, depthTest: false, depthWrite: false })));
cardVR.material.map.colorSpace = THREE.SRGBColorSpace; cardVR.rotation.order = 'YXZ'; cardVR.renderOrder = 1700; cardVR.visible = false; cardVR.frustumCulled = false; rig.add(cardVR);
let cardAt = null, cardImgs = [];                            // the card last read here, and its pictures while they load
const CARD_W = 1024, CARD_WIDE = .62, CARD_PAD = 56, CARD_T = 64, CARD_B = 46, CARD_S = 34;      // its picture in pixels, its breadth in metres, the sizes of its three sorts of letters
function placeInFront(mesh) { const h = camera.position, a = Math.atan2(-vr.way.x, -vr.way.z); mesh.position.set(h.x - Math.sin(a), h.y - .16, h.z - Math.cos(a)); mesh.rotation.set(-.16, a, 0); mesh.updateMatrix(); }
function wrapLines(c, text, width) { const lines = []; for (const para of text.split(/\n+/)) { let line = ''; for (const word of para.split(/\s+/).filter(Boolean)) { const next = line ? line + ' ' + word : word; if (line && c.measureText(next).width > width) { lines.push(line); line = word; } else line = next; } if (line) lines.push(line); lines.push(null); } if (lines.length && lines.at(-1) === null) lines.pop(); return lines; }
function drawCardVR() {
  const cv = cardVR.material.map.image, c = cv.getContext('2d'), find = CARDS.find(q => q.id === cardAt); if (!find) return;
  const room = CARD_W - 2 * CARD_PAD;
  cv.height = 1024; c.font = `600 ${CARD_T}px Georgia, serif`; const title = wrapLines(c, W(find.title), room);
  c.font = `${CARD_B}px Georgia, serif`; const body = wrapLines(c, W(find.text), room);
  c.font = `italic ${CARD_S}px Georgia, serif`; const source = find.source ? wrapLines(c, W(find.source), room) : [];
  const TH = 76, BH = 64, SH = 48, pics = cardImgs.filter(q => q.complete && q.naturalWidth), picH = pics.reduce((s, q) => s + Math.round(q.naturalHeight * room / q.naturalWidth) + 26, 0);
  const h = CARD_PAD * 2 + title.length * TH + 22 + body.reduce((s, l) => s + (l ? BH : 16), 0) + (source.length ? 24 + source.length * SH : 0) + picH;
  cv.height = Math.max(320, Math.round(h / 4) * 4); c.clearRect(0, 0, CARD_W, cv.height);
  const g = c.createRadialGradient(CARD_W / 2, cv.height * .4, 60, CARD_W / 2, cv.height * .4, Math.max(CARD_W, cv.height) * .75); g.addColorStop(0, '#f8f0dc'); g.addColorStop(.75, '#efe3c8'); g.addColorStop(1, '#e6d6b2');
  c.fillStyle = g; c.fillRect(0, 0, CARD_W, cv.height); c.strokeStyle = '#a07838'; c.lineWidth = 10; c.strokeRect(20, 20, CARD_W - 40, cv.height - 40); c.lineWidth = 4; c.strokeRect(32, 32, CARD_W - 64, cv.height - 64);
  let y = CARD_PAD + 8; c.textBaseline = 'middle'; c.fillStyle = '#3a2618'; c.textAlign = 'center'; c.font = `600 ${CARD_T}px Georgia, serif`;
  for (const l of title) { c.fillText(l, CARD_W / 2, y + TH / 2); y += TH; }
  y += 22; c.textAlign = 'left'; c.fillStyle = '#241a12'; c.font = `${CARD_B}px Georgia, serif`;
  for (const l of body) { if (l) c.fillText(l, CARD_PAD, y + BH / 2); y += l ? BH : 16; }
  if (source.length) { y += 24; c.fillStyle = '#75695a'; c.font = `italic ${CARD_S}px Georgia, serif`; for (const l of source) { c.fillText(l, CARD_PAD, y + SH / 2); y += SH; } }
  for (const q of pics) { const ph = Math.round(q.naturalHeight * room / q.naturalWidth); c.drawImage(q, CARD_PAD, y, room, ph); y += ph + 26; }
  cardVR.geometry.dispose(); cardVR.geometry = new THREE.PlaneGeometry(CARD_WIDE, CARD_WIDE * cv.height / CARD_W);
  cardVR.userData.words = [W(find.title), W(find.text), W(find.source)].join(' / '); cardVR.material.map.dispose(); cardVR.material.map.needsUpdate = true;       // dispose: it is taller once its pictures have come, and a texture on the graphics card keeps the size it was made with
}
function readCardVR(one) {
  cardAt = one.id; cardImgs = (one.pictures ?? []).map(src => { const i = new Image(); i.onload = () => { if (cardAt === one.id) drawCardVR(); }; i.src = src; return i; });
  if (panel.visible) summon(false);
  drawCardVR(); placeInFront(cardVR); cardVR.visible = true; cardVR.userData.card = one.id; label();
}
function shutCardVR() { if (!cardVR.visible) return; cardVR.visible = false; cardAt = null; cardVR.userData.card = ''; label(); }

// ---------------------------------------------------------------- the family tree

// A page of its own, family-tree.html (made in venset-research/family-tree, brought here by scripts/pack.sh), laid over the house from wherever one stands. The
// house waits behind it just as it was, an open photograph too, and the page is kept for the next time. A headset cannot show it: there the visit in VR ends first.
const treeBox = $('treebox'), treePage = treeBox.querySelector('iframe');
function openTree() {
  if (!walking || busy || laid() || mode() !== 'museum') return; if (renderer.xr.isPresenting) { vr.tree = true; mouseHeld = false; renderer.xr.getSession().end(); return; }
  if (choices.hidden) freeMouse(); else shutMenu(false); showTree();      // an open menu has let the mouse go already, and knows whether it was held
}
function showTree() {
  keys.clear(); stick.x = stick.y = speed.x = speed.y = 0; knob.style.transform = '';
  if (!treePage.hasAttribute('src')) treePage.src = `family-tree.html?embed=1&lang=${LANG}`;
  treeBox.showModal();
}
$('treeback').addEventListener('click', () => { treeBox.close(); if (mouseHeld) lock(); });
treeBox.addEventListener('close', () => { (walking ? canvas : vrButton).focus(); if (mouseHeld) say(T('look.again', 'Click to look with the mouse again'), 4); });
addEventListener('message', e => { if (e.source === treePage.contentWindow && e.data === 'venset:close-tree') treeBox.close(); });      // Esc, pressed inside the page

// ---------------------------------------------------------------- the library on the shelves

// Five volumes, a page of its own, volumes.html, laid over the house from either shelf. It is made by scripts/build_library.py from content/library,
// in both tongues; LIBRARY.md has the shelves and the keys. 1-5 choose a volume there; the round button at the shelf opens the one last read, and the small button
// above it, like the keys, each time opens the next. The page says which volume it went to so that the two stay of one mind.
const bookBox = $('bookbox'), bookPage = bookBox.querySelector('iframe');
function showBook(n) { n = (n + BOOKS) % BOOKS; book.at = n; if (bookPage.contentWindow) bookPage.contentWindow.postMessage({ book: n }, '*'); label(); }
function openBook(n = book.at < 0 ? 0 : book.at) {
  if (!walking || busy || laid() || renderer.xr.isPresenting) return;
  if (choices.hidden) freeMouse(); else shutMenu(false);      // as the family tree is opened
  keys.clear(); stick.x = stick.y = speed.x = speed.y = 0; knob.style.transform = '';
  n = (n + BOOKS) % BOOKS; book.at = n;
  if (!bookPage.hasAttribute('src')) bookPage.src = `volumes.html?embed=1&v=${n + 1}&lang=${LANG}`;
  else bookPage.contentWindow.postMessage({ book: n }, '*');
  bookBox.showModal(); label();
}
$('bookback').addEventListener('click', () => { bookBox.close(); if (mouseHeld) lock(); });
bookBox.addEventListener('close', () => { (walking ? canvas : vrButton).focus(); if (mouseHeld) say(T('look.again', 'Click to look with the mouse again'), 4); });
addEventListener('message', e => {
  if (e.source !== bookPage.contentWindow) return;
  if (e.data === 'venset:close-book') bookBox.close();
  else if (e.data === 'venset:book-ready') bookPage.contentWindow.postMessage({ book: book.at < 0 ? 0 : book.at }, '*');
  else if (e.data && typeof e.data === 'object' && Number.isInteger(e.data.book)) { book.at = e.data.book; label(); }
});

// ---------------------------------------------------------------- the side quests

// Six stories, a page of its own, sidequests.html, laid over the house from the cupboard each is found at (FINDS). It is made by scripts/build_sidequests.py from content/sidequests, in both tongues; SIDEQUESTS.md has the places and
// the keys. Laid over the house, the page shows only the quest that was found: there are no tabs, and the digits and arrows do nothing there.
const questBox = $('questbox'), questPage = questBox.querySelector('iframe');
function openQuest(n) {
  if (!walking || busy || laid() || renderer.xr.isPresenting) return;
  if (choices.hidden) freeMouse(); else shutMenu(false);      // as the family tree and the library are opened
  keys.clear(); stick.x = stick.y = speed.x = speed.y = 0; knob.style.transform = '';
  n = Math.max(0, Math.min(FINDS.length - 1, n)); quest.at = n;
  if (!questPage.hasAttribute('src')) questPage.src = `sidequests.html?embed=1&q=${n + 1}&lang=${LANG}`;
  else questPage.contentWindow.postMessage({ quest: n }, '*');
  questBox.showModal(); label();
}
$('questback').addEventListener('click', () => { questBox.close(); if (mouseHeld) lock(); });
questBox.addEventListener('close', () => { (walking ? canvas : vrButton).focus(); if (mouseHeld) say(T('look.again', 'Click to look with the mouse again'), 4); });
addEventListener('message', e => {
  if (e.source !== questPage.contentWindow) return;
  if (e.data === 'venset:close-quest') questBox.close();
  else if (e.data === 'venset:quest-ready') questPage.contentWindow.postMessage({ quest: quest.at < 0 ? 0 : quest.at }, '*');
});

// ---------------------------------------------------------------- the framed cards, and the album on the kitchen table

// A card is a few lines about the spot one stands on (CARDS), on parchment in a frame, laid before the house and not over it. Esc, a click beside it or its button puts it away.
const cardBox = $('cardbox'), write = c => { $('cardtitle').textContent = W(c.title); $('cardtext').textContent = W(c.text); $('cardsource').textContent = W(c.source); };
function setDown() {                                        // as the family tree, the library and the side quests are opened
  if (choices.hidden) freeMouse(); else shutMenu(false); keys.clear(); stick.x = stick.y = speed.x = speed.y = 0; knob.style.transform = '';
}
function openCard(c) {
  if (!walking || busy || laid() || photo.open || guest.asleep) return;
  if (renderer.xr.isPresenting) { readCardVR(c); return; }            // the headset has its own card, a metre before the eyes (readCardVR)
  setDown(); card.at = c.id;
  write(c);
  $('cardpictures').replaceChildren(...(c.pictures ?? []).map(src => { const i = new Image(); i.alt = ''; i.onerror = () => i.remove(); i.src = src; return i; }));       // fetched now and not before; one that is missing is left out
  cardBox.showModal(); cardBox.scrollTop = 0;
}
const putAway = box => { box.close(); if (mouseHeld) lock(); };
$('cardback').addEventListener('click', () => putAway(cardBox)); cardBox.addEventListener('click', e => { if (e.target === cardBox) putAway(cardBox); });      // the dialog itself is only hit beside the card
// The album: a page of its own, album.html, with the family photographs of content/album.json in their order, and under each its caption if it has one. It opens at the first each time, for nothing on it says where one is.
const albumBox = $('albumbox'), albumPage = albumBox.querySelector('iframe');
function openAlbum() {
  if (!walking || busy || laid() || photo.open || guest.asleep || renderer.xr.isPresenting) return; setDown();
  if (!albumPage.hasAttribute('src')) albumPage.src = `album.html?embed=1&lang=${LANG}`; else albumPage.contentWindow.postMessage({ photograph: 0 }, '*');
  albumBox.showModal(); albumPage.focus();
}
$('albumback').addEventListener('click', () => putAway(albumBox));
for (const box of [cardBox, albumBox]) box.addEventListener('close', () => { (walking ? canvas : vrButton).focus(); if (mouseHeld) say(T('look.again', 'Click to look with the mouse again'), 4); });
addEventListener('message', e => { if (e.source === albumPage.contentWindow && e.data === 'venset:close-album') albumBox.close(); });      // Esc, pressed inside the page

// ---------------------------------------------------------------- the two tongues (CONTENT.md)

// The visitor has chosen the other one, in the menu or on the start page. What stands in index.html words.js has changed already; here is what app.js has said since. The pages that lie over the house are told as well, open or not: an
// open one stays open where it was, and says the same in the other tongue. (The menu cannot be reached under them; it is so for whoever calls speak() some other way.)
onSpeak(lang => {
  label(); if (panel.visible) paint(); $('hint').classList.remove('on'); $('hint').textContent = ''; if (telling[1] && telling[0].closest('.failed') === null) telling[0].textContent = telling[1]();
  if (cardBox.open) write(CARDS.find(c => c.id === card.at)); if (cardVR.visible) drawCardVR(); for (const page of [treePage, bookPage, questPage, albumPage]) if (page.hasAttribute('src')) page.contentWindow.postMessage({ lang }, '*');
});
$('tongue').addEventListener('click', () => speak(other()));

// ---------------------------------------------------------------- what one hears: steps, boards that creak, the radio, the wall clock (AUDIO.md)

// Nothing is made or fetched before somebody walks in. One's own steps go straight to the ears; a creak comes from its board, the radio and the clock from their cases,
// wherever one turns. All of it passes one gain, which the row Sound in the menu shuts and opens.
const STRIDE = .67, SLACK = .06, STEP = .25, CREAK = .15;   // metres from one footfall to the next, and how far one may sway without walking; how loud, as gains on files that all peak at -3 dB
// The wall clock, its tick and its hour bell. gain: right beside it; half: the metres at which that is halved, and steep: how fast it falls about there; gone: from here on, nothing at all.
const TICK = { gain: .25, half: 3.7, steep: 4, gone: 11 }, CHIME = { gain: .4, half: 7, steep: 5, gone: 12.2 };
const STEPS = [1, 2, 3, 4].map(n => `step_wood_0${n}`), VOICES = [1, 2, 3, 4].map(n => `creak_floor_0${n}`);
// The boards that creak: x, y, floor, and which of the four voices; a board keeps its own. Off doorways and rings, 1 m inside the room where it is wide enough (AUDIO.md has the measures).
const CREAK_REACH = .45, CREAK_REST = 6000, CREAKS = [
  [-5.15, -1.75, .13, 0], [-2.6, -1.5, -.06, 2],         // living room: by the sofa, by the television
  [2.57, -1.53, 0, 1], [3.26, -2.54, 0, 0], [-.54, -.8, 0, 3], [.54, -.8, 0, 1], [-1.36, 1.36, 0, 1],       // kitchen, hall, entry and the small hallway
  [-2.42, -2.94, 2.26, 0], [-3.39, -2.93, 2.26, 3], [.06, -.72, 2.26, 1], [.16, -1.92, 2.26, 2],        // storage, rose bedroom
  [-.38, -3.18, 2.27, 3], [.82, -2.98, 2.06, 0], [2.6, -2.33, 2.2, 0],         // landing and the top step of the stairs, red bedroom
].map(([x, y, z, voice]) => ({ x, y, z, voice, heard: -1e9 }));
// The set in the corner of the living room: the middle of living.Radio in light/house_light.glb. Sofas and table keep one 2.1 m from it, so its button reaches further than a ring's.
const RADIO_AT = [-7.589, -3.997, .849], RADIO_REACH = 2.95;
// gain: brings each record to the same loudness behind the set's own two filters. Station 1 is the waltzes; 2 to 6 are the five volumes read aloud, the 1950s
// wireless take from venset-research/library/radio/audio/oldtime; 7 is the hiss between stations. The numbers on the keys are these, the key down to station 1 (LIBRARY.md, AUDIO.md)
const RADIO = [
  { name: 'The waltzes', midway: true, tracks: [{ file: 'danube_waves_1914_pietro_deiro.mp3', gain: 2.8 }, { file: 'estellita_waltz_1908_burin_siegel.mp3', gain: 1.6 }] },
  { name: 'Venset: the place', tracks: [{ file: '01-venset-the-place.mp3', gain: .8 }] },
  { name: 'Brateng: the farm', tracks: [{ file: '02-brateng-the-farm.mp3', gain: .8 }] },
  { name: 'Trygve', tracks: [{ file: '03-trygve.mp3', gain: .8 }] },
  { name: 'Martha', tracks: [{ file: '04-martha.mp3', gain: .8 }] },
  { name: 'The children', tracks: [{ file: '05-the-children.mp3', gain: .8 }] },
  { name: 'Between stations', loop: true, tracks: [{ file: 'radio_static_loop.mp3', gain: .6 }] },
], stationName = i => T(`station.${i + 1}`, RADIO[i].name);
// The five volumes on the shelves, at the middle of living.Bookshelf and of storage.Bookcase in the light model, in house metres; reach: how near a visitor must stand (LIBRARY.md).
const SHELVES = [{ name: 'living room', x: -5.23, y: -3.96, z: 0, reach: 1.25 }, { name: 'storage bedroom', x: -4.37, y: -.86, z: 2.26, reach: 1.25 }];
const BOOK_NAMES = ['Venset: the place', 'Brateng: the farm', 'Trygve', 'Martha', 'The children'], BOOKS = BOOK_NAMES.length;
const book = { near: null, at: -1 };            // near: the shelf one stands by; at: the volume last opened, -1 before any
// The six cupboards that hold a side quest, by the owner's list of 2026-12-29: the middle of the object in the light model, in house metres, and the floor before it; reach: how near a visitor must
// stand (SIDEQUESTS.md). no is the side quest's number in sidequests.html. Where two things stand close together the nearer one is offered.
const FINDS = [
  { no: 1, name: 'The Tsar of Stamsund', x: .85, y: -.55, z: 2.245, reach: .9 },           // rosebed.Cupboard_frame, the far corner of the rose bedroom
  { no: 2, name: 'Ho Lette på Venset', x: 2.97, y: -4.67, z: .035, reach: .9 },            // utility.Cupboard, over the washing machine
  { no: 3, name: 'Mathilde Dalager', x: .77, y: 1.12, z: .005, reach: .9 },                // hall.Chest, the painted chest
  { no: 4, name: 'Sigurd Ingvard Grøtheim', x: -.67, y: -3.79, z: 2.275, reach: .9 },      // landing.Cupboard_door, at the top of the stairs
  { no: 5, name: 'The Soviet prisoner', x: -1.89, y: -.46, z: -.055, reach: .9 },          // living.Old_cabinet, two doors, on the right as one comes in from the hall
  { no: 6, name: 'Oluf and Fina', x: -5.55, y: -.35, z: .125, reach: .9 },                 // living.Display_cabinet, glass doors, the ships on top
];
const quest = { near: null, at: -1 };           // near: the cupboard one stands before; at: the side quest last opened, -1 before any
// The framed cards: a few lines each, about the very spot, title, text and source in both tongues. They are content and not code: content/cards.json, with their pictures in content/cards/<id>/ (CARDS.md), written by hand or with the desk
// editor (EDITOR.md). area: house or outside; reach: how near a visitor must stand; letter: the owner's mark on the plan of the yard, or null.
const CARDS = [];
const card = { near: null, at: null, marks: null };          // near: the card one stands at; at: the id of the one last read; marks: the rings of light on the ground of the yard (marks.js)
function hangCards({ cards }) {
  for (const c of cards) { c.at = areas[c.area]?.nav.stand(c.x, c.y, c.z); if (c.at) CARDS.push(c); else console.warn(`no room to stand at the card ${c.id}`); }
  const yard = CARDS.filter(c => c.area === 'outside'); if (!yard.length) return;
  card.marks = makeMarks(yard.map(c => { const { x, y } = c, z = areas.outside.nav.floor(x, y, c.z)?.z ?? c.z; return { x, y, z, up: facingUp('outside', x, y, z) }; }), graded, glow.uniforms.breath); scene.add(card.marks);
}
// The photograph album on the kitchen table (album.js): its middle, the floor, the height of the table's top (kitchen.Table_top), and how far it is turned from the table's edge, so that whoever comes in from the hall can read it.
const ALBUM = { x: 2.77, y: -.8, z: .005, top: .735, turn: -12 * RAD, reach: .95, open: true };
const album = { near: null, meshes: [], photos: [] };          // photos: content/album.json, in the order they are shown
function layAlbum() {                           // it is seen from wherever the table is (nav/see.json), so it goes by the table's own number
  const { root, meshes } = files.ground, { id } = meshes.find(o => o.name === 'kitchenatlas_0').userData; album.meshes = makeAlbum(ALBUM, graded, SHARP);
  for (const o of album.meshes) { o.userData = { room: 'kitchen', id }; o.matrixAutoUpdate = false; root.add(o); meshes.push(o); renderer.initTexture(o.material.map); pictures.set(o.material.map, { bytes: o.material.map.image.width ** 2 * 4 * 4 / 3, format: 'album' }); } shown = []; show(me);
}
// The clock on the living-room wall: the middle of living.Wall_clock in the same file. Its sound goes round by the doorways (their middles, off the walking map), not through walls
// and floors: the bedroom above and the yard behind the wall lie nearer to it than the television does.
const CLOCK_AT = [-8.045, -1.128, 1.775], WAYS = { hall: [-1.2, -1.03, 0], entry: [-.17, -.16, 0], kitchen: [1.3, -1, 0], utility: [2.04, -4.1, 0], stairs: [.82, -1.6, 0], landing: [.82, -3.05, 2.27] };
const WALLS = { outside: .25, first: .4, ground: 1 };       // the radio through the wall (-12 dB) and through the floor (-8 dB), besides what the distance takes

const sound = { on: true, ctx: null, master: null, files: {}, steps: 0, metres: 0, creaks: 0, lastStep: null, lastCreak: null, ear: null };       // ear: where the listener is, in house metres
const radio = { on: false, near: false, station: 0, track: 0, el: null, level: null, wall: null, knob: null, panner: null, behind: 0, run: 0, records: {} };       // near: within reach, whether or not a ring goes before it
const clock = { on: false, tick: null, beat: null, level: null, bell: null, panner: null, far: null, heard: [0, 0], hour: null, strokes: [], struck: null, strike };       // tick: the loop while it goes; beat: its first beat, { wall: in seconds of the day's clock, at: in the context's }; far: metres to it by the doorways; heard: the two gains; strokes: when each of the last striking falls, in the context's seconds; struck: when that began, as Date.now()
const foot = { x: null, y: 0, z: 0, gone: 0, side: 1 };     // follows the visitor on a leash of SLACK metres; gone: how far since the last footfall
const fade = (gain, to, seconds) => { const t = sound.ctx.currentTime; gain.cancelScheduledValues(t); gain.setValueAtTime(gain.value, t); gain.linearRampToValueAtTime(to, t + seconds); };
const placed = ([x, y, z], refDistance, rolloffFactor = 1) => new PannerNode(sound.ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance, rolloffFactor, maxDistance: 12, positionX: x, positionY: z, positionZ: -y });

// by the click on Walk in or Enter VR
function wake() {
  if (sound.ctx) { sound.ctx.resume(); return; }
  let c; try { c = new AudioContext(); } catch (e) { console.warn('no sound here', e); return; }
  sound.ctx = c; sound.master = new GainNode(c, { gain: +sound.on }); sound.master.connect(c.destination);
  for (const name of [...STEPS, ...VOICES, 'clock_tick_loop', 'clock_bell_one']) bytes(`audio/${name}.mp3`).then(b => c.decodeAudioData(b)).then(b => { sound.files[name] = b; }).catch(e => console.warn(name, e));
  clock.panner = placed(CLOCK_AT, 1, 0); clock.panner.connect(sound.master);      // gives the side it comes from; how loud is reckoned in clockwork()
  clock.level = new GainNode(c, { gain: 0, channelCount: 1, channelCountMode: 'explicit' }); clock.bell = new GainNode(c, { gain: 0 }); clock.level.connect(clock.panner); clock.bell.connect(clock.panner);
  // the set: one small loudspeaker in a wooden case
  const el = radio.el = new Audio(), chain = [new MediaElementAudioSourceNode(c, { mediaElement: el }), new BiquadFilterNode(c, { type: 'highpass', frequency: 220, channelCount: 1, channelCountMode: 'explicit' }), new BiquadFilterNode(c, { type: 'lowpass', frequency: 3800 }),
    radio.level = new GainNode(c), radio.wall = new GainNode(c), radio.knob = new GainNode(c, { gain: 0 }), radio.panner = placed(RADIO_AT, 1.5, 1.3), sound.master]; chain.reduce((a, b) => a.connect(b));
  el.load();                                                // Safari lets an element play later if it was touched in a click
  el.addEventListener('ended', () => {
    if (!radio.on) return; const st = RADIO[radio.station];
    if (st.tracks.length > 1) spin(radio.track + 1).catch(broken);
    else if (st.loop) spin(0).catch(broken);
    else { tune(false); say(T('radio.ended', 'The programme has ended. The radio falls silent.'), 5); }       // a volume read aloud is not played again
  });
  el.addEventListener('timeupdate', () => { const { tracks } = RADIO[radio.station]; if (tracks.length > 1 && el.duration - el.currentTime < 30) record(tracks[(radio.track + 1) % tracks.length].file).catch(() => {}); });
}
function hush(on = !sound.on) { sound.on = on; $('sound').setAttribute('aria-pressed', on); if (sound.ctx) fade(sound.master.gain, +on, .08); if (panel.visible) paint(); }

function play(name, gain, rate, out) {
  const buffer = sound.files[name]; if (!buffer) return false;       // not here yet
  const s = new AudioBufferSourceNode(sound.ctx, { buffer, playbackRate: rate }); s.connect(new GainNode(sound.ctx, { gain })).connect(out).connect(sound.master); s.onended = () => out.disconnect(); s.start(); return true;
}
const stray = by => 1 + by * (2 * Math.random() - 1);
// one footfall for every stride of the way. What is measured is a point drawn after the visitor on a short leash: a head that sways on the spot, as in a headset, does not move it
function tread(now) {
  if (!walking || busy || !sound.ctx || me.area !== 'house' || photo.open || document.hidden && !renderer.xr.isPresenting) { foot.x = null; return; }
  if (foot.x === null) { Object.assign(foot, { x: me.x, y: me.y, z: me.z, gone: 0 }); return; }
  const dx = me.x - foot.x, dy = me.y - foot.y, dz = me.z - foot.z, far = Math.hypot(dx, dy, dz), by = far - SLACK; if (by <= 0) return;
  foot.x += dx / far * by; foot.y += dy / far * by; foot.z += dz / far * by; foot.gone += by; sound.metres += by; if (foot.gone < STRIDE) return; foot.gone %= STRIDE; foot.side = -foot.side;
  let n; do n = Math.floor(Math.random() * 4); while (n === sound.lastStep);
  if (play(STEPS[n], STEP * 10 ** (Math.random() * .2 - .1), stray(.04), new StereoPannerNode(sound.ctx, { pan: renderer.xr.isPresenting ? 0 : .15 * foot.side }))) { sound.steps++; sound.lastStep = n; }
  let board = null, best = CREAK_REACH; for (const b of CREAKS) { const far = Math.hypot(b.x - me.x, b.y - me.y); if (far <= best && Math.abs(b.z - me.z) < .4) { best = far; board = b; } }
  if (board && now - board.heard > CREAK_REST && play(VOICES[board.voice], CREAK, stray(.05), placed([board.x, board.y, board.z], 1.7))) { board.heard = now; sound.creaks++; sound.lastCreak = CREAKS.indexOf(board); }
}
// the ears are where the picture was taken from, in a headset too
function listen() {
  if (!sound.ctx) return; const l = sound.ctx.listener, m = camera.matrixWorld.elements, at = [m[12], m[13], m[14]], way = [-m[8], -m[9], -m[10], m[4], m[5], m[6]]; sound.ear = [m[12], -m[14], m[13]];
  if (l.positionX) ['positionX', 'positionY', 'positionZ', 'forwardX', 'forwardY', 'forwardZ', 'upX', 'upY', 'upZ'].forEach((k, i) => { l[k].value = [...at, ...way][i]; }); else { l.setPosition(...at); l.setOrientation(...way); }       // Firefox has only the old way
  const wall = WALLS[me.area === 'outside' ? 'outside' : me.z > 1.5 ? 'first' : 'ground']; if (wall !== radio.behind) { radio.behind = wall; radio.wall.gain.setTargetAtTime(wall, sound.ctx.currentTime, .15); }
}

// metres from under the clock to the visitor, through every doorway on the way
function wayFromClock({ x, y, z }) {
  const w = WAYS, by = z > 2 ? [w.hall, w.stairs, w.landing] : z > .2 ? [w.hall, w.stairs] : x > 1.3 ? y > w.utility[1] ? [w.hall, w.kitchen] : [w.hall, w.kitchen, w.utility] : y > w.entry[1] ? [w.hall, w.entry] : x < w.hall[0] || y < -2 ? [] : [w.hall];
  let at = [CLOCK_AT[0], CLOCK_AT[1], 0], sum = 0; for (const p of [...by, [x, y, z]]) { sum += Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]); at = p; } return sum;
}
const carried = ({ gain, half, steep, gone }, far) => far >= gone ? 0 : gain * (1 - (far / gone) ** 4) / (1 + (far / half) ** steep);       // the second factor brings it softly down to nothing at the end of its reach
// Every frame, also under the family tree. The clock goes while somebody walks in the house and could hear it, wherever they are in it: only its loudness follows them, so nobody's steps start it
// afresh. The loop is laid on the time of day: a beat on every whole second, tick on the even ones. The bell strikes as the hour turns, for those who are there; afterwards nobody hears of it.
function clockwork() {
  const c = sound.ctx; if (!c) return; const ms = Date.now(), day = new Date(ms), hour = day.getHours(), turned = clock.hour !== null && hour !== clock.hour && !day.getMinutes() && day.getSeconds() < 3; clock.hour = hour;
  const on = clock.on = walking && sound.on && c.state === 'running' && me.area === 'house' && !photo.open && !covered() && !(document.hidden && !renderer.xr.isPresenting); clock.far = on ? wayFromClock(me) : null;
  [[clock.level, TICK], [clock.bell, CHIME]].forEach(([node, law], i) => { const to = on ? carried(law, clock.far) : 0; if (to !== clock.heard[i]) { clock.heard[i] = to; node.gain.setTargetAtTime(to, c.currentTime, .03); } });
  if (!on) { clock.tick?.stop(c.currentTime + .2); clock.tick = clock.beat = null; return; }
  const buffer = sound.files.clock_tick_loop; if (!clock.tick && buffer) {
    const early = .04, wall = Math.ceil(ms / 1000 + early), at = c.currentTime + wall - ms / 1000; clock.beat = { wall, at };       // in the file the beats fall on the half seconds; it begins in the hush just before the first
    clock.tick = new AudioBufferSourceNode(c, { buffer, loop: true }); clock.tick.connect(clock.level); clock.tick.start(Math.max(c.currentTime, at - early), wall % 4 + .5 - early);
  }
  if (turned) strike(hour % 12 || 12);
}
// n strokes, two seconds apart, each ringing on under the next
function strike(n) {
  const c = sound.ctx, buffer = sound.files.clock_bell_one; if (!clock.on || !buffer) return false;
  clock.strokes = Array.from({ length: n }, (_, i) => c.currentTime + .02 + 2 * i); clock.struck = Date.now(); for (const t of clock.strokes) { const s = new AudioBufferSourceNode(c, { buffer }); s.connect(clock.bell); s.start(t); } return true;
}

// A record is fetched whole when it is first wanted and not before; so one can begin in the middle of it whatever the server, and nothing is fetched twice.
const record = file => radio.records[file] ??= bytes('audio/' + file).then(b => URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }))).catch(e => { delete radio.records[file]; throw e; });
async function spin(n, midway = false) {
  const run = radio.run, { tracks } = RADIO[radio.station], track = n % tracks.length, url = await record(tracks[track].file), el = radio.el; if (run !== radio.run) return;
  radio.track = track; radio.level.gain.value = tracks[track].gain; el.loop = tracks.length === 1 && !!RADIO[radio.station].loop; el.src = url;
  if (midway) { await new Promise((ready, no) => { el.onloadedmetadata = ready; el.onerror = () => no(new Error('not a record')); }); if (run !== radio.run) return; el.currentTime = Math.random() * Math.max(0, el.duration - 20); }
  await el.play();
}
const broken = e => { radio.on = false; label(); say(T('fail.radio', 'The radio is silent: its record could not be fetched. Try again.'), 5, true); console.error(e); };
// on: a station is caught somewhere in its first record; a programme read aloud begins at its beginning. Without a station, the waltzes.
// loud, swell: how far the knob is turned, and the seconds that takes; by hand always the whole way (the haunted night has it play very faintly by itself)
async function tune(on = !radio.on, station = 0, loud = 1, swell = on ? .3 : .25) {
  if (!sound.ctx) return; if (on && !(station >= 0 && station < RADIO.length)) return;
  const run = ++radio.run; radio.on = on; label(); sound.ctx.resume();
  if (!on) { fade(radio.knob.gain, 0, swell); setTimeout(() => { if (run === radio.run) radio.el.pause(); }, swell * 1000 + 30); return; }
  radio.station = station; radio.knob.gain.cancelScheduledValues(0); radio.knob.gain.value = 0;
  try { await spin(0, !!RADIO[station].midway); if (run === radio.run) fade(radio.knob.gain, loud, swell); } catch (e) { if (run === radio.run) broken(e); }
}
function pick(i) { if (i < 0 || i >= RADIO.length) return; tune(true, i); say(T('radio.station', 'Station {n}: {name}', { n: i + 1, name: stationName(i) }), 3); }       // a key 1-7 or the small button by the set
document.addEventListener('visibilitychange', () => { clockwork(); if (!radio.on || renderer.xr.isPresenting) return; if (document.hidden) radio.el.pause(); else radio.el.play().catch(() => {}); });       // it does not play on behind another page

// ---------------------------------------------------------------- hands: keys, mouse, touch, thumbsticks

const keys = new Set(), stick = { x: 0, y: 0 }, speed = { x: 0, y: 0 };
const MOVES = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] }, TURNS = { ArrowLeft: 1, ArrowRight: -1 };
const ASLEEP = new Set(['Space', 'KeyN', 'KeyO', 'KeyT', 'Home', 'KeyH', 'KeyF', 'KeyC', 'KeyP']);       // out of action in the haunted night: photographs, the other looks, the family tree, the way back to the front door in one step, side quests, cards and the album
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (bookBox.open) {                                       // the library lies over the house: Esc and the digits go to it
    if (e.code === 'Escape') { e.preventDefault(); bookBox.close(); }
    else if (/^Digit[1-9]$/.test(e.code) && !e.repeat) { e.preventDefault(); if (+e.code.slice(5) <= BOOKS) showBook(+e.code.slice(5) - 1); }
    return;
  }
  if (questBox.open) {                                       // a side quest lies over the house: Esc goes back, M opens or shuts the fuller account
    if (e.code === 'Escape') { e.preventDefault(); questBox.close(); }
    else if (e.code === 'KeyM' && !e.repeat) { e.preventDefault(); questPage.contentWindow.postMessage('venset:flip', '*'); }
    return;
  }
  if (cardBox.open || albumBox.open) {                       // a card or the album: Esc puts it away, the arrows turn the album while the house has the keys
    if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) e.preventDefault();      // the same long press that opened it does not shut it again
    else if (e.code === 'Escape') { e.preventDefault(); (cardBox.open ? cardBox : albumBox).close(); }
    else if (albumBox.open && e.code in TURNS) { e.preventDefault(); albumPage.contentWindow.postMessage({ step: -TURNS[e.code] }, '*'); }
    return;
  }
  if (!walking || treeBox.open) return;
  if (e.code === 'KeyH' && e.shiftKey) { e.preventDefault(); if (!e.repeat) { if (guest.asleep) guest.end(); else fallNight(); } return; }       // at the back door the haunted night begins; once it is there, it ends anywhere. Everywhere else by day: nothing
  if (guest.still || guest.asleep && ASLEEP.has(e.code)) return;
  if (/^Digit[1-9]$/.test(e.code) && !e.repeat && !photo.open) {       // by the radio 1-7: the waltzes, the five volumes, the hiss between; at a shelf 1-5
    const i = +e.code.slice(5) - 1;
    if (book.near && !renderer.xr.isPresenting) { if (i < BOOKS) { e.preventDefault(); openBook(i); } }
    else if (radio.near && i < RADIO.length) { e.preventDefault(); pick(i); }
  }
  if (e.code === 'Home' || e.code === 'KeyH') { e.preventDefault(); home(); }
  if (e.code === 'Space' && !menu.contains(e.target)) { e.preventDefault(); if (!e.repeat) { shutMenu(); toggle(); } }       // on a choice of the menu, Space presses it
  if (e.code === 'Escape' && !e.repeat) { if (!choices.hidden) shutMenu(); else if (photo.open) leave(); else if (!busy && !locked() && performance.now() > freed + 400) openMenu(); }       // not by the same Esc that frees the mouse
  if (e.code === 'KeyM' && !e.repeat) turnMenu();
  const thing = { KeyF: 'quest', KeyC: 'card', KeyP: 'album' }[e.code];       // F: the side quest found where one stands, C: the card, P: the album, whichever of them the round button shows
  if (thing && !e.repeat && !photo.open && choices.hidden && offers().includes(thing)) { e.preventDefault(); KINDS[thing].does(); }
  if (e.code === 'KeyN' && !e.repeat) { if ((photo.open || photo.going) && (photo.spot ?? photo.near)?.pictures.length > 1) another(); else wearOr('night'); }       // where several pictures were taken, N goes round them
  if (e.code === 'KeyO' && !e.repeat) wearOr('old');
  if (e.code === 'KeyT' && !e.repeat) openTree();
  if (e.code === 'KeyS' && !choices.hidden) { e.preventDefault(); if (!e.repeat) hush(); return; }       // the menu open: sound on or off, not a step back
  if (e.code === 'KeyL' && !e.repeat) hush();       // lyd: the sound on or off at any time, like N, O and T
  if (e.code in MOVES || e.code in TURNS || e.code.startsWith('Shift')) { e.preventDefault(); keys.add(e.code); if (!e.repeat && !busy) shut = false; }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

function look(dx, dy, k) { me.yaw -= dx * k; me.pitch = THREE.MathUtils.clamp(me.pitch - dy * k, -85 * RAD, 85 * RAD); }
const locked = () => document.pointerLockElement === canvas;
async function lock() { if (matchMedia('(pointer: fine)').matches) try { await canvas.requestPointerLock(); } catch { say(T('look.drag', 'Drag to look round'), 5); } }
let drag = null, freed = -1e4;                              // when the visitor last freed the mouse
canvas.addEventListener('pointerdown', e => {
  if (walking && guest.asleep && locked()) { guest.touch(innerWidth / 2, innerHeight / 2); return; }
  if (!walking || locked() || drag) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer already gone */ } canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove', e => {
  if (!walking || laid()) return;
  if (locked()) { look(e.movementX, e.movementY, .0022); return; }
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy);
  look(-dx, -dy, camera.fov * RAD / innerHeight * 1.25);    // the picture follows the finger
});
const letGo = e => { if (drag?.id !== e.pointerId) return; const click = drag.far < 5 && e.type === 'pointerup'; drag = null; canvas.classList.remove('dragging'); if (click) { shutMenu(false); if (guest.asleep && guest.touch(e.clientX, e.clientY)) return; if (e.pointerType === 'mouse') lock(); } };       // a click beside the menu puts it away
canvas.addEventListener('pointerup', letGo); canvas.addEventListener('pointercancel', letGo);
document.addEventListener('pointerlockchange', () => {
  if (locked()) return; if (ours) { ours = false; return; }                        // let go for the menu or the family tree: nothing else changes
  freed = performance.now(); if (laid()) return; if (document.hasFocus()) leave(); if (walking) say(T('look.either', 'Drag to look, or click to look with the mouse again'), 4);
});

const ring = $('stick'), knob = ring.firstElementChild;
const push = e => { const b = ring.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left - r) / r, y = (e.clientY - b.top - r) / r, n = Math.max(1, Math.hypot(x, y)); stick.x = x / n; stick.y = -y / n; knob.style.transform = `translate(${stick.x * r * .6}px, ${-stick.y * r * .6}px)`; };
ring.addEventListener('pointerdown', e => { ring.setPointerCapture(e.pointerId); push(e); });
ring.addEventListener('pointermove', e => { if (ring.hasPointerCapture(e.pointerId)) push(e); });
for (const k of ['pointerup', 'pointercancel']) ring.addEventListener(k, () => { stick.x = stick.y = 0; knob.style.transform = ''; });

let said = 0, grave = 0;
function say(text, seconds, matters = false) { const t = performance.now(); if (!matters && t < grave) return; $('hint').textContent = text; $('hint').classList.add('on'); said = t + seconds * 1000; if (matters) grave = said; }       // what went wrong is not talked over

// ---------------------------------------------------------------- the headset

const vr = { wait: 0, align: false, turned: false, pressed: false, called: false, spent: false, tree: false, head: new THREE.Vector3(), way: new THREE.Vector3() };
async function askVR() {
  if (!navigator.xr || !await navigator.xr.isSessionSupported('immersive-vr').catch(() => false)) return;
  vrButton.hidden = $('vrkeys').hidden = false;
  vrButton.addEventListener('click', async () => {
    wake();
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] });
      s.addEventListener('selectstart', e => { if (guest.still) guest.goOn(); else if (cardVR.visible) shutCardVR(); else if (panel.visible) press(e.inputSource); else toggle(); });       // the trigger of either hand, or a pinch; with the menu there, the right one chooses, and with a card read it puts it away
      s.addEventListener('end', () => { if (guest.still) guest.goOn(); if (photo.open || photo.going) close(); if (radio.on) tune(false); summon(false); shutCardVR(); plate.visible = false; labelled = ''; rig.rotation.y = 0; camera.position.set(0, 0, 0); camera.quaternion.identity(); walking = false; start.classList.remove('gone'); resize(); if (vr.tree) { vr.tree = false; setTimeout(showTree); } });       // the family tree was chosen: it lies on the page when the headset comes off
      vr.wait = 3; await renderer.xr.setSession(s); walking = true; start.classList.add('gone');
    } catch (e) { progress(1, () => T('fail.headset', 'The headset did not answer. Try again.')); console.error(e); }
  });
}
// the headset moves the camera inside the rig; the rig follows walking and turning. Returns the push of the left thumbstick
function headset() {
  const h = camera.position; vr.way.set(0, 0, -1).applyQuaternion(camera.quaternion);
  if (vr.wait) { vr.wait--; vr.align = true; return [0, 0]; }                      // the first frames still carry the pose of the flat page
  if (vr.align) { vr.align = false; rig.rotation.y = me.yaw - Math.atan2(-vr.way.x, -vr.way.z); rigUnderHead(); }
  const c = Math.cos(rig.rotation.y), s = Math.sin(rig.rotation.y), hx = rig.position.x + c * h.x + s * h.z, hz = rig.position.z - s * h.x + c * h.z;
  if (!photo.full) areas[me.area].nav.walk(me, hx - me.x, -hz - me.y);       // steps taken in the real room; the map only takes note
  me.yaw = rig.rotation.y + Math.atan2(-vr.way.x, -vr.way.z);
  let x = 0, y = 0, right = null, back = false;
  for (const i of renderer.xr.getSession().inputSources) {
    if (i.handedness === 'right') right = i; const a = i.gamepad?.axes; if (!a) continue;
    const ax = a[2] ?? a[0] ?? 0, ay = a[3] ?? a[1] ?? 0;
    if (i.handedness === 'left') { x = Math.abs(ax) > .15 ? ax : 0; y = Math.abs(ay) > .15 ? -ay : 0; const b = i.gamepad.buttons[4]?.pressed; if (b && !vr.called) { if (cardVR.visible) shutCardVR(); else summon(); } vr.called = b; }       // X: the menu, or away with the card
    else {
      if (Math.abs(ax) > .7 && !vr.turned) { vr.turned = true; const px = hx, pz = hz; rig.rotation.y -= Math.sign(ax) * 30 * RAD; me.yaw -= Math.sign(ax) * 30 * RAD; const c2 = Math.cos(rig.rotation.y), s2 = Math.sin(rig.rotation.y); rig.position.x = px - (c2 * h.x + s2 * h.z); rig.position.z = pz - (-s2 * h.x + c2 * h.z); }
      if (Math.abs(ax) < .4) vr.turned = false;
      const b = i.gamepad.buttons[4]?.pressed; if (b && !vr.pressed) { if (photo.open) another(); else home(); } vr.pressed = b;      // A: back to the front door, or the next photograph
    }
    back ||= i.gamepad.buttons[5]?.pressed;
  }
  if (!back) vr.spent = false; else if (cardVR.visible) { vr.spent = true; shutCardVR(); } else if (panel.visible) { vr.spent = true; summon(false); } else if (!vr.spent) leave();       // B or Y: away with the card, away with the menu, and only at the next press out of the photograph
  if (panel.visible) point(right);
  return photo.open || cardVR.visible ? [0, 0] : [x, y];
}
function rigUnderHead(p = me) { const h = camera.position, c = Math.cos(rig.rotation.y), s = Math.sin(rig.rotation.y); rig.position.x = p.x - (c * h.x + s * h.z); rig.position.z = -p.y - (-s * h.x + c * h.z); }

// ---------------------------------------------------------------- every frame

// The haunted night (HUNT.md) is a module of its own, haunt.js, fetched as somebody comes up to the back door by the utility room, where it begins. By day nothing of it runs and every field
// here is empty. step: before each picture; draw: a way of drawing it, which says whether it drew; asleep: the museum's own things are out of action; still: draws the house while the opening
// card lies over it, and nothing moves; choices: what the menu offers instead; touch: a click or a trigger at something lying there; goOn: puts the card away; end: brings the day back
const guest = { step: null, draw: null, asleep: false, still: null, choices: null, touch: null, goOn: null, end: null };
// the middle of its leaf, at the ground before it, read off light/outside_light.glb: the leaf stands at x 2.26 to 2.30, y -5.84 to -5.10, in the west wall of the annex
const BACK_DOOR = { x: 2.26, y: -5.46, z: -.39, reach: 1.5, near: false }, atBackDoor = (within = BACK_DOOR.reach) => me.area === 'outside' && Math.abs(me.z - BACK_DOOR.z) < .7 && Math.hypot(BACK_DOOR.x - me.x, BACK_DOOR.y - me.y) <= within;
const haunting = () => haunting.module ??= import('./haunt.js').catch(e => { haunting.module = null; throw e; });
async function fallNight() {
  const may = () => walking && !busy && !photo.open && mode() === 'museum' && atBackDoor(); if (!may()) return;
  try { const { begin } = await haunting(); if (may()) begin(); } catch (e) { say(T('fail.night', 'It could not be loaded. Try again.'), 5, true); console.error(e); }
}

let last = 0;
function tick(now) {
  clockwork(); if (covered()) return;                       // the house rests while the family tree, the library, a side quest or the album lies over it
  if (!files.ground.root && now - last < 30) return;        // while loading: the sky turns slowly and leaves the machine to the loader
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (guest.still) { ease(dt); renderer.info.reset(); guest.still(); listen(); return; }
  if (held) { const [x, y, z] = held.eye, [a, b, c] = held.target; rig.position.set(0, 0, 0); camera.position.set(x, z, -y); camera.lookAt(a, c, -b); }
  else if (files.ground.root) { if (!cardBox.open) step(dt, now); }      // behind a framed card the house is still drawn, but nobody walks or turns
  else { me.yaw -= dt * .03; camera.rotation.set(.02, me.yaw, 0); }         // until the house is there, the view from it
  glow.uniforms.breath.value = CALM ? .92 : .86 + .14 * Math.sin(now / 1000 * 1.6);
  ease(dt); drift(now); glimmer(now); guest.step?.(now);
  renderer.info.reset(); if (!guest.draw?.()) renderer.render(scene, camera);
  listen(); if (sky.visible) mark('firstFrame');
  if (onFrame) { const f = onFrame; onFrame = null; f(); }
}

let looked = 0;
function step(dt, now) {
  const inVR = renderer.xr.isPresenting; let x = 0, y = 0, turn = 0;
  if (inVR) [x, y] = headset();
  else {
    for (const k of keys) { if (MOVES[k]) { x += MOVES[k][0]; y += MOVES[k][1]; } turn += TURNS[k] ?? 0; }
    x += stick.x; y += stick.y; me.yaw += turn * 1.7 * dt;
  }
  if (shut && !busy && !x && !y) shut = false;
  if (!walking || busy || shut || photo.open) x = y = 0;
  const n = Math.max(1, Math.hypot(x, y)), v = WALK[me.area] * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN : 1) * (me.area === 'house' && me.z > .2 && me.z < first - .15 ? .6 : 1);
  const s = Math.sin(me.yaw), c = Math.cos(me.yaw), ease = inVR ? 30 : 9;                          // slower on the stairs
  speed.x = damp(speed.x, (x * c - y * s) / n * v, ease, dt); speed.y = damp(speed.y, (x * s + y * c) / n * v, ease, dt);
  if (Math.hypot(speed.x, speed.y) < .01 && !x && !y) speed.x = speed.y = 0;
  const ox = me.x, oy = me.y, oz = me.z, oh = me.head; if (speed.x || speed.y) areas[me.area].nav.walk(me, speed.x * dt, speed.y * dt);
  if (me.area === 'house' && !files.first.root && me.z > .7 && !held) {          // nobody climbs to a floor that is not there yet
    Object.assign(me, { x: ox, y: oy, z: oz, head: oh }); speed.x = speed.y = 0; if (!files.first.waited) load('first').catch(e => { $('loading').hidden = true; say(T('fail.stairs', 'The first floor could not be loaded. Try the stairs again.'), 6, true); console.error(e); });
  }
  if (me.area === 'house') show(me); if (walking && now > looked && !photo.open) { looked = now + 250; ahead(); }

  const roof = me.z + me.head - .12;                        // the ceiling itself, less a hand: the feet follow the steps softly, the head must not
  me.foot = damp(me.foot, me.z, 11, dt); const eye = Math.min(me.eyeHeight, roof - me.foot); me.eye = damp(me.eye, eye, eye < me.eye ? 24 : 9, dt);
  const p = photo.open, g = photo.glide, over = (a, b) => p ? a + (b - a) * g : a;      // from the visitor's eye to the camera's
  if (inVR) { if (!photo.full) { rig.position.x += me.x - ox; rig.position.z -= me.y - oy; rig.position.y = me.foot; } }
  else { rig.position.set(over(me.x, p?.x), 0, -over(me.y, p?.y)); rig.rotation.y = 0; camera.position.set(0, over(me.foot + me.eye, p?.eye_z), 0); camera.rotation.set(me.pitch, me.yaw, 0); }
  if (!p && !busy && now > photo.sought) { photo.sought = now + 120; seek(); label(); }
  if (plate.visible) carryPlate(dt); tread(now);

  const height = me.foot + (inVR ? camera.position.y : me.eye), up = sky.material.uniforms.up;
  up.value = sky.material.uniforms.first.value ? damp(up.value, height > storey ? 1 : 0, 8, dt) : 0;
  swing(dt);

  if (walking && !busy && !p) for (const d of doors) {
    if (d.from !== me.area || Math.abs(me.z - d.z) > .7) continue;
    const away = (d.x - me.x) * d.in[0] + (d.y - me.y) * d.in[1], side = Math.abs((d.x - me.x) * d.in[1] - (d.y - me.y) * d.in[0]);
    if (away < -.1 || away > 1.3 || side > d.half + .1) continue;
    if (away < .47 && speed.x * d.in[0] + speed.y * d.in[1] > .25) { $('hint').classList.remove('on'); pass(d); break; }
  }
  if (performance.now() > said) $('hint').classList.remove('on');
}

// for viewer/test and for looking things up in the console
let held = null;                                            // { eye, target, fov }: a fixed camera, in house metres
window.venset = {
  THREE, me, timing, areas, files, pictures, photo, shells, plate, panel, cardVR, panelRows: rows, PANEL, beam, motes, mood, LOOKS, GRADE, LAMP, DUSK, ROOMS, leaf, keys, stick, scene, camera, renderer, sky, get mode() { return mode(); }, turnMode, tall, get doors() { return doors; }, get busy() { return busy; }, set busy(on) { busy = on; }, guest, haunting, BACK_DOOR, atBackDoor, graded, CALM, freeMouse, lock, shutMenu, panel_: summon, seek, label, lay, get mouseHeld() { return mouseHeld; }, get walking() { return walking; }, get aimed() { return aimed; },
  get LANG() { return LANG; }, speak, T, W, missing, sound, radio, clock, CREAKS, RADIO, TICK, CHIME, STEP, CREAK, STRIDE, book, SHELVES, quest, FINDS, openQuest, card, CARDS, openCard, album, ALBUM, openAlbum, offers, offerNow, offerNext, hush, tune, put, pass, home, load, wear, toggle, another, leave, hold(area, eye, target, fov = 65) { put(area, { x: me.x, y: me.y, z: me.z, yaw: 0 }, true); held = { eye, target }; shown = []; show({ x: eye[0], y: eye[1], z: eye[2] - me.eyeHeight }); camera.fov = fov; camera.updateProjectionMatrix(); sky.material.uniforms.up.value = eye[2] > storey ? 1 : 0; },
  release() { held = null; shown = []; resize(); },
  stats() { let b = 0; const formats = {}; for (const p of pictures.values()) { b += p.bytes; formats[p.format] = (formats[p.format] ?? 0) + 1; } const i = renderer.info; return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, textureMiB: +(b / 2 ** 20).toFixed(1), formats, pixels: [canvas.width, canvas.height] }; },
};

// ---------------------------------------------------------------- begin

walkButton.addEventListener('click', () => { wake(); start.classList.add('gone'); document.body.classList.add('walking'); walking = true; canvas.focus(); lock(); });
renderer.setAnimationLoop(tick);

try {
  progress(0, () => T('load.view', 'Fetching the view'));
  await describe();
  sky.material.uniforms.ground.value = sky.material.uniforms.first.value = await skyPicture(world.skyboxes.ground.file, s => progress(s * .05, () => T('load.view', 'Fetching the view')));
  me.yaw = facing(-.35, 1); sky.visible = true;
  await load('ground');
  leaf.node = files.ground.root.getObjectByName('Hinge_hall_kitchen'); layAlbum();
  put('house', homePlace()); busy = false; mark('houseReady');
  walkButton.disabled = false; walkButton.focus(); askVR();
} catch (e) { if ($('progress').className !== 'failed') fail(T('fail.house', 'The house could not be loaded ({why}).', { why: e.message }), e); else throw e; }
