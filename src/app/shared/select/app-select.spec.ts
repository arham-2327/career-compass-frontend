import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { AppSelect, SelectOption } from './app-select';

@Component({
  selector: 'app-select-host',
  standalone: true,
  imports: [FormsModule, AppSelect],
  template: `<app-select [options]="opts" [(ngModel)]="value" name="pick" placeholder="Pick one…" [searchable]="searchable" [disabled]="off"></app-select>
             <button type="button" id="outside">outside</button>`
})
class HostComponent {
  opts: SelectOption[] = [
    { value: 'a', label: 'Engineer', icon: 'engineering' },
    { value: 'b', label: 'Doctor', hint: 'Medical' },
    { value: 'c', label: 'Teacher' }
  ];
  value = '';
  searchable = false;
  off = false;
}

describe('AppSelect (styled dropdown)', () => {
  let fixture: ComponentFixture<HostComponent>;
  let el: HTMLElement;
  let host: HostComponent;

  // The app is zoneless: after changing a property of the host from the test, tell Angular the view needs checking.
  const setHost = (change: () => void) => { change(); fixture.changeDetectorRef.markForCheck(); };
  const settle = async () => { fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges(); };
  const trigger = () => el.querySelector('.trigger') as HTMLButtonElement;
  const options = () => [...el.querySelectorAll('.opt')] as HTMLElement[];
  const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    el = fixture.nativeElement;
    host = fixture.componentInstance;
    await settle();
  });

  it('shows the placeholder until something is chosen', () => {
    expect(trigger().textContent).toContain('Pick one…');
    expect(el.querySelector('.menu')).toBeNull();
  });

  it('opens on click and lists every option with its hint', async () => {
    trigger().click();
    await settle();
    expect(options().map((o) => o.querySelector('strong')?.textContent)).toEqual(['Engineer', 'Doctor', 'Teacher']);
    expect(options()[1]!.textContent).toContain('Medical');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
  });

  it('choosing an option updates the bound value and closes the menu', async () => {
    trigger().click();
    await settle();
    options()[1]!.click();
    await settle();
    expect(host.value).toBe('b');
    expect(trigger().textContent).toContain('Doctor');
    expect(el.querySelector('.menu')).toBeNull();
  });

  it('shows the value that is set from outside (ngModel)', async () => {
    setHost(() => (host.value = 'c'));
    await settle();
    expect(trigger().textContent).toContain('Teacher');
    trigger().click();
    await settle();
    expect(options()[2]!.classList).toContain('selected');
  });

  it('works with the keyboard: arrows move, Enter chooses, Escape closes', async () => {
    key(trigger(), 'ArrowDown');                // opens
    await settle();
    expect(el.querySelector('.menu')).not.toBeNull();
    key(trigger(), 'ArrowDown');
    key(trigger(), 'ArrowDown');
    await settle();
    expect(options()[2]!.classList).toContain('active');
    key(trigger(), 'Enter');
    await settle();
    expect(host.value).toBe('c');

    key(trigger(), 'ArrowUp');                  // reopen
    await settle();
    expect(el.querySelector('.menu')).not.toBeNull();
    key(trigger(), 'Escape');
    await settle();
    expect(el.querySelector('.menu')).toBeNull();
  });

  it('closes when the user clicks somewhere else', async () => {
    trigger().click();
    await settle();
    (document.body.appendChild(document.createElement('div'))).click();
    await settle();
    expect(el.querySelector('.menu')).toBeNull();
  });

  it('filters options with the search box and says so when nothing matches', async () => {
    setHost(() => (host.searchable = true));
    await settle();
    trigger().click();
    await settle();
    const input = el.querySelector('.search input') as HTMLInputElement;
    input.value = 'doc';
    input.dispatchEvent(new Event('input'));
    await settle();
    expect(options().map((o) => o.querySelector('strong')?.textContent)).toEqual(['Doctor']);

    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    await settle();
    expect(options().length).toBe(0);
    expect(el.querySelector('.empty')?.textContent).toContain('No matches');
  });

  it('does not open when disabled', async () => {
    setHost(() => (host.off = true));
    await settle();
    trigger().click();
    await settle();
    expect(el.querySelector('.menu')).toBeNull();
    expect(trigger().disabled).toBe(true);
  });
});
