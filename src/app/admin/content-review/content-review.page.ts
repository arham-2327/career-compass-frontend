import { ChangeDetectorRef, Component, HostListener, OnDestroy } from '@angular/core';

type Tab = 'careers' | 'courses';
type StatusFilter = 'all' | 'active' | 'hidden' | 'flagged';

interface CareerVideo { title: string; channel: string; kind: string; verified: boolean; }
interface Career {
  id: number; name: string; field: string; recommended: number; avgMatch: number; avgRating: number;
  roles: string[]; technical: string[]; soft: string[]; salary: string; demand: string; scope: string;
  videos: CareerVideo[]; active: boolean; flag?: string; generated: string;
}
interface Course {
  id: number; title: string; platform: string; price: 'Free' | 'Paid'; level: string; duration: string;
  skills: string[]; careers: string[]; linkOk: boolean; active: boolean; flag?: string; generated: string; url: string;
}

const PAGE_SIZE = 7;

@Component({
  selector: 'app-content-review',
  templateUrl: './content-review.page.html',
  styleUrl: './content-review.page.scss',
  standalone: false
})
export class ContentReviewPage implements OnDestroy {
  tab: Tab = 'careers';
  query = '';
  status: StatusFilter = 'all';
  field = 'all';
  platform = 'all';
  level = 'all';
  page = 1;

  selectedCareer: Career | null = null;
  selectedCourse: Course | null = null;
  confirm: { kind: Tab; id: number; name: string } | null = null;
  toast = '';
  private toastTimer?: ReturnType<typeof setTimeout>;

