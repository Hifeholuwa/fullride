// The 3D engine: one WebGL renderer that draws every scene on the page.
// It pauses when nothing is on screen, and draws still pictures for people who turned motion off.
import * as T from './vendor/three.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BLUE = '#0f3dff', SKY = '#86a4ff', INK = '#050b3b';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const damp = (a, b, speed, dt) => a + (b - a) * (1 - Math.exp(-speed * dt));
const bounce = (t) => {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
  if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
  return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
};

/* The shared renderer, light and materials */
const gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
gl.toneMapping = T.LinearToneMapping;
gl.toneMappingExposure = 0.9;
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFShadowMap;

// A photo studio made of glowing panels. The boxes reflect it.
const studio = new T.Scene();
const room = new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: new T.Color('#b4c4f4').multiplyScalar(0.6), side: T.DoubleSide }));
studio.add(room);
for (const [w, h, x, y, z, power] of [[9, 5, 0, 9, 2, 7], [3, 11, -9, 2, 3, 5], [2, 9, 9, 1, 4, 4], [10, 1.4, 0, 3, 9.5, 3]]) {
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color('#ffffff').multiplyScalar(power), side: T.DoubleSide }));
  panel.position.set(x, y, z);
  panel.lookAt(0, 0, 0);
  studio.add(panel);
}
const light = new T.PMREMGenerator(gl).fromScene(studio, 0.03).texture;
const gloss = (color, more = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.85, ...more });
const paint = { blue: gloss('#0b3bff', { envMapIntensity: 0.6 }), deep: gloss('#050f63', { envMapIntensity: 0.45, clearcoat: 0.45, specularIntensity: 0.5 }), sky: gloss(SKY), gold: gloss('#ffc400', { envMapIntensity: 0.75 }), white: gloss('#f1f4ff', { envMapIntensity: 0.7 }), rope: gloss('#f4f7ff', { clearcoat: 0, roughness: 0.6 }) };

/** Text drawn flat onto the front of a box. */
function label(text, color, width, height, font = '600 {}px Poppins, sans-serif', share = 0.5) {
  const board = document.createElement('canvas');
  board.width = 512;
  board.height = Math.round((512 * height) / width);
  const pen = board.getContext('2d');
  let size = board.height * share;
  pen.font = font.replace('{}', size);
  size *= Math.min(1, 440 / pen.measureText(text).width);
  pen.font = font.replace('{}', size);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = color;
  pen.fillText(text, 256, board.height / 2 + size * 0.05);
  const map = new T.CanvasTexture(board);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
}

