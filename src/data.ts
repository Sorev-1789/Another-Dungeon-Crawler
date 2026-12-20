import type { CardDef, CardInstance, Effect, EnemyDef, MapNode, RelicDef, RelicId } from './types';

export const CARDS: Record<string, CardDef> = {
  strike: {
    id: 'strike',
    name: 'Strike',
    description: 'Deal 6 damage.',
    cost: 1,
    type: 'attack',
    rarity: 'basic',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 6 }],
    icon: 'sword'
  },
  guard: {
    id: 'guard',
    name: 'Guard',
    description: 'Gain 5 Block.',
    cost: 1,
    type: 'skill',
    rarity: 'basic',
    target: 'none',
    effects: [{ kind: 'block', value: 5 }],
    icon: 'shield'
  },
  firebolt: {
    id: 'firebolt',
    name: 'Firebolt',
    description: 'Deal 10 damage.',
    cost: 1,
    type: 'attack',
    rarity: 'uncommon',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 10 }],
    icon: 'flame'
  },
  heavy: {
    id: 'heavy',
    name: 'Heavy Slash',
    description: 'Deal 14 damage.',
    cost: 2,
    type: 'attack',
    rarity: 'uncommon',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 14 }],
    icon: 'axe'
  },
  quick: {
    id: 'quick',
    name: 'Quick Cut',
    description: 'Deal 4 damage. Draw 1 card.',
    cost: 0,
    type: 'attack',
    rarity: 'common',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 4 }, { kind: 'draw', value: 1 }],
    icon: 'daggers'
  },
  volley: {
    id: 'volley',
    name: 'Volley',
    description: 'Deal 3 damage 3 times.',
    cost: 2,
    type: 'attack',
    rarity: 'uncommon',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 3, times: 3 }],
    icon: 'arrows'
  },
  fortify: {
    id: 'fortify',
    name: 'Fortify',
    description: 'Gain 10 Block.',
    cost: 1,
    type: 'skill',
    rarity: 'uncommon',
    target: 'none',
    effects: [{ kind: 'block', value: 10 }],
    icon: 'tower'
  },
  siphon: {
    id: 'siphon',
    name: 'Siphon',
    description: 'Deal 5 damage. Heal 3 HP.',
    cost: 1,
    type: 'attack',
    rarity: 'rare',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 5 }, { kind: 'heal', value: 3 }],
    icon: 'chalice'
  },
  rally: {
    id: 'rally',
    name: 'Rally',
    description: 'Gain 2 Strength.',
    cost: 1,
    type: 'power',
    rarity: 'uncommon',
    target: 'none',
    effects: [{ kind: 'strength', value: 2 }],
    icon: 'banner'
  },
  blink: {
    id: 'blink',
    name: 'Blink',
    description: 'Gain 4 Block. Draw 2 cards.',
    cost: 1,
    type: 'skill',
    rarity: 'common',
    target: 'none',
    effects: [{ kind: 'block', value: 4 }, { kind: 'draw', value: 2 }],
    icon: 'wind'
  },
  bloodPact: {
    id: 'bloodPact',
    name: 'Blood Pact',
    description: 'Lose 3 HP. Gain 2 Energy. Draw 1 card.',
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
    name: 'Ashen Storm',
    description: 'Deal 6 damage to all enemies.',
    cost: 2,
    type: 'attack',
    rarity: 'rare',
    target: 'none',
    effects: [{ kind: 'damageAll', value: 6 }],
    icon: 'storm'
  },
  bulwark: {
    id: 'bulwark',
    name: 'Bulwark',
    description: 'Gain 14 Block and 1 Strength.',
    cost: 2,
    type: 'power',
    rarity: 'rare',
    target: 'none',
    effects: [{ kind: 'block', value: 14 }, { kind: 'strength', value: 1 }],
    icon: 'wall'
  },
  mend: {
    id: 'mend',
    name: 'Mend',
    description: 'Heal 6 HP. Draw 1 card.',
    cost: 1,
    type: 'skill',
    rarity: 'uncommon',
    target: 'none',
    effects: [{ kind: 'heal', value: 6 }, { kind: 'draw', value: 1 }],
    icon: 'heart'
  },
  sunder: {
    id: 'sunder',
    name: 'Sunder',
    description: 'Deal 5 damage. Apply 2 Vulnerable.',
    cost: 1,
    type: 'attack',
    rarity: 'uncommon',
    target: 'enemy',
    effects: [{ kind: 'damage', value: 5 }, { kind: 'vulnerable', value: 2 }],
    icon: 'axe'
  },
  haste: {
    id: 'haste',
    name: 'Haste',
    description: 'Draw 2 cards. Exhaust.',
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
    name: 'War Cry',
    description: 'Gain 6 Block and 1 Strength.',
    cost: 1,
    type: 'power',
    rarity: 'common',
    target: 'none',
    effects: [{ kind: 'block', value: 6 }, { kind: 'strength', value: 1 }],
    icon: 'banner'
  },
  hex: {
    id: 'hex',
    name: 'Hex',
    description: 'Unplayable. Clogs your hand.',
    cost: 1,
    type: 'curse',
    rarity: 'curse',
    target: 'none',
    effects: [],
    icon: 'eye'
  },
  wound: {
    id: 'wound',
    name: 'Wound',
    description: 'Unplayable. Clogs your hand.',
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
    name: 'Crypt Goblin',
    kind: 'goblin',
    maxHp: 18,
    pattern: [
      { kind: 'attack', value: 6, text: 'Attack 6' },
      { kind: 'attack', value: 4, times: 2, text: 'Attack 4 ×2' },
      { kind: 'defend', value: 5, text: 'Gain 5 Block' }
    ]
  },
  skeleton: {
    id: 'skeleton',
    name: 'Bone Sentinel',
    kind: 'skeleton',
    maxHp: 26,
    pattern: [
      { kind: 'attack', value: 8, text: 'Attack 8' },
      { kind: 'defend', value: 6, text: 'Gain 6 Block' },
      { kind: 'attack', value: 11, text: 'Attack 11' }
    ]
  },
  slime: {
    id: 'slime',
    name: 'Gloom Slime',
    kind: 'slime',
    maxHp: 22,
    pattern: [
      { kind: 'attack', value: 5, text: 'Attack 5' },
      { kind: 'debuff', value: 1, status: 'weak', text: 'Apply 1 Weak' },
      { kind: 'attack', value: 8, text: 'Attack 8' }
    ]
  },
  wraith: {
    id: 'wraith',
    name: 'Pale Wraith',
    kind: 'wraith',
    maxHp: 30,
    pattern: [
      { kind: 'attackDebuff', value: 7, status: 'weak', text: 'Attack 7 · Weak' },
      { kind: 'defend', value: 8, text: 'Gain 8 Block' },
      { kind: 'attack', value: 12, text: 'Attack 12' }
    ]
  },
  knight: {
    id: 'knight',
    name: 'The Hollow Knight',
    kind: 'knight',
    maxHp: 58,
    pattern: [
      { kind: 'attack', value: 12, text: 'Attack 12' },
      { kind: 'buff', value: 2, text: 'Gain 2 Strength' },
      { kind: 'attack', value: 7, times: 2, text: 'Attack 7 ×2' }
    ]
  },
  boss: {
    id: 'boss',
    name: 'The Dungeon Heart',
    kind: 'boss',
    maxHp: 130,
    pattern: [
      { kind: 'attack', value: 9, times: 2, text: 'Attack 9 ×2' },
      { kind: 'attackDebuff', value: 8, status: 'vulnerable', text: 'Attack 8 · Vulnerable' },
      { kind: 'buff', value: 3, text: 'Gain 3 Strength' },
      { kind: 'attack', value: 20, text: 'Attack 20' }
    ]
  }
};

