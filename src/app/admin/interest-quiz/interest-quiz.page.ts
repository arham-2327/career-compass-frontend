import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';

type RType = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
type ActiveFilter = 'all' | 'active' | 'inactive';

interface Statement { id: number; text: string; type: RType; active: boolean; }
interface TypeInfo { key: RType; name: string; hint: string; icon: string; }

const REQUIRED_PER_TYPE = 5;
const MAX_LEN = 300;
const MIN_LEN = 12;

@Component({
  selector: 'app-interest-quiz',
  templateUrl: './interest-quiz.page.html',
  styleUrl: './interest-quiz.page.scss',
  standalone: false
})
export class InterestQuizPage implements OnDestroy {
  readonly required = REQUIRED_PER_TYPE;
  readonly maxLen = MAX_LEN;
  readonly types: TypeInfo[] = [
    { key: 'R', name: 'Realistic', hint: 'Hands-on, practical', icon: 'build' },
    { key: 'I', name: 'Investigative', hint: 'Analytical, curious', icon: 'biotech' },
    { key: 'A', name: 'Artistic', hint: 'Creative, expressive', icon: 'palette' },
    { key: 'S', name: 'Social', hint: 'Helping, teaching', icon: 'diversity_3' },
    { key: 'E', name: 'Enterprising', hint: 'Leading, persuading', icon: 'rocket_launch' },
    { key: 'C', name: 'Conventional', hint: 'Organised, detail-minded', icon: 'rule' }
  ];

  // ---- Sample data (the 30 seeded statements; replace with API data) ----
  statements: Statement[] = [
    ['R', 'I enjoy building or repairing things with my hands.'], ['I', 'I enjoy solving complex problems and puzzles.'], ['A', 'I enjoy expressing myself through art, writing or music.'],
    ['S', 'I enjoy helping people with their problems.'], ['E', 'I enjoy leading a group towards a goal.'], ['C', 'I like keeping things organised and tidy.'],
    ['R', 'I like working with tools, machines or equipment.'], ['I', 'I like researching a topic in depth.'], ['A', 'I like coming up with original ideas.'],
    ['S', 'I like teaching or explaining things to others.'], ['E', 'I like persuading others to see my point of view.'], ['C', 'I enjoy working with numbers and records.'],
    ['R', 'I prefer hands-on or outdoor work over desk work.'], ['I', 'I am curious about how and why things work.'], ['A', 'I prefer work that lets me be creative.'],
    ['S', 'I feel energised when working in a team.'], ['E', 'I am comfortable taking risks to achieve something.'], ['C', 'I prefer clear instructions and a steady routine.'],
    ['R', 'I enjoy figuring out how mechanical or electronic things work.'], ['I', 'I enjoy analysing data to find patterns.'], ['A', 'I enjoy designing things that look good.'],
    ['S', 'I am good at listening and understanding feelings.'], ['E', 'I enjoy starting new projects or ventures.'], ['C', 'I pay close attention to detail.'],
    ['R', 'I like practical tasks where I can see physical results.'], ['I', 'I like running experiments to test ideas.'], ['A', 'I like work that has few fixed rules.'],
    ['S', 'I enjoy volunteering or community work.'], ['E', 'I like competing and winning.'], ['C', 'I like planning tasks step by step.']
  ].map(([type, text], i) => ({ id: i + 1, text: text as string, type: type as RType, active: true }));

  private nextId = 31;
  publishedVersion = 3;
  dirty = false;

  // ---- UI state ----
  query = '';
  typeFilter: RType | 'all' = 'all';
  activeFilter: ActiveFilter = 'all';

  modal: { mode: 'add' | 'edit'; id?: number } | null = null;
  form = { text: '', type: 'R' as RType };
  formError = '';
  deleteTarget: Statement | null = null;
  toast = '';
  private toastTimer?: ReturnType<typeof setTimeout>;

  // The app runs without zone.js, so timers must tell Angular to refresh the screen.
  constructor(private readonly cdr: ChangeDetectorRef) {}

  ngOnDestroy(): void { clearTimeout(this.toastTimer); }

  // ---- Counters and validity ----
  activeCount(type: RType): number { return this.statements.filter((s) => s.type === type && s.active).length; }
  totalCount(type: RType): number { return this.statements.filter((s) => s.type === type).length; }
  get activeTotal(): number { return this.statements.filter((s) => s.active).length; }
  get problems(): string[] {
    return this.types.filter((t) => this.activeCount(t.key) !== REQUIRED_PER_TYPE)
      .map((t) => `${t.name} has ${this.activeCount(t.key)} active statement${this.activeCount(t.key) === 1 ? '' : 's'} (needs exactly ${REQUIRED_PER_TYPE})`);
  }
  get valid(): boolean { return this.problems.length === 0; }