/** A soft shadow for the ground under a stack. */
function shadow(size) {
  const board = document.createElement('canvas');
  board.width = board.height = 256;
  const pen = board.getContext('2d');
  const fade = pen.createRadialGradient(128, 128, 30, 128, 128, 128);
  fade.addColorStop(0, 'rgb(2 6 50 / 1)');
  fade.addColorStop(0.5, 'rgb(2 6 50 / .45)');
  fade.addColorStop(1, 'rgb(2 6 50 / 0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 256, 256);
  const mesh = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: new T.CanvasTexture(board), transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function solid(geometry, material) {
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** A graduation cap, built from simple shapes. */
function makeCap(top, rope = paint.gold) {
  const cap = new T.Group();
  const skull = solid(new T.CylinderGeometry(0.62, 0.7, 0.46, 40), top);
  skull.position.y = 0.2;
  const board = solid(new T.RoundedBoxGeometry(2, 0.09, 2, 3, 0.04), top);
  board.position.y = 0.47;
  board.rotation.y = Math.PI / 4;
  const button = solid(new T.SphereGeometry(0.09, 16, 10), rope);
  button.position.y = 0.54;
  const curve = new T.CatmullRomCurve3([[0, 0.55, 0], [0.5, 0.56, 0.4], [0.86, 0.54, 0.7], [0.93, 0.36, 0.76], [0.93, 0.02, 0.76]].map((p) => new T.Vector3(...p)));
  const cord = solid(new T.TubeGeometry(curve, 30, 0.025, 8), rope);
  const tuft = solid(new T.CylinderGeometry(0.05, 0.1, 0.34, 14), rope);
  tuft.position.set(0.93, -0.12, 0.76);
  cap.add(skull, board, button, cord, tuft);
  return cap;
}

/* The loop */
const stages = new Set();
let running = false;
let last = 0;
let scale = Math.min(devicePixelRatio || 1, 1.75);
let slow = 0;

function draw(stage, dt) {
  const { canvas, scene, camera } = stage;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const pw = Math.round(w * scale), ph = Math.round(h * scale);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  if (gl.domElement.width !== pw || gl.domElement.height !== ph) gl.setSize(pw, ph, false);
  camera.aspect = w / h;
  // Half the visible height and width at the middle of the scene.
  const half = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
  stage.update(dt, half * camera.aspect, half);
  camera.updateProjectionMatrix();
  gl.render(scene, camera);
  stage.pen.clearRect(0, 0, pw, ph);
  stage.pen.drawImage(gl.domElement, 0, 0);
}

function loop(now) {
  const gap = now - last;
  last = now;
  const live = [...stages].filter((s) => s.seen);
  if (!live.length || document.hidden) { running = false; return; }
  for (const stage of live) draw(stage, Math.min(gap, 50) / 1000);
  // A slow phone gets a slightly softer picture instead of a jerky one.
  slow = gap > 30 && gap < 200 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 40 && scale > 0.8) { scale *= 0.8; slow = 0; }
  requestAnimationFrame(loop);
}
function wake() {
  if (still) { for (const s of stages) if (s.seen) for (let i = 0; i < 12; i++) draw(s, 0.6); return; }
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(loop);
}
addEventListener('visibilitychange', wake);
addEventListener('resize', wake);

function makeStage(canvas, update) {
  const scene = new T.Scene();
  scene.environment = light;
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 100);
  camera.position.z = 16;
  const sun = new T.DirectionalLight('#ffffff', 2.1);
  sun.position.set(-5, 9, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 30 });
  scene.add(sun);
  const stage = { canvas, scene, camera, update, seen: false, pen: canvas.getContext('2d') };
  stages.add(stage);
  new IntersectionObserver(([entry]) => { stage.seen = entry.isIntersecting; if (stage.seen) wake(); }).observe(canvas);
  return stage;
}

const pointer = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; } }, { passive: true });

/* The ground under the stack: hundreds of small blocks.
   Each landing sends a ring across them, and a hand passing over lifts them. */
