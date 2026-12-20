import { ENEMIES } from './data';
import type { CombatEvent, CombatState, EnemyKind, EnemyState, HeroState } from './types';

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
    if (!context) throw new Error('Canvas 2D unavailable.');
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
        this.spawnBurst(position.x, position.y, event.target === 'player' ? '#ff7b72' : '#ffd166', critical ? 20 : 12, critical ? 180 : 120);
        this.addFloater(position.x, position.y - 30, event.amount > 0 ? `-${event.amount}` : `BLOC ${event.blocked}`, event.amount > 0 ? '#ffb3a7' : '#9fd8ff');
        break;
      }
      case 'block': {
        const position = this.targetPosition(event.target);
        this.spawnBurst(position.x, position.y, '#8fc9ff', 10, 90);
        this.addFloater(position.x, position.y - 30, `+${event.amount} ARMURE`, '#9fd8ff');
        break;
      }
      case 'heal': {
        const position = this.targetPosition(event.target);
        this.spawnBurst(position.x, position.y, '#7ce0a3', 14, 80);
        this.addFloater(position.x, position.y - 30, `+${event.amount} PV`, '#9af0b8');
        break;
      }
      case 'status': {
        const position = this.targetPosition(event.target);
        this.spawnBurst(position.x, position.y, '#c39bff', 10, 70);
        this.addFloater(position.x, position.y - 42, event.label, '#d7b8ff');
        break;
      }
      case 'energy':
        this.addFloater(this.playerBounds.x + this.playerBounds.w / 2, this.playerBounds.y, `+${event.amount} ÉNERGIE`, '#ffd98a');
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
    if (this.particles.length < 80 && Math.random() < delta * 8) {
      const green = Math.random() > 0.7;
      this.particles.push({
        x: Math.random() * this.width,
        y: this.height + 8,
        vx: (Math.random() - 0.5) * 18,
        vy: -18 - Math.random() * 35,
        life: 2.5 + Math.random() * 2,
        maxLife: 4.5,
        size: 1 + Math.random() * 2,
        color: green ? '#9be15d' : '#e8a054',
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
    gradient.addColorStop(0, '#10141f');
    gradient.addColorStop(0.55, '#1b2230');
    gradient.addColorStop(1, '#0d111a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(180, 200, 220, 0.055)';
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
    floor.addColorStop(0, 'rgba(30, 38, 50, 0)');
    floor.addColorStop(1, 'rgba(35, 42, 52, 0.95)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.5, w, h * 0.5);
    ctx.strokeStyle = 'rgba(180, 200, 220, 0.08)';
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
    this.drawArch(w * 0.5, h * 0.56, Math.min(w, h) * 0.42);
    this.drawTorch(w * 0.08, h * 0.34, time);
    this.drawTorch(w * 0.92, h * 0.34, time + 900);
    const fog = ctx.createRadialGradient(w * 0.5, h * 0.7, 10, w * 0.5, h * 0.7, w * 0.65);
    fog.addColorStop(0, 'rgba(120, 160, 130, 0.09)');
    fog.addColorStop(1, 'rgba(5, 7, 12, 0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, w, h);
  }

  private drawArch(x: number, y: number, radius: number): void {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = 'rgba(160, 180, 200, 0.11)';
    ctx.lineWidth = Math.max(8, radius * 0.06);
    ctx.beginPath();
    ctx.moveTo(x - radius, y + radius * 0.7);
    ctx.lineTo(x - radius, y);
    ctx.bezierCurveTo(x - radius, y - radius * 0.75, x + radius, y - radius * 0.75, x + radius, y);
    ctx.lineTo(x + radius, y + radius * 0.7);
    ctx.stroke();
    ctx.restore();
  }

  private drawTorch(x: number, y: number, time: number): void {
    const { ctx } = this;
    const flicker = 1 + Math.sin(time * 0.012 + x) * 0.12;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 95 * flicker);
    glow.addColorStop(0, 'rgba(255, 184, 92, 0.3)');
    glow.addColorStop(1, 'rgba(210, 105, 45, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 110, y - 110, 220, 220);
    ctx.strokeStyle = '#4a352a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.lineTo(x, y + 48);
    ctx.stroke();
    ctx.fillStyle = '#f59e55';
    ctx.beginPath();
    ctx.moveTo(x, y - 24 * flicker);
    ctx.bezierCurveTo(x + 18, y - 4, x + 10, y + 18, x, y + 20);
    ctx.bezierCurveTo(x - 12, y + 18, x - 16, y - 2, x, y - 24 * flicker);
    ctx.fill();
    ctx.fillStyle = '#ffe29a';
    ctx.beginPath();
    ctx.moveTo(x, y - 10 * flicker);
    ctx.bezierCurveTo(x + 7, y + 2, x + 5, y + 12, x, y + 13);
    ctx.bezierCurveTo(x - 6, y + 10, x - 6, y + 1, x, y - 10 * flicker);
    ctx.fill();
  }

  private drawTitle(time: number): void {
    const { ctx, width: w, height: h } = this;
    const x = w / 2;
    const y = h * 0.68;
    const scale = Math.max(0.9, Math.min(1.6, w / 850));
    ctx.save();
    ctx.strokeStyle = 'rgba(240, 212, 154, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 85 * scale, y + 20 * scale);
    ctx.lineTo(x - 85 * scale, y - 120 * scale);
    ctx.bezierCurveTo(x - 85 * scale, y - 220 * scale, x + 85 * scale, y - 220 * scale, x + 85 * scale, y - 120 * scale);
    ctx.lineTo(x + 85 * scale, y + 20 * scale);
    ctx.stroke();
    ctx.restore();
    this.drawCat(x, y + 40 * scale, scale * 1.2, time, false, false);
  }

  private drawMapRunes(time: number): void {
    const { ctx, width: w, height: h } = this;
    ctx.save();
    ctx.translate(w * 0.78, h * 0.42);
    ctx.rotate(time * 0.00005);
    ctx.strokeStyle = 'rgba(240, 212, 154, 0.06)';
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
    const scale = Math.max(0.7, Math.min(1.3, Math.min(w / 950, h / 680)));
    const heroX = w * 0.2;
    const heroY = h * 0.72;
    this.playerBounds = { x: heroX - 75 * scale, y: heroY - 160 * scale, w: 150 * scale, h: 180 * scale };
    this.drawCat(heroX, heroY, scale, time, time - this.heroHitAt < 220, time - this.heroAttackAt < 260);
    if (combat.block > 0) {
      ctx.fillStyle = 'rgba(120, 180, 255, 0.14)';
      ctx.strokeStyle = 'rgba(150, 205, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(heroX, heroY - 75 * scale, 78 * scale + Math.sin(time * 0.004) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const enemies = combat.enemies;
    const count = Math.max(1, enemies.length);
    enemies.forEach((enemy, index) => {
      const x = w * (0.44 + ((index + 0.5) / count) * 0.5);
      const y = h * 0.72;
      const enemyScale = scale * (enemy.defId === 'boss' ? 1.35 : enemy.defId === 'knight' ? 1.15 : 1);
      const bounds = { x: x - 70 * enemyScale, y: y - 160 * enemyScale, w: 140 * enemyScale, h: 180 * enemyScale };
      this.enemyBounds.set(enemy.uid, bounds);
      if (combat.selectedEnemyUid === enemy.uid && enemy.hp > 0) {
        ctx.strokeStyle = 'rgba(255, 214, 120, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 8, 62 * enemyScale, 18 * enemyScale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      this.drawRat(enemy, x, y, enemyScale, time);
      this.drawEnemyHealth(enemy, x, y - 150 * enemyScale, enemyScale);
    });
    ctx.restore();
  }

  private drawCat(x: number, y: number, scale: number, time: number, hit: boolean, attacking: boolean): void {
    const { ctx } = this;
    const bob = Math.sin(time * 0.003) * 3;
    const lunge = attacking ? 26 : 0;
    ctx.save();
    ctx.translate(x + lunge, y + bob);
    ctx.scale(scale, scale);
    ctx.globalAlpha = hit ? 0.65 + Math.sin(time * 0.08) * 0.25 : 1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 52, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c97b4a';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(28, -42);
    ctx.bezierCurveTo(70, -50, 72, -100, 48, -112);
    ctx.stroke();
    const body = ctx.createLinearGradient(0, -110, 0, 10);
    body.addColorStop(0, hit ? '#ffb3a7' : '#f2b56b');
    body.addColorStop(1, '#b96b3f');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, -52, 38, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8d49a';
    ctx.beginPath();
    ctx.ellipse(0, -48, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2b56b';
    ctx.beginPath();
    ctx.moveTo(-34, -104);
    ctx.lineTo(-42, -142);
    ctx.lineTo(-12, -122);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34, -104);
    ctx.lineTo(42, -142);
    ctx.lineTo(12, -122);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8d49a';
    ctx.beginPath();
    ctx.moveTo(-30, -108);
    ctx.lineTo(-34, -130);
    ctx.lineTo(-18, -118);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(30, -108);
    ctx.lineTo(34, -130);
    ctx.lineTo(18, -118);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2b56b';
    ctx.beginPath();
    ctx.ellipse(0, -104, 38, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.ellipse(0, -94, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#20242c';
    ctx.beginPath();
    ctx.ellipse(-13, -110, 5, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(13, -110, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9be15d';
    ctx.beginPath();
    ctx.ellipse(-13, -110, 2, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(13, -110, 2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97a7a';
    ctx.beginPath();
    ctx.moveTo(-5, -96);
    ctx.lineTo(5, -96);
    ctx.lineTo(0, -90);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c4034';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -88);
    ctx.quadraticCurveTo(0, -82, 8, -88);
    ctx.moveTo(-20, -94);
    ctx.lineTo(-48, -100);
    ctx.moveTo(-20, -88);
    ctx.lineTo(-48, -84);
    ctx.moveTo(20, -94);
    ctx.lineTo(48, -100);
    ctx.moveTo(20, -88);
    ctx.lineTo(48, -84);
    ctx.stroke();
    ctx.fillStyle = '#f2b56b';
    ctx.beginPath();
    ctx.ellipse(-24, -4, 14, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(24, -4, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8e0d0';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(30, -62);
    ctx.lineTo(62, -116);
    ctx.stroke();
    ctx.fillStyle = '#f8f0dc';
    ctx.beginPath();
    ctx.arc(66, -122, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b96b3f';
    ctx.beginPath();
    ctx.arc(66, -122, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawRat(enemy: EnemyState, x: number, y: number, scale: number, time: number): void {
    const { ctx } = this;
    const kind = ENEMIES[enemy.defId].kind;
    const bob = Math.sin(time * 0.003 + x) * 4;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(scale, scale);
    if (enemy.hp <= 0) {
      ctx.globalAlpha = 0.22;
      ctx.rotate(0.18);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 50, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    this.drawRatBody(kind, time, enemy.enraged);
    ctx.restore();
  }

  private drawRatBody(kind: EnemyKind, time: number, enraged: boolean): void {
    const { ctx } = this;
    const ghost = kind === 'wraith';
    const slime = kind === 'slime';
    const armored = kind === 'knight';
    const bone = kind === 'skeleton';
    const king = kind === 'boss';
    const pulse = 1 + Math.sin(time * (enraged ? 0.009 : 0.004)) * (enraged ? 0.08 : 0.04);
    if (king && enraged) {
      const glow = ctx.createRadialGradient(0, -80, 5, 0, -80, 100 * pulse);
      glow.addColorStop(0, 'rgba(255, 80, 80, 0.55)');
      glow.addColorStop(1, 'rgba(160, 30, 50, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-120, -190, 240, 240);
    }
    ctx.globalAlpha *= ghost ? 0.75 : 1;
    ctx.strokeStyle = ghost ? 'rgba(190, 205, 230, 0.5)' : '#b98282';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(30, -35);
    ctx.bezierCurveTo(70, -30, 76, -70, 58, -88);
    ctx.stroke();
    const fur = slime ? '#6fae7a' : bone ? '#d8d4c0' : ghost ? '#9fb4d8' : armored ? '#7d8798' : king ? '#8a5a4a' : '#9a8f86';
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, slime ? -42 : -58, slime ? 50 : 38, slime ? 42 : 50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-26, -100, 18, 0, Math.PI * 2);
    ctx.arc(26, -100, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b4b4';
    ctx.beginPath();
    ctx.arc(-26, -100, 10, 0, Math.PI * 2);
    ctx.arc(26, -100, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -88, 34, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4e6d0';
    ctx.beginPath();
    ctx.ellipse(0, -76, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enraged ? '#ff6b6b' : '#20242c';
    ctx.beginPath();
    ctx.arc(-12, -94, 4, 0, Math.PI * 2);
    ctx.arc(12, -94, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e88a8a';
    ctx.beginPath();
    ctx.arc(0, -82, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e8';
    ctx.beginPath();
    ctx.moveTo(-8, -72);
    ctx.lineTo(-3, -62);
    ctx.lineTo(2, -72);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -72);
    ctx.lineTo(3, -62);
    ctx.lineTo(-2, -72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c4034';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -80);
    ctx.lineTo(-42, -86);
    ctx.moveTo(-16, -74);
    ctx.lineTo(-42, -68);
    ctx.moveTo(16, -80);
    ctx.lineTo(42, -86);
    ctx.moveTo(16, -74);
    ctx.lineTo(42, -68);
    ctx.stroke();
    if (bone) {
      ctx.strokeStyle = '#f0ead8';
      ctx.lineWidth = 4;
      for (let index = 0; index < 3; index += 1) {
        ctx.beginPath();
        ctx.moveTo(-24, -48 + index * 10);
        ctx.quadraticCurveTo(0, -38 + index * 10, 24, -48 + index * 10);
        ctx.stroke();
      }
    }
    if (armored) {
      ctx.fillStyle = '#303a4c';
      ctx.strokeStyle = '#aab4c4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-34, -112);
      ctx.lineTo(34, -112);
      ctx.lineTo(40, -70);
      ctx.lineTo(-40, -70);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#c4ccd8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(38, -58);
      ctx.lineTo(62, -124);
      ctx.stroke();
    }
    if (king) {
      ctx.fillStyle = '#f0c75e';
      ctx.strokeStyle = '#9a6a2f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-30, -122);
      ctx.lineTo(-38, -154);
      ctx.lineTo(-14, -138);
      ctx.lineTo(0, -162);
      ctx.lineTo(14, -138);
      ctx.lineTo(38, -154);
      ctx.lineTo(30, -122);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawEnemyHealth(enemy: EnemyState, x: number, y: number, scale: number): void {
    const { ctx } = this;
    const width = 96 * scale;
    const height = 9 * scale;
    ctx.fillStyle = 'rgba(5, 7, 12, 0.85)';
    ctx.fillRect(x - width / 2 - 2, y - 2, width + 4, height + 4);
    ctx.fillStyle = '#3a2028';
    ctx.fillRect(x - width / 2, y, width, height);
    ctx.fillStyle = enemy.hp / enemy.maxHp > 0.35 ? '#e05a5a' : '#f08a4f';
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
      ctx.font = '700 18px "Trebuchet MS", sans-serif';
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
    this.floaters.push({ x, y, text, color, life: 1.1 });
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
