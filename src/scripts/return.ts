import { pullCards } from "./infall";
import { plainClick } from "./passage";

export function setupExit(settle: () => void) {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const orb = document.querySelector<HTMLElement>(".exitArt")!;
  const wake = document.querySelector<HTMLElement>(".blueWake")!;
  const overlay = document.createElement("div");
  overlay.className = "returnFlight";
  overlay.setAttribute("aria-hidden", "true");
  const skip = document.createElement("button");
  skip.className = "transitSkip";
  skip.textContent = "Lewati animasi";
  const running: Animation[] = [];
  let source: HTMLAnchorElement | null = null;
  let timer = 0;
  let preloaded = false;
  let release: (() => void) | undefined;

  // Hindari memuat ulang beranda sampai pengunjung mendekati jalur keluar.
  function preload() {
    if (preloaded) return;
    preloaded = true;
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = "/?dari=awards";
    link.as = "document";
    document.head.append(link);
  }
  for (const a of document.querySelectorAll("a[data-exit]")) {
    a.addEventListener("pointerenter", preload, { once: true });
    a.addEventListener("focus", preload, { once: true });
  }

  function cancel() {
    if (!source) return;
    clearTimeout(timer);
    running.splice(0).forEach((a) => a.cancel());
    release?.();
    overlay.remove();
    overlay.replaceChildren();
    skip.remove();
    root.classList.remove("departing");
    source.focus({ preventScroll: true });
    source = null;
  }
  function go(blend: boolean) {
    if (!source) return;
    clearTimeout(timer);
    const url = new URL(source.href);
    if (!blend) url.searchParams.set("lewati", "1");
    location.assign(url.href);
  }
  function start(a: HTMLAnchorElement) {
    if (source) return;
    settle();
    preload();
    source = a;
    const box = orb.getBoundingClientRect();
    const w = root.clientWidth,
      h = innerHeight;
    const visible =
      a.classList.contains("exitAwards") && box.top < h && box.bottom > 0;
    const cx = w / 2,
      cy = h * 0.5;
    const dx = visible ? box.left + box.width / 2 - cx : 0;
    const dy = visible ? box.top + box.height / 2 - cy : 0;
    const rig = orb.cloneNode(false) as HTMLElement;
    overlay.append(rig);
    const angle = getComputedStyle(orb, "::before").rotate;
    rig.style.setProperty("--exit-turn", angle === "none" ? "0deg" : angle);
    const fly = (
      el: Element,
      frames: Keyframe[],
      duration: number,
      delay = 0,
      easing = "cubic-bezier(.4,.05,.2,1)",
    ) => {
      running.push(
        el.animate(frames, { duration, delay, easing, fill: "both" }),
      );
    };
    root.classList.add("departing");
    document.body.append(overlay, skip);
    skip.focus({ preventScroll: true });
    fly(orb, [{ opacity: 1 }, { opacity: 0 }], 140);
    fly(
      overlay,
      [{ background: "transparent" }, { background: "#0d0a0bf5" }],
      940,
    );
    const startScale = visible
      ? box.width / Math.max(1, rig.offsetWidth)
      : 0.24;
    fly(
      rig,
      [
        {
          transform:
            "translate(" + dx + "px," + dy + "px) scale(" + startScale + ")",
          opacity: visible ? 1 : 0,
        },
        { transform: "translate(0,0) scale(1.32)", opacity: 1, offset: 0.38 },
        {
          transform: "translate(0,0) scale(2.08) rotate(-9deg)",
          opacity: 1,
          offset: 0.69,
        },
        { transform: "translate(0,0) scale(5.3) rotate(-14deg)", opacity: 1 },
      ],
      2180,
      0,
      "cubic-bezier(.34,.09,.49,1)",
    );
    // Hubungkan cahaya dari cincin di Awards ke citra horizon di beranda.
    try {
      release = pullCards(overlay, w, h, dx, dy);
    } catch {
      release = undefined;
    }
    const shown = Array.from(
      document.querySelectorAll<HTMLElement>(".awardCard:not([hidden])"),
    )
      .map((card) => ({ card, b: card.getBoundingClientRect() }))
      .filter(({ b }) => b.bottom > 0 && b.top < h)
      .sort(
        (a, b) =>
          Math.hypot(a.b.x + a.b.width / 2 - cx, a.b.y + a.b.height / 2 - cy) -
          Math.hypot(b.b.x + b.b.width / 2 - cx, b.b.y + b.b.height / 2 - cy),
      );
    for (const [i, { card }] of shown.entries()) {
      fly(card, [{ opacity: 1 }, { opacity: 0 }], 255, 115 + i * 53);
    }
    fly(
      wake,
      [{ opacity: 0 }, { opacity: 0.85, offset: 0.7 }, { opacity: 1 }],
      740,
      1440,
    );
    timer = window.setTimeout(() => go(true), 2190);
  }
  skip.onclick = () => go(false);
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("a[data-exit]");
    if (!a || !plainClick(e) || calm.matches || !Element.prototype.animate)
      return;
    e.preventDefault();
    start(a);
  });
  document.addEventListener("keydown", (e) => {
    if (!source) return;
    if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    }
    if (e.key === "Tab") {
      e.preventDefault();
      skip.focus({ preventScroll: true });
    }
  });
  calm.addEventListener("change", () => {
    if (calm.matches) go(false);
  });
  window.addEventListener("pagehide", () => {
    clearTimeout(timer);
    release?.();
    release = undefined;
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) cancel();
  });
}
