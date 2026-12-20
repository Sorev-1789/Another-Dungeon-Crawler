import { CARDS, ENEMIES, MAP_FLOORS, REWARD_CARD_IDS, RELICS, describeCard, effectValue, makeCard } from './data';
import type { CardInstance, CombatEvent, CombatState, EnemyState, HeroState, MapNode, PlayResult, RelicId, RunState } from './types';

export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(rng() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

function addLog(combat: CombatState, text: string): void {
  combat.log.unshift(text);
  if (combat.log.length > 7) combat.log.pop();
}

function hasRelic(hero: HeroState, relic: RelicId): boolean {
  return hero.relics.includes(relic);
}

function livingEnemies(combat: CombatState): EnemyState[] {
  return combat.enemies.filter((enemy) => enemy.hp > 0);
}

export function createRun(): RunState {
  const deck = [
    ...Array.from({ length: 5 }, () => makeCard('strike')),
    ...Array.from({ length: 4 }, () => makeCard('guard')),
    makeCard('quick')
  ];
  return {
    hero: { hp: 72, maxHp: 72, gold: 0, deck, relics: [] },
    floors: MAP_FLOORS.map((floor) => floor.map((node) => ({ ...node, enemies: [...node.enemies] }))),
    floorIndex: 0
  };
}

export function drawCards(combat: CombatState, count: number, rng: () => number = Math.random, events: CombatEvent[] = []): CombatEvent[] {
  let drawn = 0;
  for (let index = 0; index < count; index += 1) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = shuffle(combat.discardPile, rng);
      combat.discardPile = [];
      events.push({ type: 'shuffle' });
      addLog(combat, 'The discard pile is shuffled back.');
    }
    const card = combat.drawPile.pop();
    if (!card) break;
    combat.hand.push(card);
    drawn += 1;
  }
  if (drawn > 0) {
    events.push({ type: 'draw', amount: drawn });
    addLog(combat, `Drew ${drawn} card${drawn === 1 ? '' : 's'}.`);
  }
  return events;
}

export function createCombat(run: RunState, node: MapNode, rng: () => number = Math.random): CombatState {
  const maxEnergy = 3 + (hasRelic(run.hero, 'ember') ? 1 : 0);
  const enemies = node.enemies.map((defId, index) => {
    const def = ENEMIES[defId];
    return {
      uid: `${defId}-${index}-${Math.random().toString(36).slice(2, 8)}`,
      defId,
      hp: def.maxHp,
      maxHp: def.maxHp,
      block: 0,
      intent: def.pattern[0],
      patternIndex: 0,
      enraged: false,
      statuses: { strength: 0, vulnerable: 0, weak: 0 }
    };
  });
  const combat: CombatState = {
    enemies,
    drawPile: shuffle(run.hero.deck.map((card) => ({ ...card })), rng),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: maxEnergy,
    maxEnergy,
    block: hasRelic(run.hero, 'aegis') ? 8 : 0,
    turn: 1,
    phase: 'player',
    selectedEnemyUid: enemies[0]?.uid ?? null,
    statuses: { strength: 0, vulnerable: 0, weak: 0 },
    statusSnapshot: null,
    log: [`${node.name}: battle begins.`]
  };
  drawCards(combat, 5 + (hasRelic(run.hero, 'hourglass') ? 1 : 0), rng);
  return combat;
}

export function getCardPlayError(combat: CombatState, card: CardInstance): string | null {
  if (combat.phase !== 'player') return 'Attends ton tour.';
  const def = CARDS[card.defId];
  if (def.type === 'curse') return 'Les malédictions sont injouables.';
  if (combat.energy < def.cost) return 'Pas assez d’Énergie.';
  return null;
}

function playerAttackDamage(combat: CombatState, hero: HeroState, enemy: EnemyState, base: number): number {
  let raw = base + combat.statuses.strength + (hasRelic(hero, 'fang') ? 2 : 0);
  if (combat.statuses.weak > 0) raw *= 0.75;
  if (enemy.statuses.vulnerable > 0) raw *= 1.5;
  return Math.max(0, Math.floor(raw));
}

export function previewEnemyDamage(combat: CombatState, enemy: EnemyState, base: number): number {
  let raw = base + enemy.statuses.strength;
  if (enemy.statuses.weak > 0) raw *= 0.75;
  if (combat.statuses.vulnerable > 0) raw *= 1.5;
  return Math.max(0, Math.floor(raw));
}

