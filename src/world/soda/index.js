import { ring } from './ring.js';
import { shore } from './shore.js';
import { dunes } from './dunes.js';
import { market } from './market.js';
import { greenhouse } from './greenhouse.js';
import { docks } from './docks.js';
import { arcade } from './arcade.js';
import { heights } from './heights.js';
import { vault } from './vault.js';
import { storm } from './storm.js';
import { heartline } from './heartline.js';
import { split } from './split.js';
import { stack } from './stack.js';
import { GADGETS } from './gadgets.js';
import { CELLS, LOW, RAISED, TALL, WALLS } from './objects.js';
import { buildPlant, PLANT_BARRIERS, PLANT_BLOCKS, PLANT_GATES } from '../plant.js';

/**
 * Every zone's road and scenery, by the name in `zone.props.decor`.
 * @type {Record<string, { build: Function, barriers?: object, gates?: object, blocks?: object, panels?: object, hedges?: object }>}
 */
export const DECOR = {
  ring, shore, dunes, market, greenhouse, docks, arcade, heights, vault, storm, heartline, split, stack,
  plant: { build: buildPlant, barriers: PLANT_BARRIERS, gates: PLANT_GATES, blocks: PLANT_BLOCKS },
};

const OBJECTS = { barriers: LOW, gates: RAISED, blocks: TALL, panels: CELLS, hedges: WALLS };

const merge = (part) => Object.assign({}, GADGETS[part], OBJECTS[part], ...Object.values(DECOR).map((d) => d[part] || {}));

/** Obstacle forms by name: the zones' own, and the gadgets they share. */
export const BARRIERS = merge('barriers');
export const GATES = merge('gates');
export const BLOCKS = merge('blocks');
export const PANELS = merge('panels');
export const HEDGES = merge('hedges');
