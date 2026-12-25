import { Injectable } from '@angular/core';
import { CvService } from '../cv/cv.service';
import { ProfileSkillsService } from '../profile/profile-skills.service';
import { Cat, QuizService } from '../quiz/quiz.service';
import { COURSE_QUIZZES, PASS_CORRECT, QuizQuestion } from './course-quizzes';

export interface RecSkill { name: string; have: boolean; }

export interface Recommendation {
  id: string;
  rank: number;
  name: string;
  field: string;
  match: number; // 0-100, estimated profile alignment
  explanation: string;
  skills: RecSkill[];
  why: string[];
  steps: string[];
}

export interface RecRun {
  id: string;
  createdAt: string;
  items: Recommendation[];
}

export interface Rating { stars: number; comment: string; at: string; }

export interface InputStatus {
  profile: { done: boolean; detail: string };
  quiz: { done: boolean; detail: string };
  cv: { done: boolean; detail: string };
  ready: boolean;
}

interface CatalogCareer {
  id: string;
  name: string;
  field: string;
  interests: Partial<Record<Cat, number>>; // weight 0-1 per RIASEC type
  skills: string[];
  summary: string;
}

const MIN_SKILLS = 3;
const HISTORY_KEY = 'cc.rec.history';
const BOOKMARK_KEY = 'cc.rec.bookmarks';
const RATING_KEY = 'cc.rec.ratings';
const ROADMAP_KEY = 'cc.rec.roadmap';
const COURSE_KEY = 'cc.rec.courses';
const COMPLETED_KEY = 'cc.rec.completedCourses';
const QUIZ_RESULT_KEY = 'cc.rec.courseQuiz';

// ---- Sample career catalogue (the backend will replace this) ----
const CATALOG: CatalogCareer[] = [
  { id: 'software-engineer', name: 'Software Engineer', field: 'Technology', interests: { I: 1, C: 0.6, R: 0.4 }, skills: ['Python', 'JavaScript', 'SQL', 'Git', 'Problem solving'], summary: 'Design, build and maintain software that people use every day.' },
  { id: 'data-analyst', name: 'Data Analyst', field: 'Analytics', interests: { I: 1, C: 0.8, E: 0.3 }, skills: ['SQL', 'Data Analysis', 'Python', 'Excel', 'Communication'], summary: 'Turn raw data into clear insights that help teams make decisions.' },
  { id: 'ux-designer', name: 'UX Designer', field: 'Design', interests: { A: 1, S: 0.6, I: 0.5 }, skills: ['Figma', 'User research', 'Communication', 'Creativity', 'HTML/CSS'], summary: 'Shape how products look and feel by understanding what users need.' },
  { id: 'product-manager', name: 'Product Manager', field: 'Business', interests: { E: 1, S: 0.6, I: 0.6 }, skills: ['Communication', 'Teamwork', 'Data Analysis', 'Leadership', 'Problem solving'], summary: 'Decide what to build and guide teams from idea to launch.' },
  { id: 'cybersecurity-analyst', name: 'Cybersecurity Analyst', field: 'Technology', interests: { I: 1, R: 0.7, C: 0.6 }, skills: ['Networking', 'Python', 'Problem solving', 'Linux', 'Attention to detail'], summary: 'Protect systems and data by finding and fixing security weaknesses.' },
  { id: 'marketing-manager', name: 'Marketing Manager', field: 'Business', interests: { E: 1, A: 0.7, S: 0.5 }, skills: ['Communication', 'Creativity', 'Data Analysis', 'Public speaking', 'Teamwork'], summary: 'Plan campaigns that help people discover and trust a brand.' },
  { id: 'educator', name: 'Educator', field: 'Education', interests: { S: 1, A: 0.5, I: 0.4 }, skills: ['Communication', 'Teamwork', 'Public speaking', 'Patience', 'Creativity'], summary: 'Help learners grow by teaching, mentoring and building their confidence.' },
  { id: 'mechanical-engineer', name: 'Mechanical Engineer', field: 'Engineering', interests: { R: 1, I: 0.8, C: 0.4 }, skills: ['CAD', 'Mathematics', 'Problem solving', 'Teamwork', 'Attention to detail'], summary: 'Design and improve machines, tools and physical systems.' }
];

