import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { CUTOFF, dcg, finalRating, fixed, isRelevant, MIN_POOL, pct, RELEVANT_AT } from '../shared/evaluation-metrics';
import { Candidate, EvalCase, EvaluationStore } from '../shared/evaluation.store';

const RING = 2 * Math.PI * 42;

interface DcgRow { pos: number; career: string; rel: number; gain: number; discount: number; part: number; }

@Component({
  selector: 'app-evaluation-results',
  templateUrl: './evaluation-results.page.html',
  styleUrl: './evaluation-results.page.scss',
  standalone: false
})
export class EvaluationResultsPage implements OnInit, OnDestroy {
  readonly pct = pct;
  readonly fixed = fixed;
  readonly minPool = MIN_POOL;
  readonly relevantAt = RELEVANT_AT;
  readonly ring = RING;

  selected: EvalCase | undefined;
  recalculated = false;
  private sub?: Subscription;

  // The app runs without zone.js, so subscriptions must tell Angular to refresh the screen.
  constructor(readonly store: EvaluationStore, private readonly route: ActivatedRoute, private readonly router: Router, private readonly cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.sub = this.route.queryParamMap.subscribe((q) => {
      const id = Number(q.get('case'));
      this.selected = this.store.get(id) ?? this.store.completed[0] ?? this.store.cases[0];
      this.recalculated = false;
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  pick(c: EvalCase): void { void this.router.navigate([], { queryParams: { case: c.id }, queryParamsHandling: 'merge' }); }
  recalc(): void { this.recalculated = true; }

  get summary() { return this.selected ? this.store.summarize(this.selected) : null; }

  summaryOf(c: EvalCase) { return this.store.summarize(c); }

  /** Careers the system recommended, in rank order. */
  get top(): Candidate[] { return (this.selected?.candidates ?? []).filter((c) => c.rank !== null).sort((a, b) => a.rank! - b.rank!); }

  /** Other careers in the pool; relevant ones the system missed are listed first. */
  get others(): Candidate[] {
    return (this.selected?.candidates ?? []).filter((c) => c.rank === null).sort((a, b) => (finalRating(b.ratings) ?? -1) - (finalRating(a.ratings) ?? -1));
  }

  final(c: Candidate): number | null { return finalRating(c.ratings); }
  relevant(c: Candidate): boolean { return isRelevant(this.final(c)); }
  get missed(): number { return this.others.filter((c) => this.relevant(c)).length; }

  /** Step-by-step NDCG@5 so the admin can check the number by hand. */
  get dcgActual(): DcgRow[] { return this.dcgRows(this.top.map((c) => ({ career: c.career, rel: this.final(c) ?? 0 }))); }
  get dcgIdeal(): DcgRow[] {
    const all = (this.selected?.candidates ?? []).map((c) => ({ career: c.career, rel: this.final(c) ?? 0 })).sort((a, b) => b.rel - a.rel);
    return this.dcgRows(all);
  }
  private dcgRows(list: { career: string; rel: number }[]): DcgRow[] {
    return list.slice(0, CUTOFF).map((x, i) => {
      const gain = Math.pow(2, x.rel) - 1, discount = Math.log(i + 2) / Math.log(2);
      return { pos: i + 1, career: x.career, rel: x.rel, gain, discount, part: gain / discount };
    });
  }
  get dcgTotal(): number { return dcg(this.dcgActual.map((r) => r.rel)); }
  get idcgTotal(): number { return dcg(this.dcgIdeal.map((r) => r.rel)); }

  dash(v: number | null): string { return `${(v ?? 0) * RING} ${RING}`; }
  tone(v: number | null): string { return v === null ? 'none' : v >= 0.75 ? 'good' : v >= 0.5 ? 'mid' : 'low'; }
  meaning(v: number | null): string { return v === null ? 'Not defined' : v >= 0.75 ? 'Strong' : v >= 0.5 ? 'Moderate' : 'Weak'; }
  statusTone(c: EvalCase): string { return c.status === 'Completed' ? 'success' : c.status === 'In Progress' ? 'warning' : ''; }
  ratingTone(r: number | null): string { return r === null ? '' : r >= 2.5 ? 'success' : r >= 2 ? 'info' : r >= 1 ? 'warning' : 'danger'; }
}