  typeName(t: RType): string { return this.types.find((x) => x.key === t)!.name; }
  rank(s: Statement): number { return this.statements.indexOf(s) + 1; }

  // ---- Filtering ----
  get visible(): Statement[] {
    const q = this.query.trim().toLowerCase();
    return this.statements.filter((s) =>
      (this.typeFilter === 'all' || s.type === this.typeFilter) &&
      (this.activeFilter === 'all' || (this.activeFilter === 'active') === s.active) &&
      (!q || s.text.toLowerCase().includes(q)));
  }
  get reorderable(): boolean { return this.typeFilter === 'all' && this.activeFilter === 'all' && !this.query.trim(); }
  pickType(t: RType | 'all'): void { this.typeFilter = this.typeFilter === t ? 'all' : t; }

  // ---- Order ----
  move(s: Statement, dir: -1 | 1): void {
    const i = this.statements.indexOf(s), j = i + dir;
    if (j < 0 || j >= this.statements.length) { return; }
    const next = [...this.statements];
    [next[i], next[j]] = [next[j]!, next[i]!];
    this.statements = next;
    this.markDirty();
  }

  /** Mixes the types (R, I, A, S, E, C, R, I, ...) so the student cannot tell which type a statement belongs to. */
  shuffleTypes(): void {
    const byType = new Map(this.types.map((t) => [t.key, this.statements.filter((s) => s.type === t.key)]));
    const out: Statement[] = [];
    for (let round = 0; out.length < this.statements.length; round++) {
      for (const t of this.types) { const s = byType.get(t.key)![round]; if (s) { out.push(s); } }
    }
    this.statements = out;
    this.markDirty();
    this.showToast('Statements mixed so the types alternate.');
  }

  toggleActive(s: Statement): void {
    s.active = !s.active;
    this.markDirty();
    if (!s.active && this.activeCount(s.type) < REQUIRED_PER_TYPE) {
      this.showToast(`${this.typeName(s.type)} now has ${this.activeCount(s.type)} active statements. Add one before publishing.`);
    }
  }

  // ---- Add / edit ----
  openAdd(type: RType = 'R'): void { this.form = { text: '', type }; this.formError = ''; this.modal = { mode: 'add' }; }
  openEdit(s: Statement): void { this.form = { text: s.text, type: s.type }; this.formError = ''; this.modal = { mode: 'edit', id: s.id }; }
  closeModal(): void { this.modal = null; }

  saveStatement(): void {
    const text = this.form.text.trim().replace(/\s+/g, ' ');
    if (text.length < MIN_LEN) { this.formError = `Write a full statement (at least ${MIN_LEN} characters).`; return; }
    if (text.length > MAX_LEN) { this.formError = `Keep it under ${MAX_LEN} characters.`; return; }
    const dup = this.statements.find((s) => s.text.toLowerCase() === text.toLowerCase() && s.id !== this.modal?.id);
    if (dup) { this.formError = 'This statement already exists.'; return; }

    if (this.modal?.mode === 'edit') {
      const s = this.statements.find((x) => x.id === this.modal!.id)!;
      s.text = text; s.type = this.form.type;
      this.showToast('Statement updated.');
    } else {
      this.statements = [...this.statements, { id: this.nextId++, text, type: this.form.type, active: true }];
      this.showToast('Statement added.');
    }
    this.modal = null;
    this.markDirty();
  }

  // ---- Delete ----
  askDelete(s: Statement): void { this.deleteTarget = s; }
  get deleteBreaks(): boolean { const s = this.deleteTarget; return !!s && s.active && this.activeCount(s.type) <= REQUIRED_PER_TYPE; }
  confirmDelete(): void {
    const s = this.deleteTarget;
    if (!s) { return; }
    this.statements = this.statements.filter((x) => x !== s);
    this.deleteTarget = null;
    this.markDirty();
    this.showToast('Statement deleted.');
  }

  // ---- Publish ----
  private markDirty(): void { this.dirty = true; }
  publish(): void {
    if (!this.valid) { return; }
    this.publishedVersion++;
    this.dirty = false;
    this.showToast(`Quiz version ${this.publishedVersion} is live. Students who were mid-quiz will restart it.`);
  }
  discard(): void {
    this.showToast('In the real app this reloads the last published version.');
  }

  private showToast(message: string): void {
    this.toast = message;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast = ''; this.cdr.markForCheck(); }, 3600);
  }

  trackId = (_: number, s: Statement) => s.id;
}
