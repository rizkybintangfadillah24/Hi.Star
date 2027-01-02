const dialog = document.querySelector<HTMLDialogElement>('[data-document-viewer]')!;
const get = <T extends HTMLElement = HTMLElement>(s: string) => dialog.querySelector<T>(s)!;
const lift = get('.lift'),
  face = get('.face'),
  pic = get<HTMLImageElement>('.face img');
const close = get<HTMLButtonElement>('.close'),
  zoom = get<HTMLButtonElement>('[data-zoom]'),
  label = get('.docLabel');
const prior = get('.priorDoc'),
  after = get('.afterDoc'),
  err = get('.error'),
  verification = get<HTMLAnchorElement>('.verification'),
  collectionLink = get<HTMLAnchorElement>('.collectionLink'),
  caption = get('.description');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let source: HTMLAnchorElement,
  focus: HTMLElement,
  origin: HTMLElement,
  scrollY = 0;
let closing = false,
  items: { url: string; title: string; award?: string }[] = [],
  current = 0,
  revision = 0;
let anim: Animation | undefined;
function flat() {
  face.style.transform = '';
  face.style.setProperty('--glint', '0');
}
function setZoom(on: boolean) {
  flat();
  dialog.classList.toggle('zoomed', on);
  zoom.setAttribute('aria-pressed', String(on));
  zoom.setAttribute('aria-label', on ? 'Kecilkan dokumen' : 'Perbesar dokumen');
  get('.sheet-window').scrollTo(0, 0);
}
function resize() {
  const ratio = pic.naturalWidth / Math.max(1, pic.naturalHeight) || 1.414;
  const landscapeLimit = source.matches('[data-category=kursus]') ? 680 : 850;
  const w = Math.min(
    innerWidth * 0.91,
    ratio < 1 ? 510 : landscapeLimit,
    Math.max(105, innerHeight - (caption.hidden ? 175 : 246) - (verification.hidden && collectionLink.hidden ? 0 : 44)) * ratio,
  );
  lift.style.width = w + 'px';
  face.style.aspectRatio = String(ratio);
}
function fromSource() {
  const a = origin.getBoundingClientRect(),
    b = face.getBoundingClientRect();
  const dx = a.left + a.width / 2 - b.left - b.width / 2,
    dy = a.top + a.height / 2 - b.top - b.height / 2;
  return `translate3d(${dx}px,${dy}px,0) scale(${Math.max(0.08, Math.min(0.97, a.width / b.width, a.height / b.height))})`;
}
async function show(i: number, first = false) {
  const token = ++revision;
  current = (i + items.length) % items.length;
  setZoom(false);
  err.hidden = true;
  const item = items[current];
  label.textContent = item.title;
  collectionLink.hidden = !item.award;
  if (item.award) collectionLink.href = '/awards/#' + item.award;
  prior.hidden = after.hidden = items.length === 1;
  caption.textContent = source.dataset.description ?? '';
  caption.hidden = !caption.textContent;
  const url = source.dataset.verification;
  verification.hidden = !url;
  if (url) verification.href = url;
  else verification.removeAttribute('href');
  get<HTMLAnchorElement>('.error a').href = item.url;
  if (first) {
    dialog.classList.add('loading');
    dialog.showModal();
    close.focus({ preventScroll: true });
  }
  const full = new Image();
  full.src = item.url;
  try {
    await full.decode();
  } catch {
    if (token !== revision) return;
    err.hidden = false;
    pic.removeAttribute('src');
    dialog.classList.remove('loading');
    return;
  }
  if (token !== revision || !dialog.open) return;
  pic.src = full.src;
  pic.alt = item.title;
  await pic.decode().catch(() => {});
  if (token !== revision) return;
  resize();
  dialog.classList.remove('loading');
  if (reduced.matches) return;
  if (first) {
    anim = lift.animate(
      [
        { transform: fromSource(), opacity: 0.34 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 455, easing: 'cubic-bezier(.2,.75,.21,1)' },
    );
  } else
    face.animate(
      [
        { opacity: 0.36, translate: '0 7px' },
        { opacity: 1, translate: '0 0' },
      ],
      240,
    );
}
function open(e: MouseEvent) {
  if (
    e.defaultPrevented ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey ||
    e.button !== 0 ||
    dialog.open ||
    !dialog.showModal
  )
    return;
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-open-document]');
  if (!a) return;
  e.preventDefault();
  source = a;
  origin = a.querySelector('img') || a;
  focus = a;
  scrollY = window.scrollY;
  const group = a.dataset.group;
  const links = group
    ? Array.from(document.querySelectorAll<HTMLAnchorElement>(`a[data-group="${CSS.escape(group)}"]`))
    : [a];
  items = links.map((link) => ({ url: link.href, title: link.dataset.proofTitle!, award: link.dataset.award }));
  if (a.dataset.secondary)
    items.push({ url: a.dataset.secondary, title: 'Sertifikat · ' + a.dataset.proofTitle });
  void show(links.indexOf(a), true);
}
async function dismiss() {
  if (closing || !dialog.open) return;
  closing = true;
  revision++;
  anim?.cancel();
  setZoom(false);
  dialog.classList.add('closing-doc');
  if (!reduced.matches && !dialog.classList.contains('loading')) {
    anim = lift.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: fromSource(), opacity: 0.08 },
      ],
      { duration: 320, easing: 'cubic-bezier(.52,.09,.64,1)' },
    );
    await anim.finished.catch(() => {});
  }
  dialog.close();
  dialog.classList.remove('closing-doc', 'loading');
  pic.removeAttribute('src');
  closing = false;
  focus.focus({ preventScroll: true });
  window.scrollTo({ top: scrollY, behavior: 'instant' });
}
document.addEventListener('click', open);
close.onclick = () => void dismiss();
dialog.oncancel = (e) => {
  e.preventDefault();
  void dismiss();
};
// Jika penekanan dimulai di gambar dan dilepas di luar, browser juga bisa
// mengirim click ke dialog. Hanya ketukan singkat di latar yang menutupnya.
let backgroundTap: { x: number; y: number } | null = null;
dialog.onpointerdown = (e) => {
  backgroundTap = e.target === dialog && e.button === 0 && e.isPrimary
    ? { x: e.clientX, y: e.clientY }
    : null;
};
dialog.onpointercancel = () => { backgroundTap = null; };
dialog.onclick = (e) => {
  const start = backgroundTap;
  backgroundTap = null;
  if (start && e.target === dialog && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8)
    void dismiss();
};
zoom.onclick = () => setZoom(!dialog.classList.contains('zoomed'));
const change = (step: number) => {
  if (!closing && items.length > 1) void show(current + step);
};
prior.onclick = () => change(-1);
after.onclick = () => change(1);
dialog.onkeydown = (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    change(e.key === 'ArrowRight' ? 1 : -1);
  }
  if (e.key === 'Tab') {
    const sequence = Array.from(
      dialog.querySelectorAll<HTMLElement>('button:not([hidden]),a[href]'),
    ).filter((el) => el.getClientRects().length);
    const first = sequence[0],
      last = sequence.at(-1)!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
};
window.addEventListener('resize', () => {
  if (dialog.open) resize();
});
function point(x: number, y: number) {
  if (closing || reduced.matches || dialog.classList.contains('zoomed')) return;
  const b = get('.sheet-window').getBoundingClientRect();
  const u = Math.min(1, Math.max(0, (x - b.left) / b.width)),
    v = Math.min(1, Math.max(0, (y - b.top) / b.height));
  face.style.setProperty('--lx', u * 100 + '%');
  face.style.setProperty('--ly', v * 100 + '%');
  face.style.setProperty('--glint', '.51');
  face.style.transform = `perspective(1150px) rotateX(${(0.5 - v) * 11}deg) rotateY(${(u - 0.5) * 13}deg)`;
}
const surface = get('.sheet-window');
let touch: number | undefined;
surface.onpointermove = (e) => point(e.clientX, e.clientY);
surface.onpointerdown = (e) => {
  touch = e.clientX;
  point(e.clientX, e.clientY);
};
surface.onpointerup = (e) => {
  if (
    e.pointerType === 'touch' &&
    touch !== undefined &&
    Math.abs(touch - e.clientX) > 72 &&
    !dialog.classList.contains('zoomed')
  )
    change(e.clientX < touch ? 1 : -1);
  touch = undefined;
  if (e.pointerType !== 'mouse') flat();
};
surface.onpointercancel = surface.onpointerleave = flat;
export {};