function damageEnemy(combat: CombatState, hero: HeroState, enemy: EnemyState, base: number, events: CombatEvent[]): void {
  if (enemy.hp <= 0) return;
  const raw = playerAttackDamage(combat, hero, enemy, base);
  const blocked = Math.min(enemy.block, raw);
  enemy.block -= blocked;
  const amount = Math.max(0, raw - blocked);
  enemy.hp = Math.max(0, enemy.hp - amount);
  events.push({ type: 'damage', target: enemy.uid, amount, blocked, raw });
  addLog(combat, `${ENEMIES[enemy.defId].name} takes ${amount} damage${blocked > 0 ? ` (${blocked} blocked)` : ''}.`);
  if (enemy.defId === 'boss' && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.statuses.strength += 3;
    events.push({ type: 'status', target: enemy.uid, label: 'ENRAGED' });
    addLog(combat, 'The Dungeon Heart enrages!');
  }
}

function damagePlayer(combat: CombatState, hero: HeroState, enemy: EnemyState, base: number, events: CombatEvent[]): void {
  const raw = previewEnemyDamage(combat, enemy, base);
  const blocked = Math.min(combat.block, raw);
  combat.block -= blocked;
  const amount = Math.max(0, raw - blocked);
  hero.hp = Math.max(0, hero.hp - amount);
  events.push({ type: 'damage', target: 'player', amount, blocked, raw });
  addLog(combat, `${ENEMIES[enemy.defId].name} hits you for ${amount}${blocked > 0 ? ` (${blocked} blocked)` : ''}.`);
}

export function playCard(combat: CombatState, hero: HeroState, cardUid: string, targetUid?: string, rng: () => number = Math.random): PlayResult {
  const handIndex = combat.hand.findIndex((card) => card.uid === cardUid);
  if (handIndex < 0) return { ok: false, error: 'Carte absente de ta main.', events: [] };
  const error = getCardPlayError(combat, combat.hand[handIndex]);
  if (error) return { ok: false, error, events: [] };
  const card = combat.hand[handIndex];
  const def = CARDS[card.defId];
  const target = combat.enemies.find((enemy) => enemy.uid === (targetUid ?? combat.selectedEnemyUid) && enemy.hp > 0) ?? livingEnemies(combat)[0];
  if (def.target === 'enemy' && !target) return { ok: false, error: 'Aucune cible vivante.', events: [] };
  combat.hand.splice(handIndex, 1);
  combat.energy -= def.cost;
  const events: CombatEvent[] = [{ type: 'card', cardType: def.type }];
  addLog(combat, `Played ${def.name}${card.upgraded ? '+' : ''}.`);

  for (const effect of def.effects) {
    const value = effectValue(effect, card.upgraded);
    switch (effect.kind) {
      case 'damage': {
        const times = effect.times ?? 1;
        for (let hit = 0; hit < times; hit += 1) {
          if (!target || target.hp <= 0) break;
          damageEnemy(combat, hero, target, value, events);
        }
        break;
      }
      case 'damageAll':
        for (const enemy of livingEnemies(combat)) damageEnemy(combat, hero, enemy, value, events);
        break;
      case 'block':
        combat.block += value;
        events.push({ type: 'block', target: 'player', amount: value });
        addLog(combat, `Gained ${value} Block.`);
        break;
      case 'heal': {
        const healed = Math.min(value, hero.maxHp - hero.hp);
        hero.hp += healed;
        events.push({ type: 'heal', target: 'player', amount: healed });
        addLog(combat, `Healed ${healed} HP.`);
        break;
      }
      case 'energy':
        combat.energy += value;
        events.push({ type: 'energy', amount: value });
        break;
      case 'draw':
        drawCards(combat, value, rng, events);
        break;
      case 'strength':
        combat.statuses.strength += value;
        events.push({ type: 'status', target: 'player', label: `+${value} STR` });
        addLog(combat, `Gained ${value} Strength.`);
        break;
      case 'loseHp':
        hero.hp = Math.max(0, hero.hp - value);
        events.push({ type: 'damage', target: 'player', amount: value, blocked: 0, raw: value });
        addLog(combat, `Lost ${value} HP.`);
        break;
      case 'weak':
      case 'vulnerable':
        if (target) {
          target.statuses[effect.kind] += value;
          events.push({ type: 'status', target: target.uid, label: effect.kind.toUpperCase() });
        }
        break;
      case 'addCurse':
        combat.discardPile.push(makeCard('wound'));
        addLog(combat, 'A Wound joins your discard pile.');
        break;
    }
  }

  if (def.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);

  if (hero.hp <= 0) {
    combat.phase = 'lost';
    events.push({ type: 'defeat' });
    addLog(combat, 'You have fallen.');
  } else if (livingEnemies(combat).length === 0) {
    combat.phase = 'won';
    events.push({ type: 'victory' });
    addLog(combat, 'Victory.');
  }
  return { ok: true, events };
}

export function endPlayerTurn(combat: CombatState): CombatEvent[] {
  if (combat.phase !== 'player') return [];
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.statusSnapshot = { weak: combat.statuses.weak, vulnerable: combat.statuses.vulnerable };
  combat.statuses.weak = Math.max(0, combat.statuses.weak - 1);
  for (const enemy of combat.enemies) enemy.statuses.vulnerable = Math.max(0, enemy.statuses.vulnerable - 1);
  combat.phase = 'enemy';
  addLog(combat, 'Enemy turn.');
  return [];
}