export type CourseStatus = 'completed' | 'pending' | 'progress' | 'todo';
export interface CourseSuggestion {
  title: string;
  meta: string;
  skill: string;
  status: CourseStatus;
  /** True when the student completed this course by passing its quiz (so it can be undone). */
  markedDone: boolean;
  /** Best quiz score so far, or null if the quiz has not been taken. */
  lastAttempt: QuizAttempt | null;
}
export interface QuizAttempt { score: number; total: number; }

// ---- Sample course catalogue, one course per skill (the backend will replace this) ----
const SKILL_COURSES: Record<string, { title: string; meta: string }> = {
  'Python': { title: 'Intro to Python Programming', meta: '8 weeks · Beginner' },
  'JavaScript': { title: 'JavaScript Fundamentals', meta: '6 weeks · Beginner' },
  'SQL': { title: 'SQL for Data Analysis', meta: '4 weeks · Beginner' },
  'Git': { title: 'Git & GitHub Essentials', meta: '2 weeks · Beginner' },
  'Problem solving': { title: 'Data Structures & Algorithms', meta: '12 weeks · Intermediate' },
  'Data Analysis': { title: 'Data Analysis with Excel & Python', meta: '6 weeks · Beginner' },
  'Excel': { title: 'Excel for Everyday Analysis', meta: '3 weeks · Beginner' },
  'Communication': { title: 'Professional Communication Skills', meta: '4 weeks · Beginner' },
  'Figma': { title: 'UI Design with Figma', meta: '5 weeks · Beginner' },
  'User research': { title: 'User Research Methods', meta: '4 weeks · Intermediate' },
  'Creativity': { title: 'Creative Thinking Workshop', meta: '3 weeks · Beginner' },
  'HTML/CSS': { title: 'HTML & CSS Crash Course', meta: '4 weeks · Beginner' },
  'Teamwork': { title: 'Working Effectively in Teams', meta: '3 weeks · Beginner' },
  'Leadership': { title: 'Leadership Foundations', meta: '5 weeks · Intermediate' },
  'Networking': { title: 'Computer Networking Basics', meta: '6 weeks · Beginner' },
  'Linux': { title: 'Linux Command Line Basics', meta: '3 weeks · Beginner' },
  'Attention to detail': { title: 'Quality & Detail-Oriented Work', meta: '2 weeks · Beginner' },
  'Public speaking': { title: 'Public Speaking with Confidence', meta: '4 weeks · Beginner' },
  'Patience': { title: 'Mentoring & Coaching Skills', meta: '3 weeks · Beginner' },
  'CAD': { title: 'Introduction to CAD', meta: '6 weeks · Beginner' },
  'Mathematics': { title: 'Engineering Mathematics', meta: '10 weeks · Intermediate' }
};

@Injectable({ providedIn: 'root' })
export class RecommendationService {
  constructor(
    private readonly quiz: QuizService,
    private readonly cv: CvService,
    private readonly skillStore: ProfileSkillsService
  ) {}

  // ---- Required inputs ----
  status(): InputStatus {
    const skillCount = this.skillStore.get().length;
    const quizResult = this.quiz.getResult();
    const cvData = this.cv.load();

    const profile = skillCount >= MIN_SKILLS
      ? { done: true, detail: `${skillCount} skills added to your profile` }
      : { done: false, detail: `Add at least ${MIN_SKILLS} skills (you have ${skillCount})` };
    const quiz = quizResult
      ? { done: true, detail: `Completed ${new Date(quizResult.completedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` }
      : { done: false, detail: 'Take the interest quiz to get your profile' };
    const cvStatus = cvData
      ? { done: true, detail: 'CV details added to your profile' }
      : { done: false, detail: 'Upload your CV for more accurate matches' };

    return { profile, quiz, cv: cvStatus, ready: profile.done && quiz.done };
  }

  /**
   * INTEGRATION POINT: call your backend here, e.g.
   *   return firstValueFrom(this.http.post<RecRun>('/api/recommendations/generate', {}));
   * The backend does the analysis and returns the top five careers. Always check the response
   * (see validate) because the analysis service may fail or return something unexpected.
   * Here we simulate the wait and rank a small sample catalogue against the student's quiz result and skills.
   */
  async generate(options: { fail?: boolean } = {}): Promise<RecRun> {
    await new Promise((resolve) => setTimeout(resolve, 5400));
    if (options.fail) { throw new Error('The recommendation service is unavailable.'); }
    const run = this.buildSampleRun();
    if (!this.validate(run)) { throw new Error('Invalid response from the recommendation service.'); }
    return run;
  }

