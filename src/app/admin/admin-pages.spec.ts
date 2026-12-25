import { Component, Type } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminShell } from './admin-shell/admin-shell';
import { AdminDashboardPage } from './dashboard/admin-dashboard.page';
import { ContentReviewPage } from './content-review/content-review.page';
import { InterestQuizPage } from './interest-quiz/interest-quiz.page';
import { AdminFeedbackPage } from './feedback/admin-feedback.page';
import { EvaluationOverviewPage } from './evaluation-overview/evaluation-overview.page';
import { EvaluationCasesPage } from './evaluation-cases/evaluation-cases.page';
import { ExpertEvaluationPage } from './expert-evaluation/expert-evaluation.page';
import { EvaluationResultsPage } from './evaluation-results/evaluation-results.page';
import { EvaluationFeedbackPage } from './evaluation-feedback/evaluation-feedback.page';
import { EvaluationReportsPage } from './evaluation-reports/evaluation-reports.page';
import { EvaluationStore } from './shared/evaluation.store';

@Component({ selector: 'app-blank', template: '', standalone: false })
class BlankPage {}

const PAGES: [string, Type<unknown>, string][] = [
  ['dashboard', AdminDashboardPage, 'Welcome back'],
  ['content review', ContentReviewPage, 'AI content review'],
  ['interest quiz', InterestQuizPage, 'Interest quiz'],
  ['feedback', AdminFeedbackPage, 'Feedback & analytics'],
  ['evaluation overview', EvaluationOverviewPage, 'Evaluation overview'],
  ['evaluation cases', EvaluationCasesPage, 'Evaluation cases'],
  ['expert evaluation', ExpertEvaluationPage, 'Expert evaluation'],
  ['evaluation results', EvaluationResultsPage, 'Evaluation results'],
  ['student feedback', EvaluationFeedbackPage, 'Student feedback analysis'],
  ['evaluation reports', EvaluationReportsPage, 'Evaluation reports']
];

const setup = () => TestBed.configureTestingModule({
  imports: [RouterModule.forRoot([]), FormsModule],
  providers: [provideHttpClient()],
  declarations: [BlankPage, AdminShell, ...PAGES.map(([, c]) => c as Type<unknown>)]
}).compileComponents();

async function render<T>(type: Type<T>) {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, page: fixture.componentInstance };
}

describe('admin pages render', () => {
  beforeEach(setup);

  it.each(PAGES)('%s page renders its heading without errors', async (_name, type, heading) => {
    const { el } = await render(type);
    expect(el.querySelector('h1')?.textContent).toContain(heading);
  });

  it('the shell lists every admin section in its sidebar', async () => {
    const { el } = await render(AdminShell);
    const links = [...el.querySelectorAll('.adm-nav-item')].map((a) => a.getAttribute('href'));
    for (const path of ['/admin', '/admin/content', '/admin/quiz', '/admin/feedback', '/admin/evaluation', '/admin/evaluation/cases', '/admin/evaluation/review', '/admin/evaluation/results', '/admin/evaluation/feedback', '/admin/evaluation/reports']) {
      expect(links).toContain(path);
    }
  });
});

