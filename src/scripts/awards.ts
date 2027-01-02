const hall = document.querySelector<HTMLElement>('#awards')!;
const entry = hall.querySelector<HTMLElement>('.hallEntry')!;
const collection = hall.querySelector<HTMLElement>('.collection')!;
const chips = Array.from(hall.querySelectorAll<HTMLButtonElement>('[data-filter]'));
const rows = Array.from(hall.querySelectorAll<HTMLElement>('.wallRow'));
const inbox = hall.querySelector<HTMLInputElement>('.hallSearch input')!;
const result = hall.querySelector<HTMLElement>('.hallResult')!;
const grid = hall.querySelector<HTMLElement>('.awardGrid')!;
const courses = hall.querySelector<HTMLElement>('#kursus-pelatihan')!;
const ribbonButton = courses.querySelector<HTMLButtonElement>('.courses')!;
const filters = hall.querySelector<HTMLElement>('.hallFilters')!;
const direct = hall.classList.contains('direct');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const items = Array.from(grid.querySelectorAll<HTMLElement>('.awardCard')).map((card) => ({
  card,
  category: card.dataset.category,
  text: [
    card.dataset.proofTitle,
    card.querySelector('small')?.textContent,
    card.dataset.description,
    card.dataset.category,
  ]
    .join(' ')
    .toLowerCase(),
}));
let chosen = 'sorotan';
let unlock = 0;
function filter(key: string, animate = true) {
  // Perubahan tinggi koleksi tidak boleh memindahkan tombol yang baru ditekan.
  collection.classList.add('changing');
  cancelAnimationFrame(unlock);
  unlock = requestAnimationFrame(() => {
    unlock = requestAnimationFrame(() => collection.classList.remove('changing'));
  });
  chosen = key;
  const query = inbox.value.trim().toLowerCase();
  const courseMode = key === 'kursus' && !query;
  collection.classList.toggle('courseMode', courseMode);
  courses.hidden = !!query || (key !== 'sorotan' && !courseMode);
  for (const chip of chips)
    chip.setAttribute('aria-pressed', String(!query && key === chip.dataset.filter));
  let count = 0;
  for (const { card, category, text } of items) {
    const show = query
      ? text.includes(query)
      : key === 'sorotan'
        ? category !== 'kursus'
        : key === category;
    card.hidden = !show;
    if (!show) continue;
    if (animate && !reduced.matches && count < 8) {
      card
        .getAnimations()
        .filter((a) => a.id === 'koleksi')
        .forEach((a) => a.cancel());
      card.animate(
        [
          { opacity: 0, translate: '0 12px' },
          { opacity: 1, translate: '0 0' },
        ],
        {
          duration: 340,
          delay: (count % 4) * 41,
          easing: 'ease-out',
          fill: 'backwards',
          id: 'koleksi',
        },
      );
    }
    count++;
  }
  grid.classList.toggle('single', count === 1);
  result.textContent = query
    ? count
      ? count + ' hasil dalam seluruh koleksi'
      : 'Tidak ada hasil. Coba nama lain atau penerbitnya.'
    : '';
}
for (const chip of chips) {
  chip.onclick = () => {
    inbox.value = '';
    filter(chip.dataset.filter!);
    // Pertahankan kedua baris filter di layar ponsel setelah membuka pratinjau.
    if (collection.getBoundingClientRect().top < 70) collection.scrollIntoView({ block: 'start' });
    // Simpan pilihan tanpa menambah riwayat setiap kali filter berubah.
    history.replaceState(history.state, '', '#' + chip.id);
  };
}
inbox.addEventListener('input', () => filter(chosen, false));
filters.hidden = false;
inbox.parentElement!.hidden = false;
function readHash() {
  const id = location.hash.slice(1);
  const target = document.getElementById(id);
  const key =
    id === 'mtcna'
      ? 'sertifikasi'
      : id === 'kursus-pelatihan' || target?.classList.contains('entry')
        ? 'sorotan'
        : chips.find((chip) => chip.id === id)?.id;
  if (key) {
    inbox.value = '';
    filter(key);
    if (id === 'kursus-pelatihan' && ribbonButton.getAttribute('aria-expanded') === 'false')
      ribbonButton.click();
    if (id === 'mtcna' || id === 'kursus-pelatihan' || chips.some((c) => c.id === id)) {
      requestAnimationFrame(() =>
        (id === 'kursus-pelatihan' ? courses : collection).scrollIntoView({ block: 'start' }),
      );
    }
  }
}
filter(chosen, false);
readHash();
window.addEventListener('hashchange', readHash);
document.querySelectorAll<HTMLAnchorElement>('.footMenu a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    if (!e.ctrlKey && !e.metaKey && a.hash === location.hash) readHash();
  });
});
new MutationObserver(() => {
  // Dalam mode kursus, kisi dan galeri geser menjadi dua cara melihat data yang sama.
  collection.classList.toggle('inRibbon', ribbonButton.getAttribute('aria-expanded') === 'true');
}).observe(ribbonButton, { attributes: true, attributeFilter: ['aria-expanded'] });
collection.classList.toggle('inRibbon', ribbonButton.getAttribute('aria-expanded') === 'true');

