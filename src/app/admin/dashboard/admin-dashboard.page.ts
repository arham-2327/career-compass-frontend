import { Component } from '@angular/core';
import { AuthService } from '../../core/auth.service';

type Range = '7d' | '30d' | '90d';

interface Kpi { label: string; value: string; unit?: string; icon: string; tone: string; delta: string; down?: boolean; spark: string; }
interface FeedbackItem { name: string; initial: string; tone: string; item: string; rating: number; comment: string; time: string; }
interface Health { name: string; detail: string; icon: string; status: 'ok' | 'warn' | 'off'; label: string; }

const W = 640, H = 220, PAD = { l: 34, r: 10, t: 12, b: 26 };

// Deterministic pseudo-random series so the sample chart looks natural but never changes between reloads.
const series = (n: number, base: number, amp: number, trend: number): number[] =>
  Array.from({ length: n }, (_, i) => Math.max(2, Math.round(base + trend * i + Math.sin(i * 1.7) * amp + Math.cos(i * 0.9 + 1) * amp * 0.6)));

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.page.html',
  styleUrl: './admin-dashboard.page.scss',
  standalone: false
})
export class AdminDashboardPage {
  constructor(private readonly auth: AuthService) {}

  get firstName(): string { return (this.auth.user?.name ?? 'Admin').split(' ')[0] ?? 'Admin'; }

  // ---- Sample data (replace with API data when the admin endpoints exist) ----
  readonly kpis: Kpi[] = [
    { label: 'Registered students', value: '1,248', icon: 'groups', tone: '', delta: '+12%', spark: '0,28 12,24 24,26 36,18 48,20 60,12 72,14 84,6 96,8' },
    { label: 'AI-generated careers', value: '186', icon: 'work_outline', tone: 'gold', delta: '+9', spark: '0,30 12,27 24,28 36,22 48,24 60,17 72,15 84,12 96,9' },
    { label: 'AI-suggested courses', value: '742', icon: 'school', tone: 'blue', delta: '+41', spark: '0,26 12,28 24,22 36,24 48,16 60,18 72,10 84,12 96,5' },
    { label: 'Interest quiz statements', value: '30', unit: '/ 30', icon: 'psychology_alt', tone: 'purple', delta: 'Live', spark: '0,16 96,16' },
    { label: 'Feedback received', value: '356', icon: 'forum', tone: 'clay', delta: '+18%', spark: '0,30 12,26 24,28 36,20 48,22 60,14 72,16 84,8 96,10' },
    { label: 'Average rating', value: '4.3', unit: '/ 5', icon: 'star', tone: 'gold', delta: '+0.2', spark: '0,20 12,18 24,22 36,15 48,17 60,12 72,14 84,9 96,8' }
  ];

