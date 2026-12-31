import { Component, DestroyRef, inject, signal } from '@angular/core';
import { reducedMotion } from '../motion';

const SLIDE_MILLISECONDS = 7000;

/**
 * Controls for the project gallery on the home page. Razor renders the slides as a row that
 * scrolls and snaps, so swiping is the browser's own; this adds buttons, thumbnails and autoplay.
 */
@Component({
  selector: 'app-gallery',
  templateUrl: './gallery.html',
  styleUrl: './gallery.css',
  host: {
    '(keydown.arrowleft)': 'choose(index() - 1)',
    '(keydown.arrowright)': 'choose(index() + 1)',
  },
})
export class Gallery {
  private readonly track = document.querySelector<HTMLElement>('.gallery-track')!;
  protected readonly slides = Array.from(
    this.track.children as Iterable<HTMLElement>,
    (element) => ({
      element,
      title: element.querySelector('h2')!.textContent.trim(),
      image: element.querySelector('img')!.src,
    }),
  );

  protected readonly index = signal(0);
  protected readonly playing = signal(!reducedMotion().matches);
  /** True while someone is reading or using the gallery, which holds autoplay. */
  private held = false;

  constructor() {
    const listeners = new AbortController();
    const { signal } = listeners;
    const tile = this.track.parentElement!;
    const hold = (held: boolean) => () => (this.held = held);
    tile.addEventListener('pointerenter', hold(true), { signal });
    tile.addEventListener('pointerleave', hold(false), { signal });
    tile.addEventListener('focusin', hold(true), { signal });
    tile.addEventListener('focusout', hold(false), { signal });

    // Follow swipes, once the scroll has settled
    let settled: ReturnType<typeof setTimeout>;
    this.track.addEventListener(
      'scroll',
      () => {
        clearTimeout(settled);
        settled = setTimeout(() => this.index.set(this.slideInView()), 150);
      },
      { signal, passive: true },
    );
    // A swipe is a choice too, so it ends autoplay like the buttons do
    this.track.addEventListener('touchstart', () => this.playing.set(false), {
      signal,
      passive: true,
    });

    const timer = setInterval(() => {
      if (this.playing() && !this.held && !document.hidden) this.show(this.index() + 1);
    }, SLIDE_MILLISECONDS);

    inject(DestroyRef).onDestroy(() => {
      listeners.abort();
      clearInterval(timer);
      clearTimeout(settled);
    });
  }

  /** Shows a slide because someone asked to, which stops it moving on by itself. */
  protected choose(index: number): void {
    this.playing.set(false);
    this.show(index);
  }

  private show(index: number): void {
    const wrapped = (index + this.slides.length) % this.slides.length;
    this.index.set(wrapped);
    this.track.scrollTo({
      left: this.offset(wrapped),
      behavior: reducedMotion().matches ? 'instant' : 'smooth',
    });
  }

  private offset(index: number): number {
    return this.slides[index].element.offsetLeft - this.slides[0].element.offsetLeft;
  }

  private slideInView(): number {
    const distances = this.slides.map((_, i) => Math.abs(this.offset(i) - this.track.scrollLeft));
    return distances.indexOf(Math.min(...distances));
  }
}
