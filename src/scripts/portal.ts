import { onContinue } from "./intent";
import { createHorizon } from "./horizon";
const root = document.documentElement;
const gate = document.querySelector<HTMLElement>(".gate")!;
const stage = gate.querySelector<HTMLElement>(".gateStage")!;
const art = stage.querySelector<HTMLElement>(".gateArt")!;
const canvas = stage.querySelector("canvas")!;
const hint = stage.querySelector<HTMLElement>(".gateHint")!;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const touch = matchMedia("(pointer: coarse)");
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
let draw: ReturnType<typeof createHorizon>;
let inView = false,
  prepared = false,
  frame = 0,
  previous = 0,
  clock = 0;
let mx = 0,
  my = 0,
  x = 0,
  y = 0,
  progress = 0,
  zoom = 0;
let flying = false,
  began = 0,
  source: HTMLElement | null = null;
let width = 1,
  height = 1;
function size() {
  gate.style.setProperty("--stage-width", root.clientWidth + "px");
  width = Math.max(1, stage.clientWidth);
  height = Math.max(1, stage.clientHeight);
}
function prepare() {
  if (!prepared && !reduce.matches) {
    prepared = true;
    try {
      draw = createHorizon(canvas);
    } catch {
      draw = undefined;
    }
    // Siapkan dokumen tujuan sebelum perpindahan, tanpa menjalankan skripnya.
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = "/awards/";
    link.as = "document";
    document.head.append(link);
  }
}
function request() {
  if (!frame && !document.hidden && (inView || flying) && !reduce.matches)
    frame = requestAnimationFrame(render);
}
function render(now: number) {
  frame = 0;
  if ((!inView && !flying) || document.hidden || reduce.matches) return;
  const dt = Math.max(0, Math.min(0.2, (now - previous) / 1000));
  previous = now;
  clock += Math.min(dt, 0.06);
  const k = 1 - Math.exp(-9 * dt);
  x += ((flying ? 0 : mx) - x) * k;
  y += ((flying ? 0 : my) - y) * k;
  zoom += ((flying ? 1 : progress) - zoom) * k;
  const t = flying ? clamp((now - began) / 1760) : 0;
  if (draw) {
    draw(width, height, dt, clock, x, y, zoom, t);
    if (!art.classList.contains("gl")) art.classList.add("gl");
  } else {
    art.style.setProperty(
      "--shine",
      50 - 33 * x + 16 * Math.sin(0.86 * clock) + "%",
    );
    const bearing = clock * 0.39 + 2.05 * x - 0.98 * y;
    art.style.setProperty(
      "--glint-x",
      50 + Math.cos(bearing) * Math.min(height / width, 1.15) * 19.3 + "%",
    );
    art.style.setProperty("--glint-y", 50 + Math.sin(bearing) * 19.3 + "%");
    art.style.setProperty("--roll", x * -3 + y * 1.5 + t * t * 24 + "deg");
    art.style.setProperty(
      "--zoom",
      String((1 + 0.57 * zoom) * (1 + t * t * t * 5.8)),
    );
  }
  if (flying && t > 0.33) root.classList.add("crossing");
  if (t === 1) {
    navigate();
    return;
  }
  request();
}
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  draw = undefined;
  art.classList.remove("gl");
});
canvas.addEventListener("webglcontextrestored", () => {
  prepared = false;
  prepare();
  request();
});
function coordinates(e: PointerEvent) {
  if (flying || reduce.matches) return;
  const b = stage.getBoundingClientRect();
  mx = clamp((2 * (e.clientX - b.left)) / b.width - 1, -1, 1);
  my = clamp(1 - (2 * (e.clientY - b.top)) / b.height, -1, 1);
}
stage.addEventListener("pointermove", coordinates);
stage.addEventListener("pointerdown", coordinates);
stage.addEventListener("pointerleave", () => {
  mx = my = 0;
});
stage.addEventListener("pointercancel", () => {
  mx = my = 0;
});
function atEdge() {
  if (flying || !inView) return false;
  const remaining = gate.getBoundingClientRect().bottom - height;
  return remaining <= 3 && remaining >= -height * 0.1;
}
function position() {
  if (flying) return;
  const b = gate.getBoundingClientRect();
  progress = clamp(-b.top / Math.max(1, b.height - height));
  stage.classList.toggle("past", b.bottom < height * 0.84);
  const label =
    reduce.matches || b.bottom < height * 0.89
      ? "Buka Awards"
      : atEdge()
        ? touch.matches
          ? "Usap lagi untuk masuk ke Awards"
          : "Gulir lagi untuk masuk ke Awards"
        : touch.matches
          ? "Usap ke atas atau ketuk inti"
          : "Gulir untuk mendekat atau klik inti";
  if (hint.textContent !== label) hint.textContent = label;
}
function observe() {
  gate.classList.toggle("live", !reduce.matches);
  if (reduce.matches) {
    art.classList.remove("gl");
    art.removeAttribute("style");
  }
  size();
  position();
  if (inView) {
    prepare();
    request();
  }
}
observe();
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    stage.classList.toggle("running", inView);
    if (inView) {
      previous = performance.now();
      prepare();
      position();
      request();
    }
  }).observe(gate);
} else {
  inView = true;
  observe();
}
window.addEventListener("resize", observe);
window.addEventListener(
  "scroll",
  () => {
    if (inView) position();
  },
  { passive: true },
);
document.addEventListener("visibilitychange", request);
const cancel = document.createElement("button");
cancel.className = "cancelGate";
cancel.type = "button";
cancel.textContent = "Lewati animasi";
let safeguard = 0,
  navigating = false;
