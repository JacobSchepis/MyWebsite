import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Gallery } from './gallery';

describe('Gallery', () => {
  let tile: HTMLElement;
  let reduced: boolean;

  beforeEach(() => {
    vi.useFakeTimers();
    reduced = false;
    window.matchMedia = () => ({ matches: reduced }) as MediaQueryList;
    tile = document.createElement('section');
    const slide = (title: string) => `<article data-title="${title}"><img src="/a.png"></article>`;
    tile.innerHTML = `<div class="gallery-track">${['A', 'B', 'C'].map(slide).join('')}</div>`;
    (tile.firstElementChild as HTMLElement).scrollTo = () => {};
    document.body.append(tile);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    tile.remove();
    vi.useRealTimers();
  });

  function render(): ComponentFixture<Gallery> {
    const fixture = TestBed.createComponent(Gallery);
    fixture.detectChanges();
    return fixture;
  }
  const click = (fixture: ComponentFixture<Gallery>, label: string) => {
    fixture.nativeElement.querySelector(`[aria-label="${label}"]`).click();
  };
  const current = (fixture: ComponentFixture<Gallery>) => {
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('[aria-current=true]').title;
  };

  it('steps through the slides, wrapping at both ends', () => {
    const fixture = render();
    click(fixture, 'Previous project');
    expect(current(fixture)).toBe('C');
    click(fixture, 'Next project');
    expect(current(fixture)).toBe('A');
    click(fixture, 'Show B');
    expect(current(fixture)).toBe('B');
  });

  it('plays by itself until someone picks a slide', () => {
    const fixture = render();
    vi.advanceTimersByTime(7000);
    expect(current(fixture)).toBe('B');

    click(fixture, 'Show A');
    vi.advanceTimersByTime(30_000);
    expect(current(fixture)).toBe('A');
  });

  it('waits while the pointer is over the tile', () => {
    const fixture = render();
    tile.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(30_000);
    expect(current(fixture)).toBe('A');

    tile.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(7000);
    expect(current(fixture)).toBe('B');
  });

  it('does not play by itself with reduced motion', () => {
    reduced = true;
    const fixture = render();
    vi.advanceTimersByTime(30_000);
    expect(current(fixture)).toBe('A');
  });
});
