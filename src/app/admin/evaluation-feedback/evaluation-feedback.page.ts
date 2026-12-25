import { Component } from '@angular/core';
import { OVERALL_LABELS, USEFULNESS, USEFULNESS_QUESTIONS, Usefulness } from '../shared/usefulness.data';

@Component({
  selector: 'app-evaluation-feedback',
  templateUrl: './evaluation-feedback.page.html',
  styleUrl: './evaluation-feedback.page.scss',
  standalone: false
})
export class EvaluationFeedbackPage {
  readonly questions = USEFULNESS_QUESTIONS;
  readonly labels = OVERALL_LABELS;
  readonly all = USEFULNESS;

  rating = 'all';
  commentsOnly = false;
  openId: number | null = null;

  get items(): Usefulness[] {
    return this.all.filter((u) => (this.rating === 'all' || u.overall === +this.rating) && (!this.commentsOnly || !!u.comment.trim()));
  }

  get count(): number { return this.all.length; }
  get average(): number { return this.all.reduce((a, u) => a + u.overall, 0) / this.all.length; }
  get usefulPct(): number { return Math.round((this.all.filter((u) => u.overall >= 4).length / this.all.length) * 100); }

  get distribution(): { star: number; n: number; pct: number }[] {
    return [5, 4, 3, 2, 1].map((star) => { const n = this.all.filter((u) => u.overall === star).length; return { star, n, pct: (n / this.all.length) * 100 }; });
  }

  questionAverage(key: 'interests' | 'skills' | 'academics' | 'understanding'): number {
    return this.all.reduce((a, u) => a + u[key], 0) / this.all.length;
  }

  toggle(id: number): void { this.openId = this.openId === id ? null : id; }
  tone(n: number): string { return n >= 4 ? 'success' : n === 3 ? 'warning' : 'danger'; }
  trackId = (_: number, u: Usefulness) => u.id;
}
