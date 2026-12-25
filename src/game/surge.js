/** How fast the extra speed comes and goes, in m/s per second. */
const RISE = 26;
const FALL = 9;

/**
 * Speed on top of the run's own pace. Each source holds its amount for a time;
 * the strongest one wins, so two at once never add up past what a zone allows.
 */
export class Surge {
  #sources = new Map();

  constructor() { this.value = 0; }

  /** @param {string} key @param {number} amount m/s @param {number} seconds */
  add(key, amount, seconds) { this.#sources.set(key, { amount, left: seconds }); }

  drop(key) { this.#sources.delete(key); }

  clear() {
    this.#sources.clear();
    this.value = 0;
  }

  update(dt) {
    let target = 0;
    for (const [key, s] of this.#sources) {
      s.left -= dt;
      if (s.left <= 0) this.#sources.delete(key);
      else target = Math.max(target, s.amount);
    }
    const step = (target > this.value ? RISE : FALL) * dt;
    this.value += Math.max(-step, Math.min(step, target - this.value));
  }
}
