import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { Recommendation, RecommendationService } from '../recommendations/recommendation.service';

type SortBy = 'match' | 'name';

@Component({
  selector: 'app-bookmarks-page',
  standalone: false,
  templateUrl: './bookmarks.page.html',
  styleUrl: './bookmarks.page.scss'
})
export class BookmarksPage implements OnDestroy {
  items: Recommendation[] = [];
  query = '';
  sortBy: SortBy = 'match';
  expanded = new Set<string>();
  readonly circumference = 2 * Math.PI * 34;

  toast = '';
  private toastTimer?: ReturnType<typeof setTimeout>;

  // The app runs without zone.js, so timers must tell Angular to refresh the screen.
  constructor(private readonly recs: RecommendationService, private readonly cdr: ChangeDetectorRef) {
    this.load();
  }

  ngOnDestroy(): void {
    clearTimeout(this.toastTimer);
  }

  /** Bookmarked ids -> full recommendation data (newest generated run wins). */
  private load(): void {
    const runs = this.recs.history();
    const all = runs.flatMap((r) => r.items);
    this.items = this.recs.bookmarks()
      .map((id) => all.find((i) => i.id === id))
      .filter((i): i is Recommendation => !!i);
  }

  get total(): number { return this.items.length; }

  get visible(): Recommendation[] {
    const q = this.query.trim().toLowerCase();
    const list = this.items.filter((i) => !q || i.name.toLowerCase().includes(q) || i.field.toLowerCase().includes(q));
    return list.sort((a, b) => (this.sortBy === 'name' ? a.name.localeCompare(b.name) : b.match - a.match));
  }

  get fields(): number { return new Set(this.items.map((i) => i.field)).size; }

  get best(): Recommendation | null {
    return this.items.length ? [...this.items].sort((a, b) => b.match - a.match)[0] : null;
  }

  trackItem = (_: number, i: Recommendation) => i.id;

  dash(match: number): string { return `${(match / 100) * this.circumference} ${this.circumference}`; }

  haveCount(i: Recommendation): number { return i.skills.filter((s) => s.have).length; }

  level(match: number): string {
    return match >= 85 ? 'Excellent fit' : match >= 70 ? 'Strong fit' : match >= 55 ? 'Good fit' : 'Possible fit';
  }

  toggleOpen(id: string): void {
    const next = new Set(this.expanded);
    next.has(id) ? next.delete(id) : next.add(id);
    this.expanded = next;
  }

  remove(i: Recommendation): void {
    this.recs.toggleBookmark(i.id);
    this.load();
    this.showToast(`${i.name} removed from bookmarks.`);
  }

  private showToast(message: string): void {
    this.toast = message;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast = ''; this.cdr.markForCheck(); }, 2800);
  }
}
