import type { CardDef, CardInstance, Effect, EnemyDef, MapNode, RelicDef, RelicId } from './types';

export const CARDS: Record<string, CardDef> = {
  strike: {
    id: 'strike',
    name: 'Griffe',
    description: 'Inflige 6 dégâts.',
    cost: 1,
    type: 'attack',
    rarity: 'basic',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 6 }],
    icon: 'claw'
  },
  guard: {
    id: 'guard',
    name: 'Garde',
    description: 'Gagne 5 Armure.',
    cost: 1,
    type: 'skill',
    rarity: 'basic',
    target: 'none',
    effects: [{ kind: 'block', value: 5 }],
    icon: 'shield'
  },
  firebolt: {
    id: 'firebolt',
    name: 'Boule de poils',
    description: 'Inflige 10 dégâts.',
    cost: 1,
    type: 'attack',
    rarity: 'uncommon',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 10 }],
    icon: 'hairball'
  },
  heavy: {
    id: 'heavy',
    name: 'Coup de patte',
    description: 'Inflige 14 dégâts.',
    cost: 2,
    type: 'attack',
    rarity: 'uncommon',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 14 }],
    icon: 'axe'
  },
  quick: {
    id: 'quick',
    name: 'Frappe éclair',
    description: 'Inflige 4 dégâts. Pioche 1 carte.',
    cost: 0,
    type: 'attack',
    rarity: 'common',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 4 }, { kind: 'draw', value: 1 }],
    icon: 'daggers'
  },
  volley: {
    id: 'volley',
    name: 'Pluie de griffes',
    description: 'Inflige 3 dégâts 3 fois.',
    cost: 2,
    type: 'attack',
    rarity: 'uncommon',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 3, times: 3 }],
    icon: 'arrows'
  },
  fortify: {
    id: 'fortify',
    name: 'Fourrure durcie',
    description: 'Gagne 10 Armure.',
    cost: 1,
    type: 'skill',
    rarity: 'uncommon',
    target: 'none',
    effects: [{ kind: 'block', value: 10 }],
    icon: 'shield'
  },
  siphon: {
    id: 'siphon',
    name: 'Lait de vie',
    description: 'Inflige 5 dégâts. Soigne 3 PV.',
    cost: 1,
    type: 'attack',
    rarity: 'rare',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 5 }, { kind: 'heal', value: 3 }],
    icon: 'chalice'
  },
  rally: {
    id: 'rally',
    name: 'Rugissement',
    description: 'Gagne 2 Force.',
    cost: 1,
    type: 'power',
    rarity: 'uncommon',
    target: 'none',
    effects: [{ kind: 'strength', value: 2 }],
    icon: 'banner'
  },
  blink: {
    id: 'blink',
    name: 'Esquive',
    description: 'Gagne 4 Armure. Pioche 2 cartes.',
    cost: 1,
    type: 'skill',
    rarity: 'common',
    target: 'none',
    effects: [{ kind: 'block', value: 4 }, { kind: 'draw', value: 2 }],
    icon: 'wind'
  },
  bloodPact: {
    id: 'bloodPact',
    name: 'Pacte rouge',
    description: 'Perds 3 PV. Gagne 2 Énergie. Pioche 1 carte.',
    cost: 0,
    type: 'skill',
    rarity: 'rare',
    target: 'none',
    effects: [{ kind: 'loseHp', value: 3 }, { kind: 'energy', value: 2 }, { kind: 'draw', value: 1 }],
    icon: 'drop',
    exhaust: true
  },
  storm: {
    id: 'storm',
    name: 'Tempête de griffes',
    description: 'Inflige 6 dégâts à tous les ennemis.',
    cost: 2,
    type: 'attack',
    rarity: 'rare',
    target: 'none',
    effects: [{ kind: 'damageAll', value: 6 }],
    icon: 'storm'
  },
  bulwark: {
    id: 'bulwark',
    name: 'Mur de fourrure',
    description: 'Gagne 14 Armure et 1 Force.',
    cost: 2,
    type: 'power',
    rarity: 'rare',
    target: 'none',
    effects: [{ kind: 'block', value: 14 }, { kind: 'strength', value: 1 }],
    icon: 'wall'
  },
  mend: {
    id: 'mend',
    name: 'Soin apaisant',
    description: 'Soigne 6 PV. Pioche 1 carte.',
    cost: 1,
    type: 'skill',
    rarity: 'uncommon',
    target: 'none',
    effects: [{ kind: 'heal', value: 6 }, { kind: 'draw', value: 1 }],
    icon: 'heart'
  },
  sunder: {
    id: 'sunder',
    name: 'Griffe perforante',
    description: 'Inflige 5 dégâts. Applique 2 Vulnérabilité.',
    cost: 1,
    type: 'attack',
    rarity: 'uncommon',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 5 }, { kind: 'vulnerable', value: 2 }],
    icon: 'axe'
  },
  haste: {
    id: 'haste',
    name: 'Rapidité',
    description: 'Pioche 2 cartes. Élimine.',
    cost: 0,
    type: 'skill',
    rarity: 'common',
    target: 'none',
    effects: [{ kind: 'draw', value: 2 }],
    icon: 'wind',
    exhaust: true
  },
  warCry: {
    id: 'warCry',
    name: 'Cri de guerre',
    description: 'Gagne 6 Armure et 1 Force.',
    cost: 1,
    type: 'power',
    rarity: 'common',
    target: 'none',
    effects: [{ kind: 'block', value: 6 }, { kind: 'strength', value: 1 }],
    icon: 'banner'
  },
  hex: {
    id: 'hex',
    name: 'Malédiction',
    description: 'Injouable. Encombre ta main.',
    cost: 1,
    type: 'curse',
    rarity: 'curse',
    target: 'none',
    effects: [],
    icon: 'eye'
  },
  wound: {
    id: 'wound',
    name: 'Blessure',
    description: 'Injouable. Encombre ta main.',
    cost: 1,
    type: 'curse',
    rarity: 'curse',
    target: 'none',
    effects: [{ kind: 'addCurse', value: 1 }],
    icon: 'wound'
  }
};

