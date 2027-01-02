const story = document.querySelector<HTMLElement>('.story')!;
const track = story.querySelector<HTMLElement>('.track')!;
const film = track.querySelector<HTMLElement>('.film')!;
const frame = film.querySelector<HTMLElement>('.photoFrame')!;
const rows = Array.from(track.querySelectorAll<HTMLElement>('[data-entry]'));
const photos = Array.from(film.querySelectorAll<HTMLImageElement>('.shot img'));
const thumbs = Array.from(film.querySelectorAll<HTMLButtonElement>('.strip button'));
const marker = track.querySelector<HTMLElement>('.marker')!;
const demo = story.querySelector<HTMLButtonElement>('.demo')!;
const cosmos = story.querySelector<HTMLElement>('.cosmos')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let index = -1,
  playing = 0,
  lockUntil = 0;
function position() {
  const row = rows[index];
  // Gunakan posisi tata letak agar animasi masuk tidak menggeser bintang.
  const parent = row.offsetParent as HTMLElement;
  const top = row.offsetTop + parent.offsetTop;
  const left = row.offsetLeft + parent.offsetLeft;
  const y = Math.max(
    0,
    Math.min(
      top + row.offsetHeight / 2 - film.offsetHeight / 2,
      track.clientHeight - film.offsetHeight,
    ),
  );
  film.style.transform = 'translate3d(0,' + y + 'px,0)';
  marker.style.transform =
    'translate3d(' +
    (left + 0.5) +
    'px,' +
    (top + parseFloat(row.style.getPropertyValue('--dot') || '22')) +
    'px,0)';
}
function activate(n: number) {
  if (n === index || !rows[n]) return;
  index = n;
  rows.forEach((row, i) => {
    const active = i === n;
    row.classList.toggle('lit', active);
    row.querySelector('button')!.setAttribute('aria-pressed', String(active));
    photos[i].classList.toggle('shown', active);
    photos[i].setAttribute('aria-hidden', String(!active));
  });
  for (const group of story.querySelectorAll('.chapter'))
    group.classList.toggle('lit', group.contains(rows[n]));
  const label = film.querySelector('.meta span')!;
  label.textContent = rows[n].dataset.caption!;
  if (!reduced.matches) {
    label.getAnimations().forEach(anim => anim.cancel());
    label.animate([{ opacity: .15, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
      {duration: 375, easing: 'ease-out'});
  }
  film.querySelector('.meta small')!.textContent = [n + 1, rows.length]
    .map((x) => String(x).padStart(2, '0'))
    .join(' / ');
  thumbs.forEach((thumb, k) => {
    const i = Math.min(rows.length - thumbs.length, Math.floor(n / thumbs.length) * thumbs.length) + k;
    thumb.dataset.target = String(i);
    thumb.querySelector('img')!.src = photos[i].src;
    thumb.setAttribute('aria-pressed', String(i === n));
    thumb.setAttribute('aria-label', 'Lihat ' + rows[i].dataset.caption);
  });
  position();
  if (!reduced.matches) {
    marker.firstElementChild?.animate(
      [
        { transform: 'rotate(0)' },
        { transform: 'rotate(35deg) scale(.72)' },
        { transform: 'rotate(90deg)' },
      ],
      520,
    );
    label.animate(
      [
        { opacity: 0.2, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      380,
    );
  }
}
function cancel() {
  clearTimeout(playing);
  playing = 0;
  demo.textContent = 'Putar cerita';
  demo.setAttribute('aria-pressed', 'false');
}
function choose(i: number) {
  cancel();
  lockUntil = performance.now() + 1050;
  activate(i);
}
rows.forEach((row, i) => {
  row.addEventListener('pointermove', (e) => {
    if (!playing && e.pointerType === 'mouse' && !reduced.matches) {
      lockUntil = performance.now() + 180;
      activate(i);
      const b = row.getBoundingClientRect();
      frame.style.setProperty('--rx', 100 * (1 - (e.clientX - b.left) / b.width) + '%');
    }
  });
  row.addEventListener('click', () => choose(i));
  row.querySelector('button')!.onfocus = () => choose(i);
});
thumbs.forEach((thumb) => (thumb.onclick = () => choose(Number(thumb.dataset.target))));

// Baca posisi kursor dari bagian cerita agar panel tidak menghalangi interaksi planet.
function dimFrame() {
  frame.style.removeProperty('--near');
  frame.style.removeProperty('--edge-x');
  frame.style.removeProperty('--edge-y');
}
story.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || reduced.matches) return;
  const b = frame.getBoundingClientRect();
  if (!b.width) return;
  const x = Math.max(b.left, Math.min(e.clientX, b.right));
  const y = Math.max(b.top, Math.min(e.clientY, b.bottom));
  const distance = Math.hypot(e.clientX - x, e.clientY - y);
  if (distance >= 80) {
    if (frame.style.getPropertyValue('--near')) dimFrame();
    return;
  }
  frame.style.setProperty('--near', String(1 - distance / 80));
  frame.style.setProperty('--edge-x', ((x - b.left) / b.width) * 100 + '%');
  frame.style.setProperty('--edge-y', ((y - b.top) / b.height) * 100 + '%');
});
story.addEventListener('pointerleave', dimFrame);
reduced.addEventListener('change', dimFrame);

function measure() {
  track.classList.remove('ready');
  rows.forEach((r) => {
    const b = r.querySelector('button')!;
    r.style.setProperty('--dot', b.offsetTop + Math.min(11, b.offsetHeight / 2) + 'px');
  });
  const plant = story.querySelector<HTMLElement>('.plant')!;
  const y = track.offsetTop + (plant.offsetParent as HTMLElement).offsetTop + plant.offsetTop;
  cosmos.style.top = y + plant.offsetHeight * (story.clientWidth <= 615 ? 0.95 : 0.8) + 'px';
  position();
  requestAnimationFrame(() => track.classList.add('ready'));
}
demo.onclick = () => {
  if (playing) {
    cancel();
    return;
  }
  demo.textContent = 'Hentikan';
  demo.setAttribute('aria-pressed', 'true');
  let i = 0;
  function next() {
    if (i === rows.length) {
      cancel();
      return;
    }
    activate(i);
    const b = rows[i].getBoundingClientRect();
    if (b.bottom > innerHeight * 0.85 || b.top < 0)
      rows[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
    playing = window.setTimeout(next, rows[i].id === 'observasi-tambak' ? 2850 : 2100);
    i++;
  }
  next();
};
for (const type of ['wheel', 'touchstart', 'keydown'])
  window.addEventListener(
    type,
    () => {
      if (playing) cancel();
    },
    { passive: true },
  );
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancel();
});
function syncMotion() {
  cancel();
  demo.hidden = reduced.matches;
}
syncMotion();
reduced.addEventListener('change', syncMotion);
const initial = rows.findIndex((r) => '#' + r.id === location.hash);
activate(Math.max(0, initial));
track.classList.add('enhanced');
measure();
new ResizeObserver(measure).observe(track);
window.addEventListener('hashchange', () => {
  const i = rows.findIndex((r) => '#' + r.id === location.hash);
  if (i >= 0) choose(i);
});
const visible = new Set<Element>();
const watcher = new IntersectionObserver(
  (entries) => {
    for (const e of entries)
      if (e.intersectionRatio > 0.23) visible.add(e.target);
      else visible.delete(e.target);
    if (reduced.matches || playing || performance.now() < lockUntil || !visible.size || story.classList.contains('moving'))
      return;
    const ids = rows.map((r, i) => (visible.has(r) ? i : -1)).filter((i) => i >= 0);
    activate(
      ids[0] === 0
        ? 0
        : ids.at(-1) === rows.length - 1
          ? rows.length - 1
          : ids[Math.floor((ids.length - 1) / 2)],
    );
  },
  { threshold: [0, 0.24, 0.48, 0.75, 1] },
);
rows.forEach((row) => watcher.observe(row));
export {};