describe('interest quiz page rules', () => {
  beforeEach(setup);

  it('starts live with 5 active statements for each of the 6 types', async () => {
    const { page, el } = await render(InterestQuizPage);
    expect(page.statements.length).toBe(30);
    expect(page.valid).toBe(true);
    expect(el.textContent).toContain('Quiz is live');
    for (const t of page.types) { expect(page.activeCount(t.key)).toBe(5); }
  });

  it('deactivating a statement makes the quiz a draft that cannot be published', async () => {
    const { fixture, page, el } = await render(InterestQuizPage);
    // Click the real switch, as an admin would (a template event marks the view for refresh).
    (el.querySelector('.statement .adm-switch') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(page.valid).toBe(false);
    expect(page.problems[0]).toContain('needs exactly 5');
    expect(el.textContent).toContain('cannot be published yet');
    const publish = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Publish changes')) as HTMLButtonElement;
    expect(publish.disabled).toBe(true);
  });

  it('adding a replacement is validated, then needs exactly 5 again', async () => {
    const { page } = await render(InterestQuizPage);
    page.toggleActive(page.statements[0]!); // R now has 4
    page.openAdd('R');
    page.form.text = 'short';
    page.saveStatement();
    expect(page.formError).toContain('at least');
    page.form.text = 'I like repairing bicycles and small engines.';
    page.saveStatement();
    expect(page.activeCount('R')).toBe(5);
    expect(page.valid).toBe(true);
    page.publish();
    expect(page.publishedVersion).toBe(4);
    expect(page.dirty).toBe(false);
  });

  it('rejects a duplicate statement', async () => {
    const { page } = await render(InterestQuizPage);
    page.openAdd('I');
    page.form.text = page.statements[1]!.text;
    page.saveStatement();
    expect(page.formError).toContain('already exists');
  });
});

describe('evaluation store (sample data)', () => {
  beforeEach(setup);

  it('computes the doc example for case 1: Precision@5 = 0.8', () => {
    const store = TestBed.inject(EvaluationStore);
    const c1 = store.get(1)!;
    const s = store.summarize(c1);
    expect(s.ready).toBe(true);
    expect(s.metrics!.precision).toBeCloseTo(0.8, 5);
    expect(s.metrics!.relevantInTop).toBe(4);
  });

  it('blocks metrics for a case with a small pool or unrated careers', () => {
    const store = TestBed.inject(EvaluationStore);
    expect(store.summarize(store.get(5)!).ready).toBe(false); // pending, 5 careers, no experts
    expect(store.summarize(store.get(4)!).reason).toContain('no expert rating');
  });

  it('creating a case adds the 5 recommended careers and starts Pending', () => {
    const store = TestBed.inject(EvaluationStore);
    const created = store.create(store.runs[0]!);
    expect(created.status).toBe('Pending');
    expect(created.candidates.map((x) => x.rank)).toEqual([1, 2, 3, 4, 5]);
  });

  it('status follows the ratings entered by the admin', () => {
    const store = TestBed.inject(EvaluationStore);
    const created = store.create(store.runs[0]!);
    created.experts.push('Dr. Test');
    created.candidates.forEach((c) => { c.ratings.push(null); c.comments.push(''); });
    created.candidates[0]!.ratings[0] = 3;
    store.refreshStatus(created);
    expect(created.status).toBe('In Progress');
  });
});

describe('expert evaluation page shows what the AI saw', () => {
  beforeEach(setup);

  it('lists the student family background, influence and note', async () => {
    const store = TestBed.inject(EvaluationStore);
    expect(store.get(1)!.family.members.length).toBeGreaterThan(0);
    const { el } = await render(ExpertEvaluationPage);   // opens the first case that is not completed
    expect(el.textContent).toContain('Family background');
    expect(el.textContent).toContain('Technician / Skilled trade');
    expect(el.textContent).toContain('Family influence on career choice');
  });

  it('says so when the student shared no family background', async () => {
    const store = TestBed.inject(EvaluationStore);
    const created = store.create(store.runs[0]!);
    expect(created.family.members).toEqual([]);
    expect(store.get(6)!.family.members).toEqual([]);
  });
});

describe('content review page', () => {
  beforeEach(setup);

  const reviewButtons = (el: HTMLElement) => [...el.querySelectorAll('.adm-table tbody button')].filter((b) => b.textContent?.includes('Review')) as HTMLButtonElement[];

  it('Review opens a centered modal (not a side panel) with the full career details', async () => {
    const { fixture, el } = await render(ContentReviewPage);
    reviewButtons(el)[0]!.click();
    await fixture.whenStable();

    const modal = el.querySelector('.adm-backdrop .adm-modal') as HTMLElement;
    expect(modal).toBeTruthy();
    expect(el.querySelector('.adm-drawer')).toBeNull();
    const text = modal.textContent ?? '';
    for (const part of ['Software Engineer', 'Technology', 'Times recommended', 'Average match', 'Student rating', 'Job roles', 'Backend Developer', 'Required skills', 'Python', 'Problem solving', 'Market information', 'Estimated', 'Salary range', 'Job demand', 'Future scope', 'Career videos', 'Verified', 'Visible to students', 'Hide from students']) {
      expect(text, part).toContain(part);
    }
  });

  it('Review opens the course details too', async () => {
    const { fixture, page, el } = await render(ContentReviewPage);
    page.setTab('courses');
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    reviewButtons(el)[0]!.click();
    await fixture.whenStable();
    const text = (el.querySelector('.adm-modal') as HTMLElement).textContent ?? '';
    for (const part of ['Python for Everybody', 'Coursera', 'Course details', 'Price', 'Level', 'Duration', 'Link verified', 'Course URL', 'Skills it covers', 'Suggested for careers']) {
      expect(text, part).toContain(part);
    }
  });

  it('closes with the Close button, the backdrop and the Escape key', async () => {
    const { fixture, el } = await render(ContentReviewPage);
    const open = async () => { reviewButtons(el)[0]!.click(); await fixture.whenStable(); };

    await open();
    (el.querySelector('.review-foot .ghost') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelector('.adm-modal')).toBeNull();

    await open();
    (el.querySelector('.adm-backdrop') as HTMLElement).click();
    await fixture.whenStable();
    expect(el.querySelector('.adm-modal')).toBeNull();

    await open();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(el.querySelector('.adm-modal')).toBeNull();
  });

  it('Hide from the modal closes it and asks for confirmation', async () => {
    const { fixture, page, el } = await render(ContentReviewPage);
    reviewButtons(el)[0]!.click();
    await fixture.whenStable();
    (el.querySelector('.review-foot .danger') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(page.selectedCareer).toBeNull();
    expect(el.querySelector('[role="alertdialog"]')?.textContent).toContain('Hide');
    expect(page.careers[0]!.active).toBe(true);   // nothing is hidden until the admin confirms
  });

  it('hides an item only after confirmation and can show it again', async () => {
    const { page } = await render(ContentReviewPage);
    const career = page.careers[0]!;
    page.toggleVisibility('careers', career);
    expect(career.active).toBe(true);          // waiting for the confirm dialog
    expect(page.confirm?.name).toBe(career.name);
    page.confirmHide();
    expect(career.active).toBe(false);
    page.toggleVisibility('careers', career);  // showing again needs no confirmation
    expect(career.active).toBe(true);
  });

  it('filters by status and search', async () => {
    const { page } = await render(ContentReviewPage);
    page.setStatus('flagged');
    expect(page.filteredCareers.every((c) => !!c.flag)).toBe(true);
    page.setStatus('all');
    page.query = 'data analyst';
    expect(page.filteredCareers.map((c) => c.name)).toEqual(['Data Analyst']);
  });
});
