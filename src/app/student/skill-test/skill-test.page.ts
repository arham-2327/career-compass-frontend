import { ChangeDetectorRef, Component, HostListener, OnDestroy } from '@angular/core';
import { ProfileSkillsService } from '../profile/profile-skills.service';
import { McqQuestion, SkillOption, SkillTestResult, SkillTestService } from './skill-test.service';

type Stage = 'pick' | 'loading' | 'test' | 'result';

@Component({
  selector: 'app-skill-test-page',
  standalone: false,
  templateUrl: './skill-test.page.html',
  styleUrl: './skill-test.page.scss'
})
export class SkillTestPage implements OnDestroy {
  stage: Stage = 'pick';
  selected: SkillOption | null = null;
  questions: McqQuestion[] = [];
  answers: (number | null)[] = [];
  index = 0;

  timeLeft = 0;
  private totalTime = 0;
  private timer?: ReturnType<typeof setInterval>;
  private stepTimer?: ReturnType<typeof setInterval>;

  readonly loadingSteps = [
    'Analysing the skill and its key topics',
    'Writing questions at different difficulty levels',
    'Checking answers and explanations',
    'Getting your test ready'
  ];
  loadingStep = 0;
  loadError = '';

  result: SkillTestResult | null = null;
  openReview = new Set<number>();
  saved: Record<string, SkillTestResult> = {};

  showFinish = false;
  showQuit = false;
  readonly letters = ['A', 'B', 'C', 'D', 'E'];

  // The student's own skills (from their profile), matched to an available test where one exists.
  profileSkills: { name: string; level: string; skill: SkillOption | null }[] = [];

  // The app runs without zone.js, so timers must tell Angular to refresh the screen.
  constructor(protected readonly svc: SkillTestService, private readonly skillStore: ProfileSkillsService, private readonly cdr: ChangeDetectorRef) {
    this.saved = this.svc.getResults();
    this.profileSkills = this.skillStore.get().map((s) => ({ name: s.name, level: s.level, skill: this.svc.findByName(s.name) }));
  }

  ngOnDestroy(): void {
    this.stopTimers();
  }

  // ---- Derived ----
  get current(): McqQuestion { return this.questions[this.index]; }
  get total(): number { return this.questions.length; }
  get answeredCount(): number { return this.answers.filter((a) => a !== null).length; }
  get unanswered(): number { return this.total - this.answeredCount; }
  get isLast(): boolean { return this.index === this.total - 1; }
  get timeLabel(): string {
    const m = Math.floor(this.timeLeft / 60);
    const s = this.timeLeft % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
  get timeLow(): boolean { return this.timeLeft <= 60; }
  get timePercent(): number { return this.totalTime ? (this.timeLeft / this.totalTime) * 100 : 0; }
  get loadingPercent(): number { return Math.min(100, Math.round(((this.loadingStep + 1) / this.loadingSteps.length) * 100)); }

  trackQuestion = (_: number, q: McqQuestion) => q.id;

  difficultyLabel(d: number): string { return d === 1 ? 'Easy' : d === 2 ? 'Medium' : 'Hard'; }

  savedFor(id: string): SkillTestResult | undefined { return this.saved[id]; }

  durationLabel(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s.toString().padStart(2, '0')}s`;
  }

  // ---- Flow ----
  async start(skill: SkillOption): Promise<void> {
    this.selected = skill;
    this.loadError = '';
    this.loadingStep = 0;
    this.stage = 'loading';
    this.scrollTop();

    clearInterval(this.stepTimer);
    this.stepTimer = setInterval(() => {
      if (this.loadingStep < this.loadingSteps.length - 1) { this.loadingStep++; }
      this.cdr.markForCheck();
    }, 900);

    try {
      this.questions = await this.svc.generateQuestions(skill.id);
      if (!this.questions.length) { throw new Error('No questions'); }
      this.answers = this.questions.map(() => null);
      this.index = 0;
      this.loadingStep = this.loadingSteps.length - 1;
      await new Promise((resolve) => setTimeout(resolve, 450));
      this.beginTest();
    } catch {
      this.loadError = 'We couldn’t prepare this test right now. Please try again.';
    } finally {
      clearInterval(this.stepTimer);
      this.cdr.markForCheck();
    }
  }

  private beginTest(): void {
    this.totalTime = this.questions.length * 60; // 1 minute per question
    this.timeLeft = this.totalTime;
    this.stage = 'test';
    clearInterval(this.timer);
    // Count down against a fixed end time so it stays accurate even if the tab is throttled.
    const endsAt = Date.now() + this.totalTime * 1000;
    this.timer = setInterval(() => {
      this.timeLeft = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (this.timeLeft <= 0) { this.finish(); }
      this.cdr.markForCheck();
    }, 250);
    this.scrollTop();
  }

  choose(i: number): void {
    this.answers[this.index] = i;
  }

  next(): void { if (!this.isLast) { this.index++; } }
  previous(): void { if (this.index > 0) { this.index--; } }
  goTo(i: number): void { this.index = i; }

  askFinish(): void {
    if (this.unanswered === 0) { this.finish(); } else { this.showFinish = true; }
  }

  finish(): void {
    if (this.stage !== 'test' || !this.selected) { return; }
    this.stopTimers();
    this.showFinish = false;
    const used = this.totalTime - Math.max(this.timeLeft, 0);
    this.result = this.svc.evaluate(this.selected, this.questions, this.answers, used);
    this.svc.saveResult(this.result);
    this.saved = this.svc.getResults();
    this.openReview = new Set<number>();
    this.stage = 'result';
    this.scrollTop();
  }

  quit(): void {
    this.stopTimers();
    this.showQuit = false;
    this.backToPick();
  }

  retake(): void {
    if (this.selected) { this.start(this.selected); }
  }

  backToPick(): void {
    this.stopTimers();
    this.stage = 'pick';
    this.selected = null;
    this.result = null;
    this.loadError = '';
    this.scrollTop();
  }

  toggleReview(i: number): void {
    const next = new Set(this.openReview);
    next.has(i) ? next.delete(i) : next.add(i);
    this.openReview = next;
  }

  isCorrect(i: number): boolean { return this.answers[i] === this.questions[i].correct; }

  // ---- Keyboard: A-D / 1-4 to answer, arrows to move ----
  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (this.stage !== 'test' || this.showFinish || this.showQuit) { return; }
    const n = this.current.options.length;
    const key = e.key.toLowerCase();
    const byNumber = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
    const byLetter = /^[a-e]$/.test(key) ? key.charCodeAt(0) - 97 : -1;
    const pick = byNumber >= 0 ? byNumber : byLetter;
    if (pick >= 0 && pick < n) { this.choose(pick); }
    else if (e.key === 'ArrowRight') { this.next(); }
    else if (e.key === 'ArrowLeft') { this.previous(); }
  }

  private stopTimers(): void {
    clearInterval(this.timer);
    clearInterval(this.stepTimer);
  }

  private scrollTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
