import { Component } from '@angular/core';
import { fixed, MIN_POOL, pct } from '../shared/evaluation-metrics';
import { CaseStatus, EvalCase, EvaluationStore } from '../shared/evaluation.store';
import { USEFULNESS } from '../shared/usefulness.data';

const TARGET_PROFILES = 25;

@Component({
  selector: 'app-evaluation-overview',
  templateUrl: './evaluation-overview.page.html',
  styleUrl: './evaluation-overview.page.scss',
  standalone: false
})
export class EvaluationOverviewPage {
  readonly target = TARGET_PROFILES;
  readonly minPool = MIN_POOL;
  readonly pct = pct;
  readonly fixed = fixed;

  constructor(private readonly store: EvaluationStore) {}

  get cases(): EvalCase[] { return this.store.cases; }
  get completed(): EvalCase[] { return this.store.completed; }
  get pendingReviews(): number { return this.cases.filter((c) => c.status !== 'Completed').length; }
  get totalReviews(): number { return this.cases.reduce((n, c) => n + this.store.summarize(c).ratedCells, 0); }
  get avgUsefulness(): number { return USEFULNESS.reduce((a, u) => a + u.overall, 0) / USEFULNESS.length; }
  get progress(): number { return Math.round((this.completed.length / TARGET_PROFILES) * 100); }
  get recent(): EvalCase[] { return this.cases.slice(0, 5); }

  /** Mean of each metric over the completed cases (recall and NDCG skip cases where they are undefined). */
  get means(): { precision: number | null; recall: number | null; ndcg: number | null } {
    const ms = this.completed.map((c) => this.store.summarize(c).metrics).filter((m): m is NonNullable<typeof m> => !!m);
    const mean = (pick: (m: (typeof ms)[number]) => number | null) => {
      const v = ms.map(pick).filter((x): x is number => x !== null);
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    };
    return { precision: mean((m) => m.precision), recall: mean((m) => m.recall), ndcg: mean((m) => m.ndcg) };
  }

  readonly steps = [
    { icon: 'folder_open', title: 'Create a case', text: 'Pick a student and one of their stored recommendation runs. The five recommended careers are added automatically.' },
    { icon: 'playlist_add', title: 'Build the candidate pool', text: `Add more eligible careers until the pool has at least ${MIN_POOL}. Experts rate all of them.` },
    { icon: 'rate_review', title: 'Record expert ratings', text: 'Enter each expert’s 0–3 relevance rating, without showing them the system’s match percentage.' },
    { icon: 'calculate', title: 'Calculate metrics', text: 'The backend computes Precision@5, Recall@5 and NDCG@5 from the aggregated ratings. AI is never used for this.' },
    { icon: 'assessment', title: 'Review the report', text: 'Compare cases, check student usefulness feedback and spot weak areas.' }
  ];

  statusTone(s: CaseStatus): string { return s === 'Completed' ? 'success' : s === 'In Progress' ? 'warning' : ''; }
  poolOf(c: EvalCase): string { return `${c.candidates.length}/${MIN_POOL}`; }
  poolPct(c: EvalCase): number { return Math.min(100, (c.candidates.length / MIN_POOL) * 100); }
}
