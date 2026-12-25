import { OBSTACLE } from './layout.js';
import { BARRIERS, BLOCKS, GATES } from './soda/index.js';
import { SIGNALS } from './soda/signals.js';
import { bumper, divider, drift, hedge, panel } from './soda/mechanics.js';

/**
 * Obstacles. Each zone picks several forms per kind, and every form keeps the
 * contract of its kind, which `tools/audit-hitboxes.mjs` measures:
 *   - a BARRIER is jumped: nothing solid above `base + h`;
 *   - a GATE is slid under: nothing solid below `base` in the clear span;
 *   - a BLOCK is gone round: its top is out of reach, so it is exempt.
 */
const FORMS = { barrier: BARRIERS, gate: GATES, block: BLOCKS };
const SHARED = { divider, panel, hedge, bumper, drift };

/** The same place in a pattern always shows the same form. */
const pick = (forms, names, o) => forms[names[Math.abs(Math.round(o.z / 2) + (o.lane || 0) * 2) % names.length]];

/**
 * @param {object} o - `{ t, z, lift?, spec? }`; `lift` moves the whole form up.
 * @param {number} x - lane centre.
 * @param {object} kit - `{ barrier, gate, block }`, a list of form names each.
 */
export function buildObstacle(b, pal, o, x, kit) {
  const spec = o.spec || OBSTACLE[o.t];
  const form = SHARED[o.t] || pick(FORMS[o.t], kit[o.t], o);
  b.at(0, o.lift || 0, 0, 0);
  form(b, pal, x, -o.z, spec);
  if (SIGNALS[o.t]) SIGNALS[o.t](b, x, -o.z, spec);
  b.pop();
}