  // ---- Sample data (replace with API data when the admin endpoints exist) ----
  careers: Career[] = [
    { id: 1, name: 'Software Engineer', field: 'Technology', recommended: 412, avgMatch: 84, avgRating: 4.5, roles: ['Backend Developer', 'Full-stack Developer', 'Mobile Developer'], technical: ['Python', 'JavaScript', 'SQL', 'Git'], soft: ['Problem solving', 'Teamwork'], salary: 'PKR 120k – 450k / month', demand: 'High', scope: 'Strong growth as software moves into every industry.', videos: [{ title: 'Day in the Life of a Software Engineer', channel: 'Bytes of Belle', kind: 'Day in the life', verified: true }, { title: 'How to Become a Software Engineer', channel: 'Tech Roadmaps', kind: 'How to get started', verified: true }, { title: 'What does a software engineer do?', channel: 'Career Guide', kind: 'Overview', verified: true }], active: true, generated: '12 Nov 2026' },
    { id: 2, name: 'Data Analyst', field: 'Analytics', recommended: 338, avgMatch: 81, avgRating: 4.4, roles: ['Business Analyst', 'BI Analyst', 'Reporting Analyst'], technical: ['SQL', 'Excel', 'Python', 'Data visualization'], soft: ['Communication', 'Attention to detail'], salary: 'PKR 90k – 300k / month', demand: 'High', scope: 'Every team now needs people who can read data.', videos: [{ title: 'Day in the Life of a Data Analyst', channel: 'Alex Data', kind: 'Day in the life', verified: true }, { title: 'Data Analyst roadmap', channel: 'Nishant Chahar', kind: 'How to get started', verified: true }, { title: 'What is data analysis?', channel: 'Career Guide', kind: 'Overview', verified: false }], active: true, flag: 'A video link no longer resolves', generated: '12 Nov 2026' },
    { id: 3, name: 'UX Designer', field: 'Design', recommended: 247, avgMatch: 77, avgRating: 4.1, roles: ['Product Designer', 'UX Researcher', 'Interaction Designer'], technical: ['Figma', 'User research', 'Prototyping'], soft: ['Empathy', 'Creativity'], salary: 'PKR 100k – 350k / month', demand: 'Medium', scope: 'Growing as products compete on experience.', videos: [{ title: 'A Day in the Life of a UX Designer', channel: 'Hello Stephanie M', kind: 'Day in the life', verified: true }, { title: 'UX design for beginners', channel: 'Design Path', kind: 'How to get started', verified: true }], active: true, generated: '14 Nov 2026' },
    { id: 4, name: 'Product Manager', field: 'Business', recommended: 205, avgMatch: 72, avgRating: 4.0, roles: ['Associate PM', 'Technical PM', 'Growth PM'], technical: ['Data analysis', 'Roadmapping'], soft: ['Leadership', 'Communication'], salary: 'PKR 180k – 600k / month', demand: 'Medium', scope: 'Steady demand in software companies.', videos: [{ title: 'What does a Product Manager do?', channel: 'PM Expert', kind: 'Overview', verified: true }], active: true, generated: '15 Nov 2026' },
    { id: 5, name: 'Cybersecurity Analyst', field: 'Technology', recommended: 161, avgMatch: 79, avgRating: 4.3, roles: ['SOC Analyst', 'Security Engineer', 'Penetration Tester'], technical: ['Networking', 'Linux', 'Python'], soft: ['Attention to detail'], salary: 'PKR 130k – 420k / month', demand: 'High', scope: 'Security skills are scarce and in demand.', videos: [{ title: 'Cybersecurity roadmap', channel: 'The Social Dork', kind: 'How to get started', verified: true }, { title: 'Cyber Security Analyst: job and salary', channel: 'Camille Thompson', kind: 'Overview', verified: true }], active: true, generated: '15 Nov 2026' },
    { id: 6, name: 'Marketing Manager', field: 'Business', recommended: 118, avgMatch: 70, avgRating: 3.8, roles: ['Brand Manager', 'Digital Marketer'], technical: ['Analytics', 'SEO'], soft: ['Creativity', 'Public speaking'], salary: 'PKR 110k – 380k / month', demand: 'Medium', scope: 'Digital channels keep expanding.', videos: [{ title: 'Day in the Life of a Marketing Manager', channel: 'Workers Direct', kind: 'Day in the life', verified: true }], active: true, generated: '16 Nov 2026' },
    { id: 7, name: 'Quantum Basket Weaver', field: 'Other', recommended: 3, avgMatch: 41, avgRating: 1.7, roles: ['Basket Technician'], technical: [], soft: [], salary: 'Not available', demand: 'Unknown', scope: 'No reliable information.', videos: [], active: false, flag: 'Low rating and no verifiable sources', generated: '20 Nov 2026' },
    { id: 8, name: 'Mechanical Engineer', field: 'Engineering', recommended: 96, avgMatch: 74, avgRating: 4.2, roles: ['Design Engineer', 'Maintenance Engineer'], technical: ['CAD', 'Mathematics'], soft: ['Teamwork'], salary: 'PKR 80k – 260k / month', demand: 'Medium', scope: 'Stable demand in manufacturing and energy.', videos: [{ title: 'What do mechanical engineers do?', channel: 'Engineering Hub', kind: 'Overview', verified: true }], active: true, generated: '18 Nov 2026' },
    { id: 9, name: 'Educator', field: 'Education', recommended: 88, avgMatch: 71, avgRating: 4.4, roles: ['Teacher', 'Lecturer', 'Instructional Designer'], technical: ['Curriculum design'], soft: ['Patience', 'Communication'], salary: 'PKR 60k – 200k / month', demand: 'Medium', scope: 'Online learning is opening new roles.', videos: [{ title: 'A day in the life of a teacher', channel: 'Teach Today', kind: 'Day in the life', verified: true }], active: true, generated: '18 Nov 2026' },
    { id: 10, name: 'Machine Learning Engineer', field: 'Technology', recommended: 79, avgMatch: 76, avgRating: 4.2, roles: ['ML Engineer', 'MLOps Engineer'], technical: ['Python', 'Statistics', 'TensorFlow'], soft: ['Curiosity'], salary: 'PKR 160k – 550k / month', demand: 'High', scope: 'Fast growth, high skill bar.', videos: [{ title: 'ML engineer roadmap', channel: 'AI Weekly', kind: 'How to get started', verified: true }], active: true, generated: '19 Nov 2026' }
  ];

