import {
  ACESFilmicToneMapping, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, SRGBColorSpace, WebGLRenderer,
} from 'three';

const FONT = '900 100px "Big Shoulders"';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// What is on each bar, top to bottom. `grip` = knurled stretches, `w` = text width, both as a share of the bar.
// `turn` sets how fast and which way that bar rolls.
const WIDE = [
  { grip: [[0, 0.33], [0.67, 1]], text: '20 KG', w: 0.2, h: 0.42, turn: -0.5 },
  { text: 'HYBRID ZONE 2.0', w: 0.78, h: 0.64, turn: 0.32 },
  { grip: [[0, 0.29], [0.71, 1]], text: 'MANAPAKKAM', w: 0.34, narrow: 0.24, h: 0.46, turn: -0.6 },
];
const TALL = [
  { grip: [[0, 1]], turn: 0.6 },
  { text: 'HYBRID', w: 0.78, h: 0.64, turn: -0.4 },
  { text: 'ZONE 2.0', w: 0.78, h: 0.64, turn: 0.4 },
  { grip: [[0, 0.3], [0.7, 1]], text: 'MANAPAKKAM', w: 0.34, h: 0.4, turn: -0.7 },
  { grip: [[0, 1]], turn: 0.5 },
];

function canvas(w, h, fill) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  if (fill) {
    x.fillStyle = fill;
    x.fillRect(0, 0, w, h);
  }
  return [c, x];
}

// One tile of the diamond grip pattern, as a height map
function gripTile(size) {
  const n = 256;
  const [c, x] = canvas(n, n);
  const d = x.createImageData(n, n);
  const wave = (v) => Math.abs(((v * 4) % 1) - 0.5) * 2;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const v = 255 * Math.min(1, Math.min(wave((i + j) / n), wave((i - j + n) / n)) * 1.7);
      d.data.set([v, v, v, 255], (j * n + i) * 4);
    }
  }
  x.putImageData(d, 0, 0);
  const [small, y] = canvas(size, size);
  y.drawImage(c, 0, 0, size, size);
  return small;
}

