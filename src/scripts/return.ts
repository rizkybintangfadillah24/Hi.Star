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

  // Hindari memuat ulang beranda sampai pengunjung mendekati jalur keluar.
  function preload() {
    if (preloaded) return;
    preloaded = true;
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = "/";
    link.as = "document";
    document.head.append(link);
  }
  for (const a of document.querySelectorAll('a[href="/#kontak"]')) {
    a.addEventListener("pointerenter", preload, { once: true });
    a.addEventListener("focus", preload, { once: true });
  }

  function cancel() {
    if (!source) return;
    clearTimeout(timer);
    running.splice(0).forEach((a) => a.cancel());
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
    if (blend)
      try {
        sessionStorage.setItem("histar-return", String(Date.now()));
      } catch {}
    location.assign("/#kontak");
  }
  function start(a: HTMLAnchorElement) {
    if (source) return;
    settle();
    preload();
    source = a;
    const box = orb.getBoundingClientRect();
    const w = root.clientWidth,
      h = innerHeight;
    const visible = box.top < h && box.bottom > 0;
    const cx = w / 2,
      cy = h * 0.5;
    const dx = visible ? box.left + box.width / 2 - cx : 0;
    const dy = visible ? box.top + box.height / 2 - cy : 0;
    const rig = orb.cloneNode(false) as HTMLElement;
    overlay.append(rig);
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
    fly(orb, [{ opacity: 1 }, { opacity: 0 }], 180);
    fly(
      overlay,
      [{ background: "transparent" }, { background: "#0d0a0bf5" }],
      940,
    );
    fly(
      rig,
      [
        {
          transform:
            "translate(" +
            dx +
            "px," +
            dy +
            "px) scale(" +
            (visible ? 1 : 0.28) +
            ")",
          opacity: visible ? 1 : 0,
        },
        { transform: "translate(0,0) scale(1.7)", opacity: 1, offset: 0.54 },
        {
          transform: "translate(0,0) scale(3.5) rotate(-11deg)",
          opacity: 1,
          offset: 0.78,
        },
        { transform: "translate(0,0) scale(8) rotate(-28deg)", opacity: 0.82 },
      ],
      1760,
      0,
      "cubic-bezier(.33,0,.65,.96)",
    );
    // Gunakan cuplikan kartu yang benar-benar tampak di layar.
    const onScreen = Array.from(
      document.querySelectorAll<HTMLElement>(".awardCard:not([hidden])"),
    )
      .map((card) => ({
        card,
        img: card.querySelector("img")!,
        b: card.getBoundingClientRect(),
      }))
      .filter(({ b, img }) => b.bottom > 0 && b.top < h && img.naturalWidth > 0)
      .slice(0, 9);
    for (const [i, { card, img, b }] of onScreen.entries()) {
      const pic = img.cloneNode(false) as HTMLImageElement;
      const frame = img.getBoundingClientRect();
      pic.className = "pull";
      pic.alt = "";
      Object.assign(pic.style, {
        left: frame.x + "px",
        top: frame.y + "px",
        width: frame.width + "px",
        height: frame.height + "px",
      });
      overlay.append(pic);
      const x = cx - frame.x - frame.width / 2,
        y = cy - frame.y - frame.height / 2;
      const turn = b.x < w * 0.5 ? 1 : -1;
      fly(card, [{ opacity: 1 }, { opacity: 0 }], 255, i * 39);
      fly(
        pic,
        [
          { opacity: 0, transform: "none" },
          { opacity: 0.97, transform: "scale(.98)", offset: 0.12 },
          {
            opacity: 0.91,
            transform:
              "translate(" +
              (x * 0.67 + turn * 54) +
              "px," +
              y * 0.51 +
              "px) rotate(" +
              turn * 15 +
              "deg) scale(.49)",
            offset: 0.62,
          },
          {
            opacity: 0,
            transform:
              "translate(" +
              x +
              "px," +
              y +
              "px) rotate(" +
              turn * 75 +
              "deg) scale(.02)",
          },
        ],
        1050,
        i * 39,
        "cubic-bezier(.4,.07,.48,1)",
      );
    }
    fly(
      wake,
      [
        { opacity: 0, filter: "sepia(1) brightness(1.8)" },
        { opacity: 0.9, filter: "sepia(.45) brightness(1.5)", offset: 0.58 },
        { opacity: 1, filter: "none" },
      ],
      830,
      950,
    );
    timer = window.setTimeout(() => go(true), 1800);
  }
  skip.onclick = () => go(false);
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>(
      'a[href="/#kontak"]',
    );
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
  window.addEventListener("pagehide", () => clearTimeout(timer));
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) cancel();
  });
}
