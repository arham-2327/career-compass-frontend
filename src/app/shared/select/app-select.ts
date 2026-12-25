import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, forwardRef, HostListener, Input, OnDestroy } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface SelectOption {
  value: string;
  label: string;
  /** Small second line under the label. */
  hint?: string;
  /** Material icon name shown in a tile before the label. */
  icon?: string;
}

const MENU_MAX = 320;

/**
 * A styled dropdown that works with ngModel / reactive forms (replaces the browser's plain <select>).
 * Keyboard: Arrow keys move, Enter selects, Escape closes, typing in the search box filters.
 * The menu is `position: fixed`, so it is never clipped by a card with `overflow: hidden`, and it
 * opens upwards when there is not enough room below.
 */
@Component({
  selector: 'app-select',
  templateUrl: './app-select.html',
  styleUrl: './app-select.scss',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AppSelect), multi: true }]
})
export class AppSelect implements ControlValueAccessor, OnDestroy {
  @Input() options: SelectOption[] = [];
  @Input() placeholder = 'Select…';
  @Input() searchable = false;
  @Input() searchPlaceholder = 'Search…';
  /** id of the trigger button, so a <label for="…"> can point at it. */
  @Input() inputId = '';
  @Input() ariaLabel = '';

  value = '';
  disabled = false;
  open = false;
  query = '';
  activeIndex = -1;
  pos = { top: 0, left: 0, width: 0, up: false, listMax: MENU_MAX };

  private onChange: (v: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  // Offset of the menu's containing block from the viewport (0 normally; non-zero if an ancestor has a transform/filter).
  private origin = { x: 0, y: 0 };
  private want = { top: 0, left: 0 };

  // The app runs without zone.js, so changes that do not come from a template event must refresh the view themselves.
  constructor(private readonly host: ElementRef<HTMLElement>, private readonly cdr: ChangeDetectorRef) {}

  // ---- ControlValueAccessor ----
  writeValue(v: string | null): void { this.value = v ?? ''; this.cdr.markForCheck(); }
  registerOnChange(fn: (v: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this.disabled = isDisabled; this.cdr.markForCheck(); }

  get selected(): SelectOption | undefined { return this.options.find((o) => o.value === this.value); }

  get filtered(): SelectOption[] {
    const q = this.query.trim().toLowerCase();
    return q ? this.options.filter((o) => o.label.toLowerCase().includes(q) || (o.hint ?? '').toLowerCase().includes(q)) : this.options;
  }

  // ---- Open / close ----
  toggle(): void { this.open ? this.close() : this.openMenu(); }

  openMenu(): void {
    if (this.disabled || this.open) { return; }
    this.query = '';
    this.origin = { x: 0, y: 0 };
    this.place();
    this.open = true;
    const i = this.filtered.findIndex((o) => o.value === this.value);
    this.activeIndex = i >= 0 ? i : 0;
    document.addEventListener('scroll', this.reposition, { capture: true, passive: true });
    window.addEventListener('resize', this.reposition);
    setTimeout(() => {
      this.calibrate();
      this.host.nativeElement.querySelector<HTMLInputElement>('.search input')?.focus({ preventScroll: true });
      this.scrollToActive();
      this.cdr.markForCheck();
    });
  }

  close(focusTrigger = false): void {
    if (!this.open) { return; }
    this.open = false;
    this.onTouched();
    document.removeEventListener('scroll', this.reposition, true);
    window.removeEventListener('resize', this.reposition);
    if (focusTrigger) { this.host.nativeElement.querySelector<HTMLButtonElement>('.trigger')?.focus(); }
    this.cdr.markForCheck();
  }

  ngOnDestroy(): void {
    document.removeEventListener('scroll', this.reposition, true);
    window.removeEventListener('resize', this.reposition);
  }

  choose(o: SelectOption): void {
    this.value = o.value;
    this.onChange(o.value);
    this.close(true);
  }

  // ---- Keyboard ----
  onKey(event: KeyboardEvent): void {
    const list = this.filtered;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!this.open) { this.openMenu(); return; }
        if (!list.length) { return; }
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this.activeIndex = (this.activeIndex + step + list.length) % list.length;
        this.scrollToActive();
        return;
      }
      case 'Enter':
      case ' ': {
        if (event.key === ' ' && this.searchable && this.open) { return; } // let the user type a space in the search box
        event.preventDefault();
        if (!this.open) { this.openMenu(); return; }
        const o = list[this.activeIndex];
        if (o) { this.choose(o); }
        return;
      }
      case 'Escape':
        if (this.open) { event.preventDefault(); event.stopPropagation(); this.close(true); }
        return;
      case 'Tab':
        this.close();
        return;
    }
  }

  onQuery(): void {
    this.activeIndex = this.filtered.length ? 0 : -1;
  }

  private scrollToActive(): void {
    setTimeout(() => this.host.nativeElement.querySelector('.opt.active')?.scrollIntoView?.({ block: 'nearest' }));
  }

  // ---- Positioning ----
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.open && !this.host.nativeElement.contains(event.target as Node)) { this.close(); }
  }

  private reposition = (): void => {
    if (!this.open) { return; }
    this.place();
    this.cdr.markForCheck();
  };

  private place(): void {
    const trigger = this.host.nativeElement.querySelector<HTMLElement>('.trigger');
    if (!trigger) { return; }
    const r = trigger.getBoundingClientRect();
    if (this.open && (r.bottom < 0 || r.top > window.innerHeight)) { this.close(); return; } // trigger scrolled out of view
    const below = window.innerHeight - r.bottom - 14;
    const above = r.top - 14;
    const up = below < 220 && above > below;
    const room = up ? above : below;
    const searchH = this.searchable ? 58 : 0;
    const listMax = Math.max(140, Math.min(MENU_MAX, room - searchH - 16));
    const menuH = listMax + searchH + 16;
    const top = up ? r.top - 6 - menuH : r.bottom + 6;
    this.want = { top, left: r.left };
    this.pos = { top: top - this.origin.y, left: r.left - this.origin.x, width: Math.max(r.width, 230), up, listMax };
  }

  // Measure where the menu really landed and correct for any containing-block offset.
  private calibrate(): void {
    const menu = this.host.nativeElement.querySelector<HTMLElement>('.menu');
    if (!menu) { return; }
    const m = menu.getBoundingClientRect();
    this.origin = { x: this.origin.x + (m.left - this.want.left), y: this.origin.y + (m.top - this.want.top) };
    this.place();
  }
}