  validate(run: RecRun | null): boolean {
    return !!run && Array.isArray(run.items) && run.items.length === 5 &&
      run.items.every((i) => !!i.name && typeof i.match === 'number' && i.match >= 0 && i.match <= 100 && Array.isArray(i.skills));
  }

  /** Lower-cased names of every skill the student has right now (profile, CV and finished courses). */
  private haveSet(): Set<string> {
    const mine = this.skillStore.get().map((s) => s.name.toLowerCase());
    const cvSkills = (this.cv.load()?.technical ?? []).map((s) => s.name.toLowerCase());
    const learned = this.completedCourses().map((s) => s.toLowerCase());
    return new Set([...mine, ...cvSkills, ...learned]);
  }

  /** Skills whose course the student marked as completed (a finished course counts as having the skill, for every career). */
  completedCourses(): string[] {
    return this.read<string[]>(COMPLETED_KEY, []);
  }

  /** Undo a completed course (the student's quiz result for it is cleared too). */
  resetCourse(skill: string): void {
    this.write(COMPLETED_KEY, this.completedCourses().filter((s) => s !== skill));
    const { [skill]: _removed, ...rest } = this.quizAttempts();
    this.write(QUIZ_RESULT_KEY, rest);
  }

  // ---- Course quizzes: a course only counts as completed once its quiz is passed ----
  quizFor(skill: string): QuizQuestion[] {
    return COURSE_QUIZZES[skill] ?? [];
  }

  /** Best attempt per skill. */
  quizAttempts(): Record<string, QuizAttempt> {
    return this.read<Record<string, QuizAttempt>>(QUIZ_RESULT_KEY, {});
  }

  /** Marks the answers (one chosen option index per question, -1 if skipped) and completes the course on a pass. */
  submitCourseQuiz(skill: string, answers: number[]): QuizAttempt & { passed: boolean } {
    const questions = this.quizFor(skill);
    const score = questions.filter((q, i) => answers[i] === q.answer).length;
    const passed = questions.length > 0 && score >= Math.min(PASS_CORRECT, questions.length);

    const previous = this.quizAttempts()[skill];
    if (!previous || score >= previous.score) {
      this.write(QUIZ_RESULT_KEY, { ...this.quizAttempts(), [skill]: { score, total: questions.length } });
    }

    if (passed) {
      this.write(COMPLETED_KEY, [...new Set([...this.completedCourses(), skill])]);
      // A finished course is no longer "in progress" for any career.
      const started = this.read<Record<string, string[]>>(COURSE_KEY, {});
      this.write(COURSE_KEY, Object.fromEntries(Object.entries(started).map(([id, skills]) => [id, skills.filter((s) => s !== skill)])));
    }
    return { score, total: questions.length, passed };
  }

  /**
   * A saved run freezes each skill's "have" flag at generation time. Use this to re-check a
   * recommendation against the student's current profile and CV skills.
   */
  withCurrentSkills(rec: Recommendation): Recommendation {
    const have = this.haveSet();
    return { ...rec, skills: rec.skills.map((s) => ({ ...s, have: have.has(s.name.toLowerCase()) })) };
  }

  private buildSampleRun(): RecRun {
    const scores = this.quiz.getResult()?.scores ?? ({ R: 50, I: 50, A: 50, S: 50, E: 50, C: 50 } as Record<Cat, number>);
    const have = this.haveSet();

    const scored = CATALOG.map((c) => {
      const weights = Object.entries(c.interests) as [Cat, number][];
      const totalWeight = weights.reduce((sum, [, w]) => sum + w, 0);
      const interestFit = weights.reduce((sum, [cat, w]) => sum + scores[cat] * w, 0) / totalWeight;
      const skills: RecSkill[] = c.skills.map((name) => ({ name, have: have.has(name.toLowerCase()) }));
      const skillFit = (skills.filter((s) => s.have).length / skills.length) * 100;
      const match = Math.max(40, Math.min(97, Math.round(0.65 * interestFit + 0.35 * skillFit + 12)));
      return { c, skills, match, weights };
    })
      .sort((a, b) => b.match - a.match)
      .slice(0, 5);

    const typeName = (cat: Cat) => this.quiz.types[cat].name;
    const items: Recommendation[] = scored.map(({ c, skills, match, weights }, i) => {
      const topCats = [...weights].sort((a, b) => scores[b[0]] * b[1] - scores[a[0]] * a[1]).slice(0, 2).map(([cat]) => typeName(cat));
      const haveList = skills.filter((s) => s.have).map((s) => s.name);
      const missing = skills.filter((s) => !s.have).map((s) => s.name);
      return {
        id: c.id,
        rank: i + 1,
        name: c.name,
        field: c.field,
        match,
        explanation: `${c.summary} Your ${topCats.join(' and ')} interests fit this role${haveList.length ? `, and you already have ${haveList.length} of ${skills.length} key skills.` : '.'}`,
        skills,
        why: [
          `Your ${topCats.join(' and ')} interest types are a strong fit for this career.`,
          haveList.length
            ? `You already have ${haveList.join(', ')}.`
            : 'You can build the key skills step by step from where you are now.',
          missing.length ? `Skills worth building next: ${missing.slice(0, 3).join(', ')}.` : 'You already cover all the key skills listed.'
        ],
        steps: [
          missing.length ? `Start learning ${missing[0]}` : 'Build a portfolio project that shows your skills',
          'Complete a beginner-friendly project in this field',
          'Look for internships, volunteering or entry-level roles'
        ]
      };
    });

    return { id: 'run-' + Date.now(), createdAt: new Date().toISOString(), items };
  }