// Long strip lights around the bars, so the steel shows hard bright lines like it does under tube lights
function studio(renderer) {
  const s = new Scene();
  s.background = new Color('#1b1a1a');
  const light = (h, y, z, color, power, rx = 0) => {
    const m = new Mesh(new PlaneGeometry(40, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
    m.position.set(0, y, z);
    m.rotation.x = rx;
    s.add(m);
  };
  light(1.1, 9, 3, '#fff4e6', 9, 1.2);
  light(0.5, 6.5, 8, '#ffffff', 7, 0.7);
  light(2.6, -2.4, 10, '#f2ede6', 1.5);
  light(0.7, -8, 5, '#ffffff', 3.4, -0.9);
  light(5, 3, 11, '#8b8987', 0.9);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(s, 0.004).texture;
  pmrem.dispose();
  s.children.forEach((m) => (m.geometry.dispose(), m.material.dispose()));
  return env;
}

// Colour, height and roughness maps for one bar, covering the half that can be seen
function paint({ grip = [], text, w: wide, narrow, h: textH }, W, r, tall) {
  // on a phone held sideways the WhatsApp button needs the room
  const textW = (W < 1000 && narrow) || wide;
  const w = Math.min(4096, Math.round(W * Math.min(devicePixelRatio, 2)));
  const k = w / W;
  const h = Math.round(Math.PI * r * k);
  const [color, c] = canvas(w, h, '#d3d6da');
  const [bump, b] = canvas(w, h, '#fff');
  const [rough, q] = canvas(w, h, 'rgb(0,58,255)');

  // fine brushed lines
  for (let i = 0; i < w * 0.9; i++) {
    c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '70,76,84'},${Math.random() * 0.1})`;
    c.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 260, 1);
  }

  const groove = (x) => {
    c.fillStyle = '#23211f';
    c.fillRect(x * k, 0, 5 * k, h);
    b.fillStyle = '#3a3a3a';
    b.fillRect(x * k, 0, 5 * k, h);
  };
  if (grip.length) {
    const size = Math.round((tall ? 44 : 64) * k);
    const tile = gripTile(size);
    const rows = Math.max(1, Math.round(h / size));
    grip.forEach(([from, to]) => {
      const x = from * w;
      const len = (to - from) * w;
      b.save();
      b.beginPath();
      b.rect(x, 0, len, h);
      b.clip();
      for (let j = 0; j < rows; j++) for (let i = 0; i < w; i += size) b.drawImage(tile, i, (j * h) / rows, size + 1, h / rows + 1);
      b.restore();
      q.fillStyle = 'rgb(0,104,255)';
      q.fillRect(x, 0, len, h);
      c.fillStyle = 'rgba(120,122,128,.45)';
      c.fillRect(x, 0, len, h);
      if (from > 0) groove(from * W - 8);
      if (to < 1) groove(to * W + 3);
    });
  }

  if (text) {
    const write = (x, fill) => {
      x.fillStyle = fill;
      x.font = FONT;
      if ('letterSpacing' in x) x.letterSpacing = '-1.5px';
      const m = x.measureText(text);
      const tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const s = Math.min((textW * w) / tw, (textH * h) / m.actualBoundingBoxAscent);
      x.setTransform(s, 0, 0, s, (w - tw * s) / 2 + m.actualBoundingBoxLeft * s, (h + m.actualBoundingBoxAscent * s) / 2);
      x.fillText(text, 0, 0);
      x.resetTransform();
    };
    write(c, '#ff5e00');
    write(b, '#4a4a4a');
    write(q, 'rgb(0,215,0)');
  }
  return [color, bump, rough].map((image, i) => {
    const t = new CanvasTexture(image);
    if (!i) t.colorSpace = SRGBColorSpace;
    t.wrapT = RepeatWrapping;
    t.repeat.set(1, 2);
    t.anisotropy = 16;
    return t;
  });
}

function makeBar(spec, W, r, tall) {
  const [map, bumpMap, roughnessMap] = paint(spec, W, r, tall);
  const geometry = new CylinderGeometry(r, r, W, 128, 1, true);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i));
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ map, bumpMap, bumpScale: 5, roughnessMap, metalnessMap: roughnessMap, metalness: 1, roughness: 1 }));
  mesh.rotation.z = Math.PI / 2;
  const bar = new Group();
  bar.add(mesh);
  bar.userData = {
    turn: spec.turn,
    dispose: () => [geometry, mesh.material, map, bumpMap, roughnessMap].forEach((o) => o.dispose()),
  };
  return bar;
}

// Steel bars across the front page with the gym's name on them. One unit in the scene is one pixel on screen.
export async function createBars(box, { still = false } = {}) {
  await document.fonts.load(FONT, 'HYBRID ZONE 2.0');
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor('#0a0a0a');
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const el = renderer.domElement;
  el.setAttribute('aria-hidden', 'true');

  const scene = new Scene();
  scene.environment = studio(renderer);
  const key = new DirectionalLight('#fff', 2.2);
  key.position.set(-0.3, 1, 1);
  scene.add(key);
  const camera = new PerspectiveCamera(22, 1, 50, 9000);
  const tallScreen = window.matchMedia('(max-aspect-ratio: 9/10)');

  let bars = [];
  let w = 0;
  let h = 0;
  let distance = 0;

  function build() {
    bars.forEach((b) => (scene.remove(b), b.userData.dispose()));
    const tall = tallScreen.matches;
    const r = tall ? h / 10.4 : Math.min(h / 5.7, w * 0.128);
    const step = 2 * r + (tall ? 5 : 7);
    const list = tall ? TALL : WIDE;
    bars = list.map((spec, i) => {
      const b = makeBar(spec, w * 1.12, r, tall);
      b.position.y = ((list.length - 1) / 2 - i) * step;
      scene.add(b);
      return b;
    });
    distance = h / 2 / Math.tan((camera.fov * Math.PI) / 360) + r * 0.2;
  }
  function measure() {
    w = box.clientWidth;
    h = box.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  const mouse = { x: 0, y: 0, cx: 0, cy: 0 };
  let roll = 0;
  let speed = 0;
  let drag = null;
  let spin = 0;
  let time = 0;
  let last = 0;
  let frame = 0;
  let playing = false;
  let visible = true;

  function draw(dt) {
    time += dt;
    // a push from the mouse rolls the bars, then they settle with the name facing front
    speed = (speed - roll * 5 * dt) * Math.exp(-dt * 1.9);
    roll += speed * dt;
    const start = spin * Math.pow(1 - clamp(time / 2.1, 0, 1), 3);
    const scrolled = still ? 0 : (window.scrollY / h) * 1.5;
    bars.forEach((b) => {
      const { turn } = b.userData;
      const idle = still ? 0 : Math.sin(time * 0.5 + turn * 4) * 0.045;
      b.rotation.x = Math.PI / 2 + roll * turn * 3.7 + (start + scrolled) * Math.sign(turn) + idle;
    });
    const ease = Math.min(1, dt * 2.5);
    mouse.cx += (mouse.x - mouse.cx) * ease;
    mouse.cy += (mouse.y - mouse.cy) * ease;
    camera.position.set(mouse.cx * w * 0.05, mouse.cy * h * 0.06, distance);
    camera.lookAt(mouse.cx * w * 0.006, 0, 0);
    scene.environmentRotation.set(mouse.cy * 0.16, mouse.cx * 0.25, 0);
    renderer.render(scene, camera);
  }
  function loop(now) {
    draw(Math.min(0.04, Math.max(0, now - last) / 1000));
    last = now;
    frame = requestAnimationFrame(loop);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (!playing || !visible) return;
    last = performance.now();
    if (still) draw(0);
    else frame = requestAnimationFrame(loop);
  }

  measure();
  build();
  camera.position.z = distance;
  camera.far = distance * 2.5;
  camera.updateProjectionMatrix();
  await renderer.compileAsync(scene, camera);
  box.append(el);

  let later = 0;
  new ResizeObserver(() => {
    if (!box.clientHeight || (box.clientWidth === w && box.clientHeight === h)) return;
    measure();
    if (playing) draw(0);
    clearTimeout(later);
    later = setTimeout(() => {
      build();
      camera.far = distance * 2.5;
      camera.updateProjectionMatrix();
      if (playing) draw(0);
    }, 120);
  }).observe(box);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    update();
  }).observe(box);
  // if the phone takes the graphics memory back, the plain steel version underneath shows again
  el.addEventListener('webglcontextlost', () => {
    playing = false;
    update();
    el.remove();
  });

  if (!still) {
    // fingers scroll the page (which rolls the bars), so only a mouse can grab them
    const hero = box.parentElement;
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const b = box.getBoundingClientRect();
      mouse.x = ((e.clientX - b.left) / b.width) * 2 - 1;
      mouse.y = 1 - ((e.clientY - b.top) / b.height) * 2;
      if (drag === null) speed += clamp(e.movementY, -60, 60) * 0.006;
      else {
        speed += (e.clientY - drag) * 0.035;
        drag = e.clientY;
      }
    });
    hero.addEventListener('pointerleave', () => (mouse.x = mouse.y = 0));
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button) return;
      drag = e.clientY;
      el.setPointerCapture(e.pointerId);
    });
    ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, () => (drag = null)));
    el.addEventListener('click', (e) => e.pointerType !== 'mouse' && (speed += 5));
  }

  return {
    // withSpin: the bars roll into place as the doors open
    play(withSpin) {
      spin = withSpin && !still ? 3.4 : 0;
      playing = true;
      time = 0;
      draw(0);
      el.classList.add('is-on');
      update();
    },
  };
}
