import { Component, ElementRef, inject, input, signal } from '@angular/core';
import { reducedMotion } from '../motion';

interface Card {
  element: HTMLElement;
  techs: string[];
}

/**
 * Filters the project cards Razor has already rendered, by the tech in their data-techs.
 * The choice is kept in the URL (/projects?tech=Angular) so a filtered view can be linked to.
 */
@Component({
  selector: 'app-project-filter',
  templateUrl: './project-filter.html',
  styleUrl: './project-filter.css',
  host: { '(window:hashchange)': 'revealTarget()' },
})
export class ProjectFilter {
  /** The techs to offer, as a JSON array in the element's attribute. */
  readonly techs = input([], { transform: (json: string): string[] => JSON.parse(json) });

  private readonly cards: Card[] = Array.from(
    document.querySelectorAll<HTMLElement>('[data-techs]'),
    (element) => ({ element, techs: JSON.parse(element.dataset['techs']!) }),
  );
  private transition?: ViewTransition;

  protected readonly active = signal<string | null>(null);
  protected readonly shown = signal(this.cards.length);

  constructor() {
    const tech = new URLSearchParams(location.search).get('tech');
    if (tech && this.count(tech)) this.apply(tech);
  }

  protected count(tech: string | null): number {
    return this.cards.filter((card) => matches(card, tech)).length;
  }

  protected choose(tech: string | null): void {
    if (tech === this.active()) return;

    const url = new URL(location.href);
    if (tech) url.searchParams.set('tech', tech);
    else url.searchParams.delete('tech');
    url.hash = '';
    history.replaceState(null, '', url);

    if (!document.startViewTransition || reducedMotion().matches) {
      this.apply(tech);
      return;
    }

    // Naming each card lets the browser slide it from its old place to its new one
    this.nameCards((card) => `project-${card.element.id}`);
    const transition = document.startViewTransition(() => this.apply(tech));
    this.transition = transition;
    // Rejects when a quick second click skips this animation; the filter still applies
    transition.ready.catch(() => {});
    transition.finished.finally(() => {
      if (this.transition === transition) this.nameCards(() => '');
    });
  }

  /** A link to a project that's filtered out clears the filter, so there's something to see. */
  protected revealTarget(): void {
    const target = this.cards.find((card) => `#${card.element.id}` === location.hash);
    if (!target?.element.hidden) return;
    this.apply(null);
    target.element.scrollIntoView();
  }

  private apply(tech: string | null): void {
    for (const card of this.cards) card.element.hidden = !matches(card, tech);
    this.active.set(tech);
    this.shown.set(this.count(tech));
  }

  private nameCards(name: (card: Card) => string): void {
    for (const card of this.cards) card.element.style.viewTransitionName = name(card);
  }
}

function matches(card: Card, tech: string | null): boolean {
  return tech === null || card.techs.includes(tech);
}
