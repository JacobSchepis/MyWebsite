import { Type } from '@angular/core';
import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { CommandPalette } from './app/command-palette/command-palette';
import { EmberField } from './app/ember-field/ember-field';
import { Gallery } from './app/gallery/gallery';
import { ProjectFilter } from './app/project-filter/project-filter';
import { trackTileGlow } from './app/tile-glow';

// The pages are plain HTML rendered by Razor. Each component here is registered as a custom
// element, so a page opts in by using its tag, and still works if this script never loads.
const elements: Record<string, Type<unknown>> = {
  'portfolio-embers': EmberField,
  'portfolio-palette': CommandPalette,
  'portfolio-filter': ProjectFilter,
  'portfolio-gallery': Gallery,
};

createApplication()
  .then(({ injector }) => {
    for (const [tag, component] of Object.entries(elements)) {
      customElements.define(tag, createCustomElement(component, { injector }));
    }
    trackTileGlow();
  })
  .catch((error) => console.error(error));
