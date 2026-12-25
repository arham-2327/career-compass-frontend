import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Cat, QuizResult, QuizService, TypeInfo } from './quiz.service';

interface Ranked {
  cat: Cat;
  info: TypeInfo;
  score: number;
}

interface Radar {
  cx: number;
  cy: number;
  rings: string[];
  axes: [number, number][];
  labels: { x: number; y: number; text: string }[];
  shape: string;
  dots: [number, number][];
}

@Component({
  selector: 'app-quiz-result-page',
  standalone: false,
  templateUrl: './quiz-result.page.html',
  styleUrl: './quiz-result.page.scss'
})
export class QuizResultPage {
  protected result: QuizResult | null;
  protected ranked: Ranked[] = [];
  protected top: Ranked[] = [];
  protected strengths: string[] = [];
  protected preferences: string[] = [];
  protected radar: Radar;
  protected showRetake = false;
  protected readonly order: Cat[];

  constructor(private readonly quiz: QuizService, private readonly router: Router) {
    // Set up here (not in a field initializer): fields are created before the injected `quiz` is assigned.
    this.radar = this.buildRadar([]);
    this.order = this.quiz.cats;
    this.result = this.quiz.getResult();
    if (this.result) { this.prepare(this.result); }
  }

  get code(): string {
    return this.top.map((t) => t.cat).join(' · ');
  }

  get completedLabel(): string {
    return this.result
      ? new Date(this.result.completedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
      : '';
  }

  protected scoreLabel(score: number): string {
    return score >= 75 ? 'Very strong' : score >= 55 ? 'Strong' : score >= 35 ? 'Moderate' : 'Lower';
  }

  protected generate(): void {
    this.router.navigate(['/student/dashboard']);
  }

  protected retake(): void {
    // Keep the current result until new answers are submitted.
    this.quiz.clearProgress();
    this.router.navigate(['/student/quiz']);
  }

  private prepare(result: QuizResult): void {
    this.ranked = this.quiz.cats
      .map((cat) => ({ cat, info: this.quiz.types[cat], score: result.scores[cat] }))
      .sort((a, b) => b.score - a.score);
    this.top = this.ranked.slice(0, 3);

    // Summary built from the top interest types
    const [a, b, c] = this.top;
    this.strengths = [...a.info.strengths.slice(0, 2), ...b.info.strengths.slice(0, 2), ...(c ? c.info.strengths.slice(0, 1) : [])];
    this.preferences = [...a.info.likes, ...b.info.likes];
    this.radar = this.buildRadar(this.quiz.cats.map((cat) => result.scores[cat]));
  }

  private buildRadar(values: number[]): Radar {
    const cx = 130, cy = 120, r = 80;
    const point = (i: number, f: number): [number, number] => {
      const ang = ((-90 + 60 * i) * Math.PI) / 180;
      return [cx + Math.cos(ang) * r * f, cy + Math.sin(ang) * r * f];
    };
    const fmt = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const cats = this.quiz.cats;
    return {
      cx, cy,
      rings: [0.25, 0.5, 0.75, 1].map((f) => fmt(cats.map((_, i) => point(i, f)))),
      axes: cats.map((_, i) => point(i, 1)),
      labels: cats.map((c, i) => { const [x, y] = point(i, 1.2); return { x, y, text: c }; }),
      shape: values.length ? fmt(values.map((v, i) => point(i, Math.max(v, 4) / 100))) : '',
      dots: values.map((v, i) => point(i, Math.max(v, 4) / 100))
    };
  }
}
