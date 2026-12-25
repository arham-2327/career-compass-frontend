import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { InputStatus, RecommendationService } from '../recommendation.service';

type Stage = 'ready' | 'loading' | 'error';

@Component({
  selector: 'app-generate-page',
  standalone: false,
  templateUrl: './generate.page.html',
  styleUrl: './generate.page.scss'
})
export class GeneratePage implements OnDestroy {
  stage: Stage = 'ready';
  status: InputStatus;
  percent = 0;
  errorMessage = '';

  readonly steps = [
    { label: 'Analyzing your profile', detail: 'Reading your skills, interests and quiz result', icon: 'person_search' },
    { label: 'Matching careers', detail: 'Comparing you with careers that could fit', icon: 'work_outline' },
    { label: 'Preparing courses and roadmap', detail: 'Putting your top five together', icon: 'route' }
  ];

  private timer?: ReturnType<typeof setInterval>;
  private readonly simulateFailure: boolean;

  // The app runs without zone.js, so timers and async work must tell Angular to refresh the screen.
  constructor(
    private readonly recs: RecommendationService,
    private readonly router: Router,
    route: ActivatedRoute,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.status = this.recs.status();
    // Open /student/generate?fail=1 to preview the error state.
    this.simulateFailure = route.snapshot.queryParamMap.has('fail');
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  get requiredDone(): number {
    return [this.status.profile.done, this.status.quiz.done].filter(Boolean).length;
  }

  get stepIndex(): number {
    return Math.min(this.steps.length - 1, Math.floor(this.percent / (100 / this.steps.length)));
  }

  get missing(): string {
    const parts: string[] = [];
    if (!this.status.profile.done) { parts.push('your profile'); }
    if (!this.status.quiz.done) { parts.push('the interest quiz'); }
    return parts.join(' and ');
  }

  async generate(): Promise<void> {
    if (!this.status.ready) { return; }
    this.errorMessage = '';
    this.percent = 0;
    this.stage = 'loading';
    window.scrollTo({ top: 0 });

    // Progress creeps towards 95% while we wait, then jumps to 100% when the result arrives.
    const startedAt = Date.now();
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      this.percent = Math.min(95, ((Date.now() - startedAt) / 5400) * 100);
      this.cdr.markForCheck();
    }, 120);

    try {
      const run = await this.recs.generate({ fail: this.simulateFailure });
      clearInterval(this.timer);
      this.percent = 100;
      this.cdr.markForCheck();
      await new Promise((resolve) => setTimeout(resolve, 500));
      this.recs.saveRun(run);
      await this.router.navigate(['/student/recommendations']);
    } catch (e) {
      clearInterval(this.timer);
      this.errorMessage = e instanceof Error ? e.message : 'Something went wrong.';
      this.stage = 'error';
    } finally {
      this.cdr.markForCheck();
    }
  }

  backToChecklist(): void {
    this.stage = 'ready';
    this.status = this.recs.status();
  }
}
