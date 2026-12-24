import { OBSTACLE } from './layout.js';
import { BARRIERS, BLOCKS, GATES } from './soda/index.js';
import { bumper, divider, drift, hedge, panel } from './soda/mechanics.js';

/**
 * Obstacles. Each zone brings its own three forms, and every form keeps the
 * contract of its kind, which `tools/audit-hitboxes.mjs` measures:
 *   - a BARRIER is jumped: nothing solid above `base + h`;
 *   - a GATE is slid under: nothing solid below `base` in the clear span;
 *   - a BLOCK is gone round: its top is out of reach, so it is exempt.
 */
const FORMS = { barrier: BARRIERS, gate: GATES, block: BLOCKS };
const SHARED = { divider, panel, hedge, bumper, drift };

/**
 * @param {object} o - `{ t, z, lift?, spec? }`; `lift` moves the whole form up.
 * @param {number} x - lane centre.
 * @param {object} kit - `{ barrier, gate, block }` form names from the zone.
 */
export function buildObstacle(b, pal, o, x, kit) {
  const spec = o.spec || OBSTACLE[o.t];
  const form = SHARED[o.t] || FORMS[o.t][kit[o.t]];
  b.at(0, o.lift || 0, 0, 0);
  form(b, pal, x, -o.z, spec);
  b.pop();
}
