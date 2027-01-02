// Suspensi dua dimensi. Pita memakai simpul berjarak tetap, kartu bergerak pada engsel.
const space = document.querySelector('.lanyard');
const swing = space.querySelector('.pass-swing');
const pass = swing.querySelector('button');
const band = space.querySelector('canvas');
const ctx = band.getContext('2d');
const grip = document.createElement('span');
grip.className = 'strap-hit';
grip.setAttribute('aria-hidden', 'true');
space.append(grip);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const count = 12;
const nodes = [];
let w,
  h,
  cw,
  len,
  ratio,
  frame = 0,
  last = 0,
  visible = false,
  entered = false;
let x = 0,
  y = 0,
  vx = 0,
  vy = 0,
  angle = 0,
  spin = 0;
let lean = 0,
  tilt = 0,
  targetLean = 0,
  targetTilt = 0;
let drag = null,
  tx = 0,
  ty = 0,
  quiet = 0,
  pushing = false;
function request() {
  quiet = 0;
  if (visible && !frame) frame = requestAnimationFrame(step);
}
function fit() {
  w = space.clientWidth;
  h = space.clientHeight;
  cw = swing.offsetWidth;
  len = swing.offsetTop - 0.185 * cw;
  if (!w || !cw || len <= 0) return;
  swing.style.transformOrigin = '50% ' + -0.185 * cw + 'px';
  ratio = Math.min(2.5, devicePixelRatio || 1);
  band.width = Math.round(w * ratio);
  band.height = Math.round(h * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  nodes.length = 0;
  for (let j = 0; j <= count; j++) {
    const py = (len * j) / count;
    nodes.push({ x: w / 2, y: py, ox: w / 2, oy: py });
  }
  reset();
  paint();
  request();
}
function reset() {
  x = y = vx = vy = angle = spin = lean = tilt = targetTilt = targetLean = 0;
  drag = null;
  pushing = false;
  space.classList.remove('busy');
}
function ribbon(dt) {
  const end = nodes[count];
  end.x = w / 2 + x;
  end.y = len + y;
  const pitch = Math.max(len, Math.hypot(x, len + y)) / count;
  for (let j = 1; j < count; j++) {
    const p = nodes[j],
      a = p.x,
      b = p.y;
    p.x += (a - p.ox) * 0.917;
    p.y += (b - p.oy) * 0.917 + dt * dt * 1370;
    p.ox = a;
    p.oy = b;
  }
  for (let iter = 0; iter < 8; iter++) {
    for (let j = 0; j < count; j++) {
      const a = nodes[j],
        b = nodes[j + 1];
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const length = Math.hypot(dx, dy) || 0.001;
      const correction = ((length - pitch) / length) * (j === 0 || j === count - 1 ? 1 : 0.5);
      if (j) {
        a.x += dx * correction;
        a.y += dy * correction;
      }
      if (j < count - 1) {
        b.x -= dx * correction;
        b.y -= dy * correction;
      }
    }
  }
}
function paint() {
  if (!reduced.matches) {
    space.style.setProperty('--parallax-x', -x * 0.145 + 'px');
    space.style.setProperty('--parallax-y', -y * 0.085 + 'px');
    space.style.setProperty('--pull', Math.min(1, Math.hypot(x, y) / (h * 0.27)));
  }
  const width = cw * 0.137;
  const end = nodes[count];
  ctx.clearRect(0, 0, w, h);
  const path = new Path2D();
  path.moveTo(w / 2, -8);
  for (let j = 1; j < count; j++) {
    const b = nodes[j],
      c = nodes[j + 1];
    path.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2);
  }
  path.lineTo(end.x, end.y + 1);
  function stroke(size, color, offset = 0) {
    ctx.save();
    ctx.translate(offset, 0);
    ctx.lineWidth = size;
    ctx.strokeStyle = color;
    ctx.stroke(path);
    ctx.restore();
  }
  ctx.lineJoin = 'round';
  stroke(width + 2.4, '#030815');
  stroke(width + 1, '#52647f');
  stroke(width, '#101c30');
  stroke(width * 0.79, '#1c2d47');
  stroke(width * 0.45, '#233452');
  ctx.setLineDash([0.5, 2.1]);
  stroke(width, '#060d1dba');
  ctx.setLineDash([1, 2.9]);
  stroke(1, '#9dacc57a', -width * 0.4);
  stroke(1, '#9dacc57a', width * 0.4);
  ctx.setLineDash([]);
  for (let j = 2; j < count; j += 4) {
    const p = nodes[j],
      q = nodes[j + 1];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = cw * 0.04 + 'px Headline, sans-serif';
    ctx.fillStyle = '#b6bfd0';
    ctx.fillText('RBF', 0, 0);
    ctx.restore();
    if (j + 2 < count) {
      ctx.save();
      ctx.translate(nodes[j + 2].x, nodes[j + 2].y);
      ctx.fillStyle = '#dbbe87';
      ctx.font = cw * 0.046 + 'px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', 0, 0);
      ctx.restore();
    }
  }
  grip.style.height = Math.hypot(x, len + y) + 'px';
  grip.style.transform = 'translateX(-50%) rotate(' + Math.atan2(-x, len + y) + 'rad)';
  swing.style.transform =
    'translate3d(calc(-50% + ' + x + 'px),' + y + 'px,0) rotate(' + (angle - 0.048) + 'rad)';
  pass.style.transform = 'rotateY(' + lean + 'deg) rotateX(' + tilt + 'deg)';
  pass.style.setProperty('--shine-x', clamp(26 + lean * 3.25 + angle * 65, 1, 99) + '%');
  pass.style.setProperty('--shine-y', clamp(21 - tilt * 4.4 + y * 0.33, 1, 99) + '%');
}
// Regangan naik bertahap. Tarikan vertikal tidak berhenti di batas kotak.
function stretch(d, reach) {
  return reach * Math.tanh(d / reach);
}
function pull(d) {
  return stretch(d, d < 0 ? len * 0.72 : h * 0.34);
}
function integrate(dt) {
  const limit = Math.max(30, Math.min(w * 0.27, (w - cw) * 0.39 - 4));
  const hold = drag !== null;
  const lifted = -len * (1 - Math.cos(Math.asin(clamp(x / len, -0.91, 0.91)))) * 0.49;
  const a = (hold ? stretch(tx, limit) : 0) - x;
  const b = (hold ? pull(ty) : lifted) - y;
  vx += (a * (hold ? 510 : 44) - vx * (hold ? 37 : 4.1)) * dt;
  vy += (b * (hold ? 495 : 99) - vy * (hold ? 36 : 7.8)) * dt;
  x += vx * dt;
  y += vy * dt;
  const target = clamp(-x / (len * 3.3) + vx * 0.00031, -0.26, 0.26);
  spin += ((target - angle) * 86 - spin * 6.3) * dt;
  angle += spin * dt;
  // Sisakan ruang untuk sudut bawah kartu ketika ditarik di layar sempit.
  const arc = Math.max(0.025, (w * 0.5 - cw * 0.5 - 4 - Math.abs(x)) / (cw * 1.6));
  angle = clamp(angle, 0.048 - arc, 0.048 + arc);
  lean += (targetLean + clamp(vx * 0.019, -11, 11) - lean) * dt * 11;
  tilt += (targetTilt + clamp(vy * 0.011, -6, 6) - tilt) * dt * 11;
  ribbon(dt);
}
function step(now) {
  frame = 0;
  if (!visible || !nodes.length) return;
  const delta = Math.min(0.042, (now - last) * 0.001 || 0.016);
  last = now;
  if (!reduced.matches) {
    const n = Math.max(1, Math.ceil(delta * 120));
    for (let i = 0; i < n; i++) integrate(delta / n);
  } else {
    x = drag ? clamp(tx, -(w - cw) / 2 + 12, (w - cw) / 2 - 12) : 0;
    y = drag ? pull(ty) : 0;
    for (let j = 1; j <= count; j++) {
      nodes[j].x = w / 2 + (x * j) / count;
      nodes[j].y = ((len + y) * j) / count;
    }
  }
  paint();
  const moving =
    Math.abs(y) +
    Math.abs(x) +
    Math.abs(vx) +
    Math.abs(vy) +
    Math.abs(spin) * cw +
    Math.abs(lean - targetLean) +
    Math.abs(tilt - targetTilt) +
    Math.abs(angle) * 50;
  quiet = !drag && moving < 0.5 ? quiet + 1 : 0;
  if (!drag && Math.abs(y) < 12 && Math.abs(vx) < 90) space.classList.remove('busy');
  if (quiet < 10 && !reduced.matches) frame = requestAnimationFrame(step);
}
function toss() {
  if (reduced.matches || drag) return;
  vx = (pushing ? 1 : -1) * Math.min(w * 0.95, 475);
  vy = -150;
  spin = pushing ? -1.25 : 1.25;
  pushing = !pushing;
  request();
}
function light(e) {
  if (reduced.matches || e.pointerType === 'touch') return;
  const r = pass.getBoundingClientRect();
  targetLean = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 25;
  targetTilt = -clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 17;
  request();
}
for (const el of [pass, grip]) {
  el.addEventListener('pointerdown', (e) => {
    if (drag || !e.isPrimary || e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX - x,
      y: e.clientY - y,
      sx: e.clientX,
      sy: e.clientY,
      far: false,
    };
    tx = x;
    ty = y;
    space.classList.add('busy');
    request();
  });
  el.addEventListener('pointermove', (e) => {
    if (drag && drag.id === e.pointerId) {
      tx = e.clientX - drag.x;
      ty = e.clientY - drag.y;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.far = true;
      request();
    }
    if (el === pass) light(e);
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const tap = !drag.far && e.type === 'pointerup';
    drag = null;
    targetLean = targetTilt = 0;
    if (tap) toss();
    request();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(event, release);
  el.addEventListener('pointerleave', () => {
    targetTilt = targetLean = 0;
    request();
  });
}
pass.addEventListener('click', (e) => {
  if (e.detail === 0) toss();
});
window.addEventListener('blur', () => {
  drag = null;
  targetTilt = targetLean = 0;
  request();
});
reduced.addEventListener('change', () => {
  reset();
  request();
});
new ResizeObserver(fit).observe(space);
new IntersectionObserver(
  ([entry]) => {
    visible = entry.isIntersecting;
    space.classList.toggle('live', visible);
    if (visible && !entered && entry.intersectionRatio > 0.22) {
      entered = true;
      if (!reduced.matches) {
        y = -len * 0.64;
        x = Math.min(w * 0.08, 45);
        angle = 0.135;
        vy = 70;
        spin = -0.62;
        space.classList.add('busy');
      }
    }
    if (visible) request();
  },
  { threshold: [0, 0.23] },
).observe(space);
fit();
