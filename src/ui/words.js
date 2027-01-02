/**
 * What the game tells her to do, in the language of the phone. Names of places,
 * drinks and tricks stay as they are; instructions have to be understood.
 */
const FR = typeof navigator !== 'undefined' && /^fr/i.test(navigator.language || '');

/** The eight orders `Game._cue()` can give: arrow angle in degrees, then the words. */
export const CUES = {
  jump: [0, 'JUMP', 'SAUTE'],
  double: [0, 'JUMP ×2', 'SAUTE ×2'],
  slide: [180, 'SLIDE', 'GLISSE'],
  left: [-90, 'LEFT', 'À GAUCHE'],
  right: [90, 'RIGHT', 'À DROITE'],
  up: [0, 'GO UP', 'MONTE'],
  down: [180, 'GO DOWN', 'DESCENDS'],
};

const RULES_FR = {
  ring: 'Trois voies. Saute, glisse, change de voie.',
  shore: 'La vague arrive par derrière. Saute quand elle passe.',
  dunes: 'Tu ralentis en montée, tu accélères en descente.',
  market: 'Saute sur les rails et reste dessus.',
  greenhouse: 'Les haies bloquent tout. Prends le tremplin allumé.',
  docks: 'Saute les petits trous. Pour les grands, atterris sur une caisse.',
  arcade: 'Rentre dans les bumpers : ils rechargent ta jauge.',
  heights: 'Évite les trous. Glisse quand le vent souffle.',
  vault: 'Tu voles. Passe dans les anneaux pour accélérer.',
  foundry: 'Glisse sous les marteaux, ou change de voie.',
  storm: 'Le tremplin te lance en haut. Évite les débris en l’air.',
  heartline: 'Reste à l’intérieur des virages pour accélérer.',
  split: 'À gauche, rapide et risqué. À droite, calme.',
  stack: 'Trois routes. Monte ou descends pour fuir l’inondation.',
  mall: 'Tapis vert : plus vite. Tapis rouge : change de voie.',
  rink: 'Reste dans ta voie pour prendre de l’élan. En changer le casse.',
  flume: 'La route tombe. En bas, évite les obstacles.',
  club: 'Laser en bas : saute. Laser en haut : glisse.',
  gumball: 'Grands trous : saute, puis saute encore en l’air.',
  desktop: 'Une fenêtre se pose devant toi : change de voie.',
  pocket: 'Aucun RELAY. Ramasse les cellules pour survivre.',
  bluescreen: 'Le plantage te suit. Saute et tape en l’air pour le repousser.',
  core: 'Ça descend, de plus en plus vite. Tu connais tout.',
};

const TOASTS_FR = {
  'HIT THE LIT PAD — THE GREY ONE IS DEAD': 'PRENDS LE TREMPLIN ALLUMÉ',
  'LAND ON A CRATE': 'ATTERRIS SUR UNE CAISSE',
  'LEFT IS FAST — RIGHT IS CALM': 'GAUCHE RAPIDE — DROITE CALME',
  'CHAIN THE BUMPERS': 'RENTRE DANS LES BUMPERS',
  'DODGE LATE TO CATCH THE SLIPSTREAM': 'ESQUIVE TARD POUR ACCÉLÉRER',
  'TAP IN THE AIR TO SPIN': 'TAPE EN L’AIR POUR TOURNER',
  'CAN READY — DOUBLE TAP': 'CANETTE PRÊTE — TAPE 2 FOIS',
  'CAN READY': 'CANETTE PRÊTE',
  'GUST AHEAD — SLIDE TO HOLD YOUR LANE': 'RAFALE — GLISSE POUR TENIR',
  'LAND ON THE UPPER DECK': 'ATTERRIS SUR LE PONT',
  'THE FLOOR IS GONE': 'PLUS DE SOL',
  'HUG THE INSIDE': 'RESTE À L’INTÉRIEUR',
  'STAY IN THE CURRENT': 'RESTE DANS LE COURANT',
  'HOLD YOUR LANE': 'RESTE DANS TA VOIE',
  'BEHIND YOU — DO TRICKS': 'IL TE RATTRAPE — FAIS DES FIGURES',
  'WAVE — JUMP': 'VAGUE — SAUTE',
  'THE SWELL CATCHES YOU FROM BEHIND': 'LA VAGUE ARRIVE PAR DERRIÈRE',
  'MISSED IT': 'RATÉ',
  'NO DECK': 'TOMBÉE',
  'BLOWN OFF': 'EMPORTÉE',
  CLIPPED: 'TOUCHÉ',
  'YOU DID NOT CHOOSE': 'TU N’AS PAS CHOISI',
  'LOW ROAD IS FLOODING': 'ROUTE DU BAS INONDÉE',
  'MIDDLE ROAD IS FLOODING': 'ROUTE DU MILIEU INONDÉE',
  'TOP ROAD IS FLOODING': 'ROUTE DU HAUT INONDÉE',
  CRASH: 'CHOC',
};

const LABELS_FR = { GLIDE: 'ÉLAN', CRASH: 'PLANTAGE' };

export const ruleOf = (zone) => (FR && RULES_FR[zone.id]) || zone.mechanic;
export const say = (text) => (FR && TOASTS_FR[text]) || text;
export const labelOf = (text) => (FR && LABELS_FR[text]) || text;
export const cueOf = (key) => { const [turn, en, fr] = CUES[key]; return { turn, text: FR ? fr : en }; };
export const unlockHint = (name) => (FR ? `Termine ${name} pour ouvrir` : `Clear ${name} to unlock`);

/** The three lines of the title screen, written in the page in both languages. */
export function localise(doc) {
  if (FR) for (const node of doc.querySelectorAll('[data-fr]')) node.innerHTML = node.dataset.fr;
}
