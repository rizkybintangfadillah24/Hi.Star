// Tepi halaman hanya merespons gestur baru. Sisa momentum trackpad,
// pemulihan scroll browser dan scrollIntoView tidak memicu navigasi.
export function onContinue(
  atEdge: () => boolean,
  run: () => void,
  approach?: (distance: number) => boolean,
) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const available = () =>
    !motion.matches && !document.querySelector("dialog[open],.nav-more[open]");
  let previous = -Infinity;
  let finger: number | undefined;
  window.addEventListener(
    "wheel",
    (e) => {
      if (!e.deltaY || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      const now = performance.now();
      const fresh = now - previous > 205;
      previous = now;
      if (e.deltaY <= 0 || Math.abs(e.deltaX) > e.deltaY || !available())
        return;
      if (!atEdge()) {
        const pixels =
          e.deltaY *
          (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
        if (e.cancelable && approach?.(pixels)) e.preventDefault();
        return;
      }
      if (e.cancelable) e.preventDefault();
      if (fresh && (e.deltaMode || e.deltaY >= 1)) run();
    },
    { passive: false },
  );
  window.addEventListener(
    "touchstart",
    (e) => {
      finger =
        e.touches.length === 1 && available() && atEdge()
          ? e.touches[0].clientY
          : undefined;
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
      !available()
    )
      return;
    if (!atEdge()) {
      if (approach?.(e.key === "ArrowDown" ? 40 : innerHeight * 0.9))
        e.preventDefault();
      return;
    }
    e.preventDefault();
    run();
  });
}
