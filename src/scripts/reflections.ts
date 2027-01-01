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
let pending = 0;
flow.onpointermove = (e) => {
  if (reduce.matches || e.pointerType === 'touch' || pending) return;
  pending = requestAnimationFrame(() => {
    pending = 0;
    const b = flow.getBoundingClientRect();
    ambient.style.opacity = String(clamp((e.clientY - b.top) / (b.width * 0.24)));
    ambient.style.transform = `translate3d(${e.clientX - b.left - 0.27 * b.width}px,${e.clientY - b.top - 0.27 * b.width}px,0)`;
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
  card.onpointermove = (e) => {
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
    } else if (card.matches('.icCard')) {
      card.style.setProperty('--turnX', (0.5 - v) * 9 + 'deg');
      card.style.setProperty('--turnY', (u - 0.5) * 9 + 'deg');
    }
  };
  card.onpointerleave = () => {
    for (const prop of ['--turnX', '--turnY', '--lx', '--ly', '--gloss'])
      card.style.removeProperty(prop);
    for (const prop of ['--tx', '--ty', '--tz']) sheet?.style.removeProperty(prop);
  };
}
const book = document.querySelector<HTMLDetailsElement>('.chapterBook')!;
book.ontoggle = () => {
  if (book.open && !reduce.matches)
    book.querySelector('.bookBody')!.animate(
      [
        { opacity: 0.25, translate: '0 -7px' },
        { opacity: 1, translate: '0 0' },
      ],
      420,
    );
};
export {};