export const REWARD_CARD_IDS = ['firebolt', 'heavy', 'quick', 'volley', 'fortify', 'siphon', 'rally', 'blink', 'bloodPact', 'storm', 'bulwark', 'mend', 'sunder', 'haste', 'warCry'];

export const ENEMIES: Record<string, EnemyDef> = {
  goblin: {
    id: 'goblin',
    name: 'Rat des égouts',
    kind: 'goblin',
    maxHp: 18,
    pattern: [
      { kind: 'attack', value: 6, text: 'Attaque 6' },
      { kind: 'attack', value: 4, times: 2, text: 'Attaque 4 ×2' },
      { kind: 'defend', value: 5, text: 'Gagne 5 Armure' }
    ]
  },
  skeleton: {
    id: 'skeleton',
    name: 'Rat osseux',
    kind: 'skeleton',
    maxHp: 26,
    pattern: [
      { kind: 'attack', value: 8, text: 'Attaque 8' },
      { kind: 'defend', value: 6, text: 'Gagne 6 Armure' },
      { kind: 'attack', value: 11, text: 'Attaque 11' }
    ]
  },
  slime: {
    id: 'slime',
    name: 'Rat gluant',
    kind: 'slime',
    maxHp: 22,
    pattern: [
      { kind: 'attack', value: 5, text: 'Attaque 5' },
      { kind: 'debuff', value: 1, status: 'weak', text: 'Applique 1 Faiblesse' },
      { kind: 'attack', value: 8, text: 'Attaque 8' }
    ]
  },
  wraith: {
    id: 'wraith',
    name: 'Rat fantôme',
    kind: 'wraith',
    maxHp: 30,
    pattern: [
      { kind: 'attackDebuff', value: 7, status: 'weak', text: 'Attaque 7 · Faiblesse' },
      { kind: 'defend', value: 8, text: 'Gagne 8 Armure' },
      { kind: 'attack', value: 12, text: 'Attaque 12' }
    ]
  },
  knight: {
    id: 'knight',
    name: 'Chevalier rat',
    kind: 'knight',
    maxHp: 58,
    pattern: [
      { kind: 'attack', value: 12, text: 'Attaque 12' },
      { kind: 'buff', value: 2, text: 'Gagne 2 Force' },
      { kind: 'attack', value: 7, times: 2, text: 'Attaque 7 ×2' }
    ]
  },
  boss: {
    id: 'boss',
    name: 'Le Roi-Rat des égouts',
    kind: 'boss',
    maxHp: 130,
    pattern: [
      { kind: 'attack', value: 9, times: 2, text: 'Attaque 9 ×2' },
      { kind: 'attackDebuff', value: 8, status: 'vulnerable', text: 'Attaque 8 · Vulnérabilité' },
      { kind: 'buff', value: 3, text: 'Gagne 3 Force' },
      { kind: 'attack', value: 20, text: 'Attaque 20' }
    ]
  }
};

