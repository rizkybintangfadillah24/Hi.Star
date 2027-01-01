const sky = document.querySelector<HTMLElement>('[data-timeline-sky]');
const planet = sky?.querySelector<HTMLButtonElement>('[data-planet]');

if (sky && planet) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let phase = 0;
  let speed = 0;
  let frame = 0;
  let previousTime = 0;
  let gesture: { id: number; x: number; y: number; lastX: number; time: number; dragging: boolean } | null = null;
  let dragged = false;

  const paint = () => sky.style.setProperty('--planet-phase', `${phase % 260}px`);
  const tick = (time: number) => {
    frame = 0;
    if (!visible || motion.matches || document.hidden) return;
    const elapsed = previousTime ? Math.min(32, time - previousTime) : 0;
    previousTime = time;
    if (!gesture?.dragging) {
      phase += elapsed * (0.011 + speed);
      speed *= Math.pow(0.86, elapsed / 16.7);
      paint();
    }
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    sky.toggleAttribute('data-visible', visible && !document.hidden);
    if (visible && !motion.matches && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
      speed = 0;
    }
  };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(sky);
  }
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);

  const shiftMist = (event: PointerEvent) => {
    if (motion.matches) return;
    const rect = sky.getBoundingClientRect();
    sky.style.setProperty('--mist-x', `${(event.clientX - rect.left - rect.width / 2) * 0.055}px`);
  };
  const resetMist = () => sky.style.removeProperty('--mist-x');
  sky.addEventListener('pointermove', shiftMist);
  sky.addEventListener('pointerdown', shiftMist);
  sky.addEventListener('pointerleave', resetMist);
  sky.addEventListener('pointercancel', resetMist);

  planet.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button > 0) return;
    dragged = false;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, time: event.timeStamp, dragging: false };
  });
  planet.addEventListener('pointermove', (event) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.dragging && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
      gesture = null;
      return;
    }
    if (!gesture.dragging && Math.abs(dx) < 7) return;
    if (!gesture.dragging) planet.setPointerCapture(event.pointerId);
    gesture.dragging = true;
    dragged = true;
    planet.setAttribute('data-dragging', '');
    const step = (event.clientX - gesture.lastX) * 0.85;
    phase += step;
    speed = Math.max(-1.2, Math.min(1.2, step / Math.max(8, event.timeStamp - gesture.time)));
    gesture.lastX = event.clientX;
    gesture.time = event.timeStamp;
    paint();
  });
  const release = (event: PointerEvent) => {
    if (gesture?.id !== event.pointerId) return;
    if (event.timeStamp - gesture.time > 95 || motion.matches) speed = 0;
    gesture = null;
    planet.removeAttribute('data-dragging');
  };
  planet.addEventListener('pointerup', release);
  planet.addEventListener('pointercancel', release);
  planet.addEventListener('lostpointercapture', release);
  planet.addEventListener('pointerleave', (event) => {
    if (!gesture?.dragging) release(event);
  });
  planet.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    phase += event.key === 'ArrowLeft' ? -20 : 20;
    paint();
  });
  planet.addEventListener('click', (event) => {
    if (dragged && event.detail > 0) return;
    phase += 16;
    paint();
  });
}
