import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { reducedMotion } from '../motion';

interface Ember {
  x: number;
  y: number;
  vx: number;
  rise: number;
  size: number;
  phase: number;
  sprite: HTMLCanvasElement;
}

const COLOURS = ['251, 146, 60', '253, 186, 116', '249, 115, 22', '244, 114, 182'];
const SPRITE_SIZE = 64;
const PIXELS_PER_EMBER = 16_000;
const MAX_EMBERS = 110;
const POINTER_RADIUS = 150;

/** Glowing embers that drift up behind the page and scatter away from the pointer. */
@Component({
  selector: 'app-ember-field',
  template: '<canvas #canvas aria-hidden="true"></canvas>',
  styles: `
    canvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: -1;
      pointer-events: none;
    }
  `,
})
export class EmberField {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);

  private readonly pointer = { x: -9999, y: -9999 };
  private readonly sprites = COLOURS.map(drawSprite);
  private embers: Ember[] = [];
  private width = 0;
  private height = 0;
  private frame = 0;
  private lastTime = 0;

  constructor() {
    afterNextRender(() => this.start());
  }

  private start(): void {
    const context = this.canvas().nativeElement.getContext('2d');
    if (!context) return;

    const reduced = reducedMotion();
    const listeners = new AbortController();
    const { signal } = listeners;

    const draw = (time: number) => {
      // Capped so embers don't leap after a slow frame
      const seconds = Math.min((time - this.lastTime) / 1000, 0.05);
      this.lastTime = time;
      this.step(context, seconds, time / 1000);
      this.frame = requestAnimationFrame(draw);
    };
    const restart = () => {
      cancelAnimationFrame(this.frame);
      context.clearRect(0, 0, this.width, this.height);
      if (reduced.matches || document.hidden) return;
      this.lastTime = performance.now();
      this.frame = requestAnimationFrame(draw);
    };

    this.resize(context);
    window.addEventListener('resize', () => this.resize(context), { signal });
    window.addEventListener(
      'pointermove',
      ({ clientX, clientY }) => Object.assign(this.pointer, { x: clientX, y: clientY }),
      { signal, passive: true },
    );
    document.addEventListener('visibilitychange', restart, { signal });
    reduced.addEventListener('change', restart, { signal });
    this.destroyRef.onDestroy(() => {
      listeners.abort();
      cancelAnimationFrame(this.frame);
    });
    restart();
  }

  private resize(context: CanvasRenderingContext2D): void {
    const ratio = Math.min(window.devicePixelRatio, 2);
    const widthChanged = this.width !== window.innerWidth;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    context.canvas.width = this.width * ratio;
    context.canvas.height = this.height * ratio;
    context.scale(ratio, ratio);

    // Phones resize vertically whenever the address bar hides, so only a new width reseeds
    if (widthChanged) {
      const count = Math.min(MAX_EMBERS, Math.round((this.width * this.height) / PIXELS_PER_EMBER));
      this.embers = Array.from({ length: count }, () => this.spawn(Math.random() * this.height));
    }
  }

  private spawn(y: number): Ember {
    return {
      x: Math.random() * this.width,
      y,
      vx: 0,
      rise: 14 + Math.random() * 34,
      size: 0.8 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      sprite: this.sprites[Math.floor(Math.random() * this.sprites.length)],
    };
  }

  private step(context: CanvasRenderingContext2D, seconds: number, now: number): void {
    context.clearRect(0, 0, this.width, this.height);
    context.globalCompositeOperation = 'lighter';

    for (const ember of this.embers) {
      const dx = ember.x - this.pointer.x;
      const dy = ember.y - this.pointer.y;
      const distance = Math.hypot(dx, dy) || 1;
      const push = Math.max(0, 1 - distance / POINTER_RADIUS);

      ember.vx = (ember.vx + (dx / distance) * push * 500 * seconds) * Math.exp(-2 * seconds);
      ember.x += (ember.vx + Math.sin(now * 0.7 + ember.phase) * 9) * seconds;
      ember.y += ((dy / distance) * push * 90 - ember.rise) * seconds;

      if (ember.y < -10 || ember.x < -40 || ember.x > this.width + 40) {
        Object.assign(ember, this.spawn(this.height + 10));
      }

      // Embers cool as they rise, and flicker on the way
      const heat = 0.3 + 0.7 * Math.min(1, Math.max(0, ember.y / this.height));
      const alpha = heat * (0.65 + 0.35 * Math.sin(now * 3 + ember.phase * 5));
      const size = ember.size * 14;
      context.globalAlpha = alpha;
      context.drawImage(ember.sprite, ember.x - size / 2, ember.y - size / 2, size, size);
    }
    context.globalAlpha = 1;
  }
}

/** One ember, a bright core in a soft halo. Drawn once, as gradients are slow to redo per frame. */
function drawSprite(colour: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = SPRITE_SIZE;
  const context = sprite.getContext('2d');
  if (!context) return sprite;

  const centre = SPRITE_SIZE / 2;
  const glow = context.createRadialGradient(centre, centre, 0, centre, centre, centre);
  glow.addColorStop(0, `rgba(${colour}, 1)`);
  glow.addColorStop(0.12, `rgba(${colour}, 0.9)`);
  glow.addColorStop(0.25, `rgba(${colour}, 0.28)`);
  glow.addColorStop(1, `rgba(${colour}, 0)`);
  context.fillStyle = glow;
  context.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return sprite;
}
