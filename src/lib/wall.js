// The front page: a wall of logo tiles around the gym's name.
// Every few seconds the tiles turn over in a wave and show one photo of the gym, and pointing at a tile turns it.
const PHOTOS = ['strength', 'roof', 'cardio'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function createWall(wall, { still }) {
  const box = wall.querySelector('.wall__tiles');
  const name = wall.querySelector('.wall__name');
  const lines = [...name.children].slice(0, 2);
  let tiles = [];
  let at = new Map();
  let cols = 0;
  let rows = 0;
  let size = 0;
  let top = 0;
  let photo = 0;
  let picture = null;
  let busy = false;
  let seen = true;
  let frame;

  function build() {
    const W = wall.clientWidth;
    const H = wall.clientHeight;
    if (!W || !H) return;
    const phone = W <= 700;
    cols = phone ? 7 : W / H > 2.1 ? 14 : 11;
    size = W / cols;

    // the name fills the width: on one line, or on two on a phone
    const pad = 2 * parseFloat(getComputedStyle(wall.nextElementSibling).paddingLeft);
    const height = phone ? 0.86 : 0.8;
    name.style.cssText = `display:${phone ? 'grid' : 'flex'};flex-wrap:nowrap;justify-items:start;font-size:100px;line-height:${height}`;
    lines.forEach((l) => (l.style.fontSize = ''));
    const widths = lines.map((l) => l.getBoundingClientRect().width);
    let tall;
    if (phone) {
      tall = 0;
      lines.forEach((l, i) => {
        const f = (100 * (W - pad)) / widths[i];
        l.style.fontSize = `${f}px`;
        tall += f * height;
      });
    } else {
      const f = (100 * (W - pad)) / (widths[0] + widths[1] + 19);
      name.style.fontSize = `${f}px`;
      tall = f * height;
    }

    // whole tiles make room for it, with the same number of rows above and below
    const band = Math.ceil((tall * 1.1) / size);
    rows = Math.max(band, Math.ceil(H / size));
    if ((rows - band) % 2) rows++;
    top = (H - rows * size) / 2;
    const above = (rows - band) / 2;
    const first = phone && above > 2 ? above - 1 : above;
    Object.assign(name.style, { position: 'absolute', left: 0, right: 0, top: `${top + first * size}px`, height: `${band * size}px` });

    // Let the browser paint the name and service taps before decorating it.
    cancelAnimationFrame(frame);
    if (tiles.length) fill(first, band);
    else frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => fill(first, band));
    });
  }

  function fill(first, band) {
    tiles.forEach((t) => clearTimeout(t.timer));
    tiles = [];
    at = new Map();
    box.style.setProperty('--tile', `${size}px`);
    const grid = document.createDocumentFragment();
    for (let y = 0; y < rows; y++) {
      if (y >= first && y < first + band) continue;
      for (let x = 0; x < cols; x++) {
        const dark = (x + y) % 2;
        const el = document.createElement('div');
        el.className = `tile${dark ? ' tile--dark' : ''}${(x * 7 + y * 3) % 2 ? ' tile--x' : ''}`;
        el.style.cssText = `left:${x * size}px;top:${top + y * size}px`;
        const front = document.createElement('div');
        front.className = 'tile__front';
        const img = document.createElement('img');
        img.src = `/logo${dark ? '' : '-ink'}.svg`;
        img.alt = '';
        img.width = 1420;
        img.height = 1450;
        front.append(img);
        const back = document.createElement('div');
        back.className = 'tile__back';
        el.append(front, back);
        const t = { el, x, y, back, timer: 0 };
        tiles.push(t);
        at.set(y * cols + x, t);
        grid.append(el);
      }
    }
    box.replaceChildren(grid);
    paint();
  }

  // One photo covers the whole wall, cut up over the backs of the tiles
  function paint() {
    if (!picture) return;
    const W = cols * size;
    const H = rows * size;
    const k = Math.max(W / picture.width, H / picture.height);
    const w = picture.width * k;
    const h = picture.height * k;
    tiles.forEach(({ back, x, y }) => {
      back.style.backgroundImage = `url(${picture.src})`;
      back.style.backgroundSize = `${w}px ${h}px`;
      back.style.backgroundPosition = `${(W - w) / 2 - x * size}px ${(H - h) * 0.6 - y * size}px`;
    });
  }

  async function load() {
    const shape = wall.clientWidth <= 700 ? 'tall' : 'wide';
    for (const type of ['avif', 'webp']) {
      const img = new Image();
      img.src = `/images/wall-${PHOTOS[photo]}-${shape}.${type}`;
      try {
        await img.decode();
        picture = img;
        paint();
        return;
      } catch {
        // this browser can't show it, try the next type
      }
    }
  }

  async function wave(turned, fromX, fromY) {
    let longest = 0;
    tiles.forEach((t) => {
      const delay = Math.hypot(t.x - fromX, t.y - fromY) * 75;
      longest = Math.max(longest, delay);
      clearTimeout(t.timer);
      t.timer = setTimeout(() => t.el.classList.toggle('is-turned', turned), delay);
    });
    await wait(longest + 800);
  }

  async function loop() {
    await load();
    await wait(1200);
    for (;;) {
      if (picture && seen && !document.hidden) {
        const x = Math.random() < 0.5 ? 0 : cols - 1;
        const y = Math.random() < 0.5 ? 0 : rows - 1;
        busy = true;
        await wave(true, x, y);
        await wait(2600);
        await wave(false, cols - 1 - x, rows - 1 - y);
        busy = false;
        photo = (photo + 1) % PHOTOS.length;
        await load();
      }
      await wait(2600);
    }
  }

  function touch(e) {
    if (busy || !picture) return;
    const b = wall.getBoundingClientRect();
    const t = at.get(Math.floor((e.clientY - b.top - top) / size) * cols + Math.floor((e.clientX - b.left) / size));
    if (!t) return;
    t.el.classList.add('is-turned');
    clearTimeout(t.timer);
    t.timer = setTimeout(() => t.el.classList.remove('is-turned'), 1500);
  }

  return {
    start() {
      build();
      let w = wall.clientWidth;
      let h = wall.clientHeight;
      let later;
      new ResizeObserver(() => {
        clearTimeout(later);
        if (wall.clientWidth === w && wall.clientHeight === h) return;
        later = setTimeout(() => {
          w = wall.clientWidth;
          h = wall.clientHeight;
          build();
        }, 120);
      }).observe(wall);
    },
    play() {
      if (still) return;
      new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(wall);
      wall.addEventListener('pointermove', touch);
      wall.addEventListener('pointerdown', touch);
      loop();
    },
  };
}