function field(wide) {
  const STEP = 0.56, REACH = wide ? 15 : 9.5, SPEED = 6.4;
  const spots = [];
  const n = Math.ceil(REACH / STEP);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = i * STEP, z = j * STEP, d = Math.hypot(x, z);
    if (d < REACH) spots.push({ x, z, d, edge: 1 - (d / REACH) ** 2, near: 0 });
  }
  const mesh = new T.InstancedMesh(new T.RoundedBoxGeometry(1, 1, 1, 1, 0.14), new T.MeshStandardMaterial({ roughness: 0.32, envMapIntensity: 0.55 }), spots.length);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  const rest = new T.Color('#2450ff'), high = new T.Color('#9db4ff'), top = new T.Color('#ffc400');
  spots.forEach((_, i) => mesh.setColorAt(i, rest));
  const m = mesh.instanceMatrix.array, c = mesh.instanceColor.array;
  const ring = (gap, width) => Math.exp(-((gap / width) ** 2));
  const taps = [];
  let show = 0;
  return {
    mesh,
    tap(x, z) { taps.push({ x, z, age: 0 }); if (taps.length > 4) taps.shift(); },
    /** `hits` are the moments a box touches down. `calm` keeps the ground low behind the words. */
    update(dt, clock, time, on, hits, pull, hand, calm) {
      show = damp(show, on ? 1 : 0, still ? 50 : on ? 2.2 : 7, dt);
      mesh.visible = show > 0.01;
      if (!mesh.visible) return;
      for (const t of taps) t.age += dt;
      while (taps[0]?.age > 3) taps.shift();
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i];
        let h = 0.1 + 0.09 * Math.sin(s.x * 0.55 + clock * 0.9) * Math.cos(s.z * 0.5 - clock * 0.7);
        for (const [at, power] of hits) {
          const age = time - at;
          if (age > 0 && age < 3.4) h += power * ring(s.d - 1.2 - age * SPEED, 0.85) * Math.exp(-age * 0.75);
        }
        // Just before the stack flies off, a ring runs back in and lifts it.
        const before = pull - time;
        if (before > 0 && before < 1.7) h += 0.85 * ring(s.d - 1.2 - before * SPEED, 0.9) * (1 - before / 1.7);
        for (const t of taps) h += 0.8 * ring(Math.hypot(s.x - t.x, s.z - t.z) - t.age * SPEED, 0.7) * Math.exp(-t.age * 1.3);
        s.near = damp(s.near, hand ? ring(Math.hypot(s.x - hand.x, s.z - hand.z), 1.5) : 0, hand ? 9 : 3, dt);
        h = (h + s.near * 0.6) * s.edge * calm(s);
        const size = show * (0.1 + 0.1 * s.edge + 0.3 * clamp(h * 1.5)), tall = show * (0.06 + h * 1.25);
        const k = i * 16;
        m[k] = m[k + 10] = size; m[k + 5] = tall; m[k + 15] = 1;
        m[k + 12] = s.x; m[k + 13] = tall / 2; m[k + 14] = s.z;
        const a = clamp((h - 0.08) * 2.2), b = clamp((h - 0.5) * 40), q = i * 3;
        for (const [o, key] of ['r', 'g', 'b'].entries()) { const v = rest[key] + (high[key] - rest[key]) * a; c[q + o] = v + (top[key] - v) * b; }
      }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
  };
}

