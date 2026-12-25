import { ChangeDetectorRef, Component, HostListener, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Question, QuizService } from './quiz.service';

type Stage = 'intro' | 'question' | 'review';

@Component({
  selector: 'app-quiz-page',
  standalone: false,
  templateUrl: './quiz.page.html',
  styleUrl: './quiz.page.scss'
})
export class QuizPage implements OnDestroy {
  stage: Stage = 'intro';
  index = 0;
  answers: (number | null)[];
  savedAt: string | null = null;
  showConfirm = false;
  submitting = false;
  hasSaved = false;

  private advanceTimer?: ReturnType<typeof setTimeout>;

  // The app runs without zone.js, so timers must tell Angular to refresh the screen.
  constructor(protected readonly quiz: QuizService, private readonly router: Router, private readonly cdr: ChangeDetectorRef) {
    this.answers = this.quiz.questions.map(() => null);
    const saved = this.quiz.loadProgress();
    if (saved && saved.answers.some((a) => a !== null)) {
      this.answers = saved.answers;
      this.index = Math.min(saved.index, this.total - 1);
      this.savedAt = saved.savedAt;
      this.hasSaved = true;
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.advanceTimer);
  }

  // ---- Derived ----
  get total(): number { return this.quiz.questions.length; }
  get current(): Question { return this.quiz.questions[this.index]; }
  get answeredCount(): number { return this.answers.filter((a) => a !== null).length; }
  get unanswered(): number[] { return this.answers.map((a, i) => (a === null ? i : -1)).filter((i) => i >= 0); }
  get progress(): number { return Math.round((this.answeredCount / this.total) * 100); }
  get isLast(): boolean { return this.index === this.total - 1; }
  get savedLabel(): string {
    if (!this.savedAt) { return 'Answers save automatically'; }
    const secs = Math.round((Date.now() - new Date(this.savedAt).getTime()) / 1000);
    if (secs < 10) { return 'Saved just now'; }
    if (secs < 60) { return `Saved ${secs}s ago`; }
    const mins = Math.round(secs / 60);
    return mins < 60 ? `Saved ${mins} min ago` : 'Saved';
  }
  get resumeNumber(): number {
    const first = this.answers.findIndex((a) => a === null);
    return (first === -1 ? this.index : first) + 1;
  }

  trackQuestion = (_: number, q: Question) => q.id;

  // ---- Flow ----
  start(fresh = false): void {
    if (fresh) {
      this.quiz.clearProgress();
      this.answers = this.quiz.questions.map(() => null);
      this.index = 0;
      this.savedAt = null;
      this.hasSaved = false;
    } else if (this.hasSaved) {
      const first = this.answers.findIndex((a) => a === null);
      this.index = first === -1 ? this.total - 1 : first;
    }
    this.stage = 'question';
    this.scrollTop();
  }

  select(value: number): void {
    this.answers[this.index] = value;
    this.save();
    clearTimeout(this.advanceTimer);
    // Gentle auto-advance so the student can keep a steady pace.
    this.advanceTimer = setTimeout(() => { this.next(); this.cdr.markForCheck(); }, 380);
  }

  next(): void {
    clearTimeout(this.advanceTimer);
    if (this.answers[this.index] === null) { return; }
    if (this.isLast) { this.openReview(); return; }
    this.index++;
    this.save();
  }

  previous(): void {
    clearTimeout(this.advanceTimer);
    if (this.stage === 'review') { this.stage = 'question'; this.index = this.total - 1; return; }
    if (this.index > 0) { this.index--; this.save(); }
  }

  openReview(): void {
    clearTimeout(this.advanceTimer);
    this.stage = 'review';
    this.scrollTop();
  }

  jumpTo(i: number): void {
    this.index = i;
    this.stage = 'question';
    this.save();
    this.scrollTop();
  }

  saveAndExit(): void {
    this.save();
    this.router.navigate(['/student/dashboard']);
  }

  // ---- Submit ----
  askSubmit(): void {
    if (this.unanswered.length === 0) { this.showConfirm = true; }
  }

  async submit(): Promise<void> {
    this.submitting = true;
    try {
      // API call will be added during integration
      await new Promise((resolve) => setTimeout(resolve, 700));
      this.quiz.saveResult(this.quiz.compute(this.answers));
      this.quiz.clearProgress();
      await this.router.navigate(['/student/quiz/result']);
    } finally {
      this.submitting = false;
      this.showConfirm = false;
      this.cdr.markForCheck();
    }
  }

  // ---- Keyboard: 1-5 to answer, arrows to move ----
  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (this.stage !== 'question' || this.showConfirm) { return; }
    const target = e.target as HTMLElement;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) { return; }
    if (/^[1-5]$/.test(e.key)) { this.select(Number(e.key)); }
    else if (e.key === 'ArrowRight') { this.next(); }
    else if (e.key === 'ArrowLeft') { this.previous(); }
  }

  private save(): void {
    this.savedAt = this.quiz.saveProgress(this.answers, this.index);
    this.hasSaved = true;
  }

  private scrollTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
