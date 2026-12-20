import './style.css';
import { AudioEngine } from './audio';
import { CARDS, ENEMIES, RELICS, cardName, describeCard, makeCard } from './data';
import { addRelic, beginPlayerTurn, createCombat, createRun, endPlayerTurn, enemyAct, generateCardRewards, generateRelicChoices, getCardPlayError, playCard, previewEnemyDamage, removeCard, upgradeCard } from './engine';
import { icon } from './icons';
import { DungeonRenderer } from './renderer';
import type { CardInstance, CombatEvent, CombatState, MapNode, RelicId, RunState, Screen } from './types';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('App root is missing.');
app.innerHTML = `
  <canvas id="scene" aria-hidden="true"></canvas>
  <div class="scene-vignette" aria-hidden="true"></div>
  <header id="topbar" class="topbar"></header>
  <main id="screen" class="screen"></main>
  <div id="modal-root"></div>
  <div id="toast" class="toast" role="status"></div>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const topbar = document.querySelector<HTMLElement>('#topbar')!;
const screenRoot = document.querySelector<HTMLElement>('#screen')!;
const modalRoot = document.querySelector<HTMLDivElement>('#modal-root')!;
const toast = document.querySelector<HTMLDivElement>('#toast')!;
if (!canvas || !topbar || !screenRoot || !modalRoot || !toast) throw new Error('Interface roots are missing.');

const renderer = new DungeonRenderer(canvas);
const audio = new AudioEngine();
let run = createRun();
let screen: Screen = 'title';
let combat: CombatState | null = null;
let currentNode: MapNode | null = null;
let rewardOptions: string[] = [];
let rewardGold = 0;
let treasureOptions: RelicId[] = [];
let campMode: 'menu' | 'upgrade' | 'remove' = 'menu';
let deckOpen = false;
let busy = false;
let toastTimer = 0;

const TYPE_LABELS: Record<string, string> = { attack: 'Attaque', skill: 'Compétence', power: 'Pouvoir', curse: 'Malédiction' };
const RARITY_LABELS: Record<string, string> = { basic: 'Base', common: 'Commun', uncommon: 'Peu commun', rare: 'Rare', curse: 'Malédiction' };
const STATUS_LABELS: Record<string, string> = { weak: 'Faiblesse', vulnerable: 'Vulnérabilité' };

renderer.setEnemySelectHandler((uid) => {
  if (!combat || combat.phase !== 'player' || busy) return;
  combat.selectedEnemyUid = uid;
  render();
});

function hasSave(): boolean {
  return localStorage.getItem('adc-save') !== null;
}

function saveRun(): void {
  localStorage.setItem('adc-save', JSON.stringify({ hero: run.hero, floorIndex: run.floorIndex }));
}

function loadRun(): boolean {
  const raw = localStorage.getItem('adc-save');
  if (!raw) return false;
  try {
    const data = JSON.parse(raw) as { hero?: RunState['hero']; floorIndex?: number };
    if (!data.hero || !Array.isArray(data.hero.deck) || typeof data.floorIndex !== 'number') return false;
    const fresh = createRun();
    fresh.hero = data.hero;
    fresh.floorIndex = Math.max(0, Math.min(fresh.floors.length - 1, data.floorIndex));
    run = fresh;
    return true;
  } catch {
    return false;
  }
}

function clearSave(): void {
  localStorage.removeItem('adc-save');
}

function showToast(message: string): void {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 1800);
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function handleEvents(events: CombatEvent[]): void {
  for (const event of events) {
    renderer.emit(event);
    switch (event.type) {
      case 'damage':
        audio.play(event.amount > 0 ? 'hit' : 'block');
        break;
      case 'block':
        audio.play('block');
        break;
      case 'heal':
        audio.play('heal');
        break;
      case 'card':
        audio.play('card');
        break;
      case 'shuffle':
        audio.play('shuffle');
        break;
      case 'victory':
        audio.play('victory');
        break;
      case 'defeat':
        audio.play('defeat');
        break;
      case 'energy':
        audio.play('coin');
        break;
    }
  }
}

function startNewRun(): void {
  run = createRun();
  combat = null;
  currentNode = null;
  campMode = 'menu';
  deckOpen = false;
  busy = false;
  screen = 'map';
  saveRun();
  render();
}

function startCombat(): void {
  if (!currentNode) return;
  combat = createCombat(run, currentNode);
  screen = 'combat';
  busy = false;
  audio.ensure();
  render();
}

function advanceFloor(): void {
  run.floorIndex += 1;
  currentNode = null;
  combat = null;
  campMode = 'menu';
  deckOpen = false;
  if (run.floorIndex >= run.floors.length) {
    screen = 'victory';
    clearSave();
  } else {
    screen = 'map';
    saveRun();
  }
  render();
}

async function showRewards(): Promise<void> {
  if (!currentNode || !combat) return;
  if (currentNode.type === 'boss') {
    screen = 'victory';
    busy = false;
    clearSave();
    render();
    return;
  }
  const elite = currentNode.type === 'elite';
  rewardGold = elite ? 45 : 25 + Math.floor(Math.random() * 11);
  run.hero.gold += rewardGold;
  if (run.hero.relics.includes('chalice')) run.hero.hp = Math.min(run.hero.maxHp, run.hero.hp + 4);
  rewardOptions = generateCardRewards(Math.random, 3, elite);
  screen = 'reward';
  busy = false;
  saveRun();
  render();
}

async function endTurn(): Promise<void> {
  if (!combat || busy || combat.phase !== 'player') return;
  const active = combat;
  busy = true;
  handleEvents(endPlayerTurn(active));
  render();
  for (const enemy of active.enemies) {
    if (combat !== active || active.phase === 'lost') break;
    if (enemy.hp <= 0) continue;
    await delay(430);
    if (combat !== active) return;
    handleEvents(enemyAct(active, run.hero, enemy.uid));
    render();
  }
  if (active.phase !== 'lost' && combat === active) {
    await delay(360);
    if (combat !== active) return;
    handleEvents(beginPlayerTurn(active, run.hero));
  }
  busy = false;
  render();
  if (active.phase === 'lost') {
    await delay(550);
    screen = 'gameover';
    clearSave();
    render();
  }
}

async function handleAction(action: string, element: HTMLElement): Promise<void> {
  const id = element.dataset.id;
  const uid = element.dataset.uid;
  const defId = element.dataset.defId;
  const relic = element.dataset.relic as RelicId | undefined;
  switch (action) {
    case 'new-run':
    case 'restart':
      startNewRun();
      break;
    case 'continue':
      if (loadRun()) {
        screen = 'map';
        render();
      } else showToast('Aucune partie sauvegardée.');
      break;
    case 'title':
      screen = 'title';
      render();
      break;
    case 'select-node': {
      const node = run.floors[run.floorIndex]?.find((candidate) => candidate.id === id);
      if (!node || node.floor !== run.floorIndex) return;
      currentNode = node;
      if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') startCombat();
      else if (node.type === 'camp') {
        campMode = 'menu';
        screen = 'camp';
        render();
      } else {
        treasureOptions = generateRelicChoices(run);
        screen = 'treasure';
        render();
      }
      break;
    }
    case 'select-enemy':
      if (combat && uid && combat.phase === 'player' && !busy) {
        combat.selectedEnemyUid = uid;
        render();
      }
      break;
    case 'play-card': {
      if (!combat || busy || !uid) return;
      const result = playCard(combat, run.hero, uid, combat.selectedEnemyUid ?? undefined);
      if (!result.ok) {
        showToast(result.error ?? 'Carte injouable.');
        return;
      }
      handleEvents(result.events);
      if (combat.phase === 'won' || combat.phase === 'lost') busy = true;
      render();
      if (combat.phase === 'won') window.setTimeout(() => void showRewards(), 750);
      if (combat.phase === 'lost') {
        window.setTimeout(() => {
          screen = 'gameover';
          clearSave();
          render();
        }, 750);
      }
      break;
    }
    case 'end-turn':
      await endTurn();
      break;
    case 'choose-reward':
      if (defId) run.hero.deck.push(makeCard(defId));
      advanceFloor();
      break;
    case 'skip-reward':
      advanceFloor();
      break;
    case 'camp-rest': {
      const healed = Math.min(run.hero.maxHp - run.hero.hp, Math.ceil(run.hero.maxHp * 0.25));
      run.hero.hp += healed;
      showToast(`Repos de ${healed} PV.`);
      advanceFloor();
      break;
    }
    case 'camp-forge':
      campMode = 'upgrade';
      render();
      break;
    case 'camp-remove':
      if (run.hero.gold < 50) {
        showToast('La purge d’une carte coûte 50 or.');
        return;
      }
      campMode = 'remove';
      render();
      break;
    case 'camp-card': {
      if (!uid) return;
      const card = run.hero.deck.find((candidate) => candidate.uid === uid);
      if (!card) return;
      if (campMode === 'upgrade') {
        if (card.upgraded) {
          showToast('Cette carte est déjà améliorée.');
          return;
        }
        upgradeCard(card);
        showToast(`${cardName(card)} améliorée.`);
        advanceFloor();
      } else if (campMode === 'remove') {
        if (run.hero.gold < 50) return;
        removeCard(run, uid);
        run.hero.gold -= 50;
        showToast('Carte retirée du deck.');
        advanceFloor();
      }
      break;
    }
    case 'camp-back':
      campMode = 'menu';
      render();
      break;
    case 'choose-relic':
      if (relic) {
        addRelic(run, relic);
        audio.play('coin');
        advanceFloor();
      }
      break;
    case 'deck':
      deckOpen = !deckOpen;
      render();
      break;
    case 'close-modal':
      deckOpen = false;
      render();
      break;
    case 'mute':
      audio.toggle();
      render();
      break;
  }
}

document.addEventListener('click', (event) => {
  const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!target) return;
  audio.ensure();
  if (target.dataset.action !== 'mute') audio.play('click');
  void handleAction(target.dataset.action ?? '', target);
});

document.addEventListener('keydown', (event) => {
  const target = event.target as HTMLElement | null;
  if (target?.matches('input, textarea, select') || event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'escape' && deckOpen) {
    event.preventDefault();
    deckOpen = false;
    render();
    return;
  }
  if (key === 'd') {
    event.preventDefault();
    deckOpen = !deckOpen;
    render();
    return;
  }
  if (screen !== 'combat' || busy || !combat) return;
  if (key === 'e') {
    event.preventDefault();
    document.querySelector<HTMLElement>('[data-action="end-turn"]')?.click();
    return;
  }
  const index = Number(key) - 1;
  if (Number.isInteger(index) && index >= 0 && index < 9) {
    const card = combat.hand[index];
    if (!card) return;
    event.preventDefault();
    Array.from(document.querySelectorAll<HTMLElement>('[data-action="play-card"]')).find((element) => element.dataset.uid === card.uid)?.click();
  }
});

function renderTopbar(): void {
  topbar.classList.toggle('hidden', screen === 'title');
  const hpPercent = Math.max(0, (run.hero.hp / run.hero.maxHp) * 100);
  topbar.innerHTML = `
    <div class="hero-identity">
      <span class="hero-avatar">${icon('cat')}</span>
      <div><b>LE BALEFRÉ</b><span class="floor-label">ÉTAGE ${Math.min(run.floorIndex + 1, run.floors.length)}/${run.floors.length}</span></div>
    </div>
    <div class="hero-vitals">
      <div class="hp-vital" title="Points de vie">
        ${icon('heart')}
        <div class="mini-bar"><span style="width:${hpPercent}%"></span></div>
        <b>${run.hero.hp}/${run.hero.maxHp}</b>
      </div>
      <div class="gold-vital" title="Or">${icon('fish')}<b>${run.hero.gold}</b></div>
      <div class="relic-row">${run.hero.relics.map((relic) => `<span class="relic-chip" title="${RELICS[relic].name}: ${RELICS[relic].description}">${icon(RELICS[relic].icon)}</span>`).join('')}</div>
    </div>
    <div class="top-actions">
      <button class="icon-button deck-button" data-action="deck" title="Voir le deck">${icon('deck')}<span>${run.hero.deck.length}</span></button>
      <button class="icon-button" data-action="mute" title="Activer ou couper le son">${icon(audio.muted ? 'mute' : 'volume')}</button>
    </div>
  `;
}

function mapNodeHtml(node: MapNode): string {
  const current = node.floor === run.floorIndex;
  const completed = node.floor < run.floorIndex;
  const locked = node.floor > run.floorIndex;
  const nodeIcon = node.type === 'combat' ? 'claw' : node.type === 'elite' ? 'rat' : node.type === 'camp' ? 'camp' : node.type === 'treasure' ? 'chest' : 'crown';
  const action = current ? `data-action="select-node" data-id="${node.id}"` : 'disabled';
  return `
    <button class="map-node ${node.type} ${current ? 'current' : ''} ${completed ? 'completed' : ''} ${locked ? 'locked' : ''}" ${action}>
      <span class="node-icon">${icon(nodeIcon)}</span>
      <span class="node-copy"><b>${node.name}</b><small>${node.subtitle}</small></span>
      <span class="node-state">${completed ? icon('check') : locked ? icon('lock') : icon('paw')}</span>
    </button>
  `;
}

function intentLabel(enemy: CombatState['enemies'][number]): string {
  const intent = enemy.intent;
  if (!combat) return intent.text;
  if (intent.kind === 'attack' || intent.kind === 'attackDebuff') {
    const damage = previewEnemyDamage(combat, enemy, intent.value);
    const times = intent.times && intent.times > 1 ? ` ×${intent.times}` : '';
    const status = intent.status ? ` · ${STATUS_LABELS[intent.status]}` : '';
    return `Attaque ${damage}${times}${status}`;
  }
  return intent.text;
}

function enemyHtml(enemy: CombatState['enemies'][number]): string {
  const def = ENEMIES[enemy.defId];
  const selected = combat?.selectedEnemyUid === enemy.uid;
  const dead = enemy.hp <= 0;
  const intentIcon = enemy.intent.kind === 'attack' || enemy.intent.kind === 'attackDebuff' ? 'claw' : enemy.intent.kind === 'defend' ? 'shield' : enemy.intent.kind === 'buff' ? 'banner' : 'eye';
  const statuses = [
    enemy.enraged ? 'ENRAGÉ' : '',
    enemy.statuses.strength > 0 ? `FORCE ${enemy.statuses.strength}` : '',
    enemy.statuses.weak > 0 ? `FAIBLESSE ${enemy.statuses.weak}` : '',
    enemy.statuses.vulnerable > 0 ? `VULN. ${enemy.statuses.vulnerable}` : ''
  ].filter(Boolean).join(' · ');
  return `
    <button class="enemy-card ${selected ? 'selected' : ''} ${dead ? 'dead' : ''}" data-action="select-enemy" data-uid="${enemy.uid}" ${dead ? 'disabled' : ''}>
      <span class="enemy-intent">${icon(intentIcon)}<b>${intentLabel(enemy)}</b></span>
      <span class="enemy-name">${def.name}</span>
      <span class="enemy-hp"><i style="width:${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%"></i><b>${enemy.hp}/${enemy.maxHp}</b></span>
      <span class="enemy-meta">${enemy.block > 0 ? `<em>${icon('shield')} ${enemy.block}</em>` : ''}${statuses ? `<small>${statuses}</small>` : ''}</span>
    </button>
  `;
}

function cardHtml(card: CardInstance, mode: 'play' | 'reward' | 'camp' | 'none'): string {
  const def = CARDS[card.defId];
  const error = mode === 'play' && combat ? getCardPlayError(combat, card) : null;
  const disabled = mode === 'play' && (Boolean(error) || busy);
  const action = mode === 'play' ? `data-action="play-card" data-uid="${card.uid}"` : mode === 'reward' ? `data-action="choose-reward" data-def-id="${card.defId}"` : mode === 'camp' ? `data-action="camp-card" data-uid="${card.uid}"` : 'disabled';
  return `
    <button class="game-card ${def.type} ${def.rarity} ${card.upgraded ? 'upgraded' : ''} ${mode === 'none' ? 'view-only' : ''}" ${action} ${disabled ? 'disabled' : ''}>
      <span class="card-cost">${def.cost}</span>
      <span class="card-art">${icon(def.icon)}<i class="rarity-gem"></i></span>
      <span class="card-name">${cardName(card)}</span>
      <span class="card-type">${TYPE_LABELS[def.type]} · ${RARITY_LABELS[def.rarity]}</span>
      <span class="card-description">${describeCard(def, card.upgraded)}</span>
      ${error ? `<span class="card-error">${error}</span>` : ''}
    </button>
  `;
}

function titleTemplate(): string {
  return `
    <section class="title-screen">
      <div class="title-kicker">DECK BUILDER FÉLIN</div>
      <h1><span>DUNGEON</span><strong>CHATS</strong><em>DES ÉGOUTS</em></h1>
      <p>Des griffes, des cartes et un roi rat à abattre.</p>
      <div class="title-actions">
        <button class="primary-button" data-action="new-run">Commencer l’aventure ${icon('paw')}</button>
        ${hasSave() ? '<button class="secondary-button" data-action="continue">Continuer l’aventure</button>' : ''}
      </div>
      <div class="title-footer"><span>6 étages</span><i></i><span>19 cartes</span><i></i><span>1 roi rat</span></div>
    </section>
  `;
}

function mapTemplate(): string {
  return `
    <section class="map-screen">
      <div class="section-heading">
        <div><span class="eyebrow">LE DONJON DES RATS</span><h2>Choisis ta prochaine salle</h2></div>
        <div class="floor-pips">${run.floors.map((_, index) => `<i class="${index < run.floorIndex ? 'done' : index === run.floorIndex ? 'active' : ''}"></i>`).join('')}</div>
      </div>
      <div class="map-scroll">
        <div class="map-floors">
          ${run.floors.map((floor, floorIndex) => `
            <div class="map-floor ${floorIndex === run.floorIndex ? 'active' : ''} ${floorIndex < run.floorIndex ? 'done' : ''}">
              <div class="map-floor-label">ÉTAGE ${floorIndex + 1}</div>
              <div class="map-nodes">${floor.map(mapNodeHtml).join('')}</div>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="map-hint">${icon('paw')} Choisis une salle illuminée</div>
    </section>
  `;
}

function combatTemplate(): string {
  if (!combat) return '';
  const playerStatuses = [
    combat.statuses.strength > 0 ? `FORCE ${combat.statuses.strength}` : '',
    combat.statuses.weak > 0 ? `FAIBLESSE ${combat.statuses.weak}` : '',
    combat.statuses.vulnerable > 0 ? `VULN. ${combat.statuses.vulnerable}` : ''
  ].filter(Boolean).join(' · ');
  return `
    <section class="combat-screen">
      <div class="player-panel glass">
        <span class="player-avatar">${icon('cat')}</span>
        <div class="player-copy"><span class="eyebrow">LE BALEFRÉ</span><b>${run.hero.hp}/${run.hero.maxHp} PV</b></div>
        <span class="player-block">${icon('shield')} ${combat.block} Armure</span>
        ${playerStatuses ? `<small>${playerStatuses}</small>` : ''}
      </div>
      <div class="enemy-hud">${combat.enemies.map(enemyHtml).join('')}</div>
      <div class="combat-bottom">
        <div class="pile-stats glass">
          <span>${icon('deck')} Pioche <b>${combat.drawPile.length}</b></span>
          <span>Défausse <b>${combat.discardPile.length}</b></span>
          <span>Éliminé <b>${combat.exhaustPile.length}</b></span>
          <small class="keyboard-hint">1–9 cartes · E fin de tour · D deck</small>
        </div>
        <div class="hand">${combat.hand.map((card) => cardHtml(card, 'play')).join('')}</div>
        <div class="turn-controls">
          <div class="energy-orb">${icon('paw')}<div class="energy-numbers"><b>${combat.energy}</b><span>/${combat.maxEnergy}</span></div><small>ÉNERGIE</small></div>
          <button class="end-turn" data-action="end-turn" ${busy || combat.phase !== 'player' ? 'disabled' : ''}>Fin de tour ${icon('paw')}</button>
        </div>
      </div>
    </section>
  `;
}

function rewardTemplate(): string {
  return `
    <section class="overlay-screen">
      <div class="reward-panel glass">
        <span class="eyebrow">VICTOIRE</span>
        <h2>Butin de guerre</h2>
        <p class="reward-gold">${icon('fish')} +${rewardGold} or ${run.hero.relics.includes('chalice') ? '· Calice de sang : +4 PV' : ''}</p>
        <h3>Choisis une carte pour ton deck</h3>
        <div class="reward-cards">${rewardOptions.map((id) => cardHtml({ uid: `reward-${id}`, defId: id, upgraded: false }, 'reward')).join('')}</div>
        <button class="text-button" data-action="skip-reward">Passer la récompense</button>
      </div>
    </section>
  `;
}

function campTemplate(): string {
  if (campMode !== 'menu') {
    return `
      <section class="overlay-screen">
        <div class="camp-panel glass">
          <span class="eyebrow">CAMP DES CHATS</span>
          <h2>${campMode === 'upgrade' ? 'Forge une carte' : 'Purge une carte'}</h2>
          <p>${campMode === 'upgrade' ? 'Choisis une carte à améliorer définitivement.' : `Choisis une carte à retirer pour 50 or. Tu as ${run.hero.gold} or.`}</p>
          <div class="deck-grid camp-deck">${run.hero.deck.map((card) => cardHtml(card, 'camp')).join('')}</div>
          <button class="text-button" data-action="camp-back">Retour au camp</button>
        </div>
      </section>
    `;
  }
  return `
    <section class="overlay-screen">
      <div class="camp-panel glass">
        <span class="eyebrow">CAMP DES CHATS</span>
        <h2>Un moment de répit</h2>
        <p>Choisis un rituel avant de descendre plus profond.</p>
        <div class="camp-options">
          <button class="camp-option" data-action="camp-rest">${icon('camp')}<b>Repos</b><span>Soigne 25 % de tes PV maximum.</span></button>
          <button class="camp-option" data-action="camp-forge">${icon('flame')}<b>Forge</b><span>Améliore une carte de ton deck.</span></button>
          <button class="camp-option" data-action="camp-remove">${icon('close')}<b>Purge</b><span>Retire une carte pour 50 or.</span></button>
        </div>
      </div>
    </section>
  `;
}

function treasureTemplate(): string {
  return `
    <section class="overlay-screen">
      <div class="treasure-panel glass">
        <span class="eyebrow">COFFRE AUX RELIQUES</span>
        <h2>Réclame une relique</h2>
        <p>Une ancienne puissance murmure dans le noir.</p>
        <div class="relic-options">${treasureOptions.map((id) => `<button class="relic-option" data-action="choose-relic" data-relic="${id}">${icon(RELICS[id].icon)}<b>${RELICS[id].name}</b><span>${RELICS[id].description}</span></button>`).join('')}</div>
      </div>
    </section>
  `;
}

function endTemplate(): string {
  const victory = screen === 'victory';
  return `
    <section class="overlay-screen end-screen">
      <div class="end-panel glass">
        <span class="eyebrow">${victory ? 'LE ROI-RAT EST VAINCU' : 'LE DONJON GAGNE'}</span>
        <h2>${victory ? 'Descente terminée' : 'Tu as été vaincu'}</h2>
        <p>${victory ? 'Le soleil se lève sur les égouts. Ton deck se souvient de chaque bataille.' : 'Le donjon garde ses secrets. Reviens avec un deck plus affûté.'}</p>
        <div class="end-stats"><span>Étages <b>${Math.min(run.floorIndex + 1, run.floors.length)}/${run.floors.length}</b></span><span>Deck <b>${run.hero.deck.length}</b></span><span>Or <b>${run.hero.gold}</b></span></div>
        <div class="title-actions"><button class="primary-button" data-action="restart">Rejouer ${icon('paw')}</button><button class="secondary-button" data-action="title">Écran titre</button></div>
      </div>
    </section>
  `;
}

function screenTemplate(): string {
  switch (screen) {
    case 'title': return titleTemplate();
    case 'map': return mapTemplate();
    case 'combat': return combatTemplate();
    case 'reward': return rewardTemplate();
    case 'camp': return campTemplate();
    case 'treasure': return treasureTemplate();
    case 'gameover':
    case 'victory': return endTemplate();
  }
}

function renderModal(): void {
  if (!deckOpen) {
    modalRoot.innerHTML = '';
    return;
  }
  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="deck-modal glass">
        <div class="modal-heading"><div><span class="eyebrow">TON ARSENAL</span><h2>Deck · ${run.hero.deck.length} cartes</h2></div><button class="icon-button" data-action="close-modal">${icon('close')}</button></div>
        <div class="deck-grid">${run.hero.deck.map((card) => cardHtml(card, 'none')).join('')}</div>
      </div>
    </div>
  `;
}

function render(): void {
  renderer.setMode(screen === 'title' ? 'title' : screen === 'combat' || screen === 'reward' || (screen === 'gameover' && combat) ? 'combat' : 'map');
  renderer.setCombat(combat, run.hero);
  renderTopbar();
  screenRoot.innerHTML = screenTemplate();
  renderModal();
}

render();