/* Scene 1: three boxes fall into a stack, then open up one by one */
export function boxes(canvas, taken) {
  const W = 3, H = 1.36, GAP = 0.05;
  const shape = new T.RoundedBoxGeometry(W, H, W, 6, 0.17);
  const group = new T.Group();
  const items = [['Tuition', 'white', BLUE, 0.1], ['Living', 'gold', INK, -0.14], ['Flights', 'deep', '#ffffff', 0.06]].map(([text, color, ink, twist], i) => {
    const box = solid(shape, paint[color]);
    for (const turn of [0, Math.PI / 2]) {
      const words = label(text, ink, W * 0.86, H * 0.8);
      words.position.set(turn ? W / 2 + 0.004 : 0, 0, turn ? 0 : W / 2 + 0.004);
      words.rotation.y = turn;
      box.add(words);
    }
    group.add(box);
    return { box, twist, air: 1, home: (1 - i) * (H + GAP), x: 0, y: 0, z: 0, r: twist, s: 1 };
  });
  const cap = makeCap(paint.deep);
  cap.scale.setScalar(1.12);
  group.add(cap);
  const shade = shadow(7.5);
  shade.position.y = -2.35;
  group.add(shade);
  const ground = field(innerWidth > 860);
  ground.mesh.position.y = -2.42;
  group.add(ground.mesh);
  // Where the mouse or finger points on the ground, in the ground's own space.
  let hand = null, view = [1, 1];
  const find = (e) => {
    const box = canvas.getBoundingClientRect();
    const [halfW, halfH] = view;
    const eye = group.worldToLocal(new T.Vector3(0, 0, 16));
    const far = group.worldToLocal(new T.Vector3(((e.clientX - box.left) / box.width * 2 - 1) * halfW, (1 - (e.clientY - box.top) / box.height * 2) * halfH, 0)).sub(eye);
    const t = (-2.4 - eye.y) / far.y;
    return beat === 0 && t > 0 ? { x: eye.x + far.x * t, z: eye.z + far.z * t } : null;
  };
  const area = canvas.parentElement;
  if (!still) {
    area.addEventListener('pointermove', (e) => { hand = find(e); }, { passive: true });
    area.addEventListener('pointerdown', (e) => { const p = find(e); if (p) ground.tap(p.x, p.z); }, { passive: true });
    for (const end of ['pointerleave', 'pointercancel']) area.addEventListener(end, () => { hand = null; });
  }
  const now = { turn: -1.4, tilt: 0.3, x: null, y: 0, size: null, lift: 0 };
  // On the first screen the stack builds, rests, flies apart and builds again.
  const LOOP = 9.5;
  let clock = 0, beat = 0, time = 0, capAir = 1;

  const stage = makeStage(canvas, (dt, halfW, halfH) => {
    clock += dt;
    view = [halfW, halfH];
    time = beat === 0 ? (time + dt) % LOOP : 3;
    const leave = (from) => clamp((time - from) / 0.85) ** 3;
    const wide = innerWidth > 860;
    const open = beat >= 1 && beat <= 3;
    const focus = open ? beat - 1 : -1;
    // On a phone the stack gets whatever room the words leave.
    const free = wide ? 0 : (1 - taken(beat)) * 2 * halfH;
    const fast = still ? 50 : 5;
    const want = {
      turn: open ? -0.42 - focus * 0.12 : beat === 4 ? Math.PI * 2 - 0.62 : -0.62,
      tilt: open ? 0.2 : 0.36,
      x: wide ? halfW * (open ? 0.44 : beat === 4 ? 0.46 : 0.48) : 0,
      y: wide ? -halfH * 0.1 : -halfH + free * (open ? 0.42 : 0.47),
      size: wide ? Math.min(halfW * 0.175, halfH * 0.24) : Math.min(halfW * 0.33, free / 7.9),
    };
    if (open) want.size *= wide ? 1.04 : 1.18;
    if (now.x === null) Object.assign(now, { x: want.x, y: want.y, size: want.size });
    for (const key of ['turn', 'tilt', 'x', 'y', 'size']) now[key] = damp(now[key], want[key], key === 'turn' ? fast * 0.6 : fast, dt);

    items.forEach((item, i) => {
      const chosen = i === focus;
      const apart = open ? (i < focus ? 1.5 : i > focus ? -1.5 : 0) : 0;
      const middle = open ? -items[focus].home : 0;
      item.y = damp(item.y, middle + apart, fast, dt);
      item.z = damp(item.z, chosen ? 1.5 : 0, fast, dt);
      item.r = damp(item.r, chosen ? 0.42 + focus * 0.12 - 0.3 : item.twist + (open ? (i - focus) * 0.5 : 0), fast, dt);
      item.s = damp(item.s, !open || chosen ? 1 : !wide && i < focus ? 0 : 0.72, fast, dt);
      const land = clamp((time - 0.15 - (2 - i) * 0.32) / 0.95);
      const air = beat === 0 ? Math.max(1 - bounce(land), leave(7.7 + i * 0.2)) : 0;
      item.air = still ? 0 : beat === 0 ? air : damp(item.air, 0, 7, dt);
      const far = (2.4 * halfH) / now.size + 2;
      // The chosen box comes straight towards the viewer, whichever way the stack is turned.
      item.box.position.set(-Math.sin(now.turn) * item.z, item.home + item.y + item.air * far, Math.cos(now.turn) * item.z);
      item.box.rotation.set(0, item.r + item.air * 2.4, item.air * 0.3);
      item.box.scale.setScalar(item.s);
      item.box.visible = item.air < 0.99;
    });
    // The cap lands last. It flies off when the boxes open, and comes back at the end.
    const drop = beat === 0 ? Math.max(1 - bounce(clamp((time - 1.35) / 1.1)), leave(7.4)) : 0;
    capAir = still ? 0 : beat === 0 ? drop : damp(capAir, 0, 7, dt);
    shade.material.opacity = damp(shade.material.opacity, open ? 0 : 0.5 * (1 - clamp(items[2].air * 2)), 8, dt);
    now.lift = damp(now.lift, open ? 9 : 0, open ? 3 : fast * 0.7, dt);
    cap.position.set(0, items[0].home + H / 2 + capAir * ((2.4 * halfH) / now.size + 2) + now.lift, 0);
    cap.rotation.set(-0.06, 0.5 + capAir * 6 + now.lift * 0.5, 0.05);
    cap.visible = capAir < 0.99;

    const idle = still ? 0 : 1;
    group.position.set(now.x, now.y + Math.sin(clock * 1.1) * 0.06 * idle, 0);
    group.rotation.set(now.tilt + pointer.y * 0.22, now.turn + pointer.x * 0.5 + Math.sin(clock * 0.45) * 0.1 * idle, 0);
    group.scale.setScalar(now.size);

    const sin = Math.sin(group.rotation.y), cos = Math.cos(group.rotation.y);
    const calm = wide
      ? (s) => 0.12 + 0.88 * clamp(((now.x + (s.x * cos + s.z * sin) * now.size) / halfW + 0.3) * 2.6)
      : (s) => 0.12 + 0.88 * clamp((s.z * cos - s.x * sin + 6) / 4);
    const ages = still ? 1.75 : time;
    ground.update(dt, clock, ages, beat === 0 || beat === 4, beat === 0 ? [[0.5, 0.75], [0.82, 0.8], [1.14, 0.95], [1.76, 0.6], [4.6, 0.5]] : [], beat === 0 && !still ? 7.55 : 0, hand, calm);
  });
  stage.scene.add(group);
  return { set(next) { if (next !== beat) { beat = next; wake(); } } };
}

