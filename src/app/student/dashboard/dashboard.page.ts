import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { ProfileService } from '../profile/profile.service';
import { PASS_CORRECT, QuizQuestion } from '../recommendations/course-quizzes';
import { CourseSuggestion, Recommendation, RecommendationService } from '../recommendations/recommendation.service';

interface ChecklistItem {
  label: string;
  detail: string;
  complete: boolean;
  optional?: boolean;
}

interface CareerMatch {
  name: string;
  field: string;
  match: number;
}

interface Riasec {
  key: string;
  label: string;
  score: number;
}

interface Segment {
  label: string;
  value: number;
  color: string;
  dash: string;
  offset: number;
}

interface RoadmapStep {
  key: string;
  /** True for steps the student ticks off themselves; the others are worked out automatically. */
  toggle: boolean;
  title: string;
  detail: string;
  state: 'done' | 'current' | 'todo';
}

interface BookmarkedCareer {
  id: string;
  name: string;
  field: string;
  match: number | null;
  fit: string;
  haveSkills: number;
  totalSkills: number;
  summary: string;
}

interface ListItem {
  title: string;
  meta: string;
  icon?: string;
  badge?: string;
}

@Component({
  selector: 'app-dashboard-page',
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
  standalone: false
})
export class DashboardPage implements OnInit {
  protected get studentName(): string { return this.auth.user?.name ?? ''; }
  protected get firstName(): string { return this.studentName.split(' ')[0] ?? ''; }

  // ---- Profile completion ----
  // Each item is one section of the profile page; the backend says which ones are complete.
  protected checklist: ChecklistItem[] = [
    { label: 'Profile', detail: 'Personal details', complete: false },
    { label: 'Academic records', detail: 'Education history', complete: false },
    { label: 'Skills', detail: 'Your strengths', complete: false },
    { label: 'Interests', detail: 'What motivates you', complete: false },
    { label: 'Career goal', detail: 'Target role', complete: false }
  ];
  protected completedItems = 0;
  protected profileProgress = 0;
  protected missingItems: ChecklistItem[] = this.checklist;

  private applyChecklist(sections: Record<'personal' | 'academic' | 'skills' | 'interests' | 'goals', boolean>): void {
    const keys = ['personal', 'academic', 'skills', 'interests', 'goals'] as const;
    this.checklist = this.checklist.map((item, i) => ({ ...item, complete: sections[keys[i]] }));
    this.completedItems = this.checklist.filter((item) => item.complete).length;
    this.profileProgress = Math.round((this.completedItems / this.checklist.length) * 100);
    this.missingItems = this.checklist.filter((item) => !item.complete);
  }

  protected get canGenerate(): boolean {
    return this.checklist.filter((item) => !item.optional).every((item) => item.complete);
  }

  // ---- Sample data (replace with API data) ----
  protected readonly quizCompleted = true;

  protected readonly careerMatches: CareerMatch[] = [
    { name: 'Software Engineer', field: 'Technology', match: 92 },
    { name: 'Data Analyst', field: 'Analytics', match: 87 },
    { name: 'UX Designer', field: 'Design', match: 81 },
    { name: 'Product Manager', field: 'Business', match: 76 },
    { name: 'Cybersecurity Analyst', field: 'Technology', match: 71 }
  ];

  protected readonly riasec: Riasec[] = [
    { key: 'R', label: 'Realistic', score: 45 },
    { key: 'I', label: 'Investigative', score: 88 },
    { key: 'A', label: 'Artistic', score: 62 },
    { key: 'S', label: 'Social', score: 54 },
    { key: 'E', label: 'Enterprising', score: 70 },
    { key: 'C', label: 'Conventional', score: 58 }
  ];
  protected readonly radar = this.buildRadar();

  // Course progress for the focus career (filled in by applyFocus).
  protected courseStats = [
    { label: 'Not started', value: 0, color: '#d9cfba' },
    { label: 'In progress', value: 0, color: '#f3d98b' },
    { label: 'Course done, quiz pending', value: 0, color: '#a9c4ab' },
    { label: 'Completed', value: 0, color: '#4f7352' }
  ];
  protected courseTotal = 0;
  protected donut: Segment[] = [];

  // ---- Focus career: course progress, skill gap, roadmap and courses follow the career the student picks ----
  protected focus: Recommendation | null = null;
  /** Every recommended career (latest run) plus any older bookmarked ones - the choices in "Your plan for". */
  protected planRecs: Recommendation[] = [];
  protected bookmarkIds = new Set<string>();
  protected skillGap = { possessed: 0, missing: 0 };
  protected skillTotal = 0;
  protected missingSkills: string[] = [];
  protected roadmapSteps: RoadmapStep[] = [];
  protected roadmapProgress = 0;
  protected savedCourses: CourseSuggestion[] = [];
  protected allCourses: CourseSuggestion[] = [];

