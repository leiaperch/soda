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
      [0.00, '#101a6e'], [0.22, '#2f52d8'], [0.40, '#7fb2ff'],
      [0.50, '#f2f7ff'], [0.60, '#ffa8dc'], [1.00, '#4a3ac0'],
    ],
    fog: { color: '#a8c8ff', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.25 },
    hemi: { sky: '#f0f6ff', ground: '#8a90e0', intensity: 0.6 },
    studio: ['#ffffff', '#cfdcff', '#5a5ad0'],
    backdrop: { sun: '#fffafd', halo: '#7fb2ff', arc: '#e8f0ff', planet: '#ff4fa8' },
    colors: {
      road: '#ff3a92',
      kerb: '#e6edfb',
      deck: '#8fa8f0',
      edge: '#3fe0ff',
      lane: '#8fa6e6',
      accent: '#c8ff3a',
      accentGlow: '#ff2f96',
    },
    facades: ['#ff2f8e', '#ff8a2a', '#22d0ff', '#7a5cff', '#e3ebfa', '#c8ff3a'],
    props: {
      decor: 'ring', soda: true,
      powers: [],
      obstacleKit: {
        barrier: ['roadblock', 'joypad', 'discs'],
        gate: ['satellite', 'shades', 'clamshell'],
        block: ['sodacan', 'flipphone', 'player'],
      },
      archTint: ['#ff2f96', '#22d0ff', '#7a5cff'],
      curve: 0.00030,
      feature: null,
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
      [0.00, '#003a8c'], [0.22, '#0a86e0'], [0.40, '#5fd4ff'],
      [0.50, '#f4fbff'], [0.60, '#ffb060'], [1.00, '#0a5f9a'],
    ],
    fog: { color: '#8fdcff', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.25 },
    hemi: { sky: '#f0fbff', ground: '#4aa8e0', intensity: 0.6 },
    studio: ['#ffffff', '#b0e8ff', '#0a78b8'],
    backdrop: { sun: '#fffafd', halo: '#5fd4ff', arc: '#f0faff', planet: '#ff7a1a' },
    colors: {
      road: '#00a6e0',
      kerb: '#e6f4fb',
      deck: '#9fd8ee',
      edge: '#d8ff3a',
      lane: '#ffffff',
      accent: '#ff7a1a',
      accentGlow: '#ff5a1e',
    },
    facades: ['#ff7a1a', '#0a9cff', '#a8f02a', '#ff2f7a', '#e3f0fa', '#e0ff3a'],
    props: {
      decor: 'shore', soda: true,
      // Open sea: no kerb, no deck, no rail, no lamps. Everything that made it
      // read as "a road with water on it" is simply not emitted.
      powers: ['magnet'],
      obstacleKit: {
        barrier: ['dolphin', 'boombox', 'cassette'],
        gate: ['surfboard', 'shades', 'array'],
        block: ['highball', 'subwoofer', 'player'],
      },
      archTint: ['#3fe0ff'],
      // The swell is no longer a chunk feature: it moves, so it lives on the
      // track rather than in the geometry. `feature: null` leaves the chunks
      // to the obstacles alone.
      movingSwell: true,
      feature: null,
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
      [0.00, '#140a4a'], [0.22, '#5a1a9a'], [0.40, '#ff4a4a'],
      [0.50, '#ffdcae'], [0.60, '#ffa860'], [1.00, '#6a2a80'],
    ],
    fog: { color: '#ffbc90', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.25 },
    hemi: { sky: '#fff4e8', ground: '#c08090', intensity: 0.6 },
    studio: ['#ffffff', '#ffd8c0', '#b8583a'],
    backdrop: { sun: '#fffafd', halo: '#ff9a6a', arc: '#ffe8d0', planet: '#22e0d0' },
    colors: {
      road: '#ff7a2a',
      kerb: '#dcd4f0',
      deck: '#a89ae0',
      edge: '#22e0d0',
      lane: '#8a90b8',
      accent: '#ffc81e',
      accentGlow: '#ff2f8e',
    },
    facades: ['#ff6a1e', '#ff2f8e', '#14d8c8', '#8a5cff', '#e8ecf6', '#ffd21e'],
    props: {
      decor: 'dunes', soda: true,
      powers: ['magnet', 'double'],
      // The one thing no other zone has: the road actually goes up and down.
      hill: 4.6,
      // Its own landforms, not the Shore's. A sea boulder, a fishing net and a
      // half-sunk hull standing in a desert was the loudest possible sign that
      // this zone was the previous one repainted.
      obstacleKit: {
        barrier: ['sneaker', 'discs', 'cassette'],
        gate: ['trafficlight', 'marquee', 'shades'],
        block: ['gaspump', 'monitors', 'flipphone'],
      },
      archTint: ['#22e0d0', '#ff6a1e'],
      curve: 0.00046,
      feature: null,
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
      [0.00, '#05051a'], [0.22, '#101048'], [0.40, '#3a1a8a'],
      [0.50, '#ff2f8e'], [0.60, '#7a1a7a'], [1.00, '#0a0a2e'],
    ],
    fog: { color: '#5a1f8a', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 0.85 },
    hemi: { sky: '#c8d0ff', ground: '#3a2a8a', intensity: 0.52 },
    studio: ['#e8ecff', '#7a7aff', '#1a1a6a'],
    backdrop: { sun: '#fffafd', halo: '#5a1a8a', arc: '#22e0ff', planet: '#ff9a1e' },
    colors: {
      road: '#6a0f2e',
      kerb: '#6a4af0',
      deck: '#ff2f8e',
      edge: '#ff9a1e',
      lane: '#8f9ce0',
      accent: '#22e0ff',
      accentGlow: '#ff1f7a',
    },
    facades: ['#c01f3a', '#ff1f6a', '#5a3cff', '#1fc8ff', '#dfe4f6', '#d0ff2a'],
    props: {
      decor: 'market', soda: true,
      powers: ['magnet', 'double', 'fizz'],
      obstacleKit: {
        barrier: ['basket', 'cassette', 'joypad'],
        gate: ['opensign', 'marquee', 'clamshell'],
        block: ['machine', 'flipphone', 'subwoofer'],
      },
      archTint: ['#ff1f7a', '#ff9a1e', '#22e0ff'],
      feature: 'rail',
    },
  },

  {
    id: 'greenhouse',
    name: 'THE GREENHOUSE',
    subtitle: 'THE BIODOME WENT FERAL',
    mechanic: 'Hedges block every lane. Only a lit pad clears them, and it keeps changing lane.',
    introduces: 'syrup',
    built: true,
    length: 2100,
    track: 'audio/glitter-and-grit.mp3',
    // Speed is capped because the pad-to-hedge distance is fixed: too fast and
    // you reach the hedge before the boosted arc has lifted you over it.
    // At 28 the arc is 4.0 m high at the hedge against a 3.2 m hedge.
    physics: { gravityScale: 0.72, maxSpeed: 28, speedRamp: 0.18 },
    sky: [
      [0.00, '#002a30'], [0.22, '#04705c'], [0.40, '#3fd88a'],
      [0.50, '#eaffd8'], [0.60, '#a0f0b8'], [1.00, '#0a5a50'],
    ],
    fog: { color: '#9aeab8', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.25 },
    hemi: { sky: '#f4fff0', ground: '#4ab080', intensity: 0.6 },
    studio: ['#ffffff', '#d0f8c0', '#1a9a6a'],
    backdrop: { sun: '#fffafd', halo: '#7ff0a0', arc: '#f0fff0', planet: '#ff4fae' },
    colors: {
      road: '#3fd03a',
      kerb: '#e4f2ea',
      deck: '#a8dcb8',
      edge: '#ff4fae',
      lane: '#6fc08a',
      accent: '#e6ff2a',
      accentGlow: '#ff2f96',
    },
    facades: ['#9cf01e', '#14d0a8', '#ff5fb0', '#1f9a5a', '#e4f2ee', '#e6ff2a'],
    props: {
      drain: 1.35,
      decor: 'greenhouse', soda: true,
      powers: ['fizz', 'double', 'syrup'],
      obstacleKit: {
        barrier: ['wateringcan', 'joypad', 'boombox'],
        gate: ['flowerbox', 'array', 'clamshell'],
        block: ['jug', 'player', 'monitors'],
        hedge: ['boxhedge', 'terrarium', 'bottlewall'],
      },
      // A glass vault over the track and beds spilling onto the kerb: the
      // silhouette has to change, not just the colour.
      archTint: ['#9cf01e', '#14d0a8', '#ff5fb0'],
      feature: 'spring',
    },
  },

  {
    id: 'docks',
    name: 'THE DOCKS',
    subtitle: 'ZERO-G CARGO YARD',
    mechanic: 'The catwalk runs out. Jump the short gaps, ride the crates across the wide ones.',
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
      [0.00, '#060a2e'], [0.22, '#152a7a'], [0.40, '#3a5ae0'],
      [0.50, '#9fd0ff'], [0.60, '#3a5ad0'], [1.00, '#101a5a'],
    ],
    fog: { color: '#3f62d8', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 0.95 },
    hemi: { sky: '#b0ccff', ground: '#2a3a9a', intensity: 0.6 },
    studio: ['#f0f8ff', '#90b8ff', '#1a30a8'],
    backdrop: { sun: '#fffafd', halo: '#3a5ae0', arc: '#9fd0ff', planet: '#d8643a' },
    colors: {
      road: '#1f4fd8',
      kerb: '#b8ccf4',
      deck: '#6a90ea',
      edge: '#ff9a1e',
      lane: '#c0d4ff',
      accent: '#dff0ff',
      accentGlow: '#ff9a1e',
    },
    facades: ['#ff8a1e', '#2f7bff', '#6fd8ff', '#e0502a', '#e3ecfa', '#ffc81e'],
    props: {
      decor: 'docks', soda: true,
      // A catwalk in vacuum with holes in it. No kerb, no deck, no ground.
      powers: ['magnet', 'fizz', 'syrup'],
      obstacleKit: {
        barrier: ['rolled', 'boombox', 'discs'],
        gate: ['container', 'array', 'marquee'],
        block: ['keg', 'subwoofer', 'monitors'],
      },
      archTint: ['#7fd0ff', '#ffb02e'],
      feature: 'gap',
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
      [0.00, '#08022a'], [0.22, '#1a0a6a'], [0.40, '#5a14d0'],
      [0.50, '#ff3fe0'], [0.60, '#4a12a0'], [1.00, '#10043a'],
    ],
    fog: { color: '#5a1ad0', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 0.85 },
    hemi: { sky: '#d8d0ff', ground: '#3a1a9a', intensity: 0.52 },
    studio: ['#f0ecff', '#8a80ff', '#2a1490'],
    backdrop: { sun: '#fffafd', halo: '#5a14d0', arc: '#00e5ff', planet: '#c8ff1e' },
    colors: {
      road: '#3a12b0',
      kerb: '#00b8f0',
      deck: '#7a3cff',
      edge: '#00e5ff',
      lane: '#a8b0ff',
      accent: '#c8ff1e',
      accentGlow: '#ff1fd0',
    },
    facades: ['#7a2aff', '#0a9cff', '#ff1f7a', '#a8ff1e', '#e4e4fa', '#ffd81e'],
    props: {
      decor: 'arcade', soda: true,
      // Every block in the authored phrases becomes a bumper, and the bar
      // burns fast enough that ignoring them is not a strategy.
      bumpers: true,
      drain: 1.7,
      // One chunk more than the usual gap between checkpoints: the bumper
      // chain is what bridges it.
      relayEvery: 4,
      // The Arcade had the Ring's three forms exactly, so the loudest zone in
      // the game was furnished by the tutorial. Its blocks become bumpers, so
      // `crane` is only ever seen where a bumper would be wrong.
      powers: ['double', 'fizz', 'static'],
      obstacleKit: {
        barrier: ['critters', 'joypad', 'cassette'],
        gate: ['controls', 'marquee', 'clamshell'],
        block: ['cabinet', 'flipphone', 'player'],
      },
      archTint: ['#ff1fd0', '#00e5ff', '#c8ff1e'],
      feature: null,
    },
  },

  {
    id: 'heights',
    name: 'THE HEIGHTS',
    subtitle: 'ABOVE THE WEATHER',
    mechanic: 'Panels are missing and the gusts move you a lane. Slide to hold yours.',
    introduces: 'cream',
    built: true,
    // Shorter and slower. It was the longest zone in the game bar the finale,
    // run on the narrowest road, with the drop on both sides.
    length: 2600,
    track: 'audio/the-heights.mp3',
    physics: { maxSpeed: 34, speedRamp: 0.18 },
    sky: [
      [0.00, '#0a3ac8'], [0.22, '#2a86ff'], [0.40, '#86ccff'],
      [0.50, '#ffffff'], [0.60, '#d0e4ff'], [1.00, '#9ac4ff'],
    ],
    fog: { color: '#a8d0ff', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.25 },
    hemi: { sky: '#f4faff', ground: '#7aa8f0', intensity: 0.6 },
    studio: ['#ffffff', '#c0dcff', '#4a7ae8'],
    backdrop: { sun: '#fffafd', halo: '#c0e0ff', arc: '#ffffff', planet: '#ff3f9e' },
    colors: {
      road: '#9fd0ff',
      kerb: '#e6eefa',
      deck: '#6a9cf4',
      edge: '#ff3f9e',
      lane: '#6f9ce0',
      accent: '#ff8a2a',
      accentGlow: '#ff2f96',
    },
    facades: ['#1f86ff', '#ff3f9e', '#14d8dc', '#7a6aff', '#e8eefa', '#c8ff3a'],
    props: {
      decor: 'heights', soda: true,
      // A bare bridge, narrower than a street, with nothing at the sides.
      // deckHalf and edgeX are a pair: the drop has to be where it looks.
      deckHalf: 3.9,
      // The zone is a bridge, so its obstacles are bridge. The crane beam it
      // used to run is the object the code itself calls the ugliest in the
      // game on this palette, and a white gate against a white sky needs
      // diagonals to survive at all.
      powers: ['magnet', 'syrup', 'cream'],
      obstacleKit: {
        barrier: ['suitcase', 'discs', 'boombox'],
        gate: ['cablecar', 'shades', 'array'],
        block: ['airballoon', 'player', 'monitors'],
      },
      archTint: ['#ff3f9e', '#14d8dc'],
      feature: 'hole',
    },
  },

  {
    id: 'vault',
    name: 'THE VAULT',
    subtitle: 'SEALED TRANSIT TUBE',
    mechanic: 'You fly. Follow the hoops: the current speeds you up while you hold its line.',
    built: true,
    length: 2600,
    track: 'audio/neon-tears-in-the-void.mp3',
    physics: { startSpeed: 22, maxSpeed: 45, speedRamp: 0.3 },
    sky: [
      [0.00, '#140a4a'], [0.22, '#2a1a8a'], [0.40, '#5a3af0'],
      [0.50, '#8a6aff'], [0.60, '#2a1a7a'], [1.00, '#140a4a'],
    ],
    fog: { color: '#3a24b0', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 0.95 },
    hemi: { sky: '#d0c4ff', ground: '#4a30c0', intensity: 0.6 },
    studio: ['#e8ecff', '#8a90ff', '#2a1ab0'],
    backdrop: { sun: '#fffafd', halo: '#5a3af0', arc: '#8a6aff', planet: '#8a3cf0' },
    colors: {
      road: '#4f2fd0',
      kerb: '#e0d4ff',
      deck: '#a890ff',
      edge: '#00e5ff',
      lane: '#8a6af0',
      accent: '#ff5ac0',
      accentGlow: '#ff2ea0',
    },
    facades: ['#4a4af0', '#ff2f9e', '#1fc8ff', '#7a3cf0', '#dde4fa', '#c8ff3a'],
    props: {
      drain: 1.45,
      decor: 'vault', soda: true,
      // A sealed tube: walls and a ceiling. With no sky and no skyline the
      // only thing left to read is the track, which changes everything.
      powers: ['double', 'magnet', 'static'],
      // In a flight zone buildChunk turns every obstacle into a `panel`.
      obstacleKit: { panel: ['handheld', 'envelope', 'telly', 'tape'] },
      archTint: ['#00e5ff', '#8f6fff'],
      feature: null,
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
      [0.00, '#14127a'], [0.22, '#4a54e0'], [0.40, '#a0a8ff'],
      [0.50, '#f6f4ff'], [0.60, '#ffb0dc'], [1.00, '#5a50c8'],
    ],
    fog: { color: '#d4daff', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.25 },
    hemi: { sky: '#f4f4ff', ground: '#8a80d8', intensity: 0.6 },
    studio: ['#ffffff', '#d0d8ff', '#5a58c8'],
    backdrop: { sun: '#fffafd', halo: '#a0a8ff', arc: '#f0f0ff', planet: '#ff2f8e' },
    colors: {
      road: '#ff2470',         // the lake
      kerb: '#e6ebfa',         // middle deck
      deck: '#b0bdec',         // outer decks
      edge: '#14d8c0',
      lane: '#8a98dc',         // the joints between two plates
      accent: '#ffd21e',
      accentGlow: '#ff1f7a',
    },
    // Flavours, in order: cherry, grape, blue raspberry, mint, silver, lemon.
    facades: ['#ff1f5a', '#6a2aff', '#1f7aff', '#00c8a0', '#e4eaf8', '#ffd21e'],
    props: {
      decor: 'plant', soda: true,
      // 5 was set when the mechanic was a charge tax and the zone needed the
      // distance to make that tax bite. The hammers are not a tax — they are a
      // timing test that kills outright — so the spacing goes back down. Two
      // sources of pressure at once is how a zone stops being about its own
      // idea and starts being about the bar.
      relayEvery: 4,
      
      drain: 1.3,
      powers: ['fizz', 'syrup', 'cream'],
      obstacleKit: {
        barrier: ['sixpack', 'boombox', 'joypad'],
        gate: ['wrench', 'marquee', 'shades'],
        block: ['bottle', 'monitors', 'subwoofer'],
      },
      archTint: ['#ff1f7a', '#14d8c0'],
      feature: 'press',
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
      [0.00, '#0a0a3a'], [0.22, '#2a2a9a'], [0.40, '#6a5ae8'],
      [0.50, '#e0e4ff'], [0.60, '#8a8aff'], [1.00, '#1a1a6a'],
    ],
    fog: { color: '#8a8af0', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.0 },
    hemi: { sky: '#e8ecff', ground: '#4a40b0', intensity: 0.6 },
    studio: ['#f4f6ff', '#a8b0ff', '#3a30b0'],
    backdrop: { sun: '#fffafd', halo: '#6a5ae8', arc: '#e0e4ff', planet: '#22f0d0' },
    colors: {
      road: '#4a1ad0',
      kerb: '#ccd2f4',
      deck: '#8088e0',
      edge: '#22f0d0',
      lane: '#c0c8ff',
      accent: '#d0ff2a',
      accentGlow: '#ff2fd0',
    },
    facades: ['#6a22e8', '#ff2fb0', '#14c8d8', '#5a6aff', '#e2e8fa', '#e6ff2a'],
    props: {
      decor: 'storm', soda: true,
      storm: true,
      powers: ['magnet', 'static', 'cream'],
      obstacleKit: {
        barrier: ['cones', 'discs', 'cassette'],
        gate: ['thundercloud', 'array', 'clamshell'],
        block: ['phonebooth', 'subwoofer', 'flipphone'],
      },
      // Sparse on purpose. At one gantry every 12 m the mint emissive stacked
      // into a solid wall of light the moment she was airborne and looking
      // along the road, which is exactly when she needs to read a drift.
      archTint: ['#ff2fd0', '#7a6aff'],
      feature: 'deck',
    },
  },

  {
    id: 'heartline',
    name: 'THE HEARTLINE',
    subtitle: 'GLITCH HEART, ALL PINK',
    mechanic: 'The bends throw you into the next lane. The cells are on the inside.',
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
      [0.00, '#10042c'], [0.22, '#4a0f8c'], [0.40, '#c81a9c'],
      [0.50, '#ffc8ee'], [0.60, '#ff5ab4'], [1.00, '#2a1270'],
    ],
    fog: { color: '#c45ad0', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.25 },
    hemi: { sky: '#fff0f8', ground: '#b060b0', intensity: 0.6 },
    studio: ['#ffffff', '#ffd0e4', '#b02a80'],
    backdrop: { sun: '#fffafd', halo: '#ff4f9a', arc: '#ffe8f2', planet: '#ff6a2a' },
    colors: {
      road: '#d80a4a',
      kerb: '#d8d4f4',
      deck: '#9a86e0',
      edge: '#ff6a2a',
      lane: '#6a50c0',
      accent: '#ff7a2a',
      accentGlow: '#ff0f6a',
    },
    facades: ['#ff1f5a', '#ff6a2a', '#ff4fc0', '#8a3aff', '#ece8f6', '#ffd24a'],
    props: {
      decor: 'heartline', soda: true,
      // Its own family, not a borrowed one. A zone whose obstacles come from
      // other zones is a repaint however good its palette is, so the bend gets
      // the furniture of a bend: kerb teeth on the apex, a timing arch light
      // enough not to fight the swing of the road, and a gumball machine,
      // which is the only sphere in the game and the most on-brief object in
      // it. `slab` in particular is built from pal.road at 2.4x and clips to
      // white on a road this light.
      powers: ['double', 'fizz', 'syrup'],
      obstacleKit: {
        barrier: ['sweethearts', 'cassette', 'joypad'],
        gate: ['loveletter', 'clamshell', 'shades'],
        block: ['flask', 'flipphone', 'player'],
      },
      // The arches ARE the corner. A bend drawn only in the road surface is
      // read late, because the road is mostly below the horizon; a line of
      // arches swinging across the screen is visible from the far end of the
      // chunk, which is where the lane decision has to be made.
      archTint: ['#ff0f6a', '#ff4fc0', '#8a3aff'],
      // The mechanic. `curve` is roughly double the strongest zone before it,
      // `curveRate` shortens the wavelength from ~1000 m to ~460 m so a run is
      // a sequence of corners rather than one long lean, and `drift` is the
      // part that is not a lie told to the eye — see `_curve()` in game.js.
      curve: 0.0024, curveRate: 2.2, drift: 1.3,
      feature: null,
    },
  },

  {
    id: 'split',
    name: 'THE SPLIT',
    subtitle: 'TWO ROADS, NEITHER OF THEM KIND',
    mechanic: 'Left is fast and full of cells. Right is calm and poor. The wall between them is final.',
    built: true,
    length: 3000,
    track: 'audio/glitch-heart-dark.mp3',
    physics: { startSpeed: 20, maxSpeed: 34, speedRamp: 0.2 },
    // Dark, but pink-dark, not grey-dark. The lyrics went sombre and the
    // palette follows them; the game does not. There is no light mechanic
    // here, nothing is hidden, and every hazard is as readable as it is
    // everywhere else. The night is the mood, not the difficulty.
    sky: [
      [0.00, '#140a3a'], [0.22, '#5a1a6a'], [0.40, '#ff5a6a'],
      [0.50, '#fff4f0'], [0.60, '#8fe4f4'], [1.00, '#0a4a7a'],
    ],
    fog: { color: '#e4e0f4', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.1 },
    hemi: { sky: '#f8f8ff', ground: '#7078c0', intensity: 0.6 },
    studio: ['#ffffff', '#e4e8f8', '#6068c8'],
    backdrop: { sun: '#fffafd', halo: '#ff8a8a', arc: '#e8f4ff', planet: '#14c0e0' },
    colors: {
      road: '#c04a80',
      kerb: '#e8ecf8',
      deck: '#f0b8d8',
      edge: '#ffe0a0',
      lane: '#a0a8cc',
      accent: '#ff8fb0',
      accentGlow: '#ff4f8f',
    },
    facades: ['#ff2a3a', '#ff7a1e', '#14c0e0', '#4a7aff', '#e6ecf8', '#ffc81e'],
    props: {
      decor: 'split', soda: true,
      feature: 'fork',
      // Its own family too: the furniture of a junction that stopped working.
      // Road barrels chained across the lane, a signal bridge with its heads
      // hung low and one lamp still lit, and the control cabin nobody came
      // back to. Each branch then keeps the family and changes its colours,
      // because two branches that swap obstacle sets read as two zones spliced
      // together rather than as one road that divided.
      powers: ['magnet', 'cream', 'static'],
      obstacleKit: {
        barrier: ['battery', 'discs', 'boombox'],
        gate: ['magnet', 'marquee', 'array'],
        block: ['icepop', 'monitors', 'player'],
      },
      // The two tints are the branches' own colours, and forkGates() reads
      // them straight out of this list: the gate over each branch is lit in
      // the colour that branch's road then keeps.
      archTint: ['#ff2a4a', '#14c0e0'],
      curve: 0.0006,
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
            play: { maxSpeed: 40, drain: 1.7 },
            props: { cellRate: 1.5 },
          },
          {
            label: 'COLD LINE',
            colors: { edge: '#3ad0c8', accent: '#2ea8a0', accentGlow: '#1e7e84' },
            play: { maxSpeed: 28, drain: 1.1 },
            props: { cellRate: 0.34 },
          },
        ],
      },
    },
  },

  {
    id: 'stack',
    name: 'THE STACK',
    subtitle: 'THREE ROADS, ONE OVER THE OTHER',
    mechanic: 'Three roads stacked, and one keeps filling with soda. Up and down change road.',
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
      [0.00, '#04301a'], [0.22, '#1a8a3a'], [0.40, '#9cf04a'],
      [0.50, '#fbfff0'], [0.60, '#d8ffb0'], [1.00, '#0a5a2a'],
    ],
    fog: { color: '#8fd860', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.1 },
    hemi: { sky: '#f4ffe0', ground: '#5aa83a', intensity: 0.6 },
    studio: ['#ffffff', '#d0f0b0', '#2a8a3a'],
    backdrop: { sun: '#fffafd', halo: '#7fd83a', arc: '#f4ffc0', planet: '#6fae1e' },
    colors: {
      road: '#b8f03a',
      kerb: '#e2eedc',
      deck: '#a2e83c',
      edge: '#2fe05a',
      lane: '#3fae2a',
      accent: '#ff7a2e',
      accentGlow: '#8fe01e',
    },
    facades: ['#9cf02e', '#3fd04a', '#ffe83a', '#18b85a', '#f8ffe8', '#ff9a2e'],
    props: {
      drain: 1.6,
      decor: 'stack', soda: true,
      floors: true,
      // Its own family: dead broadcast hardware. A dish is the only concave
      // barrier in the game, the monitors the only gate built as a grid, and
      // the transformer a stack of fins. All three were chosen to survive being
      // seen from another floor, which here is most of the time.
      powers: ['syrup', 'cream', 'magnet'],
      obstacleKit: {
        barrier: ['floppies', 'boombox', 'cassette'],
        gate: ['keyboard', 'clamshell', 'marquee'],
        block: ['microscope', 'player', 'monitors'],
      },
      // No arches: they would land inside the road above.
      archTint: ['#9dff2e', '#f0ffd0'],
      feature: null,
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
      [0.00, '#0a0a4a'], [0.22, '#3a3ad0'], [0.40, '#8ab0ff'],
      [0.50, '#f4f8ff'], [0.60, '#ffb0dc'], [1.00, '#4a3ac0'],
    ],
    fog: { color: '#d4e0ff', near: 70, far: 330 },
    bloom: { strength: 0.32, radius: 0.5, threshold: 1.35 },
    sun: { color: '#fff4fa', intensity: 1.2 },
    hemi: { sky: '#f4f6ff', ground: '#8080d8', intensity: 0.6 },
    studio: ['#ffffff', '#d4dcff', '#5a50c8'],
    backdrop: { sun: '#fffafd', halo: '#8ab0ff', arc: '#f0f4ff', planet: '#c8ff3a' },
    colors: {
      road: '#ff5fa8',
      kerb: '#fff0e8',
      deck: '#ffc0e0',
      edge: '#5fe8d0',
      lane: '#ff8ac8',
      accent: '#ffe07a',
      accentGlow: '#ff3fb0',
    },
    facades: ['#ff3f7a', '#8a5af0', '#3fb8ff', '#3fe0b0', '#fff4ee', '#ffd84a'],
    props: {
      soda: true,
      powers: ['magnet', 'double', 'fizz'],
      archTint: ['#ff5a1a', '#ff2e5a', '#ffd98a'],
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
      padReach: 14.3,
      feature: null,
    },
  },
];

export const DEFAULT_ZONE = ZONES[0];

export function getZone(id) {
  return ZONES.find((z) => z.id === id) || DEFAULT_ZONE;
}
