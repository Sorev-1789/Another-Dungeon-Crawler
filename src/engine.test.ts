import { describe, expect, it } from 'vitest';
import { makeCard } from './data';
import { beginPlayerTurn, createCombat, createRun, drawCards, endPlayerTurn, enemyAct, playCard } from './engine';
import type { MapNode } from './types';

const node: MapNode = {
  id: 'test',
  floor: 0,
  type: 'combat',
  name: 'Test Chamber',
  subtitle: 'Test',
  enemies: ['skeleton']
};

function setup() {
  const run = createRun();
  const combat = createCombat(run, node, () => 0.5);
  combat.hand = [makeCard('strike', false, 'strike-test'), makeCard('guard', false, 'guard-test')];
  combat.drawPile = [];
  combat.discardPile = [];
  combat.energy = 3;
  return { run, combat, enemy: combat.enemies[0] };
}

describe('combat engine', () => {
  it('plays an attack card and spends energy', () => {
    const { run, combat, enemy } = setup();
    const result = playCard(combat, run.hero, 'strike-test', enemy.uid, () => 0.5);
    expect(result.ok).toBe(true);
    expect(enemy.hp).toBe(20);
    expect(combat.energy).toBe(2);
    expect(combat.discardPile.some((card) => card.uid === 'strike-test')).toBe(true);
  });

  it('gains block from a skill card', () => {
    const { run, combat } = setup();
    const result = playCard(combat, run.hero, 'guard-test', undefined, () => 0.5);
    expect(result.ok).toBe(true);
    expect(combat.block).toBe(5);
    expect(combat.energy).toBe(2);
  });

  it('upgrades block values', () => {
    const { run, combat } = setup();
    combat.hand = [makeCard('guard', true, 'guard-upgraded')];
    playCard(combat, run.hero, 'guard-upgraded', undefined, () => 0.5);
    expect(combat.block).toBe(8);
  });

  it('applies the Serpent Fang relic to attacks', () => {
    const { run, combat, enemy } = setup();
    run.hero.relics = ['fang'];
    playCard(combat, run.hero, 'strike-test', enemy.uid, () => 0.5);
    expect(enemy.hp).toBe(18);
  });

  it('wins combat when the last enemy falls', () => {
    const { run, combat, enemy } = setup();
    enemy.hp = 5;
    const result = playCard(combat, run.hero, 'strike-test', enemy.uid, () => 0.5);
    expect(result.ok).toBe(true);
    expect(combat.phase).toBe('won');
    expect(result.events.some((event) => event.type === 'victory')).toBe(true);
  });

  it('absorbs enemy damage with block', () => {
    const { run, combat, enemy } = setup();
    combat.block = 10;
    endPlayerTurn(combat);
    enemyAct(combat, run.hero, enemy.uid);
    expect(run.hero.hp).toBe(72);
    expect(combat.block).toBe(2);
    beginPlayerTurn(combat, run.hero, () => 0.5);
    expect(combat.block).toBe(0);
    expect(combat.phase).toBe('player');
  });

  it('applies Vulnerable with Sunder', () => {
    const { run, combat, enemy } = setup();
    combat.hand = [makeCard('sunder', false, 'sunder-test')];
    playCard(combat, run.hero, 'sunder-test', enemy.uid, () => 0.5);
    expect(enemy.hp).toBe(21);
    expect(enemy.statuses.vulnerable).toBe(2);
  });

  it('enrages the boss below half health', () => {
    const run = createRun();
    const bossNode: MapNode = { ...node, enemies: ['boss'] };
    const combat = createCombat(run, bossNode, () => 0.5);
    const boss = combat.enemies[0];
    boss.hp = 66;
    combat.hand = [makeCard('strike', false, 'strike-boss')];
    combat.drawPile = [];
    combat.discardPile = [];
    combat.energy = 3;
    playCard(combat, run.hero, 'strike-boss', boss.uid, () => 0.5);
    expect(boss.enraged).toBe(true);
    expect(boss.statuses.strength).toBe(3);
  });

  it('reshuffles the discard pile when drawing', () => {
    const { combat } = setup();
    combat.hand = [];
    combat.drawPile = [];
    combat.discardPile = [makeCard('strike', false, 'discard-test')];
    const events = drawCards(combat, 1, () => 0.5);
    expect(combat.hand).toHaveLength(1);
    expect(events.some((event) => event.type === 'shuffle')).toBe(true);
  });
});
