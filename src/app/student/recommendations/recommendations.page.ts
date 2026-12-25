import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CAREER_VIDEOS, CareerVideo } from './career-videos';
import { Rating, RecRun, Recommendation, RecommendationService } from './recommendation.service';

type SortBy = 'match' | 'name';

@Component({
  selector: 'app-recommendations-page',
  standalone: false,
  templateUrl: './recommendations.page.html',
  styleUrl: './recommendations.page.scss'
})
export class RecommendationsPage implements OnDestroy {
  run: RecRun | null;
  sortBy: SortBy = 'match';
  onlySaved = false;
  saved = new Set<string>();
  ratings: Record<string, Rating> = {};

  details: Recommendation | null = null;
  rating: Recommendation | null = null;
  stars = 0;
  hoverStars = 0;
  comment = '';
  starError = false;

  toast = '';
  private toastTimer?: ReturnType<typeof setTimeout>;

  readonly circumference = 2 * Math.PI * 34;
  readonly starLabels = ['Not useful', 'Slightly useful', 'Useful', 'Very useful', 'Excellent match'];

  // The app runs without zone.js, so timers must tell Angular to refresh the screen.
  constructor(private readonly recs: RecommendationService, private readonly cdr: ChangeDetectorRef, private readonly sanitizer: DomSanitizer) {
    this.run = this.recs.current();
    this.saved = new Set(this.recs.bookmarks());
    this.ratings = this.recs.ratings();
  }

  ngOnDestroy(): void {
    clearTimeout(this.toastTimer);
  }

  get items(): Recommendation[] {
    if (!this.run) { return []; }
    let list = [...this.run.items];
    if (this.onlySaved) { list = list.filter((i) => this.saved.has(i.id)); }
    return list.sort((a, b) => (this.sortBy === 'name' ? a.name.localeCompare(b.name) : b.match - a.match));
  }

  get createdLabel(): string {
    return this.run
      ? new Date(this.run.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
      : '';
  }

  get savedCount(): number {
    return this.run ? this.run.items.filter((i) => this.saved.has(i.id)).length : 0;
  }

  trackItem = (_: number, i: Recommendation) => i.id;

  dash(match: number): string {
    return `${(match / 100) * this.circumference} ${this.circumference}`;
  }

  haveCount(i: Recommendation): number {
    return i.skills.filter((s) => s.have).length;
  }

  level(match: number): string {
    return match >= 85 ? 'Excellent fit' : match >= 70 ? 'Strong fit' : match >= 55 ? 'Good fit' : 'Possible fit';
  }

  // ---- Related videos: curated list per career, played inside the modal ----
  playing: string | null = null;
  private embedCache = new Map<string, SafeResourceUrl>();

  videos(i: Recommendation): CareerVideo[] { return CAREER_VIDEOS[i.id] ?? []; }

  thumb(v: CareerVideo): string { return `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`; }

  watchUrl(v: CareerVideo): string { return `https://www.youtube.com/watch?v=${v.id}`; }

  /** Fallback when no curated videos exist for a career. */
  searchUrl(i: Recommendation): string { return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${i.name} career`); }

  embed(v: CareerVideo): SafeResourceUrl {
    let url = this.embedCache.get(v.id);
    if (!url) {
      url = this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&modestbranding=1`);
      this.embedCache.set(v.id, url);
    }
    return url;
  }

  play(v: CareerVideo): void { this.playing = v.id; }
  stop(): void { this.playing = null; }

  // ---- Bookmark ----
  toggleSave(i: Recommendation): void {
    const nowSaved = this.recs.toggleBookmark(i.id);
    this.saved = new Set(this.recs.bookmarks());
    this.showToast(nowSaved ? `${i.name} saved to your bookmarks.` : `${i.name} removed from bookmarks.`);
  }

  // ---- Details ----
  openDetails(i: Recommendation): void { this.details = i; this.playing = null; }
  closeDetails(): void { this.details = null; this.playing = null; }

  // ---- Rate / feedback ----
  openRate(i: Recommendation): void {
    const existing = this.ratings[i.id];
    this.rating = i;
    this.stars = existing?.stars ?? 0;
    this.comment = existing?.comment ?? '';
    this.hoverStars = 0;
    this.starError = false;
  }

  closeRate(): void { this.rating = null; }

  setStars(n: number): void {
    this.stars = n;
    this.starError = false;
  }

  submitRate(): void {
    if (!this.rating) { return; }
    if (this.stars === 0) { this.starError = true; return; }
    this.recs.rate(this.rating.id, { stars: this.stars, comment: this.comment.trim(), at: new Date().toISOString() });
    this.ratings = this.recs.ratings();
    this.showToast('Thanks for your feedback!');
    this.rating = null;
  }

  private showToast(message: string): void {
    this.toast = message;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast = ''; this.cdr.markForCheck(); }, 3000);
  }
}