// Bidang foto bereaksi pada penunjuk dan bergeser antarlapis sesuai posisi gulir.
let frame = 0,
  near = false;
function update() {
  frame = 0;
  const box = entry.getBoundingClientRect();
  if (near && !reduced.matches) {
    const progress = Math.min(1, Math.max(0, (innerHeight - box.top) / (innerHeight + box.height)));
    rows.forEach((row, i) =>
      row.style.setProperty('--travel', (progress - 0.5) * (i === 1 ? 23 : -18) + '%'),
    );
    entry.style.setProperty('--angle', progress * 8 - 16 + 'deg');
  }
}
function queue() {
  if (!frame && near) frame = requestAnimationFrame(update);
}
new IntersectionObserver(
  ([e]) => {
    near = e.isIntersecting;
    entry.classList.toggle('inView', near);
    queue();
  },
  { rootMargin: '100px' },
).observe(entry);
window.addEventListener('scroll', queue, { passive: true });
window.addEventListener('resize', queue);
entry.addEventListener('pointermove', (e) => {
  if (reduced.matches) return;
  const box = entry.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width - 0.5,
    y = (e.clientY - box.top) / box.height - 0.5;
  entry.style.setProperty('--ry', x * 14 + 'deg');
  entry.style.setProperty('--rx', -y * 15 + 'deg');
  entry.style.setProperty('--shift', x * 60 + 'px');
  entry.style.setProperty('--aura-x', (x + 0.5) * 100 + '%');
  entry.style.setProperty('--aura-y', (y + 0.5) * 100 + '%');
});
function reset() {
  for (const prop of ['--rx', '--ry', '--shift', '--aura-x', '--aura-y'])
    entry.style.removeProperty(prop);
}
entry.addEventListener('pointerleave', reset);
entry.addEventListener('pointercancel', reset);
reduced.addEventListener('change', () => {
  reset();
  queue();
});

// Dua pintu, satu koleksi. Scroll biasa tidak mengganti dokumen atau memaksa posisi.
const title = document.title;
const path = location.pathname + location.search;
let inHall = direct;
function route(active: boolean) {
  if (direct || inHall === active) return;
  inHall = active;
  const hash = location.hash;
  const dest = document.getElementById(hash.slice(1));
  const belongs = dest && (hall.contains(dest) || dest.id === 'kontak');
  const suffix = active === !!belongs ? hash : '';
  history.replaceState(history.state, '', (active ? '/awards/' + location.search : path) + suffix);
  document.title = active ? 'Awards · Rizky Bintang Fadillah' : title;
}
if (!direct) {
  // Ambang di dalam adegan menjaga URL tetap stabil di tepi bagian.
  const checkRoute = () =>
    route(entry.getBoundingClientRect().top <= Math.min(240, innerHeight * 0.33));
  window.addEventListener('scroll', checkRoute, { passive: true });
  window.addEventListener('resize', checkRoute);
  window.addEventListener('pageshow', checkRoute);
  window.addEventListener('popstate', () => {
    inHall = location.pathname === '/awards/';
    document.title = inHall ? 'Awards · Rizky Bintang Fadillah' : title;
  });
}
document.querySelectorAll<HTMLAnchorElement>('a[href="/awards/"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!direct && !inHall) history.pushState({ awards: true }, '', location.href);
    if (inHall && location.hash)
      history.replaceState(history.state, '', location.pathname + location.search);
    hall.scrollIntoView({ block: 'start' });
    hall.tabIndex = -1;
    hall.focus({ preventScroll: true });
  });
});
export {};
