export {};

const timeline = document.querySelector<HTMLElement>('[data-timeline]');
const image = timeline?.querySelector<HTMLImageElement>('[data-story-image]');
const caption = timeline?.querySelector<HTMLElement>('[data-story-label]');
const counter = timeline?.querySelector<HTMLElement>('[data-story-number]');
const placeholder = timeline?.querySelector<HTMLElement>('[data-story-text]');

if (timeline && image && caption && counter && placeholder) {
  const entries = [...timeline.querySelectorAll<HTMLElement>('[data-entry]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 54rem)');
  let current: HTMLElement | null = null;
  let pending = false;
  let animation: Animation | undefined;

  const select = (next: HTMLElement) => {
    if (next === current) return;
    current?.removeAttribute('data-active');
    current = next;
    next.setAttribute('data-active', '');
    const { title = '', image: url, order = '' } = next.dataset;
    caption.textContent = title;
    counter.textContent = `${order.padStart(2, '0')} / ${String(entries.length).padStart(2, '0')}`;
    image.hidden = !url;
    placeholder.hidden = !!url;
    if (url) image.src = url;
    else placeholder.textContent = title;
    animation?.cancel();
    if (desktop.matches && !reduced.matches && typeof image.animate === 'function') {
      animation = (url ? image : placeholder).animate([{ opacity: 0.32 }, { opacity: 1 }], {
        duration: 260, easing: 'ease-out',
      });
    }
  };

  const update = () => {
    pending = false;
    const readingLine = innerHeight * 0.45;
    let active = entries[0];
    for (const entry of entries) {
      if (entry.getBoundingClientRect().top > readingLine) break;
      active = entry;
    }
    if (active) select(active);
  };

  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(update);
  };

  timeline.setAttribute('data-timeline-ready', '');
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  timeline.addEventListener('focusin', (event) => {
    const entry = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-entry]') : null;
    if (entry) select(entry);
  });
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(timeline);
  schedule();
}
