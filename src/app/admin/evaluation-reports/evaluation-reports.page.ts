import { Component } from '@angular/core';
import { fixed, MIN_POOL, pct, RATING_LABELS } from '../shared/evaluation-metrics';
import { EvalCase, EvaluationStore } from '../shared/evaluation.store';
import { OVERALL_LABELS, USEFULNESS } from '../shared/usefulness.data';

const TARGET = 25;
const CH = { w: 640, h: 250, l: 36, r: 10, t: 14, b: 40 };

interface Row { id: number; student: string; pool: number; experts: number; precision: number | null; recall: number | null; ndcg: number | null; }

@Component({
  selector: 'app-evaluation-reports',
  templateUrl: './evaluation-reports.page.html',
  styleUrl: './evaluation-reports.page.scss',
  standalone: false
})
export class EvaluationReportsPage {
  readonly pct = pct;
  readonly fixed = fixed;
  readonly target = TARGET;
  readonly minPool = MIN_POOL;
  readonly ratingLabels = RATING_LABELS;
  readonly overallLabels = OVERALL_LABELS;

  constructor(private readonly store: EvaluationStore) {}

  get rows(): Row[] {
    return this.store.completed.map((c: EvalCase) => {
      const m = this.store.summarize(c).metrics;
      return { id: c.id, student: c.student, pool: c.candidates.length, experts: c.experts.length, precision: m?.precision ?? null, recall: m?.recall ?? null, ndcg: m?.ndcg ?? null };
    });
  }

  private mean(pick: (r: Row) => number | null): number | null {
    const v = this.rows.map(pick).filter((x): x is number => x !== null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  }
  get meanPrecision(): number | null { return this.mean((r) => r.precision); }
  get meanRecall(): number | null { return this.mean((r) => r.recall); }
  get meanNdcg(): number | null { return this.mean((r) => r.ndcg); }

  get poolRange(): string {
    const sizes = this.rows.map((r) => r.pool);
    return sizes.length ? (Math.min(...sizes) === Math.max(...sizes) ? `${sizes[0]}` : `${Math.min(...sizes)}–${Math.max(...sizes)}`) : '—';
  }
  get progress(): number { return Math.round((this.rows.length / TARGET) * 100); }

  /** How often experts used each rating (0 to 3) across every completed case. */
  get expertDistribution(): { n: number; label: string; count: number; pct: number }[] {
    const counts = [0, 0, 0, 0];
    for (const c of this.store.completed) { for (const k of c.candidates) { for (const r of k.ratings) { if (r !== null) { counts[r]!++; } } } }
    const total = counts.reduce((a, b) => a + b, 0) || 1;
    return counts.map((count, n) => ({ n, label: RATING_LABELS[n]!, count, pct: (count / total) * 100 }));
  }

  get usefulnessDistribution(): { n: number; label: string; count: number; pct: number }[] {
    return [5, 4, 3, 2, 1].map((n) => { const count = USEFULNESS.filter((u) => u.overall === n).length; return { n, label: OVERALL_LABELS[n]!, count, pct: (count / USEFULNESS.length) * 100 }; });
  }

  /** Grouped bars: Precision, Recall and NDCG for every completed profile. */
  get chart() {
    const rows = this.rows;
    const groupW = (CH.w - CH.l - CH.r) / Math.max(1, rows.length);
    const barW = Math.min(26, groupW / 4);
    const y = (v: number) => CH.h - CH.b - v * (CH.h - CH.t - CH.b);
    const series = [{ key: 'precision', color: '#4f7352' }, { key: 'recall', color: '#3f6f95' }, { key: 'ndcg', color: '#d8aa4d' }] as const;
    const bars = rows.flatMap((r, gi) => series.map((s, si) => {
      const v = r[s.key] ?? 0;
      const x = CH.l + gi * groupW + groupW / 2 - (barW * 3 + 8) / 2 + si * (barW + 4);
      return { x, y: y(v), h: Math.max(0, CH.h - CH.b - y(v)), w: barW, color: s.color, na: r[s.key] === null, label: `${r.student}: ${s.key} ${v.toFixed(2)}` };
    }));
    return {
      w: CH.w, h: CH.h, bars,
      grid: [0, 0.25, 0.5, 0.75, 1].map((v) => ({ v, y: y(v) })),
      names: rows.map((r, gi) => ({ t: r.student.split(' ')[0]!, x: CH.l + gi * groupW + groupW / 2 }))
    };
  }

  /** Downloads the per-profile table as a CSV file (client side, for the sample data). */
  exportCsv(): void {
    const head = ['Case', 'Student', 'Pool size', 'Experts', 'Precision@5', 'Recall@5', 'NDCG@5'];
    const lines = this.rows.map((r) => [r.id, `"${r.student}"`, r.pool, r.experts, fixed(r.precision, 4), fixed(r.recall, 4), fixed(r.ndcg, 4)].join(','));
    const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'evaluation-report.csv'; a.click();
    URL.revokeObjectURL(url);
  }
}