/* Scene 2: a wheel of big blocks. One scholarship at a time comes to the front */
export function wheel(canvas, list, change) {
  const W = 3.3, H = 2.1, D = 1.2;
  const shape = new T.RoundedBoxGeometry(W, H, D, 6, 0.2);
  const looks = [['blue', '#fff'], ['white', BLUE], ['deep', '#fff']];
  const group = new T.Group();
  const n = list.length;
  const slabs = list.map(({ tag }, i) => {
    const [color, ink] = i === n - 1 && n % 3 === 1 ? ['sky', INK] : looks[i % 3];
    const mesh = solid(shape, paint[color]);
    for (const side of [0, Math.PI]) {
      const words = label(tag, ink, W * 0.88, H * 0.8, '600 {}px Poppins, sans-serif', 0.42);
      words.position.z = side ? -D / 2 - 0.004 : D / 2 + 0.004;
      words.rotation.y = side;
      mesh.add(words);
    }
    group.add(mesh);
    return mesh;
  });
  const shade = shadow(5);
  shade.material.opacity = 0.32;
  group.add(shade);
  let at = 0, place = still ? 0 : -3, clock = 0, rest = 0, hop = 0, auto = !still, held = false, grip = null;
  const wrap = (k) => ((k % n) + n) % n;

  const stage = makeStage(canvas, (dt, halfW, halfH) => {
    clock += dt;
    if (!held && !grip) rest += dt;
    if (auto && rest > 3) go(at + 1);
    if (!grip) place = damp(place, at, still ? 50 : 4.5, dt);
    hop = damp(hop, 0, 3.2, dt);
    const wide = innerWidth > 860;
    const size = Math.min(halfW * (wide ? 0.3 : 0.5), halfH * 0.72) / (W * 0.62);
    slabs.forEach((mesh, i) => {
      let k = wrap(i - place);
      if (k > n / 2) k -= n;
      const far = Math.abs(k), front = Math.max(0, 1 - far);
      mesh.visible = far < 4.6;
      mesh.position.set(k * (W + 0.75) - Math.sign(k) * Math.min(far, 1) * 0.1, Math.sin(clock * 1.2 + i * 1.7) * 0.07 * (still ? 0 : 1) + front * 0.12 - far * 0.1, -(far ** 1.35) * 1.15);
      // The new one turns right round as it arrives.
      mesh.rotation.set(0.05 + front * 0.03, -k * 0.34 + front * (hop * Math.PI * 2 + pointer.x * 0.5 - 0.16), Math.sin(i * 2.3) * 0.05 * Math.min(1, far));
      mesh.scale.setScalar(0.8 + front * 0.26);
    });
    shade.position.y = -H * 0.86;
    group.scale.setScalar(size);
    group.position.y = halfH * 0.06;
    group.rotation.x = 0.16 + pointer.y * 0.12;
  });
  stage.scene.add(group);

  function go(next) {
    hop = still ? 0 : next > at ? -1 : 1;
    at = next;
    rest = 0;
    change(wrap(at));
    wake();
  }
  canvas.addEventListener('pointerdown', (e) => { auto = false; grip = { x: e.clientX, from: place }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (grip) { place = grip.from - ((e.clientX - grip.x) / canvas.clientWidth) * (innerWidth < 700 ? 1.6 : 3.4); wake(); } });
  canvas.addEventListener('pointerup', (e) => {
    if (!grip) return;
    const moved = e.clientX - grip.x;
    grip = null;
    const box = canvas.getBoundingClientRect();
    const side = (e.clientX - box.left) / box.width;
    if (Math.abs(moved) < 6) { if (side < 0.33) go(at - 1); else if (side > 0.67) go(at + 1); return; }
    const near = Math.round(place);
    go(near === at ? at - Math.sign(moved) : near);
  });
  canvas.addEventListener('pointercancel', () => { grip = null; });
  return { step(by) { auto = false; go(at + by); }, hold(on) { held = on; } };
}