  courses: Course[] = [
    { id: 1, title: 'Python for Everybody', platform: 'Coursera', price: 'Free', level: 'Beginner', duration: '8 weeks', skills: ['Python'], careers: ['Software Engineer', 'Data Analyst'], linkOk: true, active: true, generated: '12 Nov 2026', url: 'https://www.coursera.org/specializations/python' },
    { id: 2, title: 'SQL for Data Analysis', platform: 'Udemy', price: 'Paid', level: 'Beginner', duration: '4 weeks', skills: ['SQL'], careers: ['Data Analyst'], linkOk: true, active: true, generated: '12 Nov 2026', url: 'https://www.udemy.com/course/sql-for-data-analysis' },
    { id: 3, title: 'JavaScript Full Course', platform: 'YouTube', price: 'Free', level: 'Beginner', duration: '6 hours', skills: ['JavaScript'], careers: ['Software Engineer'], linkOk: true, active: true, generated: '13 Nov 2026', url: 'https://www.youtube.com/watch?v=PkZNo7MFNFg' },
    { id: 4, title: 'Google UX Design Certificate', platform: 'Coursera', price: 'Paid', level: 'Beginner', duration: '6 months', skills: ['Figma', 'User research'], careers: ['UX Designer'], linkOk: true, active: true, generated: '14 Nov 2026', url: 'https://www.coursera.org/professional-certificates/google-ux-design' },
    { id: 5, title: 'Git & GitHub Essentials', platform: 'freeCodeCamp', price: 'Free', level: 'Beginner', duration: '2 weeks', skills: ['Git'], careers: ['Software Engineer'], linkOk: false, active: true, flag: 'Link returned 404 at the last check', generated: '14 Nov 2026', url: 'https://example.org/git-essentials' },
    { id: 6, title: 'Data Structures & Algorithms', platform: 'edX', price: 'Free', level: 'Intermediate', duration: '12 weeks', skills: ['Problem solving'], careers: ['Software Engineer', 'ML Engineer'], linkOk: true, active: true, generated: '15 Nov 2026', url: 'https://www.edx.org/learn/algorithms' },
    { id: 7, title: 'Excel for Everyday Analysis', platform: 'Udemy', price: 'Paid', level: 'Beginner', duration: '3 weeks', skills: ['Excel'], careers: ['Data Analyst'], linkOk: true, active: true, generated: '15 Nov 2026', url: 'https://www.udemy.com/course/excel-analysis' },
    { id: 8, title: 'Cybersecurity Fundamentals', platform: 'Other', price: 'Free', level: 'Beginner', duration: '5 weeks', skills: ['Networking', 'Linux'], careers: ['Cybersecurity Analyst'], linkOk: false, active: false, flag: 'Domain is not a known learning platform', generated: '16 Nov 2026', url: 'https://learn-hackz.example/free' },
    { id: 9, title: 'Machine Learning Specialization', platform: 'Coursera', price: 'Paid', level: 'Intermediate', duration: '3 months', skills: ['Python', 'Statistics'], careers: ['ML Engineer'], linkOk: true, active: true, generated: '19 Nov 2026', url: 'https://www.coursera.org/specializations/machine-learning-introduction' },
    { id: 10, title: 'Public Speaking Masterclass', platform: 'YouTube', price: 'Free', level: 'Beginner', duration: '2 hours', skills: ['Public speaking'], careers: ['Marketing Manager', 'Educator'], linkOk: true, active: true, generated: '19 Nov 2026', url: 'https://www.youtube.com/watch?v=example' }
  ];

  readonly pageSize = PAGE_SIZE;

  // The app runs without zone.js, so timers must tell Angular to refresh the screen.
  constructor(private readonly cdr: ChangeDetectorRef) {}

  ngOnDestroy(): void { clearTimeout(this.toastTimer); }

  // ---- Filters ----
  get fields(): string[] { return [...new Set(this.careers.map((c) => c.field))].sort(); }
  get platforms(): string[] { return [...new Set(this.courses.map((c) => c.platform))].sort(); }

  private matchesStatus(i: { active: boolean; flag?: string }): boolean {
    switch (this.status) {
      case 'active': return i.active;
      case 'hidden': return !i.active;
      case 'flagged': return !!i.flag;
      default: return true;
    }
  }

