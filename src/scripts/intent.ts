// Tepi halaman hanya merespons gestur baru. Sisa momentum trackpad,
// pemulihan scroll browser dan scrollIntoView tidak memicu navigasi.
export function onContinue(atEdge: () => boolean, run: () => void) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const allowed = () =>
    !motion.matches &&
    !document.querySelector("dialog[open],.nav-more[open]") &&
    atEdge();
  let previous = -Infinity;
  let finger: number | undefined;
  window.addEventListener(
    "wheel",
    (e) => {
      if (!e.deltaY || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      const now = performance.now();
      const fresh = now - previous > 205;
      previous = now;
      if (e.deltaY <= 0 || Math.abs(e.deltaX) > e.deltaY || !allowed()) return;
      if (e.cancelable) e.preventDefault();
      if (fresh && (e.deltaMode || e.deltaY >= 1)) run();
    },
    { passive: false },
  );
  window.addEventListener(
    "touchstart",
    (e) => {
      finger =
        e.touches.length === 1 && allowed() ? e.touches[0].clientY : undefined;
    },
    { passive: true },
  );
  window.addEventListener(
    "touchend",
    (e) => {
      if (
        finger !== undefined &&
        e.changedTouches.length &&
        finger - e.changedTouches[0].clientY > 48 &&
        !e.touches.length &&
        !document.querySelector("dialog[open]")
      )
        run();
      finger = undefined;
    },
    { passive: true },
  );
  window.addEventListener("touchcancel", () => {
    finger = undefined;
  });
  window.addEventListener("keydown", (e) => {
    if (
      e.defaultPrevented ||
      e.repeat ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      !["PageDown", "ArrowDown", " "].includes(e.key) ||
      (e.target as Element).closest(
        "a,button,summary,input,textarea,select,[contenteditable]",
      ) ||
      !allowed()
    )
      return;
    e.preventDefault();
    run();
  });
}
