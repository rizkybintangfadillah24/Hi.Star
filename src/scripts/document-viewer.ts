const motion = matchMedia('(prefers-reduced-motion: reduce)');
const easing = 'cubic-bezier(.22, .61, .36, 1)';

function sourceFrame(source: DOMRect, target: DOMRect): Keyframe {
  return {
    transform: `translate(${source.left - target.left}px, ${source.top - target.top}px) scale(${source.width / target.width}, ${source.height / target.height})`,
    opacity: 0.52,
  };
}

for (const dialog of document.querySelectorAll<HTMLDialogElement>('[data-document-viewer]')) {
  const panel = dialog.querySelector<HTMLElement>('.document__panel');
  const title = dialog.querySelector<HTMLElement>('[data-document-title]');
  const body = dialog.querySelector<HTMLElement>('[data-document-body]');
  const error = dialog.querySelector<HTMLElement>('[data-document-error]');
  const fallback = dialog.querySelector<HTMLAnchorElement>('[data-document-link]');
  if (!panel || !title || !body || !error || !fallback || typeof dialog.showModal !== 'function') continue;

  let trigger: HTMLAnchorElement | null = null;
  let preview: HTMLImageElement | HTMLIFrameElement | null = null;
  let closing = false;
  let flight: Animation | null = null;
  let position: { x: number; y: number; track: HTMLElement | null; left: number } | null = null;
  const source = () => trigger?.querySelector<HTMLElement>('[data-proof-poster]')
    ?? trigger?.closest('article')?.querySelector<HTMLElement>('[data-proof-poster]')
    ?? trigger;

  const close = () => {
    if (closing || !dialog.open) return;
    const from = source()?.getBoundingClientRect();
    closing = true;
    flight?.cancel();
    if (!preview || !from?.width || !preview.getBoundingClientRect().width || motion.matches || typeof preview.animate !== 'function') {
      dialog.close();
      return;
    }
    const target = preview.getBoundingClientRect();
    const duration = 215;
    panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing, fill: 'forwards' });
    flight = preview.animate([{ transform: 'none', opacity: 1 }, sourceFrame(from, target)], { duration, easing });
    flight.finished.then(() => dialog.close(), () => dialog.close());
  };

  const open = (link: HTMLAnchorElement) => {
    trigger = link;
    const track = link.closest<HTMLElement>('[data-gallery-track]');
    position = { x: scrollX, y: scrollY, track, left: track?.scrollLeft ?? 0 };
    const name = link.dataset.proofTitle ?? 'Dokumen';
    title.textContent = name;
    error.hidden = true;
    fallback.href = link.href;
    const origin = source()?.getBoundingClientRect();
    const pdf = new URL(link.href).pathname.toLowerCase().endsWith('.pdf');
    const element = pdf
      ? Object.assign(document.createElement('iframe'), { title: name })
      : Object.assign(document.createElement('img'), { alt: name });
    preview = element;
    if (element instanceof HTMLImageElement) {
      element.addEventListener('error', () => {
        if (element === preview) error.hidden = false;
      });
      element.addEventListener('load', () => {
        if (!dialog.open || element !== preview || closing || motion.matches || !origin?.width ||
            typeof element.animate !== 'function') return;
        const target = element.getBoundingClientRect();
        if (target.width) flight = element.animate([sourceFrame(origin, target), { transform: 'none', opacity: 1 }], {
          duration: 325, easing,
        });
      });
    }
    dialog.showModal();
    body.replaceChildren(element);
    element.src = link.href;
  };

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-open-document]') : null;
    if (!link || link.dataset.openDocument !== dialog.id || dialog.open) return;
    event.preventDefault();
    open(link);
  });
  dialog.addEventListener('submit', (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  dialog.addEventListener('close', () => {
    flight?.cancel();
    panel.getAnimations().forEach((animation) => animation.cancel());
    body.replaceChildren();
    preview = null;
    closing = false;
    trigger?.focus({ preventScroll: true });
    if (position) {
      if (position.track && position.track.scrollLeft !== position.left) {
        position.track.scrollTo({ left: position.left, behavior: 'instant' });
      }
      if (scrollX !== position.x || scrollY !== position.y) {
        window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' });
      }
    }
    position = null;
    trigger = null;
  });
}
