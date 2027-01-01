const dock = document.querySelector<HTMLElement>('.nav-dock')!;
const nav = dock.querySelector<HTMLElement>('nav')!;
const more = nav.querySelector('details')!;
const trigger = more.querySelector('summary')!;
const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
const sections = Array.from(document.querySelectorAll<HTMLElement>(
  [...new Set(links.map(a => a.hash))].join(','),
));
const narrow = matchMedia('(max-width: 960px)');
let current = '';
let previous = window.scrollY;
let travel = 0;
let pending = false;

function highlight() {
  // Gunakan urutan dokumen agar kursus yang berada di dalam sertifikasi tetap terdeteksi.
  const line = Math.max(85, Math.min(innerHeight * 0.28, 200));
  let id = '';
  for (const section of sections) {
    if (section.getBoundingClientRect().top > line) break;
    id = section.id;
  }
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
    // Pada layar tinggi, Prestasi dan Kontak bisa berakhir di posisi gulir yang sama.
    const target = sections.find(section => '#' + section.id === location.hash);
    id = target && target.getBoundingClientRect().top >= 79 ? target.id : 'kontak';
  }
  if (id === current) return;
  current = id;
  for (const link of links) {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function show() {
  dock.classList.remove('offscreen');
  travel = 0;
}
function update() {
  pending = false;
  const y = Math.max(0, window.scrollY);
  const delta = y - previous;
  previous = y;
  if (delta * travel < 0) travel = 0;
  travel += delta;
  if (y <= 24 || travel <= -14 || more.open || dock.querySelector(':focus-visible')) show();
  else if (y > 70 && travel >= 26) dock.classList.add('offscreen');
  dock.classList.toggle('compact', y > 110);
  highlight();
}
function queue() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(update);
}
dock.addEventListener('focusin', show);
document.addEventListener('pointerdown', (event) => {
  if (more.open && !more.contains(event.target as Node)) more.open = false;
});
document.addEventListener('focusin', (event) => {
  if (more.open && !more.contains(event.target as Node)) more.open = false;
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && more.open) {
    more.open = false;
    trigger.focus({ preventScroll: true });
  }
});
dock.addEventListener('click', (event) => {
  if ((event.target as Element).closest('a')) more.open = false;
});
narrow.addEventListener('change', () => { more.open = false; });
window.addEventListener('scroll', queue, { passive: true });
window.addEventListener('resize', queue);
window.addEventListener('pageshow', queue);
window.addEventListener('hashchange', queue);
new ResizeObserver(queue).observe(document.body);
dock.classList.add('tracking');
update();
export {};
