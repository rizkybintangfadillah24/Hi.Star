// Samakan fase kamera pada kedua dokumen di titik perpindahan.
export const duration = 1840;
export const tunnelAt = 0.52;
export const handoff = Math.round(duration * (1 - tunnelAt));
const light = document.querySelector<HTMLElement>(".portalLight")!;
const cards = Array.from(
  light.querySelectorAll<HTMLImageElement>("[data-thumb]"),
);
const small = matchMedia("(max-width: 720px), (pointer: coarse)");
export function warmTunnel() {
  for (const [i, img] of cards.entries()) {
    if (i >= 10 && small.matches) break;
    if (!img.hasAttribute("src")) img.src = img.dataset.thumb!;
  }
}
export function startTunnel(age: number) {
  warmTunnel();
  light.style.setProperty("--elapsed", -Math.round(age) + "ms");
  light.classList.add("passingNow");
}
// Tahan kartu di posisi sambungan jika jaringan lambat. Sinar tetap bergerak.
export function holdTunnel() {
  const elapsed =
    Number.parseFloat(light.style.getPropertyValue("--elapsed")) || 0;
  for (const el of light.querySelectorAll(".passing")) {
    for (const a of el.getAnimations()) {
      a.pause();
      // CSS memakai keterlambatan negatif untuk mengimbangi waktu frame pertama.
      a.currentTime = Math.max(0, handoff + elapsed);
    }
  }
}
export function endTunnel() {
  light.classList.remove("passingNow");
  light.style.removeProperty("--elapsed");
  light.style.removeProperty("--cross");
}
export function cross(progress: number) {
  // Laju nol pada kedua ujung kurva. Tidak ada klip yang menimpa kamera.
  const u = Math.min(1, Math.max(0, (progress - 0.24) / 0.69));
  light.style.setProperty("--cross", String(u * u * (3 - 2 * u)));
}
export function plainClick(e: MouseEvent) {
  return (
    !e.defaultPrevented &&
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.shiftKey
  );
}
