export type Screen = 'title' | 'map' | 'combat' | 'reward' | 'camp' | 'treasure' | 'gameover' | 'victory';

export type CardType = 'attack' | 'skill' | 'power' | 'curse';
export type CardRarity = 'basic' | 'common' | 'uncommon' | 'rare' | 'curse';
export type EffectKind = 'damage' | 'damageAll' | 'block' | 'heal' | 'energy' | 'draw' | 'strength' | 'loseHp' | 'weak' | 'vulnerable' | 'addCurse';

export interface Effect {
  kind: EffectKind;
  value: number;
  times?: number;
}

export interface CardDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  type: CardType;
  rarity: CardRarity;
  target: 'enemy' | 'none';
  effects: Effect[];
  icon: string;
  exhaust?: boolean;
}

export interface CardInstance {
  uid: string;
  defId: string;
  upgraded: boolean;
}

export type EnemyKind = 'goblin' | 'skeleton' | 'slime' | 'wraith' | 'knight' | 'boss';
export type IntentKind = 'attack' | 'defend' | 'buff' | 'debuff' | 'attackDebuff';
export type DebuffKind = 'weak' | 'vulnerable';

export interface IntentTemplate {
  kind: IntentKind;
  value: number;
  times?: number;
  status?: DebuffKind;
  text: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  kind: EnemyKind;
  maxHp: number;
  pattern: IntentTemplate[];
}

export interface Statuses {
  strength: number;
  vulnerable: number;
  weak: number;
}

export interface EnemyState {
  uid: string;
  defId: string;
  hp: number;
  maxHp: number;
  block: number;
  intent: IntentTemplate;
  patternIndex: number;
  enraged: boolean;
  statuses: Statuses;
}

export type CombatPhase = 'player' | 'enemy' | 'won' | 'lost';

export interface CombatState {
  enemies: EnemyState[];
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  energy: number;
  maxEnergy: number;
  block: number;
  turn: number;
  phase: CombatPhase;
  selectedEnemyUid: string | null;
  statuses: Statuses;
  statusSnapshot: { weak: number; vulnerable: number } | null;
  log: string[];
}

export type RelicId = 'ember' | 'aegis' | 'chalice' | 'fang' | 'hourglass' | 'iron';

export interface RelicDef {
  id: RelicId;
  name: string;
  description: string;
  icon: string;
}

export interface HeroState {
  hp: number;
  maxHp: number;
  gold: number;
  deck: CardInstance[];
  relics: RelicId[];
}

export type NodeType = 'combat' | 'elite' | 'camp' | 'treasure' | 'boss';

export interface MapNode {
  id: string;
  floor: number;
  type: NodeType;
  name: string;
  subtitle: string;
  enemies: string[];
}

export interface RunState {
  hero: HeroState;
  floors: MapNode[][];
  floorIndex: number;
}

export type CombatEvent =
  | { type: 'damage'; target: 'player' | string; amount: number; blocked: number; raw: number }
  | { type: 'block'; target: 'player' | string; amount: number }
  | { type: 'heal'; target: 'player' | string; amount: number }
  | { type: 'status'; target: 'player' | string; label: string }
  | { type: 'energy'; amount: number }
  | { type: 'draw'; amount: number }
  | { type: 'card'; cardType: CardType }
  | { type: 'shuffle' }
  | { type: 'victory' }
  | { type: 'defeat' };

export interface PlayResult {
  ok: boolean;
  error?: string;
  events: CombatEvent[];
}
