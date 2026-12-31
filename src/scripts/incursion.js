const cover = document.querySelector('[data-incursion]');
if (cover instanceof HTMLElement) mountIncursion(cover);

function mountIncursion(cover) {
  const field = cover.querySelector('[data-incursion-canvas]');
  const skip = cover.querySelector('[data-incursion-skip]');
  if (!(field instanceof HTMLCanvasElement) || !(skip instanceof HTMLButtonElement)) return;
  const paint = field.getContext('2d');
  const heading = cover.querySelector('h1');
  const lines = [...cover.querySelectorAll('[data-name-line]')];
  if (!paint || !heading || lines.length !== 2) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 42rem)');
  const surface = new Image();

  const tau = 2 * Math.PI;
  const impact = 1010;
  const shockStart = impact + 56;
  const erosionStart = impact + 285;
  const waveDuration = 1180;
  const nameComplete = 3340;
  const photoStart = nameComplete + 150;
  const end = 4460;
  const ice = '#c6dcf7';
  const brass = '#edd0a1';
  const pointer = { x: 0, y: 0, lightX: 0, lightY: 0, target: 0, heat: 0 };
  const cap = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, t) => {
    const u = cap((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
  let world;
  let atlas;
  let projected;
  let shockTexture;
  let started = null;
  let queuedFrame = 0;
  let lastFrame = 0;
  let lastCoverTime = -1;
  let nameInk = [1, 1];

  let playRevision = 0;
  let visible = true;
  let pending = false;
  let startupTimer = 0;
  let touchTimer = 0;
  const sessionKey = 'histar-incursion-seen';

  function rng(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function canvas(width, height = width) {
    const target = document.createElement('canvas');
    target.width = width;
    target.height = height;
    return target;
  }

  function buildDisk(map, turn) {
    const size = 640;
    const bitmap = canvas(size);
    const ctx = bitmap.getContext('2d');
    const photo = ctx.createImageData(size, size);
    const radius = size * 0.373;
    const lx = -0.784,
      ly = -0.62075;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = (x + 0.5 - size / 2) / radius;
        const ny = (y + 0.5 - size / 2) / radius;
        const limb = Math.hypot(nx, ny);
        if (limb > 1.304) continue;
        const phase = lx * nx + ly * ny;
        const d = limb - 1;
        const day = cap(phase / Math.max(limb, 0.001)) ** 3.4;
        const rim = 0.42 * Math.exp(-Math.abs(d) * 62) + 0.538 * Math.exp(-((d * 255) ** 2));
        const flare = Math.exp(-(((nx - lx) / 0.136) ** 2) - ((ny - ly) / 0.142) ** 2);
        const air = cap(
          (0.06 + day) * rim + 0.305 * Math.exp(-Math.abs(d) * 15.5) * day + 0.215 * flare
        );
        const coverage = cap(0.5 - d * radius);
        const r = 121 + 121 * flare,
          g = 177 + 44 * flare,
          b = 240 - 53 * flare;
        const p = (y * size + x) * 4;
        if (!coverage) {
          photo.data[p] = r;
          photo.data[p + 1] = g;
          photo.data[p + 2] = b;
          photo.data[p + 3] = 255 * air * cap((1.304 - limb) * 14);
          continue;
        }
        const nz = Math.sqrt(Math.max(0, 1 - limb * limb));
        const tint = cap((phase - nz * 0.533 + 0.059) * 0.95) ** 0.88 * (1 - air);
        const tiltedX = nx * 0.98558 + ny * 0.1692;
        const tiltedY = ny * 0.98558 - nx * 0.1692;
        const u = ((1.5 + turn + Math.atan2(tiltedX, nz) / tau) % 1) * 672;
        const row = Math.floor(cap(0.5 + Math.asin(cap(tiltedY, -1, 1)) / Math.PI) * 335) * 672;
        const column = Math.floor(u);
        const terrain = map
          ? mix(map[(row + column) * 4], map[(row + ((column + 1) % 672)) * 4], u - column) / 255
          : 0.46;
        const reflect = Math.exp(-(((nx - lx * 0.877) / 0.155) ** 2) - ((ny - ly * 0.877) / 0.173) ** 2);
        const matte = tint * terrain;
        const spec = tint >= 0.001 ? reflect * (1 - air) * (1 - terrain) ** 2 : 0;
        photo.data[p] = 6.4 + 12 * tint + air * (r - 6.4) + 100 * matte + 63 * spec;
        photo.data[p + 1] = 10.5 + 24 * tint + air * (g - 10.5) + 125 * matte + 56 * spec;
        photo.data[p + 2] = 18.4 + 44 * tint + air * (b - 18.4) + 144 * matte + 38 * spec;
        photo.data[p + 3] = 255 * (coverage + air * (1 - coverage));
      }
    }
    ctx.putImageData(photo, 0, 0);
    return bitmap;
  }

  function waveTime(x, y, side, axis) {
    const distance = Math.hypot(x + side * axis.x, y + side * axis.y);
    const along = cap(-side * (x * axis.x + y * axis.y), -1, 1);
    const surfaceArc = Math.acos(along) / Math.PI;
    const advance = surfaceArc * 0.77 + Math.min(1, distance * 0.5) * 0.23;
    const texture =
      Math.sin(x * 19 + y * 11) * Math.sin(y * 17 - x * 9) * 23 +
      Math.sin(x * 51 - y * 29) * Math.sin(y * 55 + x * 31) * 13;
    return cap(advance * waveDuration + texture * smooth(0.04, 0.3, distance), 0, waveDuration);
  }

  function prepareWave(bitmap, side) {
    const width = 256;
    const mask = canvas(width);
    const masks = mask.getContext('2d');
    const pixels = masks.createImageData(width, width);
    const offsets = new Float32Array(width * width);
    const light = canvas(width);
    const lights = light.getContext('2d', { willReadFrequently: true });
    lights.drawImage(bitmap, 0, 0, width, width);
    const emission = lights.getImageData(0, 0, width, width);
    const grain = rng(936 + side * 57);
    for (let j = 0; j < offsets.length; j++) {
      const x = (((j % width) + 0.5) / width - 0.5) / 0.373;
      const y = ((Math.floor(j / width) + 0.5) / width - 0.5) / 0.373;
      offsets[j] = waveTime(x, y, side, world.axis) + (grain() - 0.5) * 28;
      const p = j * 4;
      const tone = emission.data[p + 2] / 255;
      emission.data[p] = 68 + 67 * tone;
      emission.data[p + 1] = 107 + 76 * tone;
      emission.data[p + 2] = 170 + 70 * tone;
    }
    const layer = canvas(bitmap.width);
    return {
      bitmap,
      width,
      layer,
      brush: layer.getContext('2d'),
      mask,
      masks,
      pixels,
      offsets,
      light,
      lights,
      emission,
    };
  }

  function dissolveSurface(surface, age) {
    const { bitmap, layer, brush, mask, masks, pixels, offsets, light, lights, emission } = surface;
    const flare = smooth(0, 175, age) * (1 - smooth(waveDuration - 75, waveDuration + 30, age));
    for (let j = 0; j < offsets.length; j++) {
      const lead = offsets[j] - age;
      const a = cap((lead + 46) / 111);
      const edge = cap(1 - Math.abs((lead - 48) / 118));
      pixels.data[j * 4 + 3] = 255 * a * a * (3 - 2 * a);
      emission.data[j * 4 + 3] = edge * edge * flare * 105;
    }
    masks.putImageData(pixels, 0, 0);
    lights.putImageData(emission, 0, 0);
    brush.clearRect(0, 0, layer.width, layer.height);
    brush.drawImage(bitmap, 0, 0);
    brush.globalCompositeOperation = 'source-atop';
    brush.drawImage(light, 0, 0, layer.width, layer.height);
    brush.globalCompositeOperation = 'destination-in';
    brush.drawImage(mask, 0, 0, layer.width, layer.height);
    brush.globalCompositeOperation = 'source-over';
    return layer;
  }

  function buildAtlas() {
    const map = canvas(672, 336);
    const ctx = map.getContext('2d', { willReadFrequently: true });
    let pixels;
    if (surface.complete && surface.naturalWidth) {
      ctx.drawImage(surface, 0, 0, map.width, map.height);
      pixels = ctx.getImageData(0, 0, map.width, map.height).data;
    }
    return [0, 0.173].map((angle) => buildDisk(pixels, angle));
  }

  function orientPlanets() {
    const lightAngle = Math.atan2(-0.62075, -0.784);
    projected = atlas.map((source, i) => {
      const bitmap = canvas(source.width);
      const ctx = bitmap.getContext('2d');
      const middle = source.width * 0.5;
      ctx.translate(middle, middle);
      ctx.rotate(world.direction - lightAngle + (i === 0 ? -0.17 : Math.PI + 0.18));
      ctx.drawImage(source, -middle, -middle);
      return prepareWave(bitmap, world.planets[i].side);
    });
  }

  function measureName(bounds) {
    const bitmap = canvas(Math.ceil(bounds.width), Math.ceil(bounds.height));
    const brush = bitmap.getContext('2d', { willReadFrequently: true });
    const points = [];
    lines.forEach((line, index) => {
      const text = line.firstChild;
      const range = document.createRange();
      const anchor = line.querySelector('.name-baseline');
      if (!anchor || !(text instanceof Text)) return;
      range.selectNode(text);
      const rect = range.getBoundingClientRect();
      const baseline = anchor.getBoundingClientRect().top - bounds.top;
      const style = getComputedStyle(line);
      const x = rect.left - bounds.left;
      const y = Math.max(0, rect.top - bounds.top - 5);
      const width = Math.min(bitmap.width - Math.floor(x), Math.ceil(rect.width + 9));
      const height = Math.min(bitmap.height - Math.floor(y), Math.ceil(rect.height + 10));
      if (width <= 0 || height <= 0 || x < 0) return;
      brush.clearRect(0, 0, bitmap.width, bitmap.height);
      brush.fillStyle = '#fff';
      brush.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
      brush.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      brush.fillText(text.textContent, x, baseline);
      const glyphs = brush.getImageData(Math.floor(x), Math.floor(y), width, height).data;
      const nearest = [];
      const gap = Math.max(2.4, bounds.width * 0.00335);
      const random = rng(216 + index);
      for (let b = 0; b < height - 1; b += gap)
        for (let a = 0; a < width - 1; a += gap) {
          const dx = Math.floor(a + random() * gap * 0.62),
            dy = Math.floor(b + random() * gap * 0.62);
          if (dx >= width || dy >= height || glyphs[(dy * width + dx) * 4 + 3] < 185) continue;
          nearest.push({
            x: Math.floor(x) + dx + 0.5,
            y: Math.floor(y) + dy + 0.5,
            order: (dx / width) * 0.6 + random() * 0.4,
            line: index,
          });
        }
      points.push(...nearest);
    });
    return points;
  }

  function makeWorld() {
    const bounds = cover.getBoundingClientRect();
    const w = bounds.width,
      h = bounds.height;
    if (w < 1 || h < 1) return;
    const mobile = compact.matches;
    const dpr = Math.min(devicePixelRatio || 1, 1.7);
    field.width = Math.round(w * dpr);
    field.height = Math.round(h * dpr);
    const cx = w * 0.5;
    const cy = h * 0.49;
    const span = Math.min(w, h);
    const rand = rng(1785);
    const driftX = w * 0.488;
    const driftY = -h * 0.494;
    const direction = Math.atan2(driftY, driftX);
    const axis = { x: Math.cos(direction), y: Math.sin(direction) };
    const planets = [
      { radius: mobile ? h * 0.531 : w * 0.446, fromX: cx - driftX, fromY: cy - driftY, side: -1 },
      { radius: mobile ? h * 0.476 : w * 0.412, fromX: cx + driftX, fromY: cy + driftY, side: 1 },
    ];
    const stars = [];
    const copies = mobile ? 63 : 100;
    const nameBounds = heading.getBoundingClientRect();
    function addStar(x, y, bright = false) {
      stars.push({
        x,
        y,
        dx: 0,
        dy: 0,
        r: bright ? 1.48 + rand() * 0.4 : 0.58 + rand() * 0.72,
        alpha: bright ? 0.82 + rand() * 0.15 : 0.36 + rand() * 0.35,
        gold: rand() < 0.26,
        bright,
        angle: rand() * tau,
        delay: rand() * 153,
      });
    }
    for (let i = 0; i < copies; i++) {
      const x = w * (0.037 + rand() * 0.926),
        y = h * (0.065 + rand() * 0.84);
      if (
        y + bounds.top > nameBounds.top - 12 &&
        y + bounds.top < nameBounds.bottom + 12 &&
        x + bounds.left > nameBounds.left - 12 &&
        x + bounds.left < nameBounds.right + 12
      ) {
        if (i % 4) continue;
      }
      addStar(x, y);
    }
    const anchors = mobile
      ? [
          [0.12, 0.41],
          [0.86, 0.34],
          [0.22, 0.53],
          [0.84, 0.69],
          [0.13, 0.74],
          [0.9, 0.8],
        ]
      : [
          [0.042, 0.53],
          [0.32, 0.164],
          [0.48, 0.76],
          [0.57, 0.371],
          [0.87, 0.254],
          [0.94, 0.61],
          [0.15, 0.169],
        ];
    for (const [x, y] of anchors) addStar(x * w, y * h, true);
    const type = ((pending || started !== null) && atlas ? measureName(bounds) : []).map((point) => ({
      ...point,
      glow: 0.61 + rand() * 0.36,
      delay: rand() * 170,
    }));
    const oldDirection = world?.direction;
    world = { w, h, cx, cy, mobile, planets, stars, type, span, axis, direction };
    if (atlas && (!projected || Math.abs(direction - oldDirection) > 0.02)) orientPlanets();
    if (projected && type.length) prepareParticles();
  }

  function prepareParticles() {
    const { cx, cy, axis, planets, w, h, span, type, stars } = world;
    const random = rng(2784);
    const sources = planets.flatMap(({ radius, side }, i) => {
      const reference = canvas(280);
      const brush = reference.getContext('2d', { willReadFrequently: true });
      brush.drawImage(projected[i].bitmap, 0, 0, 280, 280);
      const pixels = brush.getImageData(0, 0, 280, 280).data;
      const centerX = cx + side * radius * axis.x,
        centerY = cy + side * radius * axis.y;
      const cells = [];
      const n = world.mobile ? 38 : 47;
      for (let j = 0; j < n; j++)
        for (let k = 0; k < n; k++) {
          const x = ((k + random()) / n - 0.5) * 2,
            y = ((j + random()) / n - 0.5) * 2;
          const screenX = centerX + radius * x,
            screenY = centerY + radius * y;
          if (Math.hypot(x, y) > 0.994 || screenX < 0 || screenX > w || screenY < 0 || screenY > h)
            continue;
          const sampleX = Math.round((0.5 + x * 0.373) * 279),
            sampleY = Math.round((0.5 + y * 0.373) * 279);
          const sample = (sampleY * 280 + sampleX) * 4;
          const brightness = pixels[sample + 2];
          const along = Math.hypot(screenX - cx, screenY - cy);
          const boost = 1 - smooth(0, 0.76 * span, along);
          const speed = 0.38 + random() * 0.62;
          const outwardX = x + side * axis.x,
            outwardY = y + side * axis.y;
          const outwardLength = Math.hypot(outwardX, outwardY) || 1;
          const tangent = cap((x * axis.y - y * axis.x) * side, -1, 1);
          const projection = projected[i];
          const mx = cap(Math.floor((0.5 + x * 0.373) * projection.width), 0, projection.width - 1);
          const my = cap(Math.floor((0.5 + y * 0.373) * projection.width), 0, projection.width - 1);
          const delay = projection.offsets[my * projection.width + mx];
          cells.push({
            x: screenX,
            y: screenY,
            delay,
            vx:
              ((outwardX / outwardLength) * 0.29 - tangent * outwardY * 0.25 + (random() - 0.5) * 0.27) *
              span *
              speed,
            vy:
              ((outwardY / outwardLength) * 0.29 + tangent * outwardX * 0.25 + (random() - 0.5) * 0.27) *
              span *
              speed,
            size: cap(span * 0.00177, 0.54, 1.03) * (0.44 + random() * 0.78 + boost * 0.61),
            alpha: cap(0.13 + brightness / 403 + boost * 0.23 + random() * 0.15),
            color: boost > 0.56 && random() > 0.63 ? '#efd0a1' : brightness > 96 ? '#adcdf4' : '#7f9fc8',
            trail: random() > 0.91,
            lifetime: 640 + random() * 485,
          });
        }
      return cells;
    });

    if (!sources.length) return;

    function assign(point, origin, land) {
      point.origin = origin;
      point.leave = erosionStart + origin.delay + 24 + point.delay * 0.24;
      point.land = Math.max(land, point.leave + 490);
    }
    const distance = (point, x, y) => (point.x - x) ** 2 + (point.y - y) ** 2;

    for (let line = 0; line < 2; line++) {
      const onLine = type.filter((point) => point.line === line).sort((a, b) => a.x - b.x);
      const groups = line === 0 ? 6 : 4;
      for (let j = 0; j < groups; j++) {
        const group = onLine.slice(
          Math.floor((j * onLine.length) / groups),
          Math.floor(((j + 1) * onLine.length) / groups)
        );
        if (!group.length) continue;
        const target = group[Math.floor(group.length * 0.5)];
        const sourceX = mix(cx, target.x, 0.38);
        const sourceY = mix(cy, target.y, 0.43) + (random() - 0.5) * span * 0.27;
        const cluster = sources
          .slice()
          .sort((a, b) => distance(a, sourceX, sourceY) - distance(b, sourceX, sourceY))
          .slice(0, 28);
        for (const point of group) {
          const origin = cluster[Math.floor(random() * cluster.length)];
          assign(point, origin, 2555 + line * 229 + j * 41 + point.order * 157 + point.delay * 0.45);
        }
      }
    }

    for (const star of stars) {
      const x = mix(cx, star.x, 0.67) + (random() - 0.5) * span * 0.09;
      const y = mix(cy, star.y, 0.69) + (random() - 0.5) * span * 0.09;
      let closest = Infinity,
        origin = sources[0];
      for (const source of sources) {
        const error = distance(source, x, y);
        if (error < closest) {
          closest = error;
          origin = source;
        }
      }
      assign(star, origin, 2500 + star.delay * 3.75);
    }

    world.dust = sources.filter((origin, i) => i % 4 !== 1 || origin.alpha > 0.56);
  }

  function glow(x, y, r, stops, strength, yScale = 1) {
    if (strength < 0.006 || r <= 0) return;
    paint.save();
    paint.translate(x, y);
    paint.scale(1, yScale);
    const breath = paint.createRadialGradient(0, 0, 0, 0, 0, r);
    for (const [stop, color] of stops) breath.addColorStop(stop, color);
    paint.fillStyle = breath;
    paint.globalAlpha = strength;
    paint.fillRect(-r, -r, 2 * r, 2 * r);
    paint.restore();
  }

  const bloom = [
    [0, '#d7e9ffbc'],
    [0.21, '#9ecaff70'],
    [0.57, '#45669728'],
    [1, '#263e6200'],
  ];
  const flashCore = [
    [0, '#fff8e8'],
    [0.22, '#fff4dd'],
    [0.48, '#f5ce8bea'],
    [1, '#ffc07900'],
  ];
  const flashAir = [
    [0, '#ffe4bdff'],
    [0.24, '#efbe85ad'],
    [0.46, '#aec6ec6b'],
    [0.72, '#6887b12e'],
    [1, '#4e709d00'],
  ];
  function drawDust(time) {
    const { dust = [] } = world;
    for (const grain of dust) {
      const age = time - erosionStart - grain.delay - 12;
      const t = age / grain.lifetime;
      if (t <= 0 || t >= 1) continue;
      const energy = smooth(0, 155, age) * (1 - smooth(0.51, 1, t)) * grain.alpha;
      const flight = t * t * (2.4 - 1.4 * t);
      const curl = Math.sin(Math.PI * t) * t * 0.12;
      const x = grain.x + grain.vx * flight * 0.57 - grain.vy * curl;
      const y = grain.y + grain.vy * flight * 0.57 + grain.vx * curl + t * t * 11;
      if (grain.trail && energy > 0.22) {
        sparkTail(x, y, grain.vx, grain.vy, 10 * (1 - t) + 2, energy * 0.62, grain.color);
      }
      dot(x, y, grain.size * (1 - 0.64 * t), energy, grain.color);
    }
  }

  function shockwaveAt(time, span) {
    const age = time - shockStart;
    const strength = smooth(0, 83, age) * (1 - smooth(392, 655, age));
    const travel = 1 - (1 - cap(age / 660)) ** 1.39;
    return { strength, radius: span * mix(0.031, 1.07, travel) };
  }

  function buildShockTexture() {
    const size = 512;
    const ring = canvas(size);
    const ink = ring.getContext('2d');
    const pixels = ink.createImageData(size, size);
    const base = size * 0.425;
    for (let row = 0; row < size; row++)
      for (let column = 0; column < size; column++) {
        const x = (column + 0.5 - size / 2) / base,
          y = (row + 0.5 - size / 2) / base;
        const r = Math.hypot(x, y);
        if (r < 0.77 || r > 1.12) continue;
        const angle = Math.atan2(y, x);
        const bend =
          0.01 * Math.sin(angle * 4 + 0.7) +
          0.006 * Math.sin(angle * 9 - 1.34) +
          0.003 * Math.sin(angle * 19);
        const offset = r - 1 - bend;
        const rim = Math.exp(-((offset / 0.012) ** 2));
        const blur = Math.exp(-(((offset + 0.013) / 0.029) ** 2));
        const air = Math.exp(-(((offset + 0.061) / 0.056) ** 2));
        const amplitude = 0.68 + 0.19 * Math.cos(angle + 0.74) + 0.13 * Math.cos(angle * 3 + 1.24);
        const fleck = 0.79 + 0.21 * Math.cos(angle * 17 + 0.39) * Math.cos(angle * 10 + 1.3);
        const j = (row * size + column) * 4;
        pixels.data[j] = 176 + 62 * rim;
        pixels.data[j + 1] = 205 + 38 * rim;
        pixels.data[j + 2] = 250 + 5 * rim;
        pixels.data[j + 3] = 220 * amplitude * (0.65 * rim * fleck + 0.32 * blur + 0.17 * air);
      }
    ink.putImageData(pixels, 0, 0);
    return ring;
  }

  function drawShockwave(time) {
    const { cx, cy, direction, span } = world;
    const { strength, radius } = shockwaveAt(time, span);
    if (strength < 0.008) return;
    shockTexture ||= buildShockTexture();
    const bearing = radius / 0.85;
    paint.save();
    paint.translate(cx, cy);
    paint.rotate(direction * 0.41);
    paint.scale(1, 0.79);
    paint.globalCompositeOperation = 'screen';
    paint.globalAlpha = strength;
    paint.drawImage(shockTexture, -bearing, -bearing, bearing * 2, bearing * 2);
    paint.restore();
  }

  function drawPlanets(time) {
    const { cx, cy, span, planets, axis } = world;
    const p = cap((time - 55) / (impact - 55));
    const approach = p ** 1.38;
    planets.forEach(({ radius, fromX, fromY, side }, index) => {
      const disk = projected[index];
      const targetX = cx + side * radius * axis.x;
      const targetY = cy + side * radius * axis.y;
      const x = mix(fromX, targetX, approach);
      const y = mix(fromY, targetY, approach);
      const scale = mix(0.98, 1, smooth(60, impact, time));
      const alpha = smooth(55 + index * 26, 315 + index * 24, time);
      const extent = (radius * scale) / 0.373;
      if (time < erosionStart + waveDuration + 45) {
        const surface = time < erosionStart ? disk.bitmap : dissolveSurface(disk, time - erosionStart);
        paint.globalAlpha = alpha;
        paint.drawImage(surface, x - extent * 0.5, y - extent * 0.5, extent, extent);
      }
    });

    const strike = smooth(impact, impact + 29, time) * (1 - smooth(impact + 54, impact + 192, time));
    glow(cx, cy, span * 0.091, flashAir, strike * 0.94, 0.81);
    glow(cx, cy, span * 0.046, flashCore, strike, 0.79);

    drawShockwave(time);
    const afterlight =
      smooth(impact + 162, impact + 347, time) * (1 - smooth(impact + 427, impact + 755, time));
    glow(cx, cy, span * 0.47, flashAir, afterlight * 0.39, 0.76);
    if (time >= erosionStart) drawDust(time);
  }

  function dot(x, y, size, alpha, color, cross = false) {
    paint.globalAlpha = cap(alpha);
    paint.fillStyle = color;
    if (cross) {
      paint.beginPath();
      paint.moveTo(x, y - size * 2.2);
      paint.quadraticCurveTo(x + 0.39, y - 0.38, x + size * 1.64, y);
      paint.quadraticCurveTo(x + 0.39, y + 0.38, x, y + size * 2.2);
      paint.quadraticCurveTo(x - 0.39, y + 0.38, x - size * 1.64, y);
      paint.quadraticCurveTo(x - 0.39, y - 0.38, x, y - size * 2.2);
      paint.fill();
    } else {
      paint.beginPath();
      paint.arc(x, y, size, 0, tau);
      paint.fill();
    }
  }

  function particlePose(point, time) {
    if (!point.origin) return { x: point.x, y: point.y, alpha: time >= nameComplete ? 1 : 0, t: 1 };
    const raw = cap((time - point.leave) / (point.land - point.leave));
    const t = raw * raw * (3 - 2 * raw);
    const origin = point.origin;
    // The grain peels along the curved surface before its momentum bends toward the destination.
    const peel = smooth(0, 0.29, raw) * (1 - smooth(0.16, 0.91, raw));
    return {
      x: mix(origin.x, point.x, t) + origin.vx * 0.18 * peel - origin.vy * 0.064 * peel,
      y: mix(origin.y, point.y, t) + origin.vy * 0.18 * peel + origin.vx * 0.064 * peel,
      alpha: smooth(point.leave, point.leave + 138, time),
      t,
    };
  }

  function sparkTail(x, y, dx, dy, length, opacity, color) {
    const distance = Math.hypot(dx, dy);
    if (distance < 2) return;
    const tipX = x - (dx / distance) * length,
      tipY = y - (dy / distance) * length;
    const line = paint.createLinearGradient(tipX, tipY, x, y);
    line.addColorStop(0, color + '00');
    line.addColorStop(1, color);
    paint.globalAlpha = opacity;
    paint.strokeStyle = line;
    paint.lineWidth = 0.94;
    paint.beginPath();
    paint.moveTo(x, y);
    paint.lineTo(tipX, tipY);
    paint.stroke();
  }

  function drawStars(time, dt) {
    const { w, stars } = world;
    let moving = false;
    const readyToReact = started === null ? 1 : smooth(2880, nameComplete, time);
    const reach = Math.min(145, w * 0.23);
    const ease = 1 - Math.exp(-dt / 145);
    for (const s of stars) {
      const rx = s.x - pointer.x,
        ry = s.y - pointer.y;
      const dist = Math.hypot(rx, ry);
      const force = preference.matches ? 0 : (1 - smooth(0, reach, dist)) * pointer.heat * readyToReact;
      const tx = (dist > 0.5 ? rx / dist : Math.cos(s.angle)) * reach * 0.34 * force;
      const ty = (dist > 0.5 ? ry / dist : Math.sin(s.angle)) * reach * 0.34 * force;
      s.dx += (tx - s.dx) * ease;
      s.dy += (ty - s.dy) * ease;
      moving ||= Math.abs(s.dx - tx) + Math.abs(s.dy - ty) > 0.035;
      const pose = particlePose(s, time);
      if (pose.alpha <= 0) continue;
      const x = pose.x + s.dx,
        y = pose.y + s.dy;
      const color = s.gold ? brass : ice;
      const spark = pose.alpha * (1 - smooth(0.5, 0.94, pose.t));
      if (spark > 0.035 && s.delay < 84) {
        const prior = particlePose(s, time - 24);
        sparkTail(x, y, pose.x - prior.x, pose.y - prior.y, 20 * spark + 3, spark * 0.73, color);
      }
      dot(
        x,
        y,
        s.r * (0.95 + spark * 0.54),
        s.alpha * pose.alpha + spark * 0.33,
        color,
        s.bright && pose.t > 0.94
      );
    }
    return moving;
  }

  function drawName(time, ink) {
    if (time < impact || time > nameComplete) return;
    const { w, type } = world;
    for (const p of type) {
      const pose = particlePose(p, time);
      const { x, y, t } = pose;
      const opacity = pose.alpha * p.glow * (1 - ink[p.line] * 0.99);
      if (opacity < 0.014) continue;
      const radius = cap(w * 0.00129, 0.54, 1.17) * (0.88 + 0.24 * t);
      const color = p.line === 1 || t < 0.76 ? brass : ice;
      if (p.glow > 0.91 && t > 0.08 && t < 0.87) {
        const prior = particlePose(p, time - 24);
        const glow = Math.sin(Math.PI * t);
        sparkTail(x, y, x - prior.x, y - prior.y, 19 * glow, opacity * 0.69 * glow, color);
      }
      dot(x, y, radius, opacity, color);
    }
  }

  function updateCover(time) {
    if (lastCoverTime === time) return nameInk;
    lastCoverTime = time;
    const ink = [smooth(2790, 3115, time), smooth(2970, nameComplete, time)];
    nameInk = ink;
    const portrait = smooth(photoStart, photoStart + 675, time);
    const support = smooth(photoStart + 322, photoStart + 721, time);
    const nav = smooth(photoStart + 405, end, time);
    const values = {
      'sky-blend': smooth(erosionStart, 3050, time),
      'first-name-on': ink[0],
      'last-name-on': ink[1],
      'portrait-on': portrait,
      'portrait-drop': (1 - portrait) * 9 + 'px',
      'portrait-light': mix(0.66, 1, portrait),
      'greeting-on': smooth(photoStart + 152, photoStart + 470, time),
      'support-on': support,
      'support-drop': (1 - support) * 7 + 'px',
      'nav-on': nav,
      'nav-drop': (1 - nav) * 6 + 'px',
    };
    for (const [key, value] of Object.entries(values)) cover.style.setProperty('--' + key, value);
    cover.dataset.phase =
      time < impact
        ? 'mendekat'
        : time < shockStart
          ? 'benturan'
          : time < erosionStart
            ? 'gelombang'
            : time < erosionStart + waveDuration
              ? 'terurai'
              : time < nameComplete
                ? 'merangkai'
                : time < photoStart
                  ? 'nama-utuh'
                  : time < end
                    ? 'potret'
                    : 'akhir';
    return ink;
  }

  function render(now) {
    queuedFrame = 0;
    if (!world || !cover.isConnected || pending) return;
    const { w, h, span, cx, cy, mobile } = world;
    const dt = lastFrame ? cap(now - lastFrame, 4, 45) : 16;
    lastFrame = now;
    const time = started === null ? end : cap(now - started, 0, end);
    if (time >= end && started !== null) {
      started = null;
      skip.hidden = true;
    }
    const ink = updateCover(time);
    const k = 1 - Math.exp(-dt / 120);
    pointer.heat += (pointer.target - pointer.heat) * k;
    pointer.lightX += (pointer.x - pointer.lightX) * k;
    pointer.lightY += (pointer.y - pointer.lightY) * k;

    paint.setTransform(field.width / w, 0, 0, field.height / h, 0, 0);
    paint.clearRect(0, 0, w, h);
    paint.globalAlpha = 1;
    if (time < nameComplete && projected) drawPlanets(time);

    const visual = pointer.heat * smooth(nameComplete, photoStart + 575, time);
    const offsetX = pointer.lightX - w * 0.5,
      offsetY = pointer.lightY - h * 0.5;
    cover.style.setProperty(
      '--light-x',
      100 * (mobile ? 0.5 : 0.736) - (offsetX / w) * 35 * visual + '%'
    );
    cover.style.setProperty(
      '--light-y',
      100 * (mobile ? 0.617 : 0.39) - (offsetY / h) * 24 * visual + '%'
    );
    cover.style.setProperty('--wash-strength', String(visual * 0.84));

    const lampX = w * (mobile ? 0.5 : 0.736);
    const lampY = h * (mobile ? 0.617 : 0.39);
    const relay = smooth(erosionStart + 110, photoStart + 70, time);
    const halo =
      smooth(erosionStart + 80, 2700, time) * (1 - smooth(photoStart + 175, photoStart + 615, time));
    const lampRadius = span * (mobile ? 0.66 : 0.61);
    glow(
      mix(cx, lampX, relay) - (pointer.lightX - w * 0.5) * 0.17 * visual,
      mix(cy, lampY, relay) - (pointer.lightY - h * 0.5) * 0.105 * visual,
      lampRadius,
      bloom,
      halo * 0.34,
      mobile ? 0.87 : 0.83
    );
    if (visual > 0.01) glow(pointer.x, pointer.y, span * 0.25, bloom, visual * 0.07);

    const moving = drawStars(time, dt);
    drawName(time, ink);
    paint.globalAlpha = 1;

    const lightMoving =
      Math.abs(pointer.heat - pointer.target) > 0.003 ||
      (pointer.target > 0 &&
        Math.abs(pointer.lightX - pointer.x) + Math.abs(pointer.lightY - pointer.y) > 0.14);
    if (visible && (started !== null || moving || lightMoving)) tick();
    else lastFrame = 0;
  }

  function tick() {
    if (!queuedFrame) queuedFrame = requestAnimationFrame(render);
  }

  function finish() {
    playRevision++;
    clearTimeout(startupTimer);
    started = null;
    pending = false;
    skip.hidden = true;
    cover.removeAttribute('data-intro-starting');
    cover.style.removeProperty('--wash-strength');
    pointer.target = 0;
    pointer.heat = 0;
    if (queuedFrame) cancelAnimationFrame(queuedFrame);
    if (world) render(performance.now());
  }

  function rememberIntro() {
    try {
      sessionStorage.setItem(sessionKey, '1');
    } catch {
      /* Storage can be unavailable in private embeds. */
    }
  }

  function returningVisitor() {
    try {
      return sessionStorage.getItem(sessionKey) === '1';
    } catch {
      return false;
    }
  }

  async function play() {
    const asset = cover.dataset.terrain;
    if (!asset || preference.matches || returningVisitor() || location.hash || window.scrollY > 96)
      return;
    const revision = ++playRevision;
    pending = true;
    cover.setAttribute('data-intro-starting', '');
    skip.hidden = false;
    startupTimer = window.setTimeout(finish, 1450);
    try {
      surface.src = asset;
      await Promise.all([surface.decode(), document.fonts.ready]);
      if (!cover.isConnected || revision !== playRevision) return;
      atlas = buildAtlas();
      shockTexture = buildShockTexture();
      makeWorld();
      if (!world) {
        finish();
        return;
      }
    } catch {
      finish();
      return;
    }
    clearTimeout(startupTimer);
    cover.removeAttribute('data-intro-starting');
    pending = false;
    rememberIntro();
    if (queuedFrame) cancelAnimationFrame(queuedFrame);
    started = performance.now();
    render(started);
  }

  function aim(event) {
    if (preference.matches || !world) return;
    if (event.pointerType === 'touch' && event.type === 'pointermove' && !event.buttons) return;
    clearTimeout(touchTimer);
    const box = cover.getBoundingClientRect();
    pointer.x = cap(event.clientX - box.left, 0, box.width);
    pointer.y = cap(event.clientY - box.top, 0, box.height);
    if (pointer.heat < 0.015) {
      pointer.lightX = pointer.x;
      pointer.lightY = pointer.y;
    }
    pointer.target = 1;
    tick();
  }

  function release() {
    clearTimeout(touchTimer);
    touchTimer = 0;
    pointer.target = 0;
    if (visible) tick();
  }

  skip.addEventListener('click', () => {
    rememberIntro();
    finish();
    cover.querySelector('#nama')?.focus({ preventScroll: true });
  });
  cover.addEventListener('focusin', (event) => {
    if (event.target !== skip && (pending || started !== null)) {
      rememberIntro();
      finish();
    }
  });
  cover.addEventListener('pointermove', aim, { passive: true });
  cover.addEventListener('pointerdown', aim, { passive: true });
  cover.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch' || !touchTimer) release();
  });
  cover.addEventListener('pointercancel', release);
  cover.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'touch' || preference.matches) return;
    // A quick tap often ends before the next frame. Let its reaction fade out visibly.
    pointer.target = 1;
    clearTimeout(touchTimer);
    touchTimer = window.setTimeout(release, 210);
    tick();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && (pending || started !== null)) {
      const hadFocus = document.activeElement === skip;
      rememberIntro();
      finish();
      if (hadFocus) cover.querySelector('#nama')?.focus({ preventScroll: true });
    }
  });
  window.addEventListener('hashchange', () => {
    if (pending || started !== null) finish();
  });
  preference.addEventListener('change', () => {
    if (preference.matches) finish();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (pending || started !== null)) finish();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.12;
        if (!visible) {
          if (pending || started !== null) finish();
          pointer.target = 0;
        } else {
          tick();
        }
      },
      { threshold: [0, 0.12] }
    ).observe(cover);
  }
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      const bounds = cover.getBoundingClientRect();
      if (world && Math.abs(bounds.width - world.w) < 0.5 && Math.abs(bounds.height - world.h) < 0.5)
        return;
      makeWorld();
      if (visible) tick();
    }).observe(cover);
  }
  makeWorld();
  // Claim the first frame only on a fresh visit. The unanimated cover stays available as fallback.
  if (!preference.matches && !returningVisitor() && !location.hash && window.scrollY <= 96) play();
  else render(performance.now());
}
