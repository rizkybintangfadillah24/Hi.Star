import { startTunnel, endTunnel, handoff } from "./passage";
import { setupExit } from "./return";
const hall = document.querySelector<HTMLElement>("#awards")!;
const collection = hall.querySelector<HTMLElement>(".collection")!;
const chips = Array.from(
  hall.querySelectorAll<HTMLButtonElement>("[data-filter]"),
);
const inbox = hall.querySelector<HTMLInputElement>(".hallSearch input")!;
const result = hall.querySelector<HTMLElement>(".hallResult")!;
const grid = hall.querySelector<HTMLElement>(".awardGrid")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const items = Array.from(grid.querySelectorAll<HTMLElement>(".awardCard")).map(
  (card) => ({
    card,
    category: card.dataset.category!,
    text: [
      card.dataset.proofTitle,
      card.querySelector("small")?.textContent,
      card.dataset.description,
      card.dataset.category,
    ]
      .join(" ")
      .toLowerCase(),
  }),
);
let chosen = "prestasi";
let unlocking = 0;
let finishing = 0;
const skip = document.querySelector<HTMLButtonElement>(".skipArrival")!;
skip.onclick = () => finish();
function highlight() {
  const target = items.find((x) => x.card.id === location.hash.slice(1))?.card;
  if (!target || target.hidden) return;
  if (!reduced.matches)
    target.animate(
      [
        { boxShadow: "0 0 0 0 transparent" },
        { boxShadow: "0 0 0 2px #ffd38f,0 0 40px #ffbe5a70", offset: 0.28 },
        { boxShadow: "0 0 0 0 transparent" },
      ],
      { duration: 2250, easing: "ease-in-out" },
    );
}
const motion: Animation[] = [];
function finish() {
  clearTimeout(finishing);
  const arrived = root.classList.contains("arriving");
  root.classList.remove("arriving", "landed", "bridged");
  endTunnel();
  if (root.dataset.arrival) {
    if (!location.hash)
      history.replaceState(history.state, "", root.dataset.arrival);
    delete root.dataset.arrival;
  }
  motion.splice(0).forEach((a) => a.cancel());
  if (arrived && location.hash) {
    const target = items.find(
      (x) => x.card.id === location.hash.slice(1),
    )?.card;
    if (target && !target.hidden) target.focus({ preventScroll: true });
    highlight();
  }
  document.querySelector(".landingTrail")?.remove();
}
let leaveGrid: Animation | undefined;
function cancelCategory() {
  if (leaveGrid) {
    leaveGrid.onfinish = null;
    leaveGrid.cancel();
  }
  leaveGrid = undefined;
}
function filter(key: string, animate = true) {
  cancelCategory();
  collection.classList.add("changing");
  cancelAnimationFrame(unlocking);
  unlocking = requestAnimationFrame(() => {
    unlocking = requestAnimationFrame(() =>
      collection.classList.remove("changing"),
    );
  });
  chosen = key;
  const query = inbox.value.trim().toLowerCase();
  for (const chip of chips)
    chip.setAttribute(
      "aria-pressed",
      String(!query && key === chip.dataset.filter),
    );
  let count = 0;
  for (const { card, category, text } of items) {
    card
      .getAnimations()
      .filter((a) => a.id === "koleksi")
      .forEach((a) => a.cancel());
    card.hidden = !(query ? text.includes(query) : category === key);
    if (card.hidden) continue;
    if (animate && !reduced.matches && count < 9) {
      card.animate(
        [
          { opacity: 0, translate: "0 26px", rotate: "x -5deg" },
          { opacity: 1, translate: "0 0", rotate: "x 0deg" },
        ],
        {
          duration: 520,
          delay: count * 58,
          easing: "cubic-bezier(.22,.7,.2,1)",
          fill: "backwards",
          id: "koleksi",
        },
      );
    }
    count++;
  }
  grid.classList.toggle("single", count === 1);
  grid.classList.toggle("trio", count === 3);
  result.textContent = query
    ? count
      ? count + " hasil dalam seluruh koleksi"
      : "Tidak ada hasil. Coba nama lain atau penerbitnya."
    : "";
}
function readHash() {
  const id = (root.dataset.arrival || location.hash).slice(1);
  if (id === "kontak") {
    location.replace("/#kontak");
    return;
  }
  const item = items.find((x) => x.card.id === id);
  const key =
    item?.category ??
    (id === "kursus-pelatihan" ? "kursus" : chips.find((b) => b.id === id)?.id);
  inbox.value = "";
  filter(key || "prestasi", false);
  if (key && !root.classList.contains("arriving"))
    requestAnimationFrame(() => {
      (item?.card || collection).scrollIntoView({
        block: "start",
        behavior: "instant",
      });
      highlight();
    });
}
for (const chip of chips) {
  chip.onclick = () => {
    finish();
    cancelCategory();
    const next = chip.dataset.filter!;
    if (!inbox.value && next === chosen) return;
    const show = () => {
      inbox.value = "";
      filter(next);
      if (collection.getBoundingClientRect().top < 70)
        collection.scrollIntoView({ block: "start" });
      history.replaceState(history.state, "", "#" + chip.id);
    };
    if (
      reduced.matches ||
      !grid.animate ||
      !grid.querySelector(".awardCard:not([hidden])")
    ) {
      show();
      return;
    }
    leaveGrid = grid.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "translateY(-11px) scale(.99)" },
      ],
      { duration: 195, easing: "ease-in", fill: "forwards" },
    );
    leaveGrid.onfinish = show;
  };
}
inbox.addEventListener("input", () => {
  finish();
  filter(chosen, false);
});
hall.querySelector<HTMLElement>(".hallFilters")!.hidden = false;
inbox.parentElement!.hidden = false;
readHash();
window.addEventListener("hashchange", () => {
  finish();
  readHash();
});
// Kartu final bergerak langsung dari pusat cahaya ke koordinat kisi.
// Tidak ada salinan sertifikat kedua atau pertukaran elemen saat mendarat.
function land() {
  if (
    !root.classList.contains("arriving") ||
    reduced.matches ||
    !Element.prototype.animate
  ) {
    finish();
    return;
  }
  const phase = root.classList.contains("bridged") ? handoff : 330;
  startTunnel(phase);
  window.scrollTo({ top: 0, behavior: "instant" });
  const landing = 1530 - phase;
  const ns = "http://www.w3.org/2000/svg";
  const trails = document.createElementNS(ns, "svg");
  trails.setAttribute("class", "landingTrail");
  trails.setAttribute("width", "100%");
  trails.setAttribute("height", "100%");
  trails.setAttribute("aria-hidden", "true");
  document.body.append(trails);
  const animate = (
    el: Element,
    keys: Keyframe[],
    delay: number,
    duration: number,
    easing = "cubic-bezier(.2,.72,.21,1)",
  ) => {
    motion.push(
      el.animate(keys, {
        duration,
        delay: delay + landing,
        fill: "backwards",
        easing,
      }),
    );
  };
  const visible = items.filter(({ card }) => !card.hidden);
  // Di HP, posisikan baris yang dituju sebelum menentukan lintasan kartu.
  const arrival = visible.find((x) => "#" + x.card.id === root.dataset.arrival);
  if (arrival && arrival.card.getBoundingClientRect().bottom > innerHeight - 20)
    arrival.card.scrollIntoView({ block: "center", behavior: "instant" });
  const positions = visible.map(({ card }) => card.getBoundingClientRect());
  const cx = innerWidth / 2,
    cy = innerHeight / 2;
  visible.forEach(({ card }, i) => {
    const b = positions[i],
      dx = cx - b.x - b.width / 2,
      dy = cy - b.y - b.height / 2;
    const wait = i * 110;
    const turn = (i - 1) * 21;
    const pose = (k: number, s: number, angle: number) =>
      "perspective(1050px) translate3d(" +
      dx * k +
      "px," +
      dy * k +
      "px,0) rotateY(" +
      turn * k +
      "deg) rotateX(" +
      angle +
      "deg) rotateZ(" +
      -13 * k +
      "deg) scale(" +
      s +
      ")";
    animate(
      card,
      [
        {
          transform: pose(1, 0.045, 32),
          opacity: 0,
          filter: "blur(7px) brightness(1.95)",
        },
        {
          transform: pose(0.79, 0.28, 23),
          opacity: 0.88,
          filter: "blur(2px) brightness(1.45)",
          offset: 0.27,
        },
        {
          transform: pose(0.06, 0.95, 4),
          opacity: 1,
          filter: "blur(0) brightness(1.04)",
          offset: 0.73,
        },
        { transform: "none", opacity: 1, filter: "none" },
      ],
      wait,
      2200,
      "cubic-bezier(.32,.22,.18,1)",
    );
    card.classList.add("settled");
    const path = document.createElementNS(ns, "path");
    const endX = b.left + 16,
      endY = b.top;
    path.setAttribute(
      "d",
      "M" +
        cx +
        " " +
        cy +
        " Q" +
        (cx - dx * 0.45) +
        " " +
        (cy - 125 + i * 55) +
        " " +
        endX +
        " " +
        endY,
    );
    path.setAttribute("pathLength", "1");
    path.setAttribute(
      "style",
      "fill:none;stroke:#ffdb94;stroke-width:1.7;stroke-dasharray:1;opacity:0",
    );
    trails.append(path);
    animate(
      path,
      [
        { strokeDashoffset: "1", opacity: 0.05 },
        { strokeDashoffset: "0", opacity: 0.94, offset: 0.65 },
        { strokeDashoffset: "-1", opacity: 0 },
      ],
      wait + 180,
      1110,
    );
    animate(
      card.querySelector(".goldLine")!,
      [
        { strokeDashoffset: "1", opacity: 0 },
        { opacity: 0.98, offset: 0.22 },
        { strokeDashoffset: "0", opacity: 0.8, offset: 0.8 },
        { opacity: 0 },
      ],
      wait + 840,
      1440,
    );
    animate(
      card.querySelector(".cardGlint")!,
      [
        { backgroundPosition: "125% 0", opacity: 0 },
        { opacity: 1, offset: 0.4 },
        { backgroundPosition: "-25% 0", opacity: 0 },
      ],
      wait + 1050,
      1200,
    );
  });
  [".hallCopy", ".hallControls", ".hallReturn"].forEach((q, i) => {
    animate(
      document.querySelector(q)!,
      [
        { opacity: 0, transform: "translateY(22px)" },
        { opacity: 1, transform: "none" },
      ],
      680 + i * 260,
      1030,
    );
  });
  root.classList.add("landed");
  finishing = window.setTimeout(finish, landing + 2600);
}
const initialWidth = innerWidth;
land();
window.addEventListener("pagehide", () => {
  cancelCategory();
  finish();
});
window.addEventListener("resize", () => {
  if (root.classList.contains("landed") && innerWidth !== initialWidth)
    finish();
});
hall.addEventListener("pointerdown", (event) => {
  if ((event.target as Element).closest("a,button,input")) finish();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" || e.key === "Tab") finish();
});
reduced.addEventListener("change", finish);

setupExit(finish);
