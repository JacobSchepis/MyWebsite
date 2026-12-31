import { reducedMotion } from './motion';

const TILES = '.main-page-element, .project, .contact-card, .cert-object, .about-panel';
const MAX_TILT_DEGREES = 4;

/**
 * Tells CSS where the pointer is over a tile, through custom properties on that tile.
 * site.css draws the glow (--glow-x/y); index.css tilts the small project tiles (--tilt-x/y).
 */
export function trackTileGlow(): void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const reduced = reducedMotion();

  document.addEventListener(
    'pointermove',
    (event) => {
      const tile = (event.target as Element).closest<HTMLElement>(TILES);
      if (!tile) return;

      const box = tile.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const tilt = reduced.matches ? 0 : MAX_TILT_DEGREES;
      tile.style.setProperty('--glow-x', `${x}px`);
      tile.style.setProperty('--glow-y', `${y}px`);
      tile.style.setProperty('--tilt-x', `${(0.5 - y / box.height) * tilt}deg`);
      tile.style.setProperty('--tilt-y', `${(x / box.width - 0.5) * tilt}deg`);
    },
    { passive: true },
  );
}