  get filteredCareers(): Career[] {
    const q = this.query.trim().toLowerCase();
    return this.careers.filter((c) =>
      this.matchesStatus(c) && (this.field === 'all' || c.field === this.field) &&
      (!q || c.name.toLowerCase().includes(q) || c.roles.some((r) => r.toLowerCase().includes(q))));
  }

  get filteredCourses(): Course[] {
    const q = this.query.trim().toLowerCase();
    return this.courses.filter((c) =>
      this.matchesStatus(c) && (this.platform === 'all' || c.platform === this.platform) && (this.level === 'all' || c.level === this.level) &&
      (!q || c.title.toLowerCase().includes(q) || c.skills.some((s) => s.toLowerCase().includes(q))));
  }

  get total(): number { return this.tab === 'careers' ? this.filteredCareers.length : this.filteredCourses.length; }
  get pages(): number { return Math.max(1, Math.ceil(this.total / PAGE_SIZE)); }
  get pagedCareers(): Career[] { return this.slice(this.filteredCareers); }
  get pagedCourses(): Course[] { return this.slice(this.filteredCourses); }
  get from(): number { return this.total ? (this.page - 1) * PAGE_SIZE + 1 : 0; }
  get to(): number { return Math.min(this.total, this.page * PAGE_SIZE); }
  private slice<T>(list: T[]): T[] { return list.slice((this.page - 1) * PAGE_SIZE, this.page * PAGE_SIZE); }

  count(status: StatusFilter): number {
    const list: { active: boolean; flag?: string }[] = this.tab === 'careers' ? this.careers : this.courses;
    return status === 'all' ? list.length : status === 'active' ? list.filter((i) => i.active).length : status === 'hidden' ? list.filter((i) => !i.active).length : list.filter((i) => !!i.flag).length;
  }

  setTab(t: Tab): void { this.tab = t; this.resetFilters(); }
  setStatus(s: StatusFilter): void { this.status = s; this.page = 1; }
  onFilterChange(): void { this.page = 1; }
  resetFilters(): void { this.query = ''; this.status = 'all'; this.field = 'all'; this.platform = 'all'; this.level = 'all'; this.page = 1; }
  goto(p: number): void { this.page = Math.min(this.pages, Math.max(1, p)); }
  get hasFilters(): boolean { return !!this.query || this.status !== 'all' || this.field !== 'all' || this.platform !== 'all' || this.level !== 'all'; }

  // ---- Review modals ----
  openCareer(c: Career): void { this.selectedCareer = c; }
  openCourse(c: Course): void { this.selectedCourse = c; }
  closeReview(): void { this.selectedCareer = null; this.selectedCourse = null; }

  /** Escape closes the open dialog (the confirmation first, then the review). */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.confirm) { this.confirm = null; } else { this.closeReview(); }
  }

  // ---- Hide / show for students (admins review AI content; they never create it) ----
  askHide(kind: Tab, item: Career | Course): void {
    this.confirm = { kind, id: item.id, name: kind === 'careers' ? (item as Career).name : (item as Course).title };
  }

  toggleVisibility(kind: Tab, item: Career | Course): void {
    if (item.active) { this.askHide(kind, item); return; }
    item.active = true;
    this.showToast(`"${kind === 'careers' ? (item as Career).name : (item as Course).title}" is visible to students again.`);
  }

  confirmHide(): void {
    if (!this.confirm) { return; }
    const { kind, id, name } = this.confirm;
    const item = kind === 'careers' ? this.careers.find((c) => c.id === id) : this.courses.find((c) => c.id === id);
    if (item) { item.active = false; }
    this.confirm = null;
    this.showToast(`"${name}" is now hidden from students.`);
  }

  private showToast(message: string): void {
    this.toast = message;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast = ''; this.cdr.markForCheck(); }, 3200);
  }

  stars(rating: number): string[] { return [1, 2, 3, 4, 5].map((i) => (rating >= i ? 'star' : rating >= i - 0.5 ? 'star_half' : 'star_border')); }
  levelTone(level: string): string { return level === 'Beginner' ? 'success' : level === 'Intermediate' ? 'warning' : 'danger'; }
  demandTone(d: string): string { return d === 'High' ? 'success' : d === 'Medium' ? 'warning' : ''; }
  trackId = (_: number, i: { id: number }) => i.id;
}
