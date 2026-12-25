import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { MIN_POOL } from '../shared/evaluation-metrics';
import { CaseStatus, EvalCase, EvaluationStore } from '../shared/evaluation.store';

type Filter = 'all' | CaseStatus;

@Component({
  selector: 'app-evaluation-cases',
  templateUrl: './evaluation-cases.page.html',
  styleUrl: './evaluation-cases.page.scss',
  standalone: false
})
export class EvaluationCasesPage implements OnDestroy {
  readonly minPool = MIN_POOL;
  filter: Filter = 'all';
  query = '';

  creating = false;
  selectedRun = -1;
  toast = '';
  private toastTimer?: ReturnType<typeof setTimeout>;

  // The app runs without zone.js, so timers must tell Angular to refresh the screen.
  constructor(readonly store: EvaluationStore, private readonly router: Router, private readonly cdr: ChangeDetectorRef) {}

  ngOnDestroy(): void { clearTimeout(this.toastTimer); }

  get runs() { return this.store.runs.filter((r) => !this.store.cases.some((c) => c.student === r.student)); }
  get chosen() { return this.selectedRun >= 0 ? this.runs[this.selectedRun] : undefined; }

  count(f: Filter): number { return f === 'all' ? this.store.cases.length : this.store.cases.filter((c) => c.status === f).length; }

  get visible(): EvalCase[] {
    const q = this.query.trim().toLowerCase();
    return this.store.cases.filter((c) => (this.filter === 'all' || c.status === this.filter) && (!q || c.student.toLowerCase().includes(q) || c.field.toLowerCase().includes(q)));
  }

  rated(c: EvalCase): string {
    const s = this.store.summarize(c);
    return `${s.poolSize - s.unrated}/${s.poolSize}`;
  }
  ratedPct(c: EvalCase): number { const s = this.store.summarize(c); return s.poolSize ? ((s.poolSize - s.unrated) / s.poolSize) * 100 : 0; }
  poolPct(c: EvalCase): number { return Math.min(100, (c.candidates.length / MIN_POOL) * 100); }
  statusTone(s: CaseStatus): string { return s === 'Completed' ? 'success' : s === 'In Progress' ? 'warning' : ''; }
  initial(c: EvalCase): string { return c.student.charAt(0); }
  topFive(c: EvalCase): string { return c.candidates.filter((x) => x.rank !== null).sort((a, b) => a.rank! - b.rank!).slice(0, 3).map((x) => x.career).join(', '); }

  openCreate(): void { this.selectedRun = this.runs.length ? 0 : -1; this.creating = true; }
  closeCreate(): void { this.creating = false; }

  create(): void {
    const run = this.chosen;
    if (!run) { return; }
    const created = this.store.create(run);
    this.creating = false;
    this.showToast(`Case created for ${created.student}. Add eligible careers and expert ratings next.`);
    void this.router.navigate(['/admin/evaluation/review', created.id]);
  }

  private showToast(message: string): void {
    this.toast = message;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast = ''; this.cdr.markForCheck(); }, 3600);
  }

  trackId = (_: number, c: EvalCase) => c.id;
}
