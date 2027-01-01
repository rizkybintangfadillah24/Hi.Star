// Peta elevasi dan proyeksi bola dari wireframe v1.0.
// Cahaya tetap di koordinat layar. Hanya bujur tekstur yang mengikuti sudut.
const root = document.querySelector('.story'),
  page = document.querySelector('.rb-page');
const q = (s) => root.querySelector(s),
  rect = (n) => n.getBoundingClientRect();
const story = root,
  film = q('.film');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motion.matches;
const clamp = (v, l = 0, h = 1) => Math.max(l, Math.min(h, v)),
  ease = (x) => x * x * (3 - 2 * x),
  tau = Math.PI * 2;
function visibility(node, fn) {
  if (!('IntersectionObserver' in window)) {
    fn(true);
    return;
  }
  const observer = new IntersectionObserver((e) => fn(e[e.length - 1].isIntersecting), { threshold: 0 });
  observer.observe(node);
}
let seed = 158;
const rnd = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const view = q('#disk'),
  disk = view.getContext('2d'),
  spin = q('.spin'),
  pan = q('.pan'),
  mist = q('.spiral img'),
  dust = q('.dust');
const mw = 672,
  mh = 336,
  sq = (n) => n * n;
let land = null,
  pixels,
  loc,
  coord,
  line,
  red,
  green,
  blue,
  matte,
  spec,
  size = 0;
let angle = 0,
  target = 0,
  speed = 0,
  grip = null,
  skyTime = 0,
  rotStart = -1,
  stepId = 0,
  then = 0,
  lastPaint = 0;
let dx = 0,
  dy = 0,
  ax = 0,
  ay = 0,
  heat = 0,
  bright = 0,
  hold = null,
  releaseAt = 0;
