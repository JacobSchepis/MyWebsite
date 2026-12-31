import { Component, ElementRef, computed, signal, viewChild } from '@angular/core';
import { Command, PortfolioData, buildCommands, searchCommands } from './commands';

/** A search button that opens a jump-to-anything menu, also on Ctrl+K (Cmd+K on a Mac). */
@Component({
  selector: 'app-command-palette',
  templateUrl: './command-palette.html',
  styleUrl: './command-palette.css',
  host: { '(document:keydown)': 'onShortcut($event)' },
})
export class CommandPalette {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly commands = readCommands();

  protected readonly shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
  protected readonly query = signal('');
  protected readonly selected = signal(0);
  protected readonly results = computed(() => searchCommands(this.commands, this.query()));

  protected open(): void {
    this.search('');
    this.dialog().nativeElement.showModal();
  }

  protected search(query: string): void {
    this.query.set(query);
    this.select(0);
  }

  protected onShortcut(event: KeyboardEvent): void {
    if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    if (this.dialog().nativeElement.open) this.close();
    else this.open();
  }

  protected onKey(event: KeyboardEvent): void {
    const count = this.results().length;
    if (!count) return;

    if (event.key === 'ArrowDown') this.select((this.selected() + 1) % count);
    else if (event.key === 'ArrowUp') this.select((this.selected() + count - 1) % count);
    else if (event.key === 'Enter') this.go(this.results()[this.selected()]);
    else return;
    event.preventDefault();
  }

  protected go(command: Command): void {
    this.close();
    window.location.assign(command.url);
  }

  protected onDialogClick(event: MouseEvent): void {
    // The dialog's content covers all of it, so a click on the dialog itself is on the backdrop
    if (event.target === this.dialog().nativeElement) this.close();
  }

  private close(): void {
    this.dialog().nativeElement.close();
  }

  private select(index: number): void {
    this.selected.set(index);
    this.dialog()
      .nativeElement.querySelectorAll('[role=option]')
      [index]?.scrollIntoView({ block: 'nearest' });
  }
}

function readCommands(): Command[] {
  const json = document.getElementById('portfolio-data')?.textContent;
  return json ? buildCommands(JSON.parse(json) as PortfolioData) : [];
}
