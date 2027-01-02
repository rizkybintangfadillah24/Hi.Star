const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const flow = document.querySelector<HTMLElement>('.flow')!;
const ambient = flow.querySelector<HTMLElement>('.ambient')!;
const depth = flow.querySelector<HTMLElement>('.depth')!;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
let seed = 158;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
for (let i = 0; i < 79; i++) {
  const star = document.createElement('i');
  if (i % 14 === 0) star.textContent = '✦';
  star.style.left = (i % 2 ? random() * 11.5 : 58 + random() * 42) + '%';
  star.style.top = random() * 94 + '%';
  star.style.opacity = String(0.24 + 0.4 * random());
  depth.append(star);
}
const footer=flow.querySelector('.footProfile');
if(footer && "IntersectionObserver" in window){
  const footerObserver=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return;
    footer.classList.add('lit');
    footerObserver.disconnect();
  },{threshold:.25});
  footerObserver.observe(footer);
}
let pending = 0;
flow.onpointermove = (e) => {
  if (reduce.matches || e.pointerType === 'touch' || pending) return;
  pending = requestAnimationFrame(() => {
    pending = 0;
    const warm=(e.target as Element).closest('.hall, .hallReturn, .gate, .researchSpot');
    ambient.style.setProperty('--ambience',warm?'230 170 94':'117 183 255');
    const b = flow.getBoundingClientRect();
    const radius = ambient.offsetWidth / 2;
    ambient.style.opacity = String(clamp((e.clientY - b.top) / (radius * 0.89)));
    ambient.style.transform = `translate3d(${e.clientX - b.left - radius}px,${e.clientY - b.top - radius}px,0)`;
  });
};
flow.onpointerleave = () => {
  cancelAnimationFrame(pending);
  pending = 0;
  ambient.style.opacity = '0';
};
for (const card of flow.querySelectorAll<HTMLElement>('.feature,.reflect,.glass')) {
  const sheet = card.querySelector<HTMLElement>('.sheet img');
  function shine() {
    if (reduce.matches || !card.matches('.glass,.feature')) return;
    card.animate(
      [
        { transform: 'translateX(-115%)', opacity: 0 },
        { opacity: 0.82, offset: 0.49 },
        { transform: 'translateX(115%)', opacity: 0 },
      ],
      {
        duration: 870,
        easing: 'ease-out',
        pseudoElement: card.classList.contains('feature') ? '::after' : '::before',
      },
    );
  }
  card.onpointerenter = shine;
  card.onfocus = shine;
  function reflect(e: PointerEvent) {
    if (reduce.matches) return;
    const b = card.getBoundingClientRect(),
      u = clamp((e.clientX - b.left) / b.width),
      v = clamp((e.clientY - b.top) / b.height);
    card.style.setProperty('--lx', 100 * u + '%');
    card.style.setProperty('--ly', 100 * v + '%');
    card.style.setProperty('--gloss', 100 * u + '%');
    if (sheet) {
      sheet.style.setProperty('--tx', (v - 0.5) * -13 + 'deg');
      sheet.style.setProperty('--ty', (u - 0.66) * 21 + 'deg');
      sheet.style.setProperty('--tz', 1 + (u - 0.5) * 4 + 'deg');
    } else if (card.matches('.icCard,.awardCard')) {
      card.style.setProperty('--turnX', (0.5 - v) * 9 + 'deg');
      card.style.setProperty('--turnY', (u - 0.5) * 9 + 'deg');
    }
  }
  card.onpointermove = reflect;
  if (card.matches('.project,.awardCard')) {
    // Biarkan tautan menerima ketukan dan browser menangani gulir sentuh.
    let release: number | undefined;
    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || !e.isPrimary) return;
      clearTimeout(release);
      reflect(e);
      card.setAttribute('data-pressed', '');
    });
    card.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch' && e.isPrimary)
        release = window.setTimeout(() => card.removeAttribute('data-pressed'), 110);
    });
    card.addEventListener('pointercancel', () => card.removeAttribute('data-pressed'));
  }
  card.onpointerleave = () => {
    for (const prop of ['--turnX', '--turnY', '--lx', '--ly', '--gloss'])
      card.style.removeProperty(prop);
    for (const prop of ['--tx', '--ty', '--tz']) sheet?.style.removeProperty(prop);
  };
}
const book = document.querySelector<HTMLDetailsElement>('.chapterBook');
if (book) {
  const summary = book.querySelector('summary')!;
  const body = book.querySelector<HTMLElement>('.bookBody')!;
  let fold: Animation | undefined;
  let fade: Animation | undefined;

  // Pertahankan perilaku asli <details> untuk keyboard, tanpa JS, dan gerak terbatas.
  summary.addEventListener('click', (event) => {
    if (reduce.matches || !book.animate || event.defaultPrevented) return;
    event.preventDefault();
    const opening = !book.open || book.classList.contains('collapsing');
    // Ambil tinggi yang terlihat sebelum membalik animasi saat diklik berulang.
    const start = book.getBoundingClientRect().height;
    const opacity = book.open ? getComputedStyle(body).opacity : '0';
    fold?.cancel();
    fade?.cancel();
    book.setAttribute('data-resizing', '');
    book.open = true;
    book.classList.toggle('collapsing', !opening);
    const full = book.getBoundingClientRect().height;
    const end = opening ? full : full - body.getBoundingClientRect().height;
    const options: KeyframeAnimationOptions = {
      fill: 'both',
      duration: opening ? 320 : 250,
      easing: 'cubic-bezier(.26,.71,.32,1)',
    };
    fold = book.animate([{ height: start + 'px' }, { height: end + 'px' }], options);
    fade = body.animate([{ opacity }, { opacity: opening ? 1 : 0 }], options);
    fold.onfinish = (event) => {
      if (event.target !== fold) return;
      book.open = opening;
      book.classList.remove('collapsing');
      // Biarkan tata letak akhir tercetak dulu sebelum peramban memilih jangkar gulir.
      requestAnimationFrame(() => {
        if (!fold) book.removeAttribute('data-resizing');
      });
      fold?.cancel();
      fade?.cancel();
      fold = fade = undefined;
    };
  });
  reduce.addEventListener('change', () => {
    if (reduce.matches) {
      fold?.finish();
      fade?.finish();
    }
  });
}
export {};