  // ---- Bookmarked careers (the logged-in student's own bookmarks from the Recommendations pages) ----
  protected bookmarkedCareers: BookmarkedCareer[] = [];
  protected bookmarkedRecs: Recommendation[] = [];

  // The app runs without zone.js, so async work must tell Angular to refresh the screen.
  constructor(
    private readonly recs: RecommendationService,
    private readonly auth: AuthService,
    private readonly profileApi: ProfileService,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.loadBookmarks();
  }

  ngOnInit(): void {
    void this.loadProfile();
  }

  private async loadProfile(): Promise<void> {
    try {
      this.applyChecklist((await this.profileApi.get()).sections);
    } catch {
      // Keep the empty checklist; the dashboard still works without it.
    } finally {
      this.cdr.markForCheck();
    }
  }

  protected selectFocus(id: string): void {
    this.focus = this.planRecs.find((r) => r.id === id) ?? null;
    this.applyFocus();
  }

  protected toggleCourse(skill: string): void {
    if (!this.focus) { return; }
    this.recs.toggleCourseStarted(this.focus.id, skill);
    this.applyFocus();
  }

  // ---- Course quiz: a course is completed only by passing its quiz ----
  protected quizCourse: CourseSuggestion | null = null;
  protected quizQuestions: QuizQuestion[] = [];
  protected quizAnswers: number[] = [];
  protected quizResult: { score: number; total: number; passed: boolean } | null = null;
  protected readonly passCorrect = PASS_CORRECT;

  protected get allAnswered(): boolean {
    return this.quizQuestions.length > 0 && this.quizAnswers.every((a) => a >= 0);
  }

  protected openQuiz(course: CourseSuggestion): void {
    this.quizCourse = course;
    this.quizQuestions = this.recs.quizFor(course.skill);
    this.quizAnswers = this.quizQuestions.map(() => -1);
    this.quizResult = null;
  }

  protected pickAnswer(question: number, option: number): void {
    if (this.quizResult) { return; }
    this.quizAnswers = this.quizAnswers.map((a, i) => (i === question ? option : a));
  }

  protected submitQuiz(): void {
    if (!this.quizCourse || !this.allAnswered) { return; }
    this.quizResult = this.recs.submitCourseQuiz(this.quizCourse.skill, this.quizAnswers);
    // Passing completes the course, which counts as having its skill: skill gap, roadmap and other careers update.
    if (this.quizResult.passed) { this.loadBookmarks(); }
  }

  protected retryQuiz(): void {
    this.quizAnswers = this.quizQuestions.map(() => -1);
    this.quizResult = null;
  }

  @HostListener('document:keydown.escape')
  protected closeQuiz(): void {
    if (!this.quizCourse) { return; }
    this.quizCourse = null;
    this.quizQuestions = [];
    this.quizResult = null;
    this.loadBookmarks(); // refresh the "last score" shown on course rows
  }

  /** Undo a completed course. */
  protected resetCourse(skill: string): void {
    this.recs.resetCourse(skill);
    this.loadBookmarks();
  }

  private applyFocus(): void {
    const rec = this.focus;
    if (!rec) {
      this.courseStats.forEach((s) => (s.value = 0));
      this.courseTotal = 0;
      this.donut = [];
      this.skillGap = { possessed: 0, missing: 0 };
      this.skillTotal = 0;
      this.missingSkills = [];
      this.roadmapSteps = [];
      this.roadmapProgress = 0;
      this.savedCourses = [];
      this.allCourses = [];
      return;
    }

    const possessed = rec.skills.filter((s) => s.have).length;
    this.skillGap = { possessed, missing: rec.skills.length - possessed };
    this.skillTotal = rec.skills.length;
    this.missingSkills = rec.skills.filter((s) => !s.have).map((s) => s.name);

    // Roadmap. Explore is done once the career is saved, "skills" follows the student's real skills,
    // practice/experience are ticked by the student, and the goal is reached when everything before it is done.
    const [, practice, experience] = rec.steps;
    const ticked = new Set(this.recs.roadmapDone(rec.id));
    const missing = this.missingSkills;
    const skillsDone = missing.length === 0;
    const shown = missing.slice(0, 3).join(', ') + (missing.length > 3 ? ` +${missing.length - 3} more` : '');

    const steps: Omit<RoadmapStep, 'state'>[] = [
      { key: 'explore', toggle: false, title: 'Explore the field', detail: 'You picked this career' },
      { key: 'skills', toggle: false,
        title: skillsDone ? 'Build the key skills' : `Build ${missing.length} key skill${missing.length === 1 ? '' : 's'}`,
        detail: skillsDone ? 'All key skills covered' : shown },
      { key: 'practice', toggle: true, title: practice, detail: 'Practice' },
      { key: 'experience', toggle: true, title: experience, detail: 'Experience' },
      { key: 'goal', toggle: false, title: `Become a ${rec.name}`, detail: 'Your goal' }
    ];
    const done = [true, skillsDone, ticked.has('practice'), ticked.has('experience')];
    done.push(done.every(Boolean));
    const firstOpen = done.indexOf(false);
    this.roadmapSteps = steps.map((s, i): RoadmapStep => ({ ...s, state: done[i] ? 'done' : i === firstOpen ? 'current' : 'todo' }));
    this.roadmapProgress = Math.round((done.filter(Boolean).length / done.length) * 100);

    // Courses: one per key skill. Completed = skill already owned, in progress = started by the student.
    const courses = this.recs.coursesFor(rec);
    const count = (status: CourseSuggestion['status']) => courses.filter((c) => c.status === status).length;
    this.courseStats[0].value = count('todo');
    this.courseStats[1].value = count('progress');
    this.courseStats[2].value = count('pending');
    this.courseStats[3].value = count('completed');
    this.courseTotal = courses.length;
    this.donut = this.buildDonut();
    this.allCourses = courses;
    this.savedCourses = courses.filter((c) => c.status !== 'completed');
  }

