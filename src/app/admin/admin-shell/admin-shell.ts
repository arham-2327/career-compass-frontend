import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AuthService } from '../../core/auth.service';

interface NavItem { label: string; icon: string; route: string; exact?: boolean; count?: number; }
interface NavGroup { label: string; items: NavItem[]; }

// Persistent layout for every admin page: the sidebar and the top bar stay on screen while only
// the page inside <router-outlet> changes. The top bar reads each route's `data` ({ section, title }).
@Component({
  selector: 'app-admin-shell',
  templateUrl: './admin-shell.html',
  styleUrl: './admin-shell.scss',
  standalone: false
})
export class AdminShell implements OnDestroy {
  readonly groups: NavGroup[] = [
    { label: 'Overview', items: [
      { label: 'Dashboard', icon: 'space_dashboard', route: '/admin', exact: true }
    ] },
    { label: 'Content', items: [
      { label: 'AI content review', icon: 'fact_check', route: '/admin/content' },
      { label: 'Interest quiz', icon: 'psychology_alt', route: '/admin/quiz' }
    ] },
    { label: 'Insights', items: [
      { label: 'Feedback & analytics', icon: 'insights', route: '/admin/feedback' }
    ] },
    { label: 'Recommendation evaluation', items: [
      { label: 'Overview', icon: 'analytics', route: '/admin/evaluation', exact: true },
      { label: 'Evaluation cases', icon: 'folder_open', route: '/admin/evaluation/cases', count: 4 },
      { label: 'Expert evaluation', icon: 'rate_review', route: '/admin/evaluation/review' },
      { label: 'Results', icon: 'query_stats', route: '/admin/evaluation/results' },
      { label: 'Student feedback', icon: 'forum', route: '/admin/evaluation/feedback' },
      { label: 'Reports', icon: 'assessment', route: '/admin/evaluation/reports' }
    ] }
  ];

  menuOpen = false;
  accountOpen = false;
  section = '';
  title = '';

  private readonly sub: Subscription;

  // The app runs without zone.js, so router events must tell Angular to refresh the screen.
  constructor(
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly cdr: ChangeDetectorRef,
    private readonly host: ElementRef<HTMLElement>,
    private readonly auth: AuthService
  ) {
    this.readRouteData();
    this.sub = this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.readRouteData();
      this.menuOpen = false;
      this.accountOpen = false;
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  get name(): string { return this.auth.user?.name ?? 'Admin'; }
  get email(): string { return this.auth.user?.email ?? ''; }
  get initial(): string { return (this.name.trim().charAt(0) || 'A').toUpperCase(); }

  logout(): void {
    this.accountOpen = false;
    this.auth.logout();
  }

  private readRouteData(): void {
    // While the shell is being created, the child route exists in the router state but is not
    // activated yet (its `snapshot` is still undefined). The NavigationEnd handler reads it again afterwards.
    let r = this.route;
    while (r.firstChild) { r = r.firstChild; }
    const data = r.snapshot?.data ?? {};
    this.section = data['section'] ?? '';
    this.title = data['title'] ?? '';
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const account = this.host.nativeElement.querySelector('.adm-account');
    if (this.accountOpen && account && !account.contains(event.target as Node)) { this.accountOpen = false; }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.accountOpen = false;
    this.menuOpen = false;
  }
}
