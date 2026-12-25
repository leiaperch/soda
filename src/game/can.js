/** Trick points that fill the can. */
const FULL = 2300;
/** Only tricks the road can punish raise the pressure: spins are free style. */
const SHAKES = new Set(['clean', 'close', 'draft', 'grind', 'surf', 'thread', 'bump', 'boing', 'carried', 'dodge', 'braced']);

/** The can on her back: tricks shake it, a crash lets it go flat. */
export class Can {
  constructor() { this.pressure = 0; }

  get full() { return this.pressure >= 1; }

  /** @returns {boolean} whether this shake is the one that filled it */
  shake(key, points) {
    if (this.full || !SHAKES.has(key)) return false;
    this.pressure = Math.min(1, this.pressure + points / FULL);
    return this.full;
  }

  fill() { this.pressure = 1; }

  empty() { this.pressure = 0; }
}
