import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProjectFilter } from './project-filter';

describe('ProjectFilter', () => {
  let cards: HTMLElement;

  beforeEach(() => {
    history.replaceState(null, '', '/projects');
    cards = document.createElement('div');
    cards.innerHTML = `
      <article id="site" data-techs='["Angular","C#"]'></article>
      <article id="engine" data-techs='["C++"]'></article>`;
    document.body.append(cards);
    window.matchMedia = () => ({ matches: true }) as MediaQueryList;
  });

  afterEach(() => cards.remove());

  function render(): ComponentFixture<ProjectFilter> {
    const fixture = TestBed.createComponent(ProjectFilter);
    fixture.componentRef.setInput('techs', '["Angular","C++"]');
    fixture.detectChanges();
    return fixture;
  }
  const visible = () =>
    [...cards.querySelectorAll('article')].filter((c) => !c.hidden).map((c) => c.id);
  const click = (fixture: ComponentFixture<ProjectFilter>, index: number) =>
    fixture.nativeElement.querySelectorAll('button')[index].click();

  it('shows only the matching cards, and puts the choice in the URL', () => {
    const fixture = render();
    expect(visible()).toEqual(['site', 'engine']);

    click(fixture, 2);
    expect(visible()).toEqual(['engine']);
    expect(new URLSearchParams(location.search).get('tech')).toBe('C++');

    click(fixture, 0);
    expect(visible()).toEqual(['site', 'engine']);
    expect(location.search).toBe('');
  });

  it('starts from the URL, ignoring a tech no project uses', () => {
    history.replaceState(null, '', '/projects?tech=Angular');
    render();
    expect(visible()).toEqual(['site']);

    cards.querySelectorAll('article').forEach((card) => (card.hidden = false));
    history.replaceState(null, '', '/projects?tech=Cobol');
    render();
    expect(visible()).toEqual(['site', 'engine']);
  });

  it('clears the filter when a link targets a hidden project', () => {
    Element.prototype.scrollIntoView = () => {};
    const fixture = render();
    click(fixture, 1);
    history.replaceState(null, '', '/projects?tech=Angular#engine');
    window.dispatchEvent(new Event('hashchange'));
    expect(visible()).toEqual(['site', 'engine']);
  });
});