/* Scene 3: every scholarship is a block in orbit around the count. Wrong ones are thrown out */
export function orbit(canvas, list) {
  const shape = new T.RoundedBoxGeometry(1, 1, 1, 5, 0.15);
  const looks = ['white', 'gold', 'blue', 'sky'];
  const group = new T.Group();
  const blocks = new Map(list.map(({ id }, i) => {
    const mesh = solid(shape, paint[looks[(i * 3 + Math.floor(i / 4)) % 4]]);
    group.add(mesh);
    return [id, { mesh, i, inside: true, wait: 0, r: 13, a: i, to: { r: 3, a: 0 }, v: null, spin: null }];
  }));
  const cap = makeCap(paint.deep);
  group.add(cap);
  let ids = list.map((s) => s.id), clock = 0, turn = 0, speed = 0.16, pull = 0, pulling = false, jolt = 0, mode = 'ask', shown = 0, drawn = '', ink = '#ffc61a', size = null, big = 0;

  // The count itself stands in the middle, so blocks pass in front of it and behind it.
  let number = null;
  function write() {
    const text = String(Math.round(shown));
    if (text + ink === drawn) return;
    drawn = text + ink;
    if (number) { stage.scene.remove(number); number.material.map.dispose(); number.material.dispose(); number.geometry.dispose(); }
    number = label(text, ink, 4.4, 3.3, 'italic 500 {}px "Libre Caslon Text", serif', 0.82);
    number.material.depthWrite = false;
    stage.scene.add(number);
  }
  function arrange() {
    const n = ids.length;
    const inner = n > 13 ? 8 : n;
    ids.forEach((id, i) => {
      const near = i < inner;
      const count = near ? inner : n - inner;
      blocks.get(id).to = { r: near ? 2.95 : 4.15, a: ((near ? i : i - inner) / count) * Math.PI * 2 + (near ? 0 : 0.2), way: near ? 1 : -0.6 };
    });
  }

  const stage = makeStage(canvas, (dt, halfW, halfH) => {
    clock += dt;
    const quick = still ? 50 : 3.4;
    pull = damp(pull, pulling ? 1 : 0, pulling ? 3 : 5, dt);
    jolt = damp(jolt, 0, 4, dt);
    big = damp(big, mode === 'done' ? 1 : 0, quick, dt);
    turn += dt * (speed + pull * 5 + jolt * 0.9) * (still ? 0 : 1);
    const reach = ids.length > 13 ? 4.75 : 3.6;
    const fit = Math.min((halfW * 0.96) / reach, (halfH * 0.94) / (reach * 0.72));
    size = size === null ? fit : damp(size, fit, 3, dt);
    for (const block of blocks.values()) {
      const { mesh, to, i } = block;
      if (block.inside) {
        block.wait -= dt;
        if (block.wait > 0) continue;
        mesh.visible = true;
        const gap = Math.atan2(Math.sin(to.a - block.a), Math.cos(to.a - block.a));
        block.a += gap * (1 - Math.exp(-quick * dt));
        block.r = damp(block.r, to.r, quick, dt);
        const r = block.r * (1 - pull * 0.42), a = block.a + turn * to.way;
        mesh.position.set(Math.cos(a) * r, Math.sin(clock * 0.9 + i * 1.9) * 0.16 + jolt * Math.sin(clock * 16 + i) * 0.16, Math.sin(a) * r);
        mesh.rotation.set(clock * 0.24 + i, clock * 0.32 + i * 2 + pull * 3, 0);
        mesh.scale.setScalar(0.82 + Math.sin(i * 5.1) * 0.12 + (22 - ids.length) * 0.012);
      } else if (mesh.visible) {
        if ((block.wait -= dt) > 0) continue;
        const v = block.v, s = block.spin;
        v.y -= 20 * dt;
        mesh.position.set(mesh.position.x + v.x * dt, mesh.position.y + v.y * dt, mesh.position.z + v.z * dt);
        mesh.rotation.set(mesh.rotation.x + s * dt, mesh.rotation.y + s * 0.7 * dt, mesh.rotation.z);
        if (mesh.position.y < -16) mesh.visible = false;
      }
    }
    shown = damp(shown, ids.length, still ? 50 : 5, dt);
    write();
    number.visible = big < 0.98;
    number.scale.setScalar(size * (1 + jolt * 0.14) * (1 - big) + 0.001);
    cap.visible = big > 0.02;
    cap.scale.setScalar(big * 1.5 + 0.001);
    cap.position.y = -0.4 + Math.sin(clock * 1.3) * 0.14;
    cap.rotation.set(0.05, clock * 0.5, 0.08);
    group.scale.setScalar(size);
    group.rotation.set(0.42 + pointer.y * 0.35, pointer.x * 0.3, -0.16 + pointer.x * 0.12);
  });
  stage.scene.add(group);
  arrange();
  for (const block of blocks.values()) block.wait = still ? 0 : block.i * 0.05;

  return {
    /** Keep only these scholarships in orbit. */
    keep(next) {
      const stay = new Set(next);
      let n = 0;
      for (const [id, block] of blocks) {
        const inside = stay.has(id);
        if (block.inside && !inside) {
          const { x, z } = block.mesh.position;
          block.wait = still ? 0 : n++ * 0.06;
          block.v = { x: x * 1.7, y: 6 + (n % 4), z: 3 + Math.abs(z) + (n % 3) };
          block.spin = (x < 0 ? -1 : 1) * (4 + (n % 3));
        } else if (!block.inside && inside) {
          block.wait = still ? 0 : n++ * 0.06;
          block.r = 13;
        }
        block.inside = inside;
      }
      if (n) jolt = 1;
      ids = next;
      arrange();
      wake();
    },
    nudge() { jolt = 0.7; wake(); },
    ink(color) { ink = color; wake(); },
    /** Take one box out of the ring. Says where it was on the screen, so its card can fly out from there. */
    release(id) {
      const block = blocks.get(id);
      if (!block?.mesh.visible) return null;
      const at = block.mesh.getWorldPosition(new T.Vector3()).project(stage.camera);
      const box = canvas.getBoundingClientRect();
      block.inside = false;
      block.mesh.visible = false;
      jolt = 0.6;
      wake();
      return { x: box.left + ((at.x + 1) / 2) * box.width, y: box.top + ((1 - at.y) / 2) * box.height };
    },
    /** Everything rushes in while the answers are checked. */
    spin() { pulling = true; wake(); },
    mode(next) { mode = next; pulling = false; wake(); },
  };
}

