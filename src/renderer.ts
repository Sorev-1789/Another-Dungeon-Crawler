import { ENEMIES } from './data';
import type { CombatEvent, CombatState, EnemyState, HeroState } from './types';

type RenderMode = 'title' | 'map' | 'combat';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class DungeonRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private mode: RenderMode = 'title';
  private combat: CombatState | null = null;
  private hero: HeroState | null = null;
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private enemyBounds = new Map<string, Bounds>();
  private playerBounds: Bounds = { x: 0, y: 0, w: 1, h: 1 };
  private onEnemySelect: ((uid: string) => void) | null = null;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private lastTime = 0;
  private shake = 0;
  private heroHitAt = 0;
  private heroAttackAt = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is unavailable.');
    this.ctx = context;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('click', (event) => this.handleClick(event));
    requestAnimationFrame((time) => this.loop(time));
  }

  setMode(mode: RenderMode): void {
    this.mode = mode;
  }

  setCombat(combat: CombatState | null, hero: HeroState | null): void {
    this.combat = combat;
    this.hero = hero;
  }

  setEnemySelectHandler(handler: (uid: string) => void): void {
    this.onEnemySelect = handler;
  }

  emit(event: CombatEvent): void {
    const now = performance.now();
    switch (event.type) {
      case 'damage': {
        const position = this.targetPosition(event.target);
        const critical = event.raw >= 15;
        this.shake = Math.max(this.shake, event.target === 'player' ? 10 : critical ? 7 : 4);
        if (event.target === 'player') this.heroHitAt = now;
        this.spawnBurst(position.x, position.y, event.target === 'player' ? '#ef6a6a' : '#f0b35a', critical ? 20 : 12, critical ? 180 : 120);
        const text = event.amount > 0 ? `-${event.amount}` : `BLOCK ${event.blocked}`;
        this.addFloater(position.x, position.y - 30, text, event.amount > 0 ? '#ffb0a0' : '#9fd8ff');
        break;
      }
      case 'block': {
        const position = this.targetPosition(event.target);
        this.spawnBurst(position.x, position.y, '#8fc9ff', 10, 90);
        this.addFloater(position.x, position.y - 30, `+${event.amount} BLOCK`, '#9fd8ff');
        break;
      }
      case 'heal': {
        const position = this.targetPosition(event.target);
        this.spawnBurst(position.x, position.y, '#7ce0a3', 14, 80);
        this.addFloater(position.x, position.y - 30, `+${event.amount} HP`, '#9af0b8');
        break;
      }
      case 'status': {
        const position = this.targetPosition(event.target);
        this.spawnBurst(position.x, position.y, '#c39bff', 10, 70);
        this.addFloater(position.x, position.y - 42, event.label, '#d7b8ff');
        break;
      }
      case 'energy':
        this.addFloater(this.playerBounds.x + this.playerBounds.w / 2, this.playerBounds.y, `+${event.amount} ENERGY`, '#ffd98a');
        break;
      case 'card':
        this.heroAttackAt = now;
        break;
      case 'shuffle':
        this.spawnBurst(this.width / 2, this.height * 0.55, '#8fa8d8', 18, 100);
        break;
      case 'victory':
        this.spawnBurst(this.width / 2, this.height * 0.35, '#ffd98a', 40, 220);
        break;
      case 'defeat':
        this.shake = 16;
        break;
    }
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width || window.innerWidth);
    this.height = Math.max(1, rect.height || window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private loop(time: number): void {
    const delta = this.lastTime ? Math.min(0.05, (time - this.lastTime) / 1000) : 0.016;
    this.lastTime = time;
    this.update(delta);
    this.draw(time);
    requestAnimationFrame((nextTime) => this.loop(nextTime));
  }

  private update(delta: number): void {
    this.shake *= 0.86;
    if (this.particles.length < 90 && Math.random() < delta * 10) {
      const blue = Math.random() > 0.72;
      this.particles.push({
        x: Math.random() * this.width,
        y: this.height + 8,
        vx: (Math.random() - 0.5) * 18,
        vy: -18 - Math.random() * 35,
        life: 2.5 + Math.random() * 2,
        maxLife: 4.5,
        size: 1 + Math.random() * 2,
        color: blue ? '#7ea6d8' : '#d88b4a',
        gravity: -2
      });
    }
    for (const particle of this.particles) {
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += particle.gravity * delta;
      particle.life -= delta;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    for (const floater of this.floaters) {
      floater.y -= 34 * delta;
      floater.life -= delta;
    }
    this.floaters = this.floaters.filter((floater) => floater.life > 0);
  }

  private draw(time: number): void {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.drawBackground(time);
    if (this.mode === 'combat' && this.combat && this.hero) this.drawCombat(time);
    if (this.mode === 'title') this.drawTitle(time);
    if (this.mode === 'map') this.drawMapRunes(time);
    this.drawParticles();
    this.drawFloaters();
  }

  private drawBackground(time: number): void {
    const { ctx, width: w, height: h } = this;
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#080a12');
    gradient.addColorStop(0.52, '#111522');
    gradient.addColorStop(1, '#090b12');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(145, 165, 200, 0.045)';
    ctx.lineWidth = 1;
    const brickH = 42;
    for (let row = 0; row < Math.ceil(h * 0.62 / brickH); row += 1) {
      const y = row * brickH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const offset = row % 2 ? 55 : 0;
      for (let x = offset; x < w; x += 110) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + brickH);
        ctx.stroke();
      }
    }

    const floor = ctx.createLinearGradient(0, h * 0.55, 0, h);
    floor.addColorStop(0, 'rgba(20, 25, 38, 0)');
    floor.addColorStop(1, 'rgba(24, 28, 40, 0.95)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.5, w, h * 0.5);
    ctx.strokeStyle = 'rgba(150, 170, 205, 0.07)';
    for (let index = -8; index <= 8; index += 1) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + index * 24, h * 0.52);
      ctx.lineTo(w / 2 + index * w * 0.12, h);
      ctx.stroke();
    }
    for (let index = 1; index < 7; index += 1) {
      const y = h * 0.52 + Math.pow(index / 7, 1.7) * h * 0.48;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    this.drawArch(w * 0.5, h * 0.56, Math.min(w, h) * 0.42, time);
    this.drawTorch(w * 0.08, h * 0.34, time);
    this.drawTorch(w * 0.92, h * 0.34, time + 900);

    const fog = ctx.createRadialGradient(w * 0.5, h * 0.7, 10, w * 0.5, h * 0.7, w * 0.65);
    fog.addColorStop(0, 'rgba(90, 110, 150, 0.08)');
    fog.addColorStop(1, 'rgba(5, 7, 12, 0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, w, h);
  }

  private drawArch(x: number, y: number, radius: number, time: number): void {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 150, 185, 0.09)';
    ctx.lineWidth = Math.max(8, radius * 0.06);
    ctx.beginPath();
    ctx.moveTo(x - radius, y + radius * 0.7);
    ctx.lineTo(x - radius, y);
    ctx.bezierCurveTo(x - radius, y - radius * 0.75, x + radius, y - radius * 0.75, x + radius, y);
    ctx.lineTo(x + radius, y + radius * 0.7);
    ctx.stroke();
    ctx.strokeStyle = `rgba(200, 169, 106, ${0.025 + Math.sin(time * 0.001) * 0.008})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.72, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  private drawTorch(x: number, y: number, time: number): void {
    const { ctx } = this;
    const flicker = 1 + Math.sin(time * 0.012 + x) * 0.12 + Math.sin(time * 0.021) * 0.06;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 95 * flicker);
    glow.addColorStop(0, 'rgba(255, 174, 82, 0.28)');
    glow.addColorStop(0.35, 'rgba(210, 105, 45, 0.1)');
    glow.addColorStop(1, 'rgba(210, 105, 45, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 110, y - 110, 220, 220);
    ctx.strokeStyle = '#3b2b25';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.lineTo(x, y + 48);
    ctx.stroke();
    ctx.fillStyle = '#e98b45';
    ctx.beginPath();
    ctx.moveTo(x, y - 24 * flicker);
    ctx.bezierCurveTo(x + 18, y - 4, x + 10, y + 18, x, y + 20);
    ctx.bezierCurveTo(x - 12, y + 18, x - 16, y - 2, x, y - 24 * flicker);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.moveTo(x, y - 10 * flicker);
    ctx.bezierCurveTo(x + 7, y + 2, x + 5, y + 12, x, y + 13);
    ctx.bezierCurveTo(x - 6, y + 10, x - 6, y + 1, x, y - 10 * flicker);
    ctx.fill();
  }

  private drawTitle(time: number): void {
    const { ctx, width: w, height: h } = this;
    const x = w / 2;
    const y = h * 0.63;
    const scale = Math.max(0.8, Math.min(1.5, w / 900));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const glow = ctx.createRadialGradient(0, -40, 10, 0, -40, 180);
    glow.addColorStop(0, 'rgba(185, 74, 72, 0.18)');
    glow.addColorStop(1, 'rgba(185, 74, 72, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-200, -240, 400, 400);
    ctx.strokeStyle = 'rgba(200, 169, 106, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-85, 100);
    ctx.lineTo(-85, -40);
    ctx.bezierCurveTo(-85, -150, 85, -150, 85, -40);
    ctx.lineTo(85, 100);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200, 169, 106, 0.12)';
    ctx.lineWidth = 14;
    ctx.stroke();
    this.drawHeroFigure(0, 80, 1.15, time, false, false);
    ctx.restore();
  }

  private drawMapRunes(time: number): void {
    const { ctx, width: w, height: h } = this;
    ctx.save();
    ctx.translate(w * 0.78, h * 0.42);
    ctx.rotate(time * 0.00005);
    ctx.strokeStyle = 'rgba(200, 169, 106, 0.055)';
    ctx.lineWidth = 2;
    for (let radius = 60; radius < 260; radius += 55) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let index = 0; index < 8; index += 1) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(70, 0);
      ctx.lineTo(230, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCombat(time: number): void {
    if (!this.combat || !this.hero) return;
    const { ctx, width: w, height: h, combat } = this;
    ctx.save();
    if (this.shake > 0.3) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    const scale = Math.max(0.65, Math.min(1.25, Math.min(w / 1000, h / 700)));
    const heroX = w * 0.18;
    const heroY = h * 0.72;
    this.playerBounds = { x: heroX - 70 * scale, y: heroY - 150 * scale, w: 140 * scale, h: 170 * scale };
    this.drawHeroFigure(heroX, heroY, scale, time, this.heroHitAt > 0 && time - this.heroHitAt < 220, time - this.heroAttackAt < 260);
    if (combat.block > 0) {
      ctx.fillStyle = 'rgba(120, 180, 255, 0.16)';
      ctx.strokeStyle = 'rgba(150, 205, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(heroX, heroY - 70 * scale, 75 * scale + Math.sin(time * 0.004) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const enemies = combat.enemies;
    const count = Math.max(1, enemies.length);
    enemies.forEach((enemy, index) => {
      const x = w * (0.42 + ((index + 0.5) / count) * 0.52);
      const y = h * 0.72;
      const enemyScale = scale * (enemy.defId === 'boss' ? 1.35 : enemy.defId === 'knight' ? 1.15 : 1);
      const bounds = { x: x - 65 * enemyScale, y: y - 155 * enemyScale, w: 130 * enemyScale, h: 175 * enemyScale };
      this.enemyBounds.set(enemy.uid, bounds);
      const selected = combat.selectedEnemyUid === enemy.uid && enemy.hp > 0;
      if (selected) {
        ctx.strokeStyle = 'rgba(230, 190, 110, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 8, 58 * enemyScale, 18 * enemyScale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      this.drawEnemyFigure(enemy, x, y, enemyScale, time);
      this.drawEnemyHealth(enemy, x, y - 145 * enemyScale, enemyScale);
    });
    ctx.restore();
  }

  private drawHeroFigure(x: number, y: number, scale: number, time: number, hit: boolean, attacking: boolean): void {
    const { ctx } = this;
    const bob = Math.sin(time * 0.003) * 3;
    const lunge = attacking ? 24 : 0;
    ctx.save();
    ctx.translate(x + lunge, y + bob);
    ctx.scale(scale, scale);
    ctx.globalAlpha = hit ? 0.65 + Math.sin(time * 0.08) * 0.25 : 1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    const cloak = ctx.createLinearGradient(0, -120, 0, 10);
    cloak.addColorStop(0, hit ? '#d98b8b' : '#384157');
    cloak.addColorStop(1, '#11141f');
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.bezierCurveTo(-42, -100, -48, -40, -38, 4);
    ctx.lineTo(-12, -8);
    ctx.lineTo(0, 8);
    ctx.lineTo(14, -8);
    ctx.lineTo(40, 4);
    ctx.bezierCurveTo(48, -42, 40, -102, 0, -118);
    ctx.fill();
    ctx.fillStyle = '#171b28';
    ctx.beginPath();
    ctx.arc(0, -112, 28, Math.PI, 0);
    ctx.lineTo(24, -82);
    ctx.lineTo(-24, -82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d7b47a';
    ctx.beginPath();
    ctx.arc(0, -103, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#11141f';
    ctx.beginPath();
    ctx.arc(-5, -105, 2, 0, Math.PI * 2);
    ctx.arc(5, -105, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8c4d8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(28, -70);
    ctx.lineTo(62, -122);
    ctx.stroke();
    ctx.strokeStyle = '#e7d6a7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(58, -116);
    ctx.lineTo(68, -130);
    ctx.stroke();
    ctx.fillStyle = '#26314a';
    ctx.strokeStyle = '#8fa8c8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-42, -76);
    ctx.lineTo(-62, -66);
    ctx.lineTo(-58, -28);
    ctx.lineTo(-38, -12);
    ctx.lineTo(-22, -32);
    ctx.lineTo(-24, -66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawEnemyFigure(enemy: EnemyState, x: number, y: number, scale: number, time: number): void {
    const { ctx } = this;
    const bob = Math.sin(time * 0.003 + x) * 4;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(scale, scale);
    if (enemy.hp <= 0) {
      ctx.globalAlpha = 0.22;
      ctx.rotate(0.18);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    switch (ENEMIES[enemy.defId].kind) {
      case 'goblin':
        this.drawGoblin(time);
        break;
      case 'skeleton':
        this.drawSkeleton(time);
        break;
      case 'slime':
        this.drawSlime(time);
        break;
      case 'wraith':
        this.drawWraith(time);
        break;
      case 'knight':
        this.drawKnight(time);
        break;
      case 'boss':
        this.drawBoss(time, enemy.enraged);
        break;
    }
    ctx.restore();
  }

  private drawGoblin(time: number): void {
    const { ctx } = this;
    ctx.fillStyle = '#547a58';
    ctx.beginPath();
    ctx.ellipse(0, -62, 34, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-26, -92);
    ctx.lineTo(-52, -108);
    ctx.lineTo(-34, -72);
    ctx.moveTo(26, -92);
    ctx.lineTo(52, -108);
    ctx.lineTo(34, -72);
    ctx.fill();
    ctx.fillStyle = '#d7d59a';
    ctx.beginPath();
    ctx.arc(-11, -72, 4, 0, Math.PI * 2);
    ctx.arc(11, -72, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8c4d8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, -48);
    ctx.lineTo(52, -82 + Math.sin(time * 0.004) * 4);
    ctx.stroke();
    ctx.fillStyle = '#2b3828';
    ctx.fillRect(-24, -20, 16, 28);
    ctx.fillRect(8, -20, 16, 28);
  }

  private drawSkeleton(time: number): void {
    const { ctx } = this;
    ctx.strokeStyle = '#c8c6b4';
    ctx.fillStyle = '#c8c6b4';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -104, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#20232c';
    ctx.beginPath();
    ctx.arc(-9, -106, 5, 0, Math.PI * 2);
    ctx.arc(9, -106, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c8c6b4';
    ctx.beginPath();
    ctx.moveTo(0, -78);
    ctx.lineTo(0, -28);
    for (let index = 0; index < 4; index += 1) {
      ctx.moveTo(-24, -68 + index * 10);
      ctx.quadraticCurveTo(0, -58 + index * 10, 24, -68 + index * 10);
    }
    ctx.moveTo(0, -28);
    ctx.lineTo(-20, 4);
    ctx.moveTo(0, -28);
    ctx.lineTo(20, 4);
    ctx.stroke();
    ctx.strokeStyle = '#9aa7b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, -60);
    ctx.lineTo(52, -112 + Math.sin(time * 0.003) * 3);
    ctx.stroke();
  }

  private drawSlime(time: number): void {
    const { ctx } = this;
    const squish = 1 + Math.sin(time * 0.005) * 0.08;
    const gradient = ctx.createRadialGradient(-10, -70, 5, 0, -50, 60);
    gradient.addColorStop(0, '#8bc6a0');
    gradient.addColorStop(1, '#294f4a');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(0, -42, 48 * squish, 42 / squish, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7f5d0';
    ctx.beginPath();
    ctx.arc(-14, -54, 5, 0, Math.PI * 2);
    ctx.arc(14, -54, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d7f5d0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -38, 14, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  private drawWraith(time: number): void {
    const { ctx } = this;
    const float = Math.sin(time * 0.002) * 8;
    ctx.translate(0, float);
    const gradient = ctx.createLinearGradient(0, -130, 0, 10);
    gradient.addColorStop(0, 'rgba(190, 205, 230, 0.85)');
    gradient.addColorStop(1, 'rgba(70, 85, 120, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, -130);
    ctx.bezierCurveTo(-48, -110, -44, -40, -30, 4);
    ctx.quadraticCurveTo(-12, -12, 0, 8);
    ctx.quadraticCurveTo(12, -12, 30, 4);
    ctx.bezierCurveTo(44, -40, 48, -110, 0, -130);
    ctx.fill();
    ctx.fillStyle = '#11152a';
    ctx.beginPath();
    ctx.ellipse(0, -94, 24, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b9d8ff';
    ctx.beginPath();
    ctx.arc(-8, -96, 3, 0, Math.PI * 2);
    ctx.arc(8, -96, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawKnight(time: number): void {
    const { ctx } = this;
    const gradient = ctx.createLinearGradient(0, -130, 0, 0);
    gradient.addColorStop(0, '#7d8798');
    gradient.addColorStop(1, '#252b38');
    ctx.fillStyle = gradient;
    ctx.strokeStyle = '#aab4c4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-38, -110);
    ctx.lineTo(38, -110);
    ctx.lineTo(46, -20);
    ctx.lineTo(0, 8);
    ctx.lineTo(-46, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#171b24';
    ctx.fillRect(-28, -100, 56, 18);
    ctx.fillStyle = '#ef8c62';
    ctx.fillRect(-18, -94, 10, 4);
    ctx.fillRect(8, -94, 10, 4);
    ctx.strokeStyle = '#c4ccd8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(42, -70);
    ctx.lineTo(68, -142 + Math.sin(time * 0.003) * 3);
    ctx.stroke();
    ctx.fillStyle = '#303a4c';
    ctx.beginPath();
    ctx.moveTo(-44, -84);
    ctx.lineTo(-70, -70);
    ctx.lineTo(-62, -20);
    ctx.lineTo(-36, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawBoss(time: number, enraged: boolean): void {
    const { ctx } = this;
    const pulse = 1 + Math.sin(time * (enraged ? 0.009 : 0.004)) * (enraged ? 0.09 : 0.05);
    const glow = ctx.createRadialGradient(0, -72, 5, 0, -72, 90 * pulse);
    glow.addColorStop(0, enraged ? 'rgba(255, 70, 70, 0.78)' : 'rgba(255, 100, 90, 0.5)');
    glow.addColorStop(1, 'rgba(160, 30, 50, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-110, -180, 220, 220);
    ctx.fillStyle = '#3b1d2a';
    ctx.strokeStyle = '#a34a58';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -140);
    ctx.bezierCurveTo(-70, -130, -76, -40, -40, 0);
    ctx.lineTo(0, -18);
    ctx.lineTo(40, 0);
    ctx.bezierCurveTo(76, -40, 70, -130, 0, -140);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d5b078';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-34, -124);
    ctx.quadraticCurveTo(-70, -170, -46, -190);
    ctx.moveTo(34, -124);
    ctx.quadraticCurveTo(70, -170, 46, -190);
    ctx.stroke();
    ctx.fillStyle = enraged ? '#ff8a6a' : '#ffb08a';
    ctx.beginPath();
    ctx.arc(0, -76, 20 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c1f32';
    ctx.beginPath();
    ctx.arc(0, -76, 9 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawEnemyHealth(enemy: EnemyState, x: number, y: number, scale: number): void {
    const { ctx } = this;
    const width = 92 * scale;
    const height = 8 * scale;
    ctx.fillStyle = 'rgba(5, 7, 12, 0.8)';
    ctx.fillRect(x - width / 2 - 2, y - 2, width + 4, height + 4);
    ctx.fillStyle = '#3a2028';
    ctx.fillRect(x - width / 2, y, width, height);
    ctx.fillStyle = enemy.hp / enemy.maxHp > 0.35 ? '#b94a48' : '#e07a4f';
    ctx.fillRect(x - width / 2, y, width * Math.max(0, enemy.hp / enemy.maxHp), height);
    if (enemy.block > 0) {
      ctx.fillStyle = '#79b7f2';
      ctx.fillRect(x - width / 2, y - 7 * scale, width * Math.min(1, enemy.block / enemy.maxHp), 3 * scale);
    }
  }

  private drawParticles(): void {
    const { ctx } = this;
    for (const particle of this.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawFloaters(): void {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const floater of this.floaters) {
      ctx.globalAlpha = Math.min(1, floater.life * 2);
      ctx.font = '700 17px Georgia, serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(5, 7, 12, 0.85)';
      ctx.strokeText(floater.text, floater.x, floater.y);
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, floater.x, floater.y);
    }
    ctx.globalAlpha = 1;
  }

  private targetPosition(target: 'player' | string): { x: number; y: number } {
    if (target === 'player') return { x: this.playerBounds.x + this.playerBounds.w / 2, y: this.playerBounds.y + this.playerBounds.h * 0.45 };
    const bounds = this.enemyBounds.get(target);
    if (bounds) return { x: bounds.x + bounds.w / 2, y: bounds.y + bounds.h * 0.45 };
    return { x: this.width * 0.65, y: this.height * 0.5 };
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number): void {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.65);
      const life = 0.35 + Math.random() * 0.55;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 30,
        life,
        maxLife: life,
        size: 1.5 + Math.random() * 3,
        color,
        gravity: 180
      });
    }
  }

  private addFloater(x: number, y: number, text: string, color: string): void {
    this.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  private handleClick(event: MouseEvent): void {
    if (this.mode !== 'combat') return;
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    for (const [uid, bounds] of this.enemyBounds) {
      if (x >= bounds.x && x <= bounds.x + bounds.w && y >= bounds.y && y <= bounds.y + bounds.h) {
        this.onEnemySelect?.(uid);
        return;
      }
    }
  }
}