export const RELICS: Record<RelicId, RelicDef> = {
  ember: { id: 'ember', name: 'Ember Ring', description: 'Gain +1 Energy each turn.', icon: 'flame' },
  aegis: { id: 'aegis', name: 'Aegis Shard', description: 'Start each combat with 8 Block.', icon: 'shield' },
  chalice: { id: 'chalice', name: 'Blood Chalice', description: 'Heal 4 HP after each combat.', icon: 'chalice' },
  fang: { id: 'fang', name: 'Serpent Fang', description: 'Attacks deal +2 damage.', icon: 'fang' },
  hourglass: { id: 'hourglass', name: 'Hollow Hourglass', description: 'Draw 1 additional card each turn.', icon: 'hourglass' },
  iron: { id: 'iron', name: 'Iron Heart', description: 'Gain +12 Max HP and heal 12 HP.', icon: 'heart' }
};

export const MAP_FLOORS: MapNode[][] = [
  [
    { id: 'crypt', floor: 0, type: 'combat', name: 'Crypt Entrance', subtitle: 'Two goblins guard the way.', enemies: ['goblin', 'goblin'] },
    { id: 'collapsed', floor: 0, type: 'combat', name: 'Collapsed Hall', subtitle: 'A bone sentinel stirs.', enemies: ['skeleton'] }
  ],
  [
    { id: 'gallery', floor: 1, type: 'combat', name: 'Flooded Gallery', subtitle: 'Something moves in the water.', enemies: ['slime', 'slime'] },
    { id: 'sentinel', floor: 1, type: 'elite', name: 'The Bone Choir', subtitle: 'An elite encounter.', enemies: ['skeleton', 'wraith'] }
  ],
  [
    { id: 'camp', floor: 2, type: 'camp', name: 'Ashen Camp', subtitle: 'Rest, forge or remove a card.', enemies: [] },
    { id: 'vault', floor: 2, type: 'treasure', name: 'Relic Vault', subtitle: 'Claim an ancient relic.', enemies: [] }
  ],
  [
    { id: 'knight', floor: 3, type: 'elite', name: 'Hollow Chapel', subtitle: 'The Hollow Knight awaits.', enemies: ['knight'] },
    { id: 'circle', floor: 3, type: 'combat', name: "Witch's Circle", subtitle: 'A wraith and its thralls.', enemies: ['wraith', 'goblin'] }
  ],
  [
    { id: 'rest', floor: 4, type: 'camp', name: 'Last Rest', subtitle: 'Prepare for the heart below.', enemies: [] },
    { id: 'cache', floor: 4, type: 'treasure', name: 'Cursed Cache', subtitle: 'Power has a price.', enemies: [] }
  ],
  [
    { id: 'heart', floor: 5, type: 'boss', name: 'The Dungeon Heart', subtitle: 'End this descent.', enemies: ['boss'] }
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
        return `Deal ${value} damage${times}.`;
      case 'damageAll':
        return `Deal ${value} damage to all enemies.`;
      case 'block':
        return `Gain ${value} Block.`;
      case 'heal':
        return `Heal ${value} HP.`;
      case 'energy':
        return `Gain ${value} Energy.`;
      case 'draw':
        return `Draw ${value} card${value === 1 ? '' : 's'}.`;
      case 'strength':
        return `Gain ${value} Strength.`;
      case 'loseHp':
        return `Lose ${value} HP.`;
      case 'weak':
        return `Apply ${value} Weak.`;
      case 'vulnerable':
        return `Apply ${value} Vulnerable.`;
      case 'addCurse':
        return `Add ${value} curse to your discard pile.`;
    }
  }).join(' ');
}

export function cardName(card: CardInstance): string {
  const def = CARDS[card.defId];
  return `${def.name}${card.upgraded ? '+' : ''}`;
}