/* Scene 4: graduation day. Caps go up, hang, and come down */
export function caps(canvas) {
  const wide = innerWidth > 860;
  const looks = [paint.blue, paint.deep];
  const all = Array.from({ length: wide ? 16 : 9 }, (_, i) => {
    const cap = makeCap(looks[i % 2]);
    // On wide screens the caps fly on both sides, so the words stay clear.
    const x = ((i * 0.618) % 1) * 2 - 1;
    return { cap, x: wide ? Math.sign(x) * (0.56 + Math.abs(x) * 0.5) : x, z: -5 + ((i * 0.37) % 1) * 5, start: (i * 0.41) % 1, r: i * 1.7, size: 0.75 + ((i * 0.29) % 1) * 0.5 };
  });
  let clock = 0;
  const stage = makeStage(canvas, (dt, halfW, halfH) => {
    clock += dt;
    for (const c of all) {
      const t = still ? 0.2 + c.start * 0.6 : (clock / 5.2 + c.start) % 1;
      const up = 4 * t * (1 - t);
      c.cap.position.set(c.x * halfW * 0.96, -halfH * 1.5 + up * halfH * (1.9 + (c.size - 0.75) * 1.4), c.z);
      c.cap.rotation.set(0.5 + Math.sin(t * 6 + c.r) * 0.9, c.r + t * 7, Math.cos(t * 5 + c.r) * 0.7);
      c.cap.scale.setScalar(c.size * Math.min(1, halfW / 4));
    }
  });
  for (const c of all) stage.scene.add(c.cap);
}

