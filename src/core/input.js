/**
 * Input: keyboard for desktop, swipes for touch. Four intents
 * (left / right / jump / slide) keep the whole game one-thumb playable; `pop`
 * is a keyboard shortcut for the double tap that opens the can.
 *
 * Pointer events only: listening to touch events as well fed two streams into
 * one gesture. Each finger is its own gesture, so a resting thumb cannot bend
 * what the other one draws.
 */
const SWIPE_MIN = 16;      // px before a drag counts as a swipe
const FLICK_MIN = 7;       // px that still count as a direction once the finger lifts
const TURN_MIN = 26;       // px for a second intent in the same stroke
const REST_MS = 120;       // a finger that stops this long starts a new stroke
const TAP_MAX_MS = 320;

const AXIS = { left: [-1, 0], right: [1, 0], jump: [0, -1], slide: [0, 1] };
const read = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'slide' : 'jump'));

export function createInput(target) {
  const listeners = new Set();
  /** Fingers on the screen, by pointer id. */
  const strokes = new Map();

  const emit = (intent) => { for (const fn of listeners) fn(intent); };

  const onKey = (e) => {
    const map = {
      ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left',
      ArrowRight: 'right', KeyD: 'right',
      ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump', Space: 'jump',
      ArrowDown: 'slide', KeyS: 'slide',
      ShiftLeft: 'pop', ShiftRight: 'pop', KeyE: 'pop',
    };
    const intent = map[e.code];
    if (!intent) return;
    e.preventDefault();
    // A held key is one press: repeats crossed two lanes and read as a double tap.
    if (e.repeat) return;
    emit(intent);
  };

  const onDown = (e) => {
    strokes.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp, seen: e.timeStamp, last: null });
  };

  const onMove = (e) => {
    const s = strokes.get(e.pointerId);
    if (!s) return;
    const rested = e.timeStamp - s.seen > REST_MS;
    s.seen = e.timeStamp;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (s.last) {
      // Still going the way it went: same swipe, however long. The anchor
      // follows, so only a real turn adds up to a second intent.
      const [ax, ay] = AXIS[s.last];
      const along = dx * ax + dy * ay;
      if (!rested && along > 0 && along >= Math.abs(dx * ay + dy * ax)) { s.x = e.clientX; s.y = e.clientY; return; }
      if (rested) s.last = null;
    }
    if (Math.hypot(dx, dy) < (s.last ? TURN_MIN : SWIPE_MIN)) return;
    s.last = read(dx, dy);
    s.fired = true;
    s.x = e.clientX;
    s.y = e.clientY;
    emit(s.last);
  };

  const onUp = (e) => {
    const s = strokes.get(e.pointerId);
    strokes.delete(e.pointerId);
    if (!s || s.fired) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    // A short flick is still a direction. Reading it as a tap made her jump
    // when she was asked to change lane.
    if (Math.hypot(dx, dy) >= FLICK_MIN) emit(read(dx, dy));
    else if (e.timeStamp - s.at < TAP_MAX_MS) emit('jump');
  };

  const onCancel = (e) => strokes.delete(e.pointerId);

  window.addEventListener('keydown', onKey);
  target.style.touchAction = 'none';
  target.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);

  return {
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    dispose() {
      window.removeEventListener('keydown', onKey);
      target.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      listeners.clear();
    },
  };
}