  /**
   * One course per key skill of a career. A course is completed once its quiz is passed,
   * in progress when the student has started it, and not started otherwise.
   */
  coursesFor(rec: Recommendation): CourseSuggestion[] {
    const started = new Set(this.read<Record<string, string[]>>(COURSE_KEY, {})[rec.id] ?? []);
    const marked = new Set(this.completedCourses());
    const attempts = this.quizAttempts();
    return rec.skills.map((s) => {
      const c = SKILL_COURSES[s.name] ?? { title: `Learn ${s.name}`, meta: 'Self-paced · Beginner' };
      // A course is completed only by passing its quiz, even if the skill is already on the profile or CV.
      // "pending" = the skill is already on the profile or CV, but the quiz that proves it has not been passed yet.
      const status: CourseStatus = marked.has(s.name) ? 'completed' : s.have ? 'pending' : started.has(s.name) ? 'progress' : 'todo';
      return { ...c, skill: s.name, status, markedDone: marked.has(s.name), lastAttempt: attempts[s.name] ?? null };
    });
  }

  toggleCourseStarted(careerId: string, skill: string): void {
    const all = this.read<Record<string, string[]>>(COURSE_KEY, {});
    const set = new Set(all[careerId] ?? []);
    set.has(skill) ? set.delete(skill) : set.add(skill);
    this.write(COURSE_KEY, { ...all, [careerId]: [...set] });
  }

  // ---- Runs & history ----
  history(): RecRun[] {
    return this.read<RecRun[]>(HISTORY_KEY, []);
  }

  current(): RecRun | null {
    return this.history()[0] ?? null;
  }

  saveRun(run: RecRun): void {
    this.write(HISTORY_KEY, [run, ...this.history().filter((r) => r.id !== run.id)].slice(0, 10));
  }

  makeCurrent(id: string): void {
    const all = this.history();
    const picked = all.find((r) => r.id === id);
    if (picked) { this.write(HISTORY_KEY, [picked, ...all.filter((r) => r.id !== id)]); }
  }

  // ---- Bookmarks & ratings ----
  bookmarks(): string[] {
    return this.read<string[]>(BOOKMARK_KEY, []);
  }

  toggleBookmark(careerId: string): boolean {
    const set = new Set(this.bookmarks());
    const saved = !set.has(careerId);
    saved ? set.add(careerId) : set.delete(careerId);
    this.write(BOOKMARK_KEY, [...set]);
    return saved;
  }

  // ---- Roadmap progress (steps the student has ticked off, per career) ----
  roadmapDone(careerId: string): string[] {
    return this.read<Record<string, string[]>>(ROADMAP_KEY, {})[careerId] ?? [];
  }

  toggleRoadmapStep(careerId: string, stepKey: string): void {
    const all = this.read<Record<string, string[]>>(ROADMAP_KEY, {});
    const set = new Set(all[careerId] ?? []);
    set.has(stepKey) ? set.delete(stepKey) : set.add(stepKey);
    this.write(ROADMAP_KEY, { ...all, [careerId]: [...set] });
  }

  ratings(): Record<string, Rating> {
    return this.read<Record<string, Rating>>(RATING_KEY, {});
  }

  rate(careerId: string, rating: Rating): void {
    this.write(RATING_KEY, { ...this.ratings(), [careerId]: rating });
  }

  private read<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch { return fallback; }
  }

  private write(key: string, value: unknown): void {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  }
}