function geometry() {
  const width = page.clientWidth;
  if (!width) return;
  const n =
    2 *
    Math.round(
      clamp(
        width * (width > 615 ? 0.64 : 0.71) * Math.min(2, Math.max(1.25, window.devicePixelRatio || 1)),
        320,
        742,
      ) / 2,
    );
  if (pixels && n === view.width) return;
  view.width = view.height = n;
  pixels = disk.createImageData(n, n);
  const rgba = pixels.data,
    span = n * 0.373,
    space = Math.floor(n * n * 0.37);
  loc = new Int32Array(space);
  coord = new Float32Array(space);
  line = new Int32Array(space);
  red = new Float32Array(space);
  green = new Float32Array(space);
  blue = new Float32Array(space);
  matte = new Float32Array(space);
  spec = new Float32Array(space);
  size = 0;
  const lx = -0.784,
    ly = -0.62075;
  for (let j = 0; j < n * 0.86; j++)
    for (let i = 0; i < n * 0.65; i++) {
      const x = (i + 0.5 - n * 0.5) / span,
        y = (j + 0.5 - n * 0.5) / span,
        r2 = x * x + y * y;
      if (r2 > 1.7) continue;
      const r = Math.sqrt(r2),
        d = r - 1,
        p = (i + j * n) * 4;
      const z = Math.sqrt(Math.max(0, 1 - r2)),
        dot = lx * x + ly * y,
        ray = clamp(dot / r) ** 3.4;
      const rim = 0.42 * Math.exp(-Math.abs(d) * 62) + 0.538 * Math.exp(-sq(d * 255));
      const flare = Math.exp(-sq((x - lx) / 0.136) - sq((y - ly) / 0.142));
      const air = clamp(
        (0.06 + ray) * rim + 0.305 * Math.exp(-Math.abs(d) * 15.5) * ray + 0.215 * flare,
      );
      const a = clamp(0.5 - d * span),
        R = 121 + 121 * flare,
        G = 177 + 44 * flare,
        B = 240 - 53 * flare;
      if (!a) {
        rgba[p] = R;
        rgba[p + 1] = G;
        rgba[p + 2] = B;
        rgba[p + 3] = 255 * air * clamp((1.304 - r) * 14);
        continue;
      }
      const tint = clamp((dot - z * 0.533 + 0.059) * 0.95) ** 0.88 * (1 - air);
      const k = 6.4 + 12 * tint + air * (R - 6.4),
        l = 10.5 + 24 * tint + air * (G - 10.5),
        m = 18.4 + 44 * tint + air * (B - 18.4);
      rgba[p] = k;
      rgba[p + 1] = l;
      rgba[p + 2] = m;
      rgba[p + 3] = 255 * (a + air * (1 - a));
      if (tint < 0.001) continue;
      const X = x * 0.98558 + y * 0.1692,
        Y = y * 0.98558 - x * 0.1692;
      loc[size] = p;
      coord[size] = mw * (0.5 + Math.atan2(X, z) / tau);
      line[size] = mw * Math.floor(clamp(0.5 + Math.asin(clamp(Y, -1, 1)) / Math.PI) * (mh - 1));
      red[size] = k;
      green[size] = l;
      blue[size] = m;
      matte[size] = tint;
      spec[size] = Math.exp(-sq((x - lx * 0.877) / 0.155) - sq((y - ly * 0.877) / 0.173)) * (1 - air);
      size++;
    }
  paintDisk();
}
function paintDisk() {
  if (!pixels) return;
  const a = pixels.data,
    shift = ((((-angle / tau) % 1) + 1) % 1) * mw;
  if (land)
    for (let j = 0; j < size; j++) {
      const p = loc[j],
        u0 = coord[j] + shift,
        u = u0 >= mw ? u0 - mw : u0,
        h = u | 0,
        k = line[j] + h;
      const s = land[k],
        f = s + (land[h === mw - 1 ? line[j] : k + 1] - s) * (u - h),
        t = matte[j] * f,
        v = spec[j] * sq(1 - f);
      a[p] = red[j] + 100 * t + 63 * v;
      a[p + 1] = green[j] + 125 * t + 56 * v;
      a[p + 2] = blue[j] + 144 * t + 38 * v;
    }
  disk.putImageData(pixels, 0, 0);
}
const surfaceMap = new Image();
surfaceMap.onload = () => {
  const plane = document.createElement('canvas');
  plane.width = mw;
  plane.height = mh;
  const g = plane.getContext('2d');
  g.drawImage(surfaceMap, 0, 0, mw, mh);
  const raw = g.getImageData(0, 0, mw, mh).data;
  land = new Float32Array(mw * mh);
  for (let j = 0; j < land.length; j++) land[j] = raw[j * 4] / 255;
  paintDisk();
};
surfaceMap.src = view.dataset.map;
dust.width = 1040;
dust.height = 520;
const ctx = dust.getContext('2d');
for (let i = 0; i < 741; i++) {
  const a = rnd(),
    b = 0.95 - 0.86 * a + (rnd() + rnd() + rnd() - 1.5) * 0.236;
  if (b < 0.03 || b > 0.97) continue;
  ctx.globalAlpha = (0.2 + rnd() * 0.55) * clamp(Math.min(a, b, 1 - a, 1 - b) * 8);
  ctx.fillStyle = rnd() < 0.26 ? '#f5d7a0' : '#b2ccfc';
  ctx.beginPath();
  ctx.arc(a * 1040, b * 520, 0.43 + rnd() ** 4 * 1.34, 0, tau);
  ctx.fill();
}
let inSky = false,
  cometId = 0,
  comet = null,
  passes = 0;
