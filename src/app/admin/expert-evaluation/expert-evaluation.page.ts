import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { finalRating, isRelevant, MIN_POOL, RATING_LABELS } from '../shared/evaluation-metrics';
import { Candidate, CaseSummary, EvalCase, EvaluationStore } from '../shared/evaluation.store';

const RIASEC_NAMES: Record<string, string> = { R: 'Realistic', I: 'Investigative', A: 'Artistic', S: 'Social', E: 'Enterprising', C: 'Conventional' };

@Component({
  selector: 'app-expert-evaluation',
  templateUrl: './expert-evaluation.page.html',
  styleUrl: './expert-evaluation.page.scss',
  standalone: false
})
export class ExpertEvaluationPage implements OnInit, OnDestroy {
  readonly minPool = MIN_POOL;
  readonly scale = [0, 1, 2, 3];
  readonly labels = RATING_LABELS;

  current: EvalCase | undefined;
  expanded: string | null = null;

  addOpen = false;
  careerQuery = '';
  customName = '';
  addError = '';
  expertName = '';
  expertError = '';
  toast = '';

  private sub?: Subscription;
  private toastTimer?: ReturnType<typeof setTimeout>;

  // The app runs without zone.js, so subscriptions and timers must tell Angular to refresh the screen.
  constructor(
    readonly store: EvaluationStore,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.sub = this.route.paramMap.subscribe((p) => {
      const id = Number(p.get('id'));
      this.current = this.store.get(id) ?? this.store.cases.find((c) => c.status !== 'Completed') ?? this.store.cases[0];
      this.expanded = null;
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    clearTimeout(this.toastTimer);
  }

  selectCase(id: string): void { void this.router.navigate(['/admin/evaluation/review', Number(id)]); }

  get summary(): CaseSummary | null { return this.current ? this.store.summarize(this.current) : null; }

  /** Alphabetical, so the order does not reveal the system's ranking (reduces expert bias). */
  get rows(): Candidate[] { return [...(this.current?.candidates ?? [])].sort((a, b) => a.career.localeCompare(b.career)); }

  get riasec(): { key: string; name: string; value: number }[] {
    const r = this.current?.riasec;
    return r ? (Object.keys(r) as (keyof typeof r)[]).map((k) => ({ key: k, name: RIASEC_NAMES[k]!, value: r[k] })).sort((a, b) => b.value - a.value) : [];
  }

  /** Family members grouped for display, e.g. "Father · Engineer". */
  get family(): { label: string; text: string }[] {
    return (this.current?.family.members ?? []).map((m) => ({ label: m.relation, text: m.profession }));
  }

  get poolPct(): number { return Math.min(100, ((this.current?.candidates.length ?? 0) / MIN_POOL) * 100); }

  // ---- Ratings ----
  final(c: Candidate): number | null { return finalRating(c.ratings); }
  relevant(c: Candidate): boolean { return isRelevant(this.final(c)); }

  rate(c: Candidate, expert: number, value: number): void {
    c.ratings[expert] = c.ratings[expert] === value ? null : value;
    this.afterChange();
  }

  toggleRow(c: Candidate): void { this.expanded = this.expanded === c.career ? null : c.career; }
  commentChanged(): void { this.afterChange(false); }

  private afterChange(refresh = true): void {
    if (this.current && refresh) { this.store.refreshStatus(this.current); }
  }

  // ---- Experts ----
  addExpert(): void {
    const name = this.expertName.trim().replace(/\s+/g, ' ');
    if (!this.current) { return; }
    if (name.length < 3) { this.expertError = 'Enter the expert’s name.'; return; }
    if (this.current.experts.some((e) => e.toLowerCase() === name.toLowerCase())) { this.expertError = 'This expert is already added.'; return; }
    this.current.experts.push(name);
    this.current.candidates.forEach((c) => { c.ratings.push(null); c.comments.push(''); });
    this.expertName = ''; this.expertError = '';
    this.showToast(`${name} added. Enter their ratings in the new column.`);
  }

  removeExpert(index: number): void {
    if (!this.current) { return; }
    const name = this.current.experts[index];
    this.current.experts.splice(index, 1);
    this.current.candidates.forEach((c) => { c.ratings.splice(index, 1); c.comments.splice(index, 1); });
    this.afterChange();
    this.showToast(`${name} and their ratings were removed.`);
  }

  // ---- Candidate pool ----
  get available(): string[] {
    const have = new Set((this.current?.candidates ?? []).map((c) => c.career.toLowerCase()));
    const q = this.careerQuery.trim().toLowerCase();
    return this.store.knownCareers.filter((n) => !have.has(n.toLowerCase()) && (!q || n.toLowerCase().includes(q)));
  }

  openAdd(): void { this.careerQuery = ''; this.customName = ''; this.addError = ''; this.addOpen = true; }
  closeAdd(): void { this.addOpen = false; }

  addCareer(name: string, evaluationOnly = false): void {
    if (!this.current) { return; }
    const clean = name.trim().replace(/\s+/g, ' ');
    if (clean.length < 3) { this.addError = 'Enter a career name.'; return; }
    if (this.current.candidates.some((c) => c.career.toLowerCase() === clean.toLowerCase())) { this.addError = 'This career is already in the pool.'; return; }
    this.current.candidates.push({ career: clean, rank: null, ratings: this.current.experts.map(() => null), comments: this.current.experts.map(() => ''), evaluationOnly });
    this.customName = ''; this.addError = '';
    this.afterChange();
    this.showToast(`${clean} added to the pool.`);
  }

  removeCareer(c: Candidate): void {
    if (!this.current || c.rank !== null) { return; }
    this.current.candidates = this.current.candidates.filter((x) => x !== c);
    this.afterChange();
    this.showToast(`${c.career} removed from the pool.`);
  }

  // ---- Save ----
  save(): void {
    if (!this.current) { return; }
    this.store.refreshStatus(this.current);
    const s = this.summary!;
    this.showToast(s.ready ? 'Reviews saved. This case is ready for metric calculation.' : `Reviews saved. ${s.reason}`);
  }

  calculate(): void {
    if (this.current) { void this.router.navigate(['/admin/evaluation/results'], { queryParams: { case: this.current.id } }); }
  }

  private showToast(message: string): void {
    this.toast = message;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast = ''; this.cdr.markForCheck(); }, 3800);
  }

  initial(c: EvalCase): string { return c.student.charAt(0); }
  trackName = (_: number, c: Candidate) => c.career;
}
