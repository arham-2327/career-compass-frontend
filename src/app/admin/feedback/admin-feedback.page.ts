import { Component } from '@angular/core';

type Kind = 'Career' | 'Course' | 'Roadmap';

interface Entry { id: number; student: string | null; kind: Kind; item: string; rating: number; comment: string; daysAgo: number; helpful: boolean; }

type Row = [number, string | null, Kind, string, number, string, number, boolean];

const PAGE_SIZE = 8;

@Component({
  selector: 'app-admin-feedback',
  templateUrl: './admin-feedback.page.html',
  styleUrl: './admin-feedback.page.scss',
  standalone: false
})
export class AdminFeedbackPage {
  query = '';
  rating = 'all';
  kind: 'all' | Kind = 'all';
  range = '30';
  page = 1;
  readonly pageSize = PAGE_SIZE;
  readonly today = new Date(2026, 11, 19);

  // ---- Sample data (replace with API data when the admin endpoints exist) ----
  private readonly rows: Row[] = [
    [1, 'Ayesha Khan', 'Career', 'Data Analyst', 5, 'The skill gap showed me exactly what to learn first.', 0, true],
    [2, null, 'Course', 'SQL for Data Analysis', 4, 'Good course, but the link opened a different page.', 0, true],
    [3, 'Bilal Ahmed', 'Career', 'Software Engineer', 5, 'Matched my interests perfectly.', 0, true],
    [4, 'Hira Siddiqui', 'Roadmap', 'UX Designer', 3, 'Roadmap is long. I would like a shorter option.', 1, false],
    [5, 'Usman Tariq', 'Career', 'Cybersecurity Analyst', 4, 'Liked the explanation of why it suits me.', 2, true],
    [6, 'Sana Malik', 'Course', 'Python for Everybody', 5, 'Great free course, easy to follow.', 2, true],
    [7, null, 'Career', 'Marketing Manager', 2, 'I have no interest in marketing, not sure why it was suggested.', 3, false],
    [8, 'Zain Abbas', 'Career', 'Product Manager', 4, 'Helpful, though the salary range feels too high.', 4, true],
    [9, 'Maryam Noor', 'Roadmap', 'Data Analyst', 5, 'Step by step plan is exactly what I needed.', 5, true],
    [10, 'Hamza Raza', 'Course', 'Git & GitHub Essentials', 1, 'The link is broken.', 6, false],
    [11, 'Fatima Zahra', 'Career', 'Educator', 5, 'It understood that I like teaching.', 7, true],
    [12, null, 'Career', 'Mechanical Engineer', 4, 'Good match with my marks and subjects.', 9, true],
    [13, 'Ali Hassan', 'Course', 'JavaScript Full Course', 4, 'Long, but very clear.', 11, true],
    [14, 'Noor Fatima', 'Roadmap', 'Software Engineer', 3, 'Would like months instead of weeks.', 13, false],
    [15, 'Saad Mahmood', 'Career', 'Machine Learning Engineer', 5, 'Showed me which maths I am missing.', 16, true],
    [16, 'Iqra Javed', 'Career', 'UX Designer', 4, 'Loved the videos for each career.', 20, true],
    [17, null, 'Course', 'Excel for Everyday Analysis', 3, 'OK, but it is a paid course.', 24, false],
    [18, 'Danish Ali', 'Career', 'Data Analyst', 5, 'Spot on.', 31, true],
    [19, 'Rabia Aslam', 'Roadmap', 'Product Manager', 4, 'Clear steps.', 44, true],
    [20, 'Kamran Shah', 'Career', 'Software Engineer', 2, 'Too generic for someone already working.', 58, false]
  ];

  readonly entries: Entry[] = this.rows.map(([id, student, kind, item, rating, comment, daysAgo, helpful]) => ({ id, student, kind, item, rating, comment, daysAgo, helpful }));

  readonly weeks = [
    { label: 'W1', avg: 3.9 }, { label: 'W2', avg: 4.0 }, { label: 'W3', avg: 3.8 }, { label: 'W4', avg: 4.1 },
    { label: 'W5', avg: 4.2 }, { label: 'W6', avg: 4.1 }, { label: 'W7', avg: 4.3 }, { label: 'W8', avg: 4.4 }
  ];