function fly() {
  cometId = 0;
  if (reduced || document.hidden || !inSky) return;
  const rock = q('.skyRock');
  const w = page.clientWidth,
    drift = w * 0.29,
    fall = drift * (0.26 + 0.17 * rnd()),
    deg = (-Math.atan2(fall, drift) * 180) / Math.PI;
  const pos = (f) => 'translate3d(' + -drift * f + 'px,' + fall * f + 'px,0) rotate(' + deg + 'deg)';
  if (rock.animate)
    comet = rock.animate(
      [
        { transform: pos(0), opacity: 0 },
        { opacity: 0.94, offset: 0.22 },
        { opacity: 0.57, offset: 0.65 },
        { transform: pos(1), opacity: 0 },
      ],
      { duration: 1510 + 340 * rnd(), easing: 'cubic-bezier(.23,.36,.49,1)' },
    );
  passes++;
  scheduleComet();
}
function scheduleComet() {
  if (reduced || document.hidden || !inSky) {
    clearTimeout(cometId);
    cometId = 0;
    if (comet) comet.cancel();
    return;
  }
  if (!cometId) cometId = setTimeout(fly, passes ? 17500 + rnd() * 8600 : 4300);
}
function galaxy() {
  const wave = Math.sin(skyTime * 0.00038),
    swell = Math.sin(skyTime * 0.00054),
    swing = Math.sin(skyTime * 0.00026);
  mist.style.transform =
    'translate3d(' +
    (dx * 5 + wave * 3.9) +
    '%,' +
    (dy * 6 + swell * 4) +
    '%,0) rotate(' +
    (dx * 3.1 + 2.9 * swing) +
    'deg)';
  mist.style.opacity = clamp(0.83 + 0.1 * swell + 0.17 * heat);
  dust.style.transform =
    'translate3d(' +
    (dx * 11 + wave * 7) +
    '%,' +
    (dy * 12 + swell * 6.7) +
    '%,0) rotate(' +
    (dx * 3.7 + swing * 4) +
    'deg)';
  dust.style.opacity = clamp(0.72 + 0.13 * swing + 0.28 * heat);
  mist.style.filter = 'brightness(' + (1 + heat * 0.39) + ')';
}
function requestSpace() {
  if (inSky && !stepId && !document.hidden) stepId = requestAnimationFrame(tick);
}
function tick(now) {
  stepId = 0;
  if (!inSky || document.hidden || root.isConnected === false) {
    then = 0;
    return;
  }
  const dt = then ? clamp(now - then, 1, 60) : 16;
  then = now;
  const auto = !reduced && inSky;
  if (auto && !hold) skyTime += dt;
  if (releaseAt && now >= releaseAt) {
    releaseAt = 0;
    ax = ay = bright = 0;
  }
  const k = reduced ? 1 : 1 - Math.exp(-dt / (bright ? 95 : 355));
  dx += (ax - dx) * k;
  dy += (ay - dy) * k;
  heat += (bright - heat) * k;
  const panning = Math.abs(dx - ax) + Math.abs(dy - ay) + Math.abs(heat - bright) > 0.001;
  if (!grip && Math.abs(speed) > 0.000012) {
    target += speed * dt;
    speed *= Math.exp(-dt / 163);
  } else if (!grip) speed = 0;
  if (auto && !grip && !speed) {
    const mix = rotStart < 0 ? 1 : ease(clamp((now - rotStart) / 1400));
    target += ((dt * tau) / 78000) * mix;
  }
  angle += (target - angle) * (reduced ? 1 : 1 - Math.exp(-dt / (grip ? 27 : 66)));
  const moving = !!speed || Math.abs(target - angle) > 0.0001;
  if (!moving) angle = target;
  if (grip || (moving && !auto) || panning || now - lastPaint >= 30 || !auto) {
    paintDisk();
    galaxy();
    lastPaint = now;
  }
  if (auto || moving || panning || releaseAt) requestSpace();
  else then = 0;
}
function interactive(v) {
  const coverBox = rect(film),
    sky = rect(view);
  story.classList.toggle(
    'moving',
    !!v &&
      coverBox.height > 0 &&
      coverBox.top < sky.top + sky.height * 0.58 &&
      coverBox.top + coverBox.height > sky.top,
  );
}
function push(n) {
  target += (n * tau) / 7;
  rotStart = performance.now() + 670;
  speed = 0;
  requestSpace();
}
spin.onpointerdown = (e) => {
  if (grip || e.button !== 0) return;
  speed = 0;
  target = angle;
  spin.setPointerCapture(e.pointerId);
  interactive(true);
  grip = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    t: e.timeStamp,
    width: Math.max(1, rect(view).width),
    drag: false,
  };
};
spin.onpointermove = (e) => {
  if (!grip || grip.id !== e.pointerId) return;
  const delta = e.clientX - grip.x + 0.17 * (e.clientY - grip.y);
  if (!grip.drag && Math.abs(delta) < 2.5) return;
  const a = (delta * 4.55) / grip.width;
  grip.drag = true;
  speed = reduced
    ? 0
    : 0.41 * speed + 0.59 * clamp(a / Math.max(8, e.timeStamp - grip.t), -0.005, 0.005);
  target += a;
  grip.x = e.clientX;
  grip.y = e.clientY;
  grip.t = e.timeStamp;
  requestSpace();
};
spin.onpointerup =
  spin.onpointercancel =
  spin.onlostpointercapture =
    (e) => {
      if (!grip || e.pointerId !== grip.id) return;
      if (e.timeStamp - grip.t > 75 || e.type !== 'pointerup') speed = 0;
      const tap = !grip.drag && e.type === 'pointerup';
      grip = null;
      interactive(false);
      rotStart = performance.now() + 620;
      if (tap) push(1);
      else requestSpace();
    };