export function enemyAct(combat: CombatState, hero: HeroState, enemyUid: string): CombatEvent[] {
  if (combat.phase !== 'enemy') return [];
  const enemy = combat.enemies.find((candidate) => candidate.uid === enemyUid);
  if (!enemy || enemy.hp <= 0) return [];
  const def = ENEMIES[enemy.defId];
  const intent = enemy.intent;
  const events: CombatEvent[] = [];
  enemy.block = 0;

  if (intent.kind === 'attack' || intent.kind === 'attackDebuff') {
    const times = intent.times ?? 1;
    for (let hit = 0; hit < times; hit += 1) {
      if (hero.hp <= 0) break;
      damagePlayer(combat, hero, enemy, intent.value, events);
    }
  }
  if (intent.kind === 'defend') {
    enemy.block += intent.value;
    events.push({ type: 'block', target: enemy.uid, amount: intent.value });
    addLog(combat, `${def.name} gained ${intent.value} Block.`);
  }
  if (intent.kind === 'buff') {
    enemy.statuses.strength += intent.value;
    events.push({ type: 'status', target: enemy.uid, label: `+${intent.value} STR` });
    addLog(combat, `${def.name} gained ${intent.value} Strength.`);
  }
  if ((intent.kind === 'debuff' || intent.kind === 'attackDebuff') && intent.status) {
    combat.statuses[intent.status] += intent.value;
    events.push({ type: 'status', target: 'player', label: `${intent.status.toUpperCase()} ${intent.value}` });
    addLog(combat, `You are ${intent.status === 'weak' ? 'Weakened' : 'Vulnerable'}.`);
  }

  enemy.patternIndex = (enemy.patternIndex + 1) % def.pattern.length;
  enemy.intent = def.pattern[enemy.patternIndex];

  if (hero.hp <= 0) {
    combat.phase = 'lost';
    events.push({ type: 'defeat' });
    addLog(combat, 'You have fallen.');
  }
  return events;
}

export function beginPlayerTurn(combat: CombatState, hero: HeroState, rng: () => number = Math.random): CombatEvent[] {
  if (combat.phase !== 'enemy' || hero.hp <= 0) return [];
  combat.turn += 1;
  combat.phase = 'player';
  combat.block = 0;
  combat.energy = combat.maxEnergy;
  if ((combat.statusSnapshot?.vulnerable ?? 0) > 0) {
    combat.statuses.vulnerable = Math.max(0, combat.statuses.vulnerable - 1);
  }
  combat.statusSnapshot = null;
  for (const enemy of combat.enemies) enemy.statuses.weak = Math.max(0, enemy.statuses.weak - 1);
  const events = drawCards(combat, 5 + (hasRelic(hero, 'hourglass') ? 1 : 0), rng);
  addLog(combat, `Turn ${combat.turn}.`);
  return events;
}

export function generateCardRewards(rng: () => number = Math.random, count = 3, elite = false): string[] {
  const available = [...REWARD_CARD_IDS];
  const rewards: string[] = [];
  while (rewards.length < count && available.length > 0) {
    const weights = available.map((id) => {
      const rarity = CARDS[id].rarity;
      if (rarity === 'rare') return elite ? 5 : 1;
      if (rarity === 'uncommon') return elite ? 3 : 4;
      return 3;
    });
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let roll = rng() * total;
    let selectedIndex = available.length - 1;
    for (let index = 0; index < available.length; index += 1) {
      roll -= weights[index];
      if (roll <= 0) {
        selectedIndex = index;
        break;
      }
    }
    rewards.push(available[selectedIndex]);
    available.splice(selectedIndex, 1);
  }
  return rewards;
}

export function generateRelicChoices(run: RunState, rng: () => number = Math.random, count = 2): RelicId[] {
  const available = (Object.keys(RELICS) as RelicId[]).filter((id) => !run.hero.relics.includes(id));
  return shuffle(available, rng).slice(0, count);
}

export function addRelic(run: RunState, id: RelicId): void {
  if (run.hero.relics.includes(id)) return;
  run.hero.relics.push(id);
  if (id === 'iron') {
    run.hero.maxHp += 12;
    run.hero.hp = Math.min(run.hero.maxHp, run.hero.hp + 12);
  }
}

export function upgradeCard(card: CardInstance): void {
  card.upgraded = true;
}

export function removeCard(run: RunState, uid: string): void {
  run.hero.deck = run.hero.deck.filter((card) => card.uid !== uid);
}

export function cardDescription(card: CardInstance): string {
  return describeCard(CARDS[card.defId], card.upgraded);
}
