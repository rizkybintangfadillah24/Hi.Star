export {};

const gallery = document.querySelector<HTMLElement>('[data-course-gallery]');
const track = gallery?.querySelector<HTMLElement>('[data-gallery-track]');
const buttons = [...(gallery?.querySelectorAll<HTMLButtonElement>('[data-gallery-step]') ?? [])];
const controls = gallery?.querySelector<HTMLElement>('[data-gallery-controls]');
const counter = gallery?.querySelector<HTMLElement>('[data-gallery-index]');

if (track && controls && counter) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 36rem)');
  const cards = [...track.querySelectorAll<HTMLAnchorElement>('[data-gallery-card]')];
  let active = 0;
  let lastScroll = track.scrollLeft;
  let speed = 0;
  let raf = 0;
  let targetIndex: number | null = null;
  let dragged = false;
  let gesture: { id: number; startX: number; startScroll: number; moving: boolean } | null = null;

  const snapPosition = (card: HTMLElement) => {
    const anchor = compact.matches
      ? parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0
      : (track.clientWidth - card.offsetWidth) / 2;
    return Math.max(0, Math.min(track.scrollWidth - track.clientWidth, card.offsetLeft - anchor));
  };
  const select = (index: number) => {
    cards[active]?.removeAttribute('data-current');
    active = index;
    cards[index]?.setAttribute('data-current', '');
    counter.textContent = `${index + 1} / ${cards.length}`;
    buttons[0].disabled = index === 0;
    buttons[1].disabled = index === cards.length - 1;
  };
  const nearest = (point: number) => cards.reduce((best, card, index) =>
    Math.abs(snapPosition(card) - point) < Math.abs(snapPosition(cards[best]) - point) ? index : best, 0);
  const spring = () => {
    raf = 0;
    const position = track.scrollLeft;
    const delta = position - lastScroll;
    lastScroll = position;
    speed += (Math.max(-1, Math.min(1, delta / 24)) - speed) * 0.23;
    const index = nearest(position);
    if (index !== active) select(index);
    if (targetIndex !== null && Math.abs(snapPosition(cards[targetIndex]) - position) < 1) targetIndex = null;
    const movement = motion.matches ? 0 : speed;
    for (const card of cards) {
      const distance = Math.max(-1, Math.min(1, (snapPosition(card) - position) / track.clientWidth));
      card.style.setProperty('--bend', `${distance * -10 - movement * 8}deg`);
      card.style.setProperty('--lift', `${Math.abs(distance) * 4}px`);
    }
    if (Math.abs(speed) > 0.008) raf = requestAnimationFrame(spring);
  };
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(spring);
  };
  const go = (index: number) => {
    targetIndex = Math.max(0, Math.min(cards.length - 1, index));
    track.scrollTo({ left: snapPosition(cards[targetIndex]), behavior: motion.matches ? 'instant' : 'smooth' });
    schedule();
  };

  controls.hidden = false;
  select(0);
  schedule();
  track.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => go(active));
  for (const button of buttons) {
    button.addEventListener('click', () => go((targetIndex ?? active) + Number(button.dataset.galleryStep)));
  }
  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go((targetIndex ?? active) + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  track.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    targetIndex = null;
    if (event.pointerType !== 'mouse') return;
    gesture = { id: event.pointerId, startX: event.clientX, startScroll: track.scrollLeft, moving: false };
  });
  track.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    if (gesture?.id === event.pointerId) {
      const distance = event.clientX - gesture.startX;
      if (gesture.moving || Math.abs(distance) > 6) {
        if (!gesture.moving) track.setPointerCapture(event.pointerId);
        gesture.moving = true;
        dragged = true;
        track.setAttribute('data-dragging', '');
        track.scrollLeft = gesture.startScroll - distance;
        schedule();
      }
    }
    if (motion.matches || event.buttons !== 0) return;
    const card = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-gallery-card]') : null;
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--glint-x', `${(event.clientX - box.left) / box.width * 100}%`);
    card.style.setProperty('--glint-y', `${(event.clientY - box.top) / box.height * 100}%`);
  });
  const release = (event: PointerEvent) => {
    if (gesture?.id !== event.pointerId) return;
    if (gesture.moving) {
      const next = nearest(track.scrollLeft + (motion.matches ? 0 : speed * 62));
      track.removeAttribute('data-dragging');
      go(next);
    }
    gesture = null;
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener('lostpointercapture', release);
  track.addEventListener('pointerleave', (event) => {
    if (!gesture?.moving) release(event);
  });
  track.addEventListener('click', (event) => {
    if (!dragged || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
    dragged = false;
  }, true);
}