  range: Range = '30d';
  private readonly data: Record<Range, { values: number[]; labels: string[] }> = {
    '7d': { values: series(7, 34, 8, 2.4), labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
    '30d': { values: series(30, 26, 9, 0.9), labels: ['1 Dec', '8 Dec', '15 Dec', '22 Dec', '29 Dec'] },
    '90d': { values: series(13, 180, 40, 9), labels: ['Oct', 'Nov', 'Dec'] }
  };

  setRange(r: Range): void { this.range = r; }

  get chart() {
    const { values, labels } = this.data[this.range];
    const max = Math.max(...values), min = 0;
    const top = Math.ceil(max / 20) * 20;
    const x = (i: number) => PAD.l + (i * (W - PAD.l - PAD.r)) / (values.length - 1);
    const y = (v: number) => H - PAD.b - ((v - min) / (top - min)) * (H - PAD.t - PAD.b);
    const pts = values.map((v, i) => [x(i), y(v)] as const);
    const line = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
    const area = `${line} L${x(values.length - 1).toFixed(1)} ${H - PAD.b} L${PAD.l} ${H - PAD.b} Z`;
    const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ y: y(top * f), label: Math.round(top * f) }));
    const xl = labels.map((text, i) => ({ text, x: PAD.l + (i * (W - PAD.l - PAD.r)) / Math.max(1, labels.length - 1) }));
    const total = values.reduce((a, b) => a + b, 0);
    const peakIdx = values.indexOf(max);
    return {
      w: W, h: H, line, area, grid, xl, last: pts[pts.length - 1]!,
      total, perDay: Math.round(total / (this.range === '90d' ? 90 : values.length)), peak: max,
      peakLabel: this.range === '7d' ? labels[peakIdx] : this.range === '90d' ? `week ${peakIdx + 1}` : `day ${peakIdx + 1}`
    };
  }

  readonly rating = { average: 4.3, count: 356, bars: [{ star: 5, n: 171 }, { star: 4, n: 102 }, { star: 3, n: 54 }, { star: 2, n: 19 }, { star: 1, n: 10 }] };
  barPct(n: number): number { return (n / this.rating.count) * 100; }
  stars(rating: number): string[] {
    return [1, 2, 3, 4, 5].map((i) => (rating >= i ? 'star' : rating >= i - 0.5 ? 'star_half' : 'star_border'));
  }

  readonly topCareers = [
    { name: 'Software Engineer', count: 412, pct: 100 },
    { name: 'Data Analyst', count: 338, pct: 82 },
    { name: 'UX Designer', count: 247, pct: 60 },
    { name: 'Product Manager', count: 205, pct: 50 },
    { name: 'Cybersecurity Analyst', count: 161, pct: 39 },
    { name: 'Marketing Manager', count: 118, pct: 29 }
  ];

  readonly latestFeedback: FeedbackItem[] = [
    { name: 'Ayesha Khan', initial: 'A', tone: '', item: 'Data Analyst recommendation', rating: 5, comment: 'The skill gap showed me exactly what to learn first.', time: '12 min ago' },
    { name: 'Anonymous', initial: '?', tone: 'blue', item: 'Course: SQL for Data Analysis', rating: 4, comment: 'Good course, but the link opened a different page.', time: '1 hour ago' },
    { name: 'Bilal Ahmed', initial: 'B', tone: 'gold', item: 'Software Engineer recommendation', rating: 5, comment: 'Matched my interests perfectly.', time: '3 hours ago' },
    { name: 'Hira Siddiqui', initial: 'H', tone: 'purple', item: 'Roadmap: UX Designer', rating: 3, comment: 'Roadmap is long. I would like a shorter option.', time: 'Yesterday' }
  ];

  readonly health: Health[] = [
    { name: 'API server', detail: 'Express · responding', icon: 'dns', status: 'ok', label: 'Operational' },
    { name: 'Database', detail: 'MySQL · connected', icon: 'storage', status: 'ok', label: 'Operational' },
    { name: 'Gemini AI service', detail: 'API key not configured yet', icon: 'auto_awesome', status: 'off', label: 'Not connected' },
    { name: 'Link validator', detail: '7 course links failed the last check', icon: 'link', status: 'warn', label: 'Needs attention' }
  ];

  readonly quickLinks = [
    { label: 'Review AI content', hint: '12 items flagged', icon: 'fact_check', route: '/admin/content', tone: '' },
    { label: 'Manage quiz', hint: '30 active statements', icon: 'psychology_alt', route: '/admin/quiz', tone: 'purple' },
    { label: 'Evaluation cases', hint: '4 pending reviews', icon: 'folder_open', route: '/admin/evaluation/cases', tone: 'gold' },
    { label: 'Feedback', hint: '356 responses', icon: 'forum', route: '/admin/feedback', tone: 'clay' },
    { label: 'Evaluation results', hint: 'Precision, recall, NDCG', icon: 'query_stats', route: '/admin/evaluation/results', tone: 'blue' },
    { label: 'Reports', hint: 'Across all profiles', icon: 'assessment', route: '/admin/evaluation/reports', tone: '' }
  ];
}
