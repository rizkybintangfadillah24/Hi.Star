// Uji terpisah dengan Node 24. Posisi aktual dan animasi diperiksa di browser.
import assert from 'node:assert/strict';
import { onContinue } from '../src/scripts/intent.ts';

const events = new Map();
const motion = { matches: false };
let blocked = false, edge = false, now = 0, visits = 0, watched = false, prevented = 0;
globalThis.matchMedia = () => motion;
globalThis.window = { addEventListener: (name, fn) => events.set(name, fn) };
globalThis.document = { querySelector: () => blocked };
globalThis.innerHeight = 900;
Object.defineProperty(globalThis, 'performance', { value: { now: () => now } });

onContinue(
  () => edge,
  () => visits++,
  pixels => {
    if (pixels < 300) return false;
    edge = true;
    return true;
  },
  active => { watched = active; },
);
const input = {
  deltaX: 0, cancelable: true, preventDefault: () => prevented++,
  target: { closest: () => null },
};
function wheel(deltaY, delay, init = {}) {
  now += delay;
  events.get('wheel')({ ...input, deltaY, ...init });
}
function swipe(pixels) {
  events.get('touchstart')({ touches: [{ clientY: 400 }] });
  events.get('touchend')({ touches: [], changedTouches: [{ clientY: 400 - pixels }] });
}

wheel(660, 300, { clientX: 1918 });
assert.equal(prevented, 1);
assert.equal(watched, true);
assert.equal(visits, 0);
wheel(18, 49);
wheel(8, 16);
wheel(1, 75);
assert.equal(visits, 0, 'Sisa momentum tidak boleh masuk ke Awards');
wheel(60, 350, { clientX: 1918 });
assert.equal(visits, 1);
wheel(-60, 340);
assert.equal(watched, false);
wheel(440, 500, { ctrlKey: true });
wheel(40, 500, { deltaX: 120 });
blocked = true;
wheel(55, 500);
blocked = false;
motion.matches = true;
wheel(55, 500);
motion.matches = false;
assert.equal(visits, 1);

edge = false;
wheel(800, 400, { cancelable: false });
assert.equal(watched, true);
assert.equal(edge, false);
wheel(1, 450, { deltaMode: 2 });
assert.equal(edge, true);
assert.equal(visits, 1);
edge = false;
swipe(81);
edge = true;
swipe(29);
swipe(-56);
assert.equal(visits, 1);
swipe(81);
assert.equal(visits, 2);
events.get('keydown')({ ...input, key: 'PageDown', repeat: true });
assert.equal(visits, 2);
events.get('keydown')({ ...input, key: 'PageDown' });
events.get('keydown')({ ...input, key: ' ', target: { closest: () => ({}) } });
assert.equal(visits, 3);
console.log('Lulus. Gulir, momentum, gestur baru, dialog, pengurangan gerak, usap dan keyboard.');