  protected toggleStep(key: string): void {
    if (!this.focus) { return; }
    this.recs.toggleRoadmapStep(this.focus.id, key);
    this.applyFocus();
  }

  private loadBookmarks(): void {
    const ids = this.recs.bookmarks();
    const runs = this.recs.history(); // newest first, so the latest match score wins
    const allItems = runs.flatMap((r) => r.items);
    // Re-check every skill against the student's current profile + CV (saved runs hold stale flags).
    this.bookmarkedRecs = ids
      .map((id) => allItems.find((i) => i.id === id))
      .filter((i): i is Recommendation => !!i)
      .map((i) => this.recs.withCurrentSkills(i));
    this.bookmarkIds = new Set(ids);

    // Plan choices: all careers from the latest run, then bookmarked ones from older runs.
    const latest = (this.recs.current()?.items ?? []).map((i) => this.recs.withCurrentSkills(i));
    this.planRecs = [...latest, ...this.bookmarkedRecs.filter((b) => !latest.some((l) => l.id === b.id))];
    // Keep the current focus if it is still available, otherwise fall back to the best match.
    this.focus = this.planRecs.find((r) => r.id === this.focus?.id)
      ?? [...this.planRecs].sort((a, b) => b.match - a.match)[0]
      ?? null;
    this.applyFocus();

    this.bookmarkedCareers = ids.map((id) => {
      const item = this.bookmarkedRecs.find((i) => i.id === id);
      const match = item?.match ?? null;
      return {
        id,
        name: item?.name ?? this.titleFromId(id),
        field: item?.field ?? 'Saved career',
        match,
        fit: match === null ? '' : match >= 85 ? 'Excellent fit' : match >= 70 ? 'Strong fit' : match >= 55 ? 'Good fit' : 'Possible fit',
        haveSkills: item ? item.skills.filter((s) => s.have).length : 0,
        totalSkills: item?.skills.length ?? 0,
        summary: item ? item.explanation.split('. ')[0].replace(/\.$/, '') + '.' : 'Open your matches to see the details.'
      };
    });
  }

  private titleFromId(id: string): string {
    return id.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  protected removeBookmark(id: string): void {
    this.recs.toggleBookmark(id);
    this.loadBookmarks();
  }
  protected readonly history: ListItem[] = [
    { title: 'Recommendations generated', meta: '2 days ago', icon: 'auto_awesome', badge: 'AI' },
    { title: 'Interest quiz completed', meta: '5 days ago', icon: 'quiz', badge: 'Quiz' },
    { title: 'Academic records updated', meta: '1 week ago', icon: 'edit_note', badge: 'Profile' }
  ];

  // ---- Chart geometry ----
  private buildRadar() {
    const cx = 130, cy = 120, r = 80;
    const point = (i: number, f: number): [number, number] => {
      const a = ((-90 + 60 * i) * Math.PI) / 180;
      return [cx + Math.cos(a) * r * f, cy + Math.sin(a) * r * f];
    };
    const fmt = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const ring = (f: number) => fmt(this.riasec.map((_, i) => point(i, f)));
    return {
      rings: [0.25, 0.5, 0.75, 1].map(ring),
      axes: this.riasec.map((_, i) => point(i, 1)),
      labels: this.riasec.map((d, i) => {
        const [x, y] = point(i, 1.2);
        return { x, y, text: d.key };
      }),
      shape: fmt(this.riasec.map((d, i) => point(i, d.score / 100))),
      dots: this.riasec.map((d, i) => point(i, d.score / 100)),
      cx, cy
    };
  }

  private buildDonut(): Segment[] {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const gap = 5;
    let cumulative = 0;
    return this.courseStats.map((s) => {
      const length = (s.value / this.courseTotal) * circumference;
      const seg: Segment = {
        label: s.label,
        value: s.value,
        color: s.color,
        dash: `${Math.max(length - gap, 0)} ${circumference - Math.max(length - gap, 0)}`,
        offset: -cumulative
      };
      cumulative += length;
      return seg;
    });
  }
}