/* Footer: the name as eight blocks. They tumble in, then hop in a wave, again and again */
export function sign(canvas) {
  const looks = [['white', BLUE], ['blue', '#fff'], ['white', BLUE], ['blue', '#fff'], ['gold', INK], ['white', BLUE], ['blue', '#fff'], ['gold', INK]];
  const shape = new T.RoundedBoxGeometry(1, 1, 1, 5, 0.12);
  const group = new T.Group();
  const letters = [...'Fullride'].map((letter, i) => {
    const mesh = solid(shape, paint[looks[i][0]]);
    for (let side = 0; side < 4; side++) {
      const face = new T.Group();
      const words = label(letter, looks[i][1], 0.94, 0.94, i < 4 ? '600 {}px Poppins, sans-serif' : 'italic 500 {}px "Libre Caslon Text", serif', 0.98);
      words.position.z = 0.504;
      face.rotation.x = (side * Math.PI) / 2;
      face.add(words);
      mesh.add(face);
    }
    group.add(mesh);
    return { mesh, lift: 0 };
  });
  let clock = 0;
  const hand = { x: 9, on: false };
  canvas.addEventListener('pointermove', (e) => { hand.on = true; hand.x = (e.offsetX / canvas.clientWidth) * 2 - 1; });
  canvas.addEventListener('pointerleave', () => { hand.on = false; });
  const stage = makeStage(canvas, (dt, halfW, halfH) => {
    clock += dt;
    const rows = halfW < halfH * 1.7 ? 2 : 1;
    const cols = 8 / rows;
    const size = Math.min((halfW * 1.62) / (cols * 1.1), (halfH * 2) / (rows * 1.1 + 1.5));
    letters.forEach((item, i) => {
      const row = Math.floor(i / cols), col = i % cols;
      const x = (col - (cols - 1) / 2) * 1.1;
      const land = still ? 1 : clamp((clock - 0.1 - i * 0.11) / 1.1);
      const wave = still ? 0 : clamp((((clock + 1.4) % 5) - 0.2 - i * 0.13) / 0.95);
      const ready = clock > 3.6 ? wave : 0;
      const turn = ready * ready * (3 - 2 * ready);
      item.lift = damp(item.lift, hand.on && Math.abs(hand.x * halfW - x * size) < size * 0.7 ? 0.32 : 0, 9, dt);
      item.mesh.position.set(x, ((rows - 1) / 2 - row) * 1.1 - 0.25 + (1 - bounce(land)) * (rows * 3 + 4) + Math.sin(ready * Math.PI) * 0.85 + item.lift, Math.sin(ready * Math.PI) * (rows - 1) * 1.2);
      item.mesh.rotation.set((1 - land) * -5 - turn * Math.PI * 2, (1 - land) * 2 + Math.sin(i * 2.1) * 0.06, 0);
      item.mesh.visible = land > 0;
    });
    group.scale.setScalar(size);
    group.rotation.set(0.2 + pointer.y * 0.12, pointer.x * 0.16, 0);
  });
  stage.scene.add(group);
}
