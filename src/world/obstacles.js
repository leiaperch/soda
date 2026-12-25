import { OBSTACLE } from './layout.js';
import { BARRIERS, BLOCKS, GATES, HEDGES, PANELS } from './soda/index.js';
import { SIGNALS } from './soda/signals.js';
import { bumper, divider, drift } from './soda/mechanics.js';

/**
 * Obstacles. Each zone picks several forms per kind, and every form keeps the
 * contract of its kind, which `tools/audit-hitboxes.mjs` measures:
 *   - a BARRIER is jumped: nothing solid above `base + h`;
 *   - a GATE is slid under: nothing solid below `base` in the clear span;
 *   - a BLOCK is gone round: its top is out of reach, so it is exempt;
 *   - a PANEL closes one flight cell: nothing outside its own cell;
 *   - a HEDGE spans the road and only a pad clears it.
 */
const FORMS = { barrier: BARRIERS, gate: GATES, block: BLOCKS, panel: PANELS, hedge: HEDGES };
const FIXED = { divider, bumper, drift };

/** Kinds that wear a different form at each passage. */
export const isDressed = (o) => !!FORMS[o.t];

/**
 * Names the form of every obstacle of a chunk. Neighbours of one kind never
 * match while the kit has two forms, and each `turn` moves every place on by one.
 * A hedge is one wall over three lanes, so a whole row shares its form.
 * @param {object[]} list - `{ t, z, lane }` each.
 * @param {object} kit - form names by kind.
 * @returns {string[]} one name per obstacle, in the order of `list`.
 */
export function castForms(list, kit, turn) {
  const start = list.reduce((n, o) => n + Math.round(o.z), turn);
  const next = {}, row = {}, names = [];
  const order = list.map((_, i) => i).sort((a, b) => list[a].z - list[b].z || list[a].lane - list[b].lane);
  for (const i of order) {
    const { t, z } = list[i];
    if (t !== 'hedge' || row[t] !== z) next[t] = (next[t] ?? start) + 1;
    row[t] = z;
    names[i] = kit[t][next[t] % kit[t].length];
  }
  return names;
}

/**
 * @param {object} o - `{ t, z, lift?, spec? }`; `lift` moves the whole form up.
 * @param {number} x - lane centre.
 * @param {string} [name] - the form, for the kinds that have several.
 */
export function buildObstacle(b, pal, o, x, name) {
  const spec = o.spec || OBSTACLE[o.t];
  const form = FIXED[o.t] || FORMS[o.t][name];
  b.at(0, o.lift || 0, 0, 0);
  form(b, pal, x, -o.z, spec);
  if (SIGNALS[o.t]) SIGNALS[o.t](b, x, -o.z, spec, pal);
  b.pop();
}
