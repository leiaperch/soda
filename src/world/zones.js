/**
 * Zone definitions. A zone is an ambience AND a mechanic; this file owns the
 * ambience half.
 *
 * POWER-UPS ARE INTRODUCED ONE AT A TIME. `props.powers` is the list a zone
 * may spawn, and `introduces` marks the zone that shows one for the first
 * time so it can be announced. The Ring spawns none at all: it is teaching
 * jump, slide and lane change, and a player learning three verbs does not
 * also need a fourth thing rolling down the road at them.
 *
 * Each debut is placed where that power-up is most obviously good, because a
 * power-up first met in a situation it does not help in reads as junk:
 * MAGNET on the open sea where CELLS are spread wide, DOUBLE on the hills
 * where they are awkward to reach, FIZZ in The Market where you crash most. Everything the generator needs to make one stretch of road
 * look nothing like another lives here, so adding a zone never means editing
 * the chunk builder.
 *
 * `built: false` zones appear on the select screen as locked. They are listed
 * rather than hidden on purpose: the player should be able to see where the
 * game is going.
 */

export const ZONES = [
  {
    id: 'ring',
    name: 'THE RING',
    subtitle: 'PASTEL ORBITAL AVENUE',
    mechanic: 'Three lanes. Jump, slide, survive.',
    built: true,
    length: 1400,
    track: 'audio/sugar-crash.mp3',
    sky: [
      [0.00, '#2a1450'], [0.28, '#7a3d9c'], [0.50, '#ff7ac6'],
      [0.68, '#ffb27a'], [0.82, '#ffe9c9'], [1.00, '#7ff0d4'],
    ],
    fog: { color: '#ff9fd0', near: 230, far: 400 },
    sun: { color: '#fff0d8', intensity: 2.4 },
    hemi: { sky: '#ffd9f0', ground: '#4a2a7a', intensity: 0.38 },
    backdrop: { sun: '#fff4d6', halo: '#ffb27a', arc: '#e6c9ff', planet: '#8f6fd6' },
    colors: {
      road: '#3b2360',
      kerb: '#f7e3cf',
      deck: '#8b6fd0',
      edge: '#ff7ac6',
      lane: '#fff2e0',
      accent: '#ffd6ef',
      accentGlow: '#ff7ac6',
    },
    facades: ['#ffc2e2', '#c9b6ff', '#a8ecda', '#ffd9b0', '#e9d5ff', '#bfe3ff'],
    props: {
      road: 'street',
      powers: [],
      obstacleKit: { barrier: 'fence', gate: 'gantry', block: 'pillar' },
      arches: 'round', archEvery: 24, archTint: ['#ff7ac6', '#7ff0d4', '#b79bff'],
      lampEvery: 12, streetEvery: 16, billboardChance: 0.7,
      palmChance: 0.5, podChance: 0.5, stallChance: 0,
      skylineChance: 0.72, backRowChance: 0.55, waterSides: false,
      curve: 0.00030,
      lotMin: 8, lotMax: 16, towerStacks: [2, 4], feature: null,
    },
  },

  {
    id: 'shore',
    name: 'THE SHORE',
    subtitle: 'ARTIFICIAL OCEAN, GOLDEN HOUR',
    mechanic: 'The swell comes up behind you. Be in the air when it passes.',
    introduces: 'magnet',
    built: true,
    length: 1900,
    track: 'audio/surf-punk.mp3',
    sky: [
      [0.00, '#0e3f74'], [0.20, '#2f8fc0'], [0.36, '#8fd8e8'],
      [0.47, '#ffd9a0'], [0.54, '#ff9d6e'], [0.72, '#ffc9a0'], [1.00, '#ffe9d0'],
    ],
    fog: { color: '#ffd0a0', near: 210, far: 380 },
    sun: { color: '#fff0cf', intensity: 2.7 },
    hemi: { sky: '#bfe8ff', ground: '#2f6f8f', intensity: 0.5 },
    backdrop: { sun: '#fff3cf', halo: '#ff9d6e', arc: '#cfeaff', planet: '#6fc6d6' },
    colors: {
      road: '#2f9fb0',
      kerb: '#ffe9c2',
      deck: '#f4d9a8',
      edge: '#8ff0e6',
      lane: '#ffffff',
      accent: '#ffd98a',
      accentGlow: '#ff9d6e',
    },
    facades: ['#fff0d2', '#ffd9b0', '#bfeef0', '#ffc6a8', '#e8f6d8', '#ffe9f2'],
    props: {
      // Open sea: no kerb, no deck, no rail, no lamps. Everything that made it
      // read as "a road with water on it" is simply not emitted.
      road: 'sea',
      powers: ['magnet'],
      obstacleKit: { barrier: 'rock', gate: 'net', block: 'wreck' },
      arches: 'none', archEvery: 0, archTint: ['#7fe6ff'],
      lampEvery: 0, streetEvery: 0, billboardChance: 0,
      palmChance: 0, podChance: 0, stallChance: 0,
      skylineChance: 0.22, backRowChance: 0.05, waterSides: false,
      // The swell is no longer a chunk feature: it moves, so it lives on the
      // track rather than in the geometry. `feature: null` leaves the chunks
      // to the obstacles alone.
      movingSwell: true,
      lotMin: 14, lotMax: 26, towerStacks: [1, 2], feature: null,
    },
  },

  {
    id: 'dunes',
    name: 'THE SUGAR FLATS',
    subtitle: 'PINK SAND, CANDY SUN',
    mechanic: 'Real hills. You lose speed climbing and get it back falling.',
    introduces: 'double',
    built: true,
    length: 2000,
    track: 'audio/neon-tides.mp3',
    physics: { maxSpeed: 40 },
    // A brown desert is a fine desert and completely off-brief. Pink sand
    // under a mint sky is the same landform in the right language.
    sky: [
      [0.00, '#5a2a8a'], [0.24, '#b455c8'], [0.44, '#ff86d0'],
      [0.60, '#ffc2e2'], [0.78, '#ffe9a8'], [1.00, '#8ff0d8'],
    ],
    fog: { color: '#ffb8dc', near: 200, far: 380 },
    sun: { color: '#fff4e0', intensity: 2.6 },
    hemi: { sky: '#ffd9f0', ground: '#c88ab0', intensity: 0.52 },
    backdrop: { sun: '#fffbe8', halo: '#ff86d0', arc: '#d8b0ff', planet: '#8ff0d8' },
    colors: {
      // Pink sand, not tarmac. At #7a4a72 the toon ramp took the surface to
      // near black and the zone became a dark road with pastel scenery beside
      // it — which is also why its obstacles read as flat: nothing has any
      // contrast to sit against. Same trap as THE HEARTLINE, same fix: pick it
      // far lighter than it looks written down.
      road: '#b06188',
      kerb: '#ffe4f2',
      deck: '#ffc0d8',
      edge: '#7ff0d4',
      lane: '#fffaf0',
      accent: '#ffd9ee',
      accentGlow: '#ff5db1',
    },
    facades: ['#ffc2e2', '#ffe0b8', '#c9b6ff', '#a8ecda', '#ffd0e8', '#e8d8ff'],
    props: {
      road: 'street',
      powers: ['magnet', 'double'],
      // The one thing no other zone has: the road actually goes up and down.
      hill: 4.6,
      // Its own landforms, not the Shore's. A sea boulder, a fishing net and a
      // half-sunk hull standing in a desert was the loudest possible sign that
      // this zone was the previous one repainted.
      obstacleKit: { barrier: 'ridge', gate: 'archway', block: 'spire' },
      arches: 'none', archEvery: 0, archTint: ['#ffd06a', '#ff8a3a'],
      lampEvery: 20, streetEvery: 12, billboardChance: 0.1,
      palmChance: 0.7, podChance: 0.15, stallChance: 0,
      skylineChance: 0.3, backRowChance: 0.15, waterSides: false, waterRoad: false,
      curve: 0.00046,
      lotMin: 12, lotMax: 24, towerStacks: [1, 2], feature: null,
    },
  },

  {
    id: 'market',
    name: 'THE MARKET',
    subtitle: 'NEON NIGHT, NARROW AND LOUD',
    mechanic: 'Grind the rails to clear the crowd.',
    introduces: 'fizz',
    built: true,
    length: 2400,
    track: 'audio/glitch-in-the-velvet-rope.mp3',
    sky: [
      [0.00, '#08061c'], [0.30, '#1d0f3a'], [0.52, '#4a1155'],
      [0.70, '#8e1d63'], [0.86, '#d63b7a'], [1.00, '#2a0b3f'],
    ],
    fog: { color: '#4a1155', near: 150, far: 300 },
    sun: { color: '#ffb9e6', intensity: 1.1 },
    hemi: { sky: '#ff86d0', ground: '#140828', intensity: 0.42 },
    backdrop: { sun: '#ffd9f2', halo: '#ff2e93', arc: '#7a4fd0', planet: '#3a1f6a' },
    colors: {
      road: '#160c26',
      kerb: '#3a2350',
      deck: '#241238',
      edge: '#ffb02e',
      lane: '#ffe9a8',
      accent: '#ff2e93',
      accentGlow: '#ffb02e',
    },
    facades: ['#2c1740', '#3a1d33', '#241a44', '#40203a', '#1e1436', '#35163f'],
    props: {
      road: 'street',
      powers: ['magnet', 'double', 'fizz'],
      obstacleKit: { barrier: 'crate', gate: 'gantry', block: 'signtower' },
      arches: 'gantry', archEvery: 16, archTint: ['#ff2e93', '#ffb02e', '#7fdcff'],
      lampEvery: 8, streetEvery: 6, billboardChance: 1,
      palmChance: 0.1, podChance: 0.3, stallChance: 0.9,
      skylineChance: 0.95, backRowChance: 0.85, waterSides: false,
      lotMin: 5, lotMax: 10, towerStacks: [3, 5], feature: 'rail',
    },
  },

  {
    id: 'greenhouse',
    name: 'THE GREENHOUSE',
    subtitle: 'THE BIODOME WENT FERAL',
    mechanic: 'Hedges block every lane. Only a bloom pad clears them.',
    introduces: 'syrup',
    built: true,
    length: 2100,
    track: 'audio/glitter-and-grit.mp3',
    // Speed is capped because the pad-to-hedge distance is fixed: too fast and
    // you reach the hedge before the boosted arc has lifted you over it.
    // At 28 the arc is 4.0 m high at the hedge against a 3.2 m hedge.
    physics: { gravityScale: 0.72, maxSpeed: 28, speedRamp: 0.18 },
    sky: [
      [0.00, '#0f3a24'], [0.26, '#1f6b3f'], [0.48, '#7fd06a'],
      [0.66, '#ffe9a0'], [0.82, '#ffd0e4'], [1.00, '#2a5a3a'],
    ],
    fog: { color: '#9fd8a0', near: 160, far: 310 },
    sun: { color: '#fff6d0', intensity: 2.5 },
    hemi: { sky: '#cfffd0', ground: '#1a3d22', intensity: 0.5 },
    backdrop: { sun: '#fff8d8', halo: '#a8e86a', arc: '#cfeeb0', planet: '#4a8a4a' },
    colors: {
      road: '#4a4436',
      kerb: '#e8dcc0',
      deck: '#7a8a56',
      edge: '#5cc472',
      lane: '#fff6d0',
      accent: '#ff9ec8',
      accentGlow: '#ffd84a',
    },
    facades: ['#8fbf78', '#d8e0b0', '#6fa860', '#c8d89a', '#a8cc84', '#e8e8c8'],
    props: {
      road: 'street',
      powers: ['fizz', 'double', 'syrup'],
      obstacleKit: { barrier: 'log', gate: 'vine', block: 'tree' },
      // A glass vault over the track and beds spilling onto the kerb: the
      // silhouette has to change, not just the colour.
      arches: 'glass', archEvery: 11, archTint: ['#6fe08a', '#ffe066', '#ffb0e0'],
      lampEvery: 22, streetEvery: 6, billboardChance: 0,
      palmChance: 0, podChance: 0, stallChance: 0, bedChance: 0.85,
      skylineChance: 0.5, backRowChance: 0.25, waterSides: false, waterRoad: false,
      lotMin: 8, lotMax: 16, towerStacks: [1, 2], feature: 'spring',
    },
  },

  {
    id: 'docks',
    name: 'THE DOCKS',
    subtitle: 'ZERO-G CARGO YARD',
    mechanic: 'The catwalk runs out. Float across the gaps.',
    built: true,
    length: 2800,
    track: 'audio/emo-hyperpop.mp3',
    // Floaty, but not so floaty that the jump outruns the level. Airtime is
    // ~1.0 s and the speed is capped at 30, so a jump covers at most ~30 m
    // against 48 m between gaps. At the old 0.42 gravity and no speed cap it
    // was 57 m per jump, longer than a whole chunk, which is why it could not
    // be played.
    physics: { gravityScale: 0.58, jumpScale: 0.88, maxSpeed: 30, speedRamp: 0.16 },
    sky: [
      [0.00, '#04060f'], [0.26, '#0d1738'], [0.46, '#1d2f66'],
      [0.62, '#3a5aa8'], [0.80, '#6f8fd0'], [1.00, '#101a33'],
    ],
    fog: { color: '#1d2f66', near: 170, far: 330 },
    sun: { color: '#dce8ff', intensity: 1.9 },
    hemi: { sky: '#8fb0ff', ground: '#0a1024', intensity: 0.42 },
    backdrop: { sun: '#e8f2ff', halo: '#5b7fd0', arc: '#9fb8e8', planet: '#2a4a8a' },
    colors: {
      road: '#1b2340',
      kerb: '#c8d4ea',
      deck: '#2a3557',
      edge: '#7fd0ff',
      lane: '#eaf4ff',
      accent: '#c8d4ea',
      accentGlow: '#ffb02e',
    },
    facades: ['#3a4a72', '#5a4a6e', '#2f5a6e', '#6e5a4a', '#44557d', '#3f6a72'],
    props: {
      // A catwalk in vacuum with holes in it. No kerb, no deck, no ground.
      road: 'catwalk',
      powers: ['magnet', 'fizz', 'syrup'],
      obstacleKit: { barrier: 'crate', gate: 'beam', block: 'container' },
      arches: 'gantry', archEvery: 26, archTint: ['#7fd0ff', '#ffb02e'],
      lampEvery: 0, streetEvery: 0, billboardChance: 0.2,
      palmChance: 0, podChance: 0.7, stallChance: 0,
      skylineChance: 0.9, backRowChance: 0.5, waterSides: false, waterRoad: false,
      lotMin: 8, lotMax: 16, towerStacks: [2, 3], feature: 'gap',
      cargoChance: 0.8,
    },
  },

  {
    id: 'arcade',
    name: 'THE ARCADE',
    subtitle: 'YOU ARE THE BALL',
    mechanic: 'Chain the bumpers. Nothing else keeps the bar alive here.',
    introduces: 'static',
    built: true,
    length: 2200,
    track: 'audio/electronicore-finale.mp3',
    physics: { startSpeed: 22, maxSpeed: 46, speedRamp: 0.26 },
    sky: [
      [0.00, '#0a0320'], [0.28, '#2a0a55'], [0.5, '#6a12a0'],
      [0.68, '#c81ec8'], [0.84, '#ff4ad8'], [1.00, '#1a0533'],
    ],
    fog: { color: '#6a12a0', near: 150, far: 300 },
    sun: { color: '#ffd6ff', intensity: 1.5 },
    hemi: { sky: '#ff86ff', ground: '#14042a', intensity: 0.48 },
    backdrop: { sun: '#fff0ff', halo: '#ff2ee0', arc: '#a04ae0', planet: '#4a1080' },
    colors: {
      road: '#1c0a34',
      kerb: '#ffe14a',
      deck: '#2c0f52',
      edge: '#00e5ff',
      lane: '#ffe14a',
      accent: '#ff2ee0',
      accentGlow: '#ffe14a',
    },
    facades: ['#3a1060', '#52157a', '#2a0c4a', '#6a1a92', '#1f0940', '#45126a'],
    props: {
      road: 'street',
      walls: true,
      // Every block in the authored phrases becomes a bumper, and the bar
      // burns fast enough that ignoring them is not a strategy.
      bumpers: true,
      drain: 1.7,
      // Twice the usual gap between checkpoints: the bumper chain has to be
      // what bridges them, otherwise the RELAY does it for you.
      relayEvery: 6,
      // The Arcade had the Ring's three forms exactly, so the loudest zone in
      // the game was furnished by the tutorial. Its blocks become bumpers, so
      // `crane` is only ever seen where a bumper would be wrong.
      powers: ['double', 'fizz', 'static'],
      obstacleKit: { barrier: 'cabinet', gate: 'marquee', block: 'crane' },
      arches: 'round', archEvery: 12, archTint: ['#ff2ee0', '#00e5ff', '#ffe14a'],
      lampEvery: 9, streetEvery: 9, billboardChance: 1,
      palmChance: 0, podChance: 0.2, stallChance: 0.3,
      skylineChance: 0.9, backRowChance: 0.7, waterSides: false, waterRoad: false,
      lotMin: 5, lotMax: 11, towerStacks: [2, 4], feature: null,
    },
  },

  {
    id: 'heights',
    name: 'THE HEIGHTS',
    subtitle: 'ABOVE THE WEATHER',
    mechanic: 'The deck is missing. Be in a lane that still exists.',
    introduces: 'cream',
    built: true,
    // Shorter and slower. It was the longest zone in the game bar the finale,
    // run on the narrowest road, with the drop on both sides.
    length: 2600,
    track: 'audio/the-heights.mp3',
    physics: { maxSpeed: 34, speedRamp: 0.18 },
    sky: [
      [0.00, '#2c6fd0'], [0.24, '#7fb8f0'], [0.44, '#cfe8ff'],
      [0.60, '#ffe6f2'], [0.78, '#ffd0e4'], [1.00, '#ffffff'],
    ],
    fog: { color: '#dceaff', near: 190, far: 360 },
    sun: { color: '#ffffff', intensity: 2.9 },
    hemi: { sky: '#ffffff', ground: '#9fc0e8', intensity: 0.66 },
    backdrop: { sun: '#ffffff', halo: '#ffd9ee', arc: '#dceaff', planet: '#a8c8f0' },
    colors: {
      road: '#5a6f9e',
      kerb: '#ffffff',
      deck: '#b9cbe8',
      edge: '#ff7ac6',
      lane: '#ffffff',
      accent: '#ffffff',
      accentGlow: '#ff7ac6',
    },
    facades: ['#ffffff', '#eaf2ff', '#ffe6f2', '#dcecff', '#fff4e8', '#e8e0ff'],
    props: {
      // A bare bridge, narrower than a street, with nothing at the sides.
      // deckHalf and edgeX are a pair: the drop has to be where it looks.
      road: 'skybridge',
      deckHalf: 3.9,
      // The zone is a bridge, so its obstacles are bridge. The crane beam it
      // used to run is the object the code itself calls the ugliest in the
      // game on this palette, and a white gate against a white sky needs
      // diagonals to survive at all.
      powers: ['magnet', 'syrup', 'cream'],
      obstacleKit: { barrier: 'cable', gate: 'strut', block: 'pylon' },
      arches: 'none', archEvery: 0, archTint: ['#ff7ac6', '#ffffff'],
      lampEvery: 0, streetEvery: 0, billboardChance: 0,
      palmChance: 0, podChance: 0.2, stallChance: 0,
      skylineChance: 0.3, backRowChance: 0.2, waterSides: false, waterRoad: false,
      lotMin: 14, lotMax: 24, towerStacks: [3, 5], feature: 'hole',
      cloudChance: 1,
    },
  },

  {
    id: 'vault',
    name: 'THE VAULT',
    subtitle: 'SEALED TRANSIT TUBE',
    mechanic: 'You fly. Up and down pick an altitude, not a jump.',
    built: true,
    length: 2600,
    track: 'audio/neon-tears-in-the-void.mp3',
    physics: { startSpeed: 22, maxSpeed: 50, speedRamp: 0.3 },
    sky: [
      [0.00, '#0a0614'], [0.4, '#160c28'], [0.7, '#2a1450'], [1.00, '#08040f'],
    ],
    fog: { color: '#1a1030', near: 90, far: 210 },
    sun: { color: '#dcd0ff', intensity: 1.5 },
    hemi: { sky: '#b09fff', ground: '#0a0614', intensity: 0.4 },
    backdrop: { sun: '#1a1030', halo: '#1a1030', arc: '#1a1030', planet: '#120a22' },
    colors: {
      road: '#211538',
      kerb: '#8a7fc0',
      deck: '#2e1f4d',
      edge: '#8f6fff',
      lane: '#e8dcff',
      accent: '#c0a8ff',
      accentGlow: '#00e5ff',
    },
    facades: ['#2e1f4d', '#3a2560', '#241a44', '#422a6e', '#1e1436', '#352060'],
    props: {
      // A sealed tube: walls and a ceiling. With no sky and no skyline the
      // only thing left to read is the track, which changes everything.
      road: 'tube',
      powers: ['double', 'magnet', 'static'],
      // No obstacleKit, on purpose. In a flight zone every obstacle in every
      // pattern is a `panel` — buildChunk rewrites them all to panelSpec — so
      // a kit here is read by nothing at all. It used to name three borrowed
      // forms and made this zone look like it had a family. Its family is the
      // grid.
      arches: 'none', archEvery: 0, archTint: ['#00e5ff', '#8f6fff'],
      lampEvery: 0, streetEvery: 0, billboardChance: 0,
      palmChance: 0, podChance: 0, stallChance: 0,
      skylineChance: 0, backRowChance: 0, waterSides: false, waterRoad: false,
      lotMin: 6, lotMax: 10, towerStacks: [1, 2], feature: null,
      // The whole zone is the mechanic: a 3x3 grid of lanes and altitudes.
      flight: true,
    },
  },

  {
    id: 'foundry',
    name: 'THE BOTTLING PLANT',
    subtitle: 'WHERE THE SODA IS MADE',
    mechanic: 'Capping hammers on a beat. Slide under, or wait for the lift.',
    built: true,
    length: 2300,
    track: 'audio/sugar-crash-core.mp3',
    // Ralentie et raccourcie. La mecanique est du TIMING : a 46 m/s une tete
    // visible a soixante metres ne laisse qu une seconde pour lire sa phase et
    // engager une glissade, ce qui transforme un test de rythme en test de
    // reflexes. Une zone de rythme doit laisser le temps de choisir.
    physics: { startSpeed: 18, maxSpeed: 32, speedRamp: 0.14 },
    // Blown plastic and backlit drink: the light comes from below and behind,
    // so the horizon is the brightest thing and nothing on screen is black.
    sky: [
      [0.00, '#7a1fa0'], [0.22, '#e02f97'], [0.40, '#ff5cae'],
      [0.50, '#ffb3dc'], [0.60, '#ff6fb8'], [1.00, '#7a2a9a'],
    ],
    fog: { color: '#ff8fcb', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.25 },
    hemi: { sky: '#ffe3f3', ground: '#c86ad0', intensity: 0.6 },
    backdrop: { sun: '#fffafd', halo: '#ff8cc8', arc: '#ffe0f2', planet: '#c98bff' },
    colors: {
      road: '#ff4f9f',         // the lake
      kerb: '#e6d4ff',         // middle mattress
      deck: '#c3a2ff',         // outer mattresses
      edge: '#38e0c4',
      lane: '#8a5fe0',         // the welds between two cells
      accent: '#ffd1ea',
      accentGlow: '#ff2e88',
    },
    // Flavours, in order: cherry, grape, blue raspberry, mint, cream, lemon.
    facades: ['#ff2f6d', '#7a35e8', '#2f7bff', '#2fd9b4', '#fff0f8', '#ffd23a'],
    props: {
      road: 'plant',
      soda: true,
      // 5 was set when the mechanic was a charge tax and the zone needed the
      // distance to make that tax bite. The hammers are not a tax — they are a
      // timing test that kills outright — so the spacing goes back down. Two
      // sources of pressure at once is how a zone stops being about its own
      // idea and starts being about the bar.
      relayEvery: 4,
      
      drain: 1.3,
      powers: ['fizz', 'syrup', 'cream'],
      obstacleKit: { barrier: 'sixpack', gate: 'fillpipe', block: 'bottle' },
      arches: 'none', archEvery: 0, archTint: ['#ff2e93', '#6ff0d4'],
      lampEvery: 0, streetEvery: 0, billboardChance: 0,
      palmChance: 0, podChance: 0, stallChance: 0,
      skylineChance: 0, backRowChance: 0, waterSides: false, waterRoad: false,
      lotMin: 10, lotMax: 18, towerStacks: [2, 3], feature: 'press',
    },
  },

  {
    id: 'storm',
    name: 'THE STORM',
    subtitle: 'AIRBORNE CHAOS',
    mechanic: 'The wreckage is in the air. Dodge it while you are up there.',
    built: true,
    length: 2600,
    track: 'audio/airborne-chaos.mp3',
    // Every other zone keeps the danger on the floor, so this one puts it
    // overhead and makes you live up there. Gravity at 0.40 buys 1.68 s of
    // hangtime, long enough for a mid-flight decision to be a decision; the
    // speed cap keeps a jump to ~37 m against a 48 m chunk, so a drift is
    // never something you were already committed to before you could see it.
    physics: { gravityScale: 0.40, maxSpeed: 22, speedRamp: 0.15 },
    sky: [
      [0.00, '#0a0618'], [0.24, '#1e1040'], [0.44, '#3d1e70'],
      [0.62, '#7a3ba8'], [0.80, '#ff7ad0'], [1.00, '#160a2e'],
    ],
    fog: { color: '#3d1e70', near: 150, far: 300 },
    sun: { color: '#ffd8f4', intensity: 1.8 },
    hemi: { sky: '#b07aff', ground: '#0e0620', intensity: 0.48 },
    backdrop: { sun: '#ffe8fa', halo: '#ff5ac8', arc: '#8a5ad0', planet: '#2e1a5a' },
    colors: {
      road: '#191030',
      kerb: '#c8b0e8',
      deck: '#251848',
      // Mint, but dark mint. The first pass used #5ce8d0 for both the edge and
      // the glow: high-luminance on an emissive channel, spread along every
      // lane line and both deck lips at once, which bloom turned into a solid
      // white sheet across the middle of the screen. The hue is the same, the
      // luminance is roughly halved, and that is the whole fix.
      edge: '#2f9e8a',
      lane: '#c9b4e8',
      accent: '#ff5ac8',
      accentGlow: '#2fa892',
    },
    facades: ['#3a2468', '#52306e', '#2a2a5e', '#6a3a78', '#34265c', '#472a6a'],
    props: {
      road: 'street',
      storm: true,
      powers: ['magnet', 'static', 'cream'],
      obstacleKit: { barrier: 'hoard', gate: 'skywalk', block: 'mast' },
      // Sparse on purpose. At one gantry every 12 m the mint emissive stacked
      // into a solid wall of light the moment she was airborne and looking
      // along the road, which is exactly when she needs to read a drift.
      arches: 'gantry', archEvery: 24, archTint: ['#ff5ac8', '#b07aff'],
      lampEvery: 20, streetEvery: 10, billboardChance: 0.4,
      palmChance: 0, podChance: 0.5, stallChance: 0,
      skylineChance: 0.9, backRowChance: 0.7, waterSides: false, waterRoad: false,
      lotMin: 6, lotMax: 12, towerStacks: [2, 4], feature: 'deck',
    },
  },

  {
    id: 'heartline',
    name: 'THE HEARTLINE',
    subtitle: 'GLITCH HEART, ALL PINK',
    mechanic: 'The road actually turns, and it throws you wide. Pick your lane before the corner.',
    built: true,
    length: 2800,
    track: 'audio/glitch-heart-2000.mp3',
    // Fast, but not the finale. The corner is a margin tax rather than an
    // obstacle, so the speed has to leave time to read one coming. At
    // `curveRate: 2.2` the bend has a 460 m wavelength: a corner every ~11 s
    // off the line and every ~6 s at 36. Often enough to be the zone, far
    // enough apart that each one is still a decision.
    physics: { startSpeed: 20, maxSpeed: 36, speedRamp: 0.2 },
    // The Ring is pastel and The Sugar Flats is pink sand under mint. This is
    // the saturated version of the same hue: a magenta dusk with the light
    // kept low, because the whole zone is pink and pink at high luminance is
    // just white with a tint.
    sky: [
      [0.00, '#2b0636'], [0.26, '#6e0a5e'], [0.46, '#c4157e'],
      [0.64, '#ff3f97'], [0.82, '#ff8fc8'], [1.00, '#ffd0e6'],
    ],
    fog: { color: '#ff8fc8', near: 170, far: 340 },
    sun: { color: '#fff0f6', intensity: 2.2 },
    hemi: { sky: '#ffc2e2', ground: '#48114a', intensity: 0.46 },
    backdrop: { sun: '#fff6fa', halo: '#ff3f97', arc: '#ffb3e0', planet: '#a8248c' },
    colors: {
      // The road is the one surface that has to BE pink, because it is a third
      // of the screen and the zone is called what it is called.
      //
      // Pick it far lighter than it should look. The toon ramp lands the road
      // on a low step and roughly halves it: a white road renders mid-grey, so
      // the first two passes here (#3a0f38, then #7a2a63) both arrived as a
      // black tarmac stripe down the middle of the one pink zone in the game.
      // Isolation test if it ever looks wrong again: set this to #ffffff and
      // capture — grey means the value arrives and the choice is too dark.
      road: '#e06aa8',
      kerb: '#ffe0f2',
      deck: '#8e2a6e',
      edge: '#ff4fa3',
      lane: '#fff0fa',
      accent: '#ffb3e0',
      accentGlow: '#e0247e',
    },
    facades: ['#ff8fd0', '#c46bd6', '#ff6fa8', '#e8b0ff', '#ffc2e2', '#a8489e'],
    props: {
      road: 'street',
      // Its own family, not a borrowed one. A zone whose obstacles come from
      // other zones is a repaint however good its palette is, so the bend gets
      // the furniture of a bend: kerb teeth on the apex, a timing arch light
      // enough not to fight the swing of the road, and a gumball machine,
      // which is the only sphere in the game and the most on-brief object in
      // it. `slab` in particular is built from pal.road at 2.4x and clips to
      // white on a road this light.
      powers: ['double', 'fizz', 'syrup'],
      obstacleKit: { barrier: 'kerbstack', gate: 'scanner', block: 'gumball' },
      // The arches ARE the corner. A bend drawn only in the road surface is
      // read late, because the road is mostly below the horizon; a line of
      // arches swinging across the screen is visible from the far end of the
      // chunk, which is where the lane decision has to be made.
      arches: 'round', archEvery: 16, archTint: ['#ff2e93', '#ff8fd0', '#e8b0ff'],
      lampEvery: 10, streetEvery: 14, billboardChance: 0.6,
      palmChance: 0.3, podChance: 0.4, stallChance: 0.2,
      skylineChance: 0.85, backRowChance: 0.7, waterSides: false, waterRoad: false,
      // The mechanic. `curve` is roughly double the strongest zone before it,
      // `curveRate` shortens the wavelength from ~1000 m to ~460 m so a run is
      // a sequence of corners rather than one long lean, and `drift` is the
      // part that is not a lie told to the eye — see `_curve()` in game.js.
      curve: 0.0024, curveRate: 2.2, drift: 0.85,
      lotMin: 7, lotMax: 14, towerStacks: [2, 4], feature: null,
    },
  },

  {
    id: 'split',
    name: 'THE SPLIT',
    subtitle: 'TWO ROADS, NEITHER OF THEM KIND',
    mechanic: 'The road splits. You commit on one side of the wall, and live with it.',
    built: true,
    length: 3000,
    track: 'audio/glitch-heart-dark.mp3',
    physics: { startSpeed: 20, maxSpeed: 34, speedRamp: 0.2 },
    // Dark, but pink-dark, not grey-dark. The lyrics went sombre and the
    // palette follows them; the game does not. There is no light mechanic
    // here, nothing is hidden, and every hazard is as readable as it is
    // everywhere else. The night is the mood, not the difficulty.
    sky: [
      [0.00, '#100418'], [0.24, '#2e0a3e'], [0.46, '#5e1152'],
      [0.66, '#9c1a5e'], [0.84, '#d4407e'], [1.00, '#f090b4'],
    ],
    fog: { color: '#7a1a54', near: 150, far: 300 },
    sun: { color: '#ffdcea', intensity: 1.9 },
    hemi: { sky: '#c46b9e', ground: '#1a0620', intensity: 0.44 },
    backdrop: { sun: '#ffe6f0', halo: '#d4407e', arc: '#8e3a86', planet: '#3a0c3e' },
    colors: {
      // Lighter than it reads written down, for the reason THE HEARTLINE
      // documents: the toon ramp roughly halves the road surface.
      road: '#8e3a70',
      kerb: '#e8b8d4',
      deck: '#5e2050',
      edge: '#ff4f8f',
      lane: '#ffd8ea',
      accent: '#ff2e7a',
      accentGlow: '#b83a9e',
    },
    facades: ['#3a1038', '#5e1a4e', '#2a0c30', '#74246a', '#1e0824', '#48144a'],
    props: {
      road: 'street',
      feature: 'fork',
      // Its own family too: the furniture of a junction that stopped working.
      // Road barrels chained across the lane, a signal bridge with its heads
      // hung low and one lamp still lit, and the control cabin nobody came
      // back to. Each branch then keeps the family and changes its colours,
      // because two branches that swap obstacle sets read as two zones spliced
      // together rather than as one road that divided.
      powers: ['magnet', 'cream', 'static'],
      obstacleKit: { barrier: 'barrels', gate: 'signal', block: 'booth' },
      // The two tints are the branches' own colours, and forkGates() reads
      // them straight out of this list: the gate over each branch is lit in
      // the colour that branch's road then keeps.
      arches: 'gantry', archEvery: 22, archTint: ['#ff2e7a', '#3ad0c8'],
      lampEvery: 12, streetEvery: 12, billboardChance: 0.5,
      palmChance: 0, podChance: 0.4, stallChance: 0.3,
      skylineChance: 0.9, backRowChance: 0.75, waterSides: false, waterRoad: false,
      curve: 0.0006,
      lotMin: 6, lotMax: 12, towerStacks: [3, 5],
      /**
       * The fork.
       *
       * Neither branch is the good one, and that is the entire requirement. If
       * one is simply better the wall stops being a decision and becomes a
       * lane change you have to remember the answer to.
       *
       * RED is faster and more expensive: a higher ceiling, and charge burning
       * nearly half again as quickly, so it pays in distance and costs in
       * clock. TEAL is slower and cheap, which is the road you take when the
       * bar is low and the next checkpoint is not close.
       *
       * They also look nothing alike, because half the variant pool is built
       * from each. That half is the branch's, obstacles included.
       */
      fork: {
        branches: [
          {
            label: 'RED LINE',
            colors: { edge: '#ff4f8f', accent: '#ff2e7a', accentGlow: '#c8206a' },
            play: { maxSpeed: 40, drain: 1.4 },
          },
          {
            label: 'COLD LINE',
            colors: { edge: '#3ad0c8', accent: '#2ea8a0', accentGlow: '#1e7e84' },
            play: { maxSpeed: 30, drain: 0.8 },
          },
        ],
      },
    },
  },

  {
    id: 'stack',
    name: 'THE STACK',
    subtitle: 'THREE ROADS, ONE OVER THE OTHER',
    mechanic: 'Three roads stacked. Up and down move you a whole floor, whenever you want.',
    built: true,
    length: 2600,
    track: 'audio/static.mp3',
    // Up and down are the floor, so there is no jump and no slide here, the
    // same trade THE VAULT makes for its altitudes. It buys the zone a second
    // free axis, and it is the only reason the vertical is hers rather than
    // something the terrain hands her at a ramp.
    //
    // Fast, and it can afford to be. 19 to 33 was set when the answer to a row
    // might have been a lane change and the reading distance mattered; the
    // answer is now one gesture off a sign lit 24 m out, which is the same
    // decision at any speed. Slow was not tension, it was just slow.
    physics: { startSpeed: 24, maxSpeed: 44, speedRamp: 0.26 },
    floors: true,
    // NOT THE STORM'S VIOLET. The first pass was a dark violet city lit with
    // magenta and cyan, which is The Storm's palette with the accents swapped,
    // and at speed two dark violet zones are one zone. This is the other
    // reading of the word static: dead phosphor. Near-black, acid green, and
    // the courier's pink is the only warm thing on screen, which is the first
    // time in the game she is the brightest object rather than part of the
    // colour scheme.
    sky: [
      [0.00, '#04070a'], [0.22, '#0a1410'], [0.46, '#16301a'],
      [0.64, '#2f5c1e'], [0.82, '#77b02c'], [1.00, '#d2e8a0'],
    ],
    fog: { color: '#1c3a1c', near: 150, far: 320 },
    sun: { color: '#eaffd0', intensity: 1.8 },
    hemi: { sky: '#9ed86a', ground: '#060a06', intensity: 0.5 },
    backdrop: { sun: '#f2ffd8', halo: '#8fdc3a', arc: '#5a8f30', planet: '#0e1a0e' },
    colors: {
      // Three surfaces are on screen at once, so the road has to be a clear mid
      // tone: the floor above reads as a soffit against it and the floor below
      // as a cutting. Light, because the toon ramp halves it.
      road: '#6f8a52',
      kerb: '#cfe0a8',
      deck: '#2c3a24',
      // The two sign colours, and the only two hues the zone has. Green is up
      // and pale is down; nothing else on the road is allowed to be either.
      edge: '#9dff2e',
      lane: '#e8ffc8',
      accent: '#f0ffd0',
      accentGlow: '#7fd41e',
    },
    facades: ['#0e1a0e', '#16240f', '#0a120a', '#1e3014', '#060c06', '#122008'],
    props: {
      road: 'street',
      floors: true,
      // Its own family: dead broadcast hardware. A dish is the only concave
      // barrier in the game, the monitors the only gate built as a grid, and
      // the transformer a stack of fins. All three were chosen to survive being
      // seen from another floor, which here is most of the time.
      powers: ['syrup', 'cream', 'magnet'],
      obstacleKit: { barrier: 'dish', gate: 'monitors', block: 'transformer' },
      // No arches: they would land inside the road above.
      arches: 'none', archEvery: 0, archTint: ['#9dff2e', '#f0ffd0'],
      lampEvery: 0, streetEvery: 12, billboardChance: 0.5,
      palmChance: 0, podChance: 0.35, stallChance: 0,
      skylineChance: 0.9, backRowChance: 0.75, waterSides: false, waterRoad: false,
      lotMin: 8, lotMax: 16, towerStacks: [3, 5], feature: null,
    },
  },

  {
    id: 'core',
    name: 'THE CORE',
    subtitle: 'TERMINAL DESCENT',
    mechanic: 'Down, and only down. Every colour, every verb, and faster.',
    built: true,
    length: 3600,
    track: 'audio/the-core.mp3',
    // Eased. It was the fastest zone in the game, ramping hardest, on a road
    // that gains you speed for free as it falls — three multipliers stacked on
    // the one level that also throws every other zone's mechanic at you. The
    // finale should be the hardest, not a different kind of game.
    physics: { startSpeed: 22, maxSpeed: 44, speedRamp: 0.24 },
    // The Core and The Market were both a dark city lit by warm neon, amber on
    // one side and orange on the other, and at speed they read as the same
    // place. The Market keeps the warmth; the Core goes cold. Same darkness,
    // opposite temperature, and the red is now reserved for danger instead of
    // being the whole picture.
    // The lighting is zone-level, not per chunk, so it colours every pastel in
    // the medley. The cold reactor light this zone used to have turned all of
    // them grey — a rainbow lit by one blue lamp is a blue picture. Neutral
    // and bright, so each chunk's own colour is what you see.
    sky: [
      [0.00, '#0a0018'], [0.20, '#3d0a6e'], [0.40, '#a815b0'],
      [0.58, '#ff2ea0'], [0.76, '#ff8a3a'], [1.00, '#00e5c8'],
    ],
    // Pulled in and pinked. The fog colour IS the far half of the screen, so
    // a desaturated one greys the picture no matter what the geometry is
    // painted with — which is where the last of the grey was coming from.
    fog: { color: '#ff8fd0', near: 120, far: 260 },
    // 2.8 was too much: it put the colour back but burned every pale surface,
    // so the road read white and the roadside props became one undifferentiated
    // mass. Brightness is not saturation — the colour has to come from the
    // paint, not from the lamp.
    sun: { color: '#fff4e6', intensity: 1.9 },
    hemi: { sky: '#ffd0ea', ground: '#2a1c48', intensity: 0.5 },
    backdrop: { sun: '#fffaf0', halo: '#ff9ec4', arc: '#c9a8ff', planet: '#6ad0c0' },
    colors: {
      road: '#1a1230',
      kerb: '#e8d4f0',
      deck: '#2e2050',
      edge: '#5fc8b0',
      lane: '#f0e0ff',
      accent: '#ff5ac8',
      accentGlow: '#4aa8c8',
    },
facades: ['#16203a', '#1d2b48', '#101a30', '#243352', '#0e1728', '#1a2440'],
    props: {
      road: 'street',
      walls: true,
      powers: ['magnet', 'double', 'fizz'],
      obstacleKit: { barrier: 'slab', gate: 'pipe', block: 'press' },
      arches: 'gantry', archEvery: 14, archTint: ['#ff5a1a', '#ff2e5a', '#ffd98a'],
      lampEvery: 8, streetEvery: 7, billboardChance: 0.9,
      palmChance: 0, podChance: 0.3, stallChance: 0.4,
      skylineChance: 1, backRowChance: 0.9, waterSides: false, waterRoad: false,
      // THE PERPETUAL DESCENT IS OFF, AND UNSOLVED.
      //
      // `drop` fed a constant gradient into the bend shader and its CPU
      // mirror. Three attempts, all of them wrong in a different way:
      //   - 0.055 was three degrees, a car park ramp: correct arithmetic, no
      //     visible slope at all;
      //   - measured from world z instead of from the player, it sheared the
      //     whole scene about the origin, so everything behind the camera
      //     reared up as two grey walls that filled half the screen;
      //   - measured from the player and steepened to seventeen degrees, my
      //     own captures showed a clean pink sky and a falling road, and the
      //     player still reported grey, no descent, a camera too close and
      //     unplayable obstacle spacing.
      //
      // That last point is the important one: my verification says one thing
      // and the screen says another, and until that gap is understood there is
      // no basis for a fourth attempt. Flat plays; broken does not. The
      // machinery is intact — `uDrop` in materials.js and its mirror in
      // hillAt/slopeAt — so re-enabling it is one value, once the reason my
      // captures disagreed with the game has actually been found.
      drop: 0.22, curve: 0.00085, slopePull: 44, overspeed: 10,
      // Each chunk is a slice of another zone. The Core keeps its own physics
      // — its speed envelope is its identity — and borrows everything else.
      medley: true,
      lotMin: 5, lotMax: 9, towerStacks: [3, 5], feature: null,
    },
  },
];

export const DEFAULT_ZONE = ZONES[0];

export function getZone(id) {
  return ZONES.find((z) => z.id === id) || DEFAULT_ZONE;
}