  readonly mostHelpful = [
    { name: 'Data Analyst', avg: 4.8, n: 64 }, { name: 'Software Engineer', avg: 4.7, n: 88 }, { name: 'Educator', avg: 4.6, n: 31 }, { name: 'Python for Everybody', avg: 4.6, n: 52 }
  ];
  readonly leastHelpful = [
    { name: 'Marketing Manager', avg: 3.1, n: 27 }, { name: 'Excel for Everyday Analysis', avg: 3.2, n: 18 }, { name: 'Git & GitHub Essentials', avg: 3.3, n: 22 }, { name: 'Roadmap: UX Designer', avg: 3.4, n: 19 }
  ];

  // ---- Summary ----
  get total(): number { return this.entries.length; }
  get average(): number { return this.entries.reduce((a, e) => a + e.rating, 0) / this.entries.length; }
  get helpfulPct(): number { return Math.round((this.entries.filter((e) => e.helpful).length / this.entries.length) * 100); }
  get withComment(): number { return Math.round((this.entries.filter((e) => e.comment.trim()).length / this.entries.length) * 100); }
  get distribution(): { star: number; n: number; pct: number }[] {
    const max = Math.max(1, ...[1, 2, 3, 4, 5].map((s) => this.entries.filter((e) => e.rating === s).length));
    return [5, 4, 3, 2, 1].map((star) => { const n = this.entries.filter((e) => e.rating === star).length; return { star, n, pct: (n / max) * 100 }; });
  }

  // ---- Trend line ----
  get trend() {
    const w = 360, h = 130, p = { l: 28, r: 8, t: 10, b: 22 };
    const min = 3.5, max = 4.6;
    const x = (i: number) => p.l + (i * (w - p.l - p.r)) / (this.weeks.length - 1);
    const y = (v: number) => h - p.b - ((v - min) / (max - min)) * (h - p.t - p.b);
    const pts = this.weeks.map((wk, i) => [x(i), y(wk.avg)] as const);
    const line = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
    return { w, h, line, area: `${line} L${x(this.weeks.length - 1)} ${h - p.b} L${p.l} ${h - p.b} Z`, pts, grid: [3.5, 4.0, 4.5].map((v) => ({ v, y: y(v) })), labels: this.weeks.map((wk, i) => ({ t: wk.label, x: x(i) })) };
  }

  // ---- Table ----
  get filtered(): Entry[] {
    const q = this.query.trim().toLowerCase();
    return this.entries.filter((e) =>
      (this.rating === 'all' || e.rating === +this.rating) &&
      (this.kind === 'all' || e.kind === this.kind) &&
      (this.range === 'all' || e.daysAgo <= +this.range) &&
      (!q || (e.student ?? 'anonymous').toLowerCase().includes(q) || e.item.toLowerCase().includes(q) || e.comment.toLowerCase().includes(q)));
  }
  get paged(): Entry[] { return this.filtered.slice((this.page - 1) * PAGE_SIZE, this.page * PAGE_SIZE); }
  get pages(): number { return Math.max(1, Math.ceil(this.filtered.length / PAGE_SIZE)); }
  get from(): number { return this.filtered.length ? (this.page - 1) * PAGE_SIZE + 1 : 0; }
  get to(): number { return Math.min(this.filtered.length, this.page * PAGE_SIZE); }
  get hasFilters(): boolean { return !!this.query || this.rating !== 'all' || this.kind !== 'all' || this.range !== '30'; }

  onFilter(): void { this.page = 1; }
  reset(): void { this.query = ''; this.rating = 'all'; this.kind = 'all'; this.range = '30'; this.page = 1; }
  goto(p: number): void { this.page = Math.min(this.pages, Math.max(1, p)); }

  dateOf(e: Entry): string {
    const d = new Date(this.today); d.setDate(d.getDate() - e.daysAgo);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  initial(e: Entry): string { return e.student ? e.student.charAt(0) : '?'; }
  stars(rating: number): string[] { return [1, 2, 3, 4, 5].map((i) => (rating >= i ? 'star' : rating >= i - 0.5 ? 'star_half' : 'star_border')); }
  kindIcon(k: Kind): string { return k === 'Career' ? 'work_outline' : k === 'Course' ? 'school' : 'route'; }
  kindTone(k: Kind): string { return k === 'Career' ? 'info' : k === 'Course' ? 'success' : 'purple'; }
  ratingTone(r: number): string { return r >= 4 ? 'success' : r === 3 ? 'warning' : 'danger'; }
  trackId = (_: number, e: Entry) => e.id;
}
