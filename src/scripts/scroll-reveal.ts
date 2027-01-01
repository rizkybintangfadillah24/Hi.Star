const items = [...document.querySelectorAll<HTMLElement>('[data-scroll-reveal]')];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (items.length && 'IntersectionObserver' in window && typeof Element.prototype.animate === 'function' && !reduceMotion.matches) {
  const order = new Map(items.map((item, index) => [item, index]));
  const pending = new Set(items);
  const running = new Map<HTMLElement, Set<Animation>>();
  const headingTime = new WeakMap<Element, number>();
  let lastY = window.scrollY;
  let lastTime = performance.now();
  let quickUntil = 0;
  window.addEventListener('scroll', () => {
    const now = performance.now();
    const distance = Math.abs(window.scrollY - lastY);
    if (distance > 0.35 * innerHeight || distance / Math.max(8, now - lastTime) > 1.6) {
      quickUntil = now + 150;
      for (const set of running.values()) {
        for (const animation of set) {
          if (animation.playbackRate === 1) animation.updatePlaybackRate(2.5);
        }
      }
    }
    lastTime = now;
    lastY = window.scrollY;
  }, { passive: true });
  const easing = 'cubic-bezier(.21, .74, .24, 1)';

  function animate(item: HTMLElement, part: HTMLElement, frames: Keyframe[], duration: number, delay = 0) {
    const animation = part.animate(frames, { duration, delay, easing, fill: 'backwards' });
    const animations = running.get(item) ?? new Set<Animation>();
    animations.add(animation);
    running.set(item, animations);
    const cleanup = () => {
      animations.delete(animation);
      if (!animations.size && running.get(item) === animations) running.delete(item);
    };
    animation.finished.then(cleanup, cleanup);
  }

  function showImmediately(item: HTMLElement) {
    pending.delete(item);
    observer.unobserve(item);
    for (const animation of running.get(item) ?? []) animation.cancel();
    running.delete(item);
  }

  const observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry): entry is IntersectionObserverEntry & { target: HTMLElement } =>
        entry.isIntersecting && entry.intersectionRatio > 0 && pending.has(entry.target as HTMLElement))
      .sort((a, b) => (order.get(a.target) ?? 0) - (order.get(b.target) ?? 0));

    const now = performance.now();
    // Saat menggulir cepat, hilangkan antrean agar konten segera terbaca.
    const quick = now < quickUntil;
    const groupPositions = new Map<Element, number>();
    for (const { target } of visible) {
      pending.delete(target);
      observer.unobserve(target);
      const group = target.closest('[data-reveal-group]') ?? target.parentElement ?? target;

      if (target.dataset.scrollReveal === 'heading') {
        const title = target.querySelector<HTMLElement>('h2');
        const line = target.querySelector<HTMLElement>('[data-reveal-rule]');
        if (title) animate(target, title, [
          { opacity: 0.25, translate: "0 13px" },
          { opacity: 1, translate: '0 0' },
        ], quick ? 300 : 850);
        if (line) animate(target, line, [{ scale: '0.08 1' }, { scale: '1 1' }], quick ? 390 : 1100, quick ? 0 : 90);
        headingTime.set(group, now);
        continue;
      }

      const position = groupPositions.get(group) ?? 0;
      groupPositions.set(group, position + 1);
      const headingGap = Math.max(0, 160 - (now - (headingTime.get(group) ?? -Infinity)));
      const project = target.matches('.project');
      const duration = project ? 900 : target.matches('.feature, .icCard') ? 850
        : target.matches('.event') ? 750 : 800;
      const delay = headingGap + Math.min(position, 2) * (project ? 150 : 95);
      animate(target, target, [
        { opacity: 0.42, translate: '0 14px' },
        { opacity: 1, translate: '0 0' },
      ], quick ? 320 : duration, quick ? 0 : delay);
    }
  }, { rootMargin: '0px 0px 36px 0px' });

  function exposeHash(hash: string) {
    if (!hash || hash === '#') return;
    let id: string;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }
    const destination = document.getElementById(id);
    if (!destination) return;

    // Reveal the destination group before the browser jumps or restores its position.
    const group = destination.closest('[data-reveal-group]') ?? destination;
    for (const item of items) {
      if (group.contains(item) || item.contains(destination)) showImmediately(item);
    }
  }

  exposeHash(window.location.hash);
  function observeItems() {
    for (const entry of pending) observer.observe(entry);
  }
  // Jangan mulai animasi proyek ketika intro masih menutupi halaman.
  if (document.documentElement.classList.contains('incursion')) {
    const intro = new MutationObserver(() => {
      if (document.documentElement.classList.contains('incursion')) return;
      intro.disconnect();
      observeItems();
    });
    intro.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  } else observeItems();

  window.addEventListener('hashchange', () => exposeHash(window.location.hash));
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
    if (link && (!link.target || link.target === '_self')) exposeHash(link.hash);
  });
  document.addEventListener('focusin', (event) => {
    const item = event.target instanceof Element
      ? event.target.closest<HTMLElement>('[data-scroll-reveal]')
      : null;
    if (item) showImmediately(item);
  });
  reduceMotion.addEventListener('change', ({ matches }) => {
    if (!matches) return;
    observer.disconnect();
    for (const item of items) showImmediately(item);
  });
}