export const RELICS: Record<RelicId, RelicDef> = {
  ember: { id: 'ember', name: 'Anneau de braise', description: 'Gagne +1 Énergie chaque tour.', icon: 'flame' },
  aegis: { id: 'aegis', name: 'Éclat d’Aegis', description: 'Commence chaque combat avec 8 Armure.', icon: 'shield' },
  chalice: { id: 'chalice', name: 'Calice de sang', description: 'Soigne 4 PV après chaque combat.', icon: 'chalice' },
  fang: { id: 'fang', name: 'Croc de serpent', description: 'Les attaques infligent +2 dégâts.', icon: 'fang' },
  hourglass: { id: 'hourglass', name: 'Sablier creux', description: 'Pioche 1 carte supplémentaire chaque tour.', icon: 'hourglass' },
  iron: { id: 'iron', name: 'Cœur de fer', description: 'Gagne +12 PV maximum et soigne 12 PV.', icon: 'heart' }
};

export const MAP_FLOORS: MapNode[][] = [
  [
    { id: 'crypt', floor: 0, type: 'combat', name: 'Entrée des égouts', subtitle: 'Deux rats gardent le passage.', enemies: ['goblin', 'goblin'] },
    { id: 'collapsed', floor: 0, type: 'combat', name: 'Galerie effondrée', subtitle: 'Un rat osseux se réveille.', enemies: ['skeleton'] }
  ],
  [
    { id: 'gallery', floor: 1, type: 'combat', name: 'Galerie inondée', subtitle: 'Quelque chose bouge dans l’eau.', enemies: ['slime', 'slime'] },
    { id: 'sentinel', floor: 1, type: 'elite', name: 'Chœur des os', subtitle: 'Une rencontre élite.', enemies: ['skeleton', 'wraith'] }
  ],
  [
    { id: 'camp', floor: 2, type: 'camp', name: 'Camp des chats', subtitle: 'Repose-toi, forge ou purge une carte.', enemies: [] },
    { id: 'vault', floor: 2, type: 'treasure', name: 'Coffre aux reliques', subtitle: 'Réclame une relique ancienne.', enemies: [] }
  ],
  [
    { id: 'knight', floor: 3, type: 'elite', name: 'Chapelle du chevalier', subtitle: 'Le Chevalier rat t’attend.', enemies: ['knight'] },
    { id: 'circle', floor: 3, type: 'combat', name: 'Cercle des sorcières', subtitle: 'Un fantôme et ses sbires.', enemies: ['wraith', 'goblin'] }
  ],
  [
    { id: 'rest', floor: 4, type: 'camp', name: 'Dernier refuge', subtitle: 'Prépare-toi pour le cœur du donjon.', enemies: [] },
    { id: 'cache', floor: 4, type: 'treasure', name: 'Cache maudite', subtitle: 'La puissance a un prix.', enemies: [] }
  ],
  [
    { id: 'heart', floor: 5, type: 'boss', name: 'Cœur du donjon', subtitle: 'Mets fin à cette descente.', enemies: ['boss'] }
  ]
];

export function makeCard(defId: string, upgraded = false, uid = `${defId}-${Math.random().toString(36).slice(2, 10)}`): CardInstance {
  return { uid, defId, upgraded };
}

export function effectValue(effect: Effect, upgraded: boolean): number {
  if (!upgraded) return effect.value;
  switch (effect.kind) {
    case 'damage':
    case 'damageAll':
    case 'block':
      return effect.value + 3;
    case 'heal':
      return effect.value + 2;
    case 'strength':
      return effect.value + 1;
    case 'loseHp':
      return Math.max(1, effect.value - 1);
    default:
      return effect.value;
  }
}

export function describeCard(def: CardDef, upgraded = false): string {
  if (def.type === 'curse') return def.description;
  return def.effects.map((effect) => {
    const value = effectValue(effect, upgraded);
    const times = effect.times && effect.times > 1 ? ` ×${effect.times}` : '';
    switch (effect.kind) {
      case 'damage':
        return `Inflige ${value} dégâts${times}.`;
      case 'damageAll':
        return `Inflige ${value} dégâts à tous les ennemis.`;
      case 'block':
        return `Gagne ${value} Armure.`;
      case 'heal':
        return `Soigne ${value} PV.`;
      case 'energy':
        return `Gagne ${value} Énergie.`;
      case 'draw':
        return `Pioche ${value} carte${value === 1 ? '' : 's'}.`;
      case 'strength':
        return `Gagne ${value} Force.`;
      case 'loseHp':
        return `Perds ${value} PV.`;
      case 'weak':
        return `Applique ${value} Faiblesse.`;
      case 'vulnerable':
        return `Applique ${value} Vulnérabilité.`;
      case 'addCurse':
        return `Ajoute ${value} malédiction à ta défausse.`;
    }
  }).join(' ');
}

export function cardName(card: CardInstance): string {
  const def = CARDS[card.defId];
  return `${def.name}${card.upgraded ? '+' : ''}`;
}
