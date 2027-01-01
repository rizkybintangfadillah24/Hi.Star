const root = document.querySelector<HTMLElement>('#kursus-pelatihan')!;
const get = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
const toggle = get<HTMLButtonElement>('.courses'),
  holder = get('#lessons'),
  rail = get('.ribbon');
const tiles = Array.from(rail.querySelectorAll<HTMLAnchorElement>('.tile'));
const nameButton = get<HTMLButtonElement>('.courseName');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const mod = (n: number) => ((n % tiles.length) + tiles.length) % tiles.length;
let value = 0,
  goal = 0,
  bend = 0,
  last = 0,
  raf = 0,
  active = -1,
  glow = false,
  lx = 0.5,
  ly = 0.5;
let drag: {
  id: number;
  x: number;
  y: number;
  value: number;
  time: number;
  prev: number;
  velocity: number;
  moved: boolean;
} | null = null;
let suppress = false,
  openMotion: Animation | undefined;
// Gunakan jarak yang sama untuk menggambar, menyeret dan menggeser dengan trackpad.
const page = root.closest('.rb-page')!;
function pitch(compact = page.clientWidth <= 615) {
  return rail.clientWidth * (compact ? 0.62 : 0.344);
}
function render() {
  if (!tiles.length) return;
  const m = mod(Math.round(value));
  if (m !== active) {
    active = m;
    const item = tiles[m];
    nameButton.textContent = item.dataset.proofTitle!;
    get('.provider').textContent = item.dataset.issuer!;
    get('.num').textContent = m + 1 + ' / ' + tiles.length;
    if (!reduce.matches)
      nameButton.animate(
        [
          { translate: '0 4px', opacity: 0.46 },
          { translate: '0 0', opacity: 1 },
        ],
        240,
      );
  }
  const compact = page.clientWidth <= 615;
  const spacing = pitch(compact);
  const unit = spacing / 0.86;
  const shrink = compact ? 0.15 : 0.24;
  for (const [i, tile] of tiles.entries()) {
    // Jarak terpendek pada galeri melingkar, termasuk di batas 31 → 1.
    const delta = mod(i - value + tiles.length / 2) - tiles.length / 2,
      d = Math.abs(delta);
    const hidden = d > 1.84;
    if (tile.hidden !== hidden) tile.hidden = hidden;
    if (hidden) {
      if (tile.tabIndex === 0) {
        tile.tabIndex = -1;
        tile.setAttribute('aria-hidden', 'true');
      }
      continue;
    }
    const img = tile.querySelector('img')!;
    if (!img.hasAttribute('src')) img.src = img.dataset.src!;
    const edge = clamp(d),
      center = 1 - edge,
      fx = glow ? lx - 0.5 : 0,
      fy = glow ? ly - 0.5 : 0;
    const x = delta * spacing,
      y = unit * (-Math.min(1.6, d) * 0.045 + Math.sin(delta * 1.35) * bend * 0.05);
    const ry = -delta * 22 + center * fx * 17 + 11 * bend,
      rx = center * fy * -15 - 4 * bend;
    tile.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${-edge * unit * 0.12}px) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${bend * 5 + delta * 2}deg) scale(${1 - shrink * edge})`;
    tile.style.zIndex = String(Math.round(100 - d * 40));
    tile.style.opacity = String((1 - 0.47 * edge) * clamp((1.84 - d) * 3));
    tile.style.setProperty('--glint', String(center * (glow ? 0.93 : 0.22)));
    tile.style.setProperty('--lx', lx * 100 + '%');
    tile.style.setProperty('--ly', ly * 100 + '%');
    tile.tabIndex = i === m ? 0 : -1;
    tile.setAttribute('aria-hidden', String(i !== m));
  }
}
function move(t: number) {
  raf = 0;
  if (holder.hidden || document.hidden) return;
  const dt = last ? clamp(t - last, 1, 50) : 16;
  last = t;
  value += (goal - value) * (reduce.matches ? 1 : 1 - Math.exp(-dt / (drag ? 32 : 103)));
  const velocity = reduce.matches ? 0 : clamp((goal - value) * 1.83, -1, 1);
  bend += (velocity - bend) * (1 - Math.exp(-dt / 78));
  const more = Math.abs(goal - value) + Math.abs(bend) > 0.00035;
  if (!more) {
    value = goal;
    bend = last = 0;
  }
  render();
  if (more) request();
}
function request() {
  if (!raf && !holder.hidden) raf = requestAnimationFrame(move);
}
function step(by: number) {
  goal = Math.round(goal) + by;
  request();
}
get('.prev').onclick = () => step(-1);
get('.next').onclick = () => step(1);
nameButton.onclick = () => {
  tiles[active]?.click();
};
get('.carousel').onkeydown = (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  if (rail.contains(document.activeElement)) nameButton.focus({ preventScroll: true });
  step(e.key === 'ArrowRight' ? 1 : -1);
};
rail.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  suppress = false;
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    value,
    time: e.timeStamp,
    prev: e.clientX,
    velocity: 0,
    moved: false,
  };
};
rail.onpointermove = (e) => {
  if (active < 0 || e.isPrimary === false) return;
  if (drag && e.pointerId === drag.id) {
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 4 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) {
      rail.setPointerCapture(e.pointerId);
      drag.moved = true;
      suppress = true;
    }
    if (drag.moved) {
      const speed = (e.clientX - drag.prev) / Math.max(8, e.timeStamp - drag.time);
      drag.velocity = drag.velocity * 0.45 + speed * 0.55;
      drag.time = e.timeStamp;
      drag.prev = e.clientX;
      goal = drag.value - dx / pitch();
    }
  }
  const rect = tiles[active].getBoundingClientRect();
  lx = clamp((e.clientX - rect.left) / rect.width);
  ly = clamp((e.clientY - rect.top) / rect.height);
  glow = !reduce.matches;
  request();
};
function release(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.moved) {
    const speed = e.timeStamp - drag.time < 90 && e.type === 'pointerup' ? drag.velocity : 0;
    goal = Math.round(goal - clamp(speed * 0.32, -0.86, 0.86));
  }
  drag = null;
  if (e.pointerType !== 'mouse') glow = false;
  request();
}
rail.onpointerup = rail.onpointercancel = release;
// Sentuhan mula-mula ditangkap oleh tautan. Perpindahannya ke rel
// memicu lostpointercapture pada tautan, tetapi geser masih berlangsung.
rail.onlostpointercapture = (e) => {
  if (e.target === rail) release(e);
};
rail.onpointerleave = () => {
  if (!drag?.moved) {
    drag = null;
    glow = false;
    request();
  }
};
rail.onclick = (e) => {
  const tile = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('.tile') : null;
  if (!tile) return;
  if (suppress && e.detail) {
    e.preventDefault();
    suppress = false;
    return;
  }
  if (tile !== tiles[active]) {
    e.preventDefault();
    step(tiles[active].getBoundingClientRect().left > tile.getBoundingClientRect().left ? -1 : 1);
    return;
  }
  // Bekukan kartu asal hingga pratinjau ditutup.
  cancelAnimationFrame(raf);
  raf = 0;
  value = goal = Math.round(value);
  bend = 0;
  render();
};
let wheelEnd = 0;
rail.addEventListener(
  'wheel',
  (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) && !e.shiftKey) return;
    e.preventDefault();
    goal += (e.deltaX || e.deltaY) / Math.max(160, pitch());
    request();
    clearTimeout(wheelEnd);
    wheelEnd = window.setTimeout(() => {
      goal = Math.round(goal);
      request();
    }, 130);
  },
  { passive: false },
);
const index = get<HTMLDetailsElement>('.index'),
  search = get<HTMLInputElement>('#kata-kunci');
const groups = Array.from(index.querySelectorAll<HTMLDetailsElement>('[data-course-provider]'));
// Pertahankan <details> native untuk keyboard, tanpa JavaScript, dan gerak terbatas.
// Selesaikan animasi induk sebelum isi berubah (pencarian atau membuka penerbit).
let folding: { node: HTMLDetailsElement; opening: boolean; finish: () => void } | undefined;
function animateDetails(node: HTMLDetailsElement) {
  const summary = node.querySelector('summary')!;
  summary.addEventListener('click', (e) => {
    if (e.defaultPrevented || reduce.matches || !node.animate) return;
    e.preventDefault();
    openMotion?.finish();
    const previous = folding?.node === node ? folding : undefined;
    if (!previous) folding?.finish();
    const start = node.getBoundingClientRect().height;
    const opening = !(previous?.opening ?? node.open);
    previous?.finish();
    node.setAttribute('data-resizing', '');
    node.open = true;
    const end = (opening ? node : summary).getBoundingClientRect().height;
    const duration = node === index ? 400 : 320;
    const easing = 'cubic-bezier(.24,.73,.22,1)';
    const height = node.animate(
      [{ height: start + 'px' }, { height: end + 'px' }],
      { duration, easing, fill: 'both' },
    );
    const rows = node === index
      ? [get('[data-search-box]'), ...groups]
      : Array.from(node.querySelectorAll<HTMLElement>('.entry:not([hidden])'));
    const effects = rows.filter(row => !row.hidden).map((row, i) =>
      row.animate(
        opening && !previous
          ? [{ opacity: 0, translate: '0 7px' }, { opacity: 1, translate: '0 0' }]
          : [{ opacity: 1 }, { opacity: opening ? 1 : 0 }],
        { duration: duration * 0.58, delay: opening ? Math.min(i, 6) * 19 : 0, easing, fill: 'both' },
      ),
    );
    const finish = () => {
      if (folding?.finish !== finish) return;
      folding = undefined;
      node.open = opening;
      height.cancel();
      effects.forEach(effect => effect.cancel());
      node.removeAttribute('data-resizing');
    };
    folding = { node, opening, finish };
    height.onfinish = finish;
  });
}
[index, ...groups].forEach(animateDetails);
reduce.addEventListener('change', () => {
  if (reduce.matches) {
    folding?.finish();
    openMotion?.finish();
    bend = 0;
    goal = Math.round(goal);
    glow = false;
    request();
  }
});
let saved: boolean[] | null = null;
search.oninput = () => {
  folding?.finish();
  const needle = search.value.toLocaleLowerCase('id').trim();
  if (needle && !saved) saved = groups.map((g) => g.open);
  let total = 0;
  groups.forEach((g, k) => {
    let count = 0;
    for (const item of g.querySelectorAll<HTMLElement>('[data-search]')) {
      item.hidden = !item.dataset.search!.toLocaleLowerCase('id').includes(needle);
      if (!item.hidden) count++;
    }
    g.querySelector('small')!.textContent = String(count);
    g.hidden = !count;
    g.open = needle ? !!count : (saved?.[k] ?? g.open);
    total += count;
  });
  if (!needle) saved = null;
  get('#jumlah-kursus').textContent = total ? total + ' kursus' : 'Kursus tidak ditemukan.';
};
function setOpen(open: boolean, animate = true) {
  folding?.finish();
  const h = holder.getBoundingClientRect().height;
  openMotion?.cancel();
  holder.toggleAttribute('data-resizing', animate && !reduce.matches);
  toggle.setAttribute('aria-expanded', String(open));
  get('.action span').textContent = open ? 'Tutup galeri' : 'Buka galeri';
  if (open) {
    holder.hidden = false;
    render();
  }
  const finish = () => {
    holder.hidden = !open;
    openMotion?.cancel();
    openMotion = undefined;
    // Biarkan tata letak akhir tercetak dulu sebelum peramban memilih jangkar gulir.
    requestAnimationFrame(() => {
      if (!openMotion) holder.removeAttribute('data-resizing');
    });
  };
  if (!animate || reduce.matches) {
    finish();
    return;
  }
  openMotion = holder.animate(
    [
      { height: h + 'px', opacity: open ? 0.1 : 1 },
      { height: (open ? holder.scrollHeight : 0) + 'px', opacity: open ? 1 : 0.1 },
    ],
    { duration: 495, easing: 'cubic-bezier(.21,.74,.24,1)', fill: 'both' },
  );
  openMotion.onfinish = (event) => {
    if (event.target === openMotion) finish();
  };
}
toggle.onclick = () => setOpen(toggle.getAttribute('aria-expanded') !== 'true');
get('[data-search-box]').hidden = false;
get('.carousel').hidden = !tiles.length;
toggle.disabled = false;
function link() {
  const item = document.getElementById(location.hash.slice(1));
  if (!item || (!root.contains(item) && item !== root)) return;
  setOpen(true, false);
  if (item.classList.contains('entry')) {
    index.open = true;
    item.closest('details')!.open = true;
    requestAnimationFrame(() => item.scrollIntoView({ block: 'center', behavior: 'instant' }));
  }
}
setOpen(false, false);
link();
window.addEventListener('hashchange', link);
new ResizeObserver(() => {
  if (!holder.hidden) request();
}).observe(rail);
document.addEventListener('visibilitychange', () => {
  last = 0;
  if (!document.hidden) request();
});
export {};