function navigate(skip = false) {
  if (navigating) return;
  navigating = true;
  location.assign(skip ? "/awards/#prestasi" : "/awards/");
}
function stop() {
  if (!flying) return;
  clearTimeout(safeguard);
  flying = false;
  navigating = false;
  cancel.remove();
  stage.classList.remove("travel");
  gate.prepend(stage);
  root.classList.remove("crossing", "in-flight");
  stage.getAnimations().forEach((a) => a.cancel());
  source?.focus({ preventScroll: true });
  source = null;
  size();
  position();
  zoom = progress;
  request();
}
function enter(trigger: HTMLElement | null = null) {
  if (flying) return;
  if (reduce.matches) {
    location.assign("/awards/");
    return;
  }
  source = trigger;
  const visible = Math.abs(stage.getBoundingClientRect().top) < 20;
  flying = true;
  prepare();
  if (!visible) zoom = 0;
  document.body.append(stage, cancel);
  stage.classList.add("travel", "running");
  root.classList.add("in-flight");
  if (!visible)
    stage.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 410,
      fill: "backwards",
    });
  size();
  began = previous = performance.now();
  cancel.focus({ preventScroll: true });
  request();
  safeguard = window.setTimeout(navigate, 3200);
}
cancel.onclick = () => navigate(true);
window.addEventListener("pagehide", () => {
  clearTimeout(safeguard);
  cancelAnimationFrame(frame);
  frame = 0;
});
window.addEventListener("pageshow", () => {
  stop();
  observe();
});
document.addEventListener("keydown", (e) => {
  if (!flying) return;
  if (e.key === "Escape") {
    e.preventDefault();
    stop();
  }
  if (e.key === "Tab") {
    e.preventDefault();
    cancel.focus({ preventScroll: true });
  }
});
document.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>(
    'a[href="/awards/"]',
  );
  if (
    !a ||
    e.defaultPrevented ||
    e.button ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.shiftKey ||
    reduce.matches
  )
    return;
  e.preventDefault();
  enter(a);
});
// Berhenti di ujung pendekatan, termasuk bila satu putaran roda melintasinya.
// Hanya gestur berikutnya yang masuk. Tautan Kontak tetap melewati portal.
function approach(distance: number) {
  if (!inView || flying) return false;
  const remaining = gate.getBoundingClientRect().bottom - height;
  if (remaining <= 3 || remaining > distance) return false;
  window.scrollBy({ top: remaining, behavior: "instant" });
  position();
  return true;
}
onContinue(atEdge, () => enter(), approach);
let swipe = false;
window.addEventListener(
  "touchstart",
  (event) => {
    swipe =
      !reduce.matches &&
      !flying &&
      event.touches.length === 1 &&
      !document.querySelector("dialog[open],.nav-more[open]") &&
      gate.getBoundingClientRect().bottom >= height - 2;
  },
  { passive: true },
);
function clearSwipe() {
  swipe = false;
}
window.addEventListener("touchcancel", clearSwipe);
window.addEventListener("scrollend", clearSwipe);
window.addEventListener("click", clearSwipe);
window.addEventListener("hashchange", clearSwipe);
window.addEventListener(
  "scroll",
  () => {
    if (!swipe || flying || reduce.matches) return;
    const delta = gate.getBoundingClientRect().bottom - height;
    if (delta < -2) {
      window.scrollBy({ top: delta, behavior: "instant" });
      position();
    }
  },
  { passive: true },
);
reduce.addEventListener("change", () => {
  if (flying) navigate();
  else observe();
});