spin.onclick = (e) => {
  if (e.detail === 0) push(1);
};
function sway(n) {
  ax = 0.88 * n;
  ay = -0.48 * n;
  bright = 1;
  releaseAt = reduced ? 0 : performance.now() + 550;
  requestSpace();
}
pan.onpointerdown = (e) => {
  if (hold || e.button !== 0) return;
  pan.setPointerCapture(e.pointerId);
  interactive(true);
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY, a: dx, b: dy, drag: false };
  bright = 1;
  releaseAt = 0;
  requestSpace();
};
pan.onpointerenter = pan.onpointermove = (e) => {
  const r = rect(mist);
  if (hold) {
    if (hold.id !== e.pointerId) return;
    const x = (e.clientX - hold.x) / r.width,
      y = (e.clientY - hold.y) / r.height;
    if (Math.abs(x) + Math.abs(y) > 0.012) hold.drag = true;
    ax = clamp(hold.a + x * 3.45, -1.25, 1.25);
    ay = clamp(hold.b + y * 2.6, -1.1, 1.1);
  } else if (!reduced && e.pointerType === 'mouse') {
    ax = 0.7 - ((e.clientX - r.left) / r.width) * 1.4;
    ay = 0.8 - ((e.clientY - r.top) / r.height) * 1.6;
  } else return;
  bright = 1;
  releaseAt = 0;
  requestSpace();
};
pan.onpointerleave = () => {
  if (!hold && !releaseAt) {
    ax = ay = bright = 0;
    requestSpace();
  }
};
pan.onpointerup =
  pan.onpointercancel =
  pan.onlostpointercapture =
    (e) => {
      if (!hold || e.pointerId !== hold.id) return;
      const tap = !hold.drag && e.type === 'pointerup';
      hold = null;
      interactive(false);
      if (tap) sway(dx > 0 ? -1 : 1);
      else {
        ax = ay = bright = 0;
        requestSpace();
      }
    };
pan.onclick = (e) => {
  if (e.detail === 0) sway(dx > 0 ? -1 : 1);
};
for (const [control, go] of [
  [spin, push],
  [pan, sway],
]) {
  control.onkeydown = (e) => {
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
}

function sync() {
  then = 0;
  scheduleComet();
  requestSpace();
}
motion.addEventListener('change', () => {
  reduced = motion.matches;
  speed = 0;
  target = angle;
  sync();
});
document.addEventListener('visibilitychange', sync);
visibility(view, (v) => {
  inSky = v;
  if (v) geometry();
  sync();
});
new ResizeObserver(() => {
  if (inSky) geometry();
}).observe(view);
