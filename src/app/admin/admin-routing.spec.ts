import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../core/auth.service';
import { adminRoutes } from './admin.routes';

// Opens the real lazy-loaded admin routes through the real router, as the browser does after login.
describe('admin routing (lazy module + guard)', () => {
  const login = (role: 'ADMIN' | 'STUDENT') => {
    const auth = TestBed.inject(AuthService) as unknown as { current: unknown };
    auth.current = { id: 1, name: 'Admin', email: 'admin@web.com', role };
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([...adminRoutes, { path: 'login', children: [] }, { path: 'student/dashboard', children: [] }]), provideHttpClient()]
    });
  });

  it.each([
    ['/admin', 'Welcome back'],
    ['/admin/content', 'AI content review'],
    ['/admin/quiz', 'Interest quiz'],
    ['/admin/feedback', 'Feedback & analytics'],
    ['/admin/evaluation', 'Evaluation overview'],
    ['/admin/evaluation/cases', 'Evaluation cases'],
    ['/admin/evaluation/review', 'Expert evaluation'],
    ['/admin/evaluation/review/1', 'Expert evaluation'],
    ['/admin/evaluation/results', 'Evaluation results'],
    ['/admin/evaluation/feedback', 'Student feedback analysis'],
    ['/admin/evaluation/reports', 'Evaluation reports']
  ])('an admin can open %s', async (url, heading) => {
    login('ADMIN');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    harness.detectChanges();
    const el = harness.routeNativeElement as HTMLElement;
    expect(TestBed.inject(Router).url).toBe(url);
    expect(el.querySelector('h1')?.textContent).toContain(heading);
    expect(el.querySelector('.adm-sidebar')).toBeTruthy();
  });

  it('the top bar shows the title and section of the page that is open', async () => {
    login('ADMIN');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/quiz');
    harness.detectChanges();
    const el = harness.routeNativeElement as HTMLElement;
    expect(el.querySelector('.adm-topbar-title')?.textContent).toContain('Interest quiz');
    expect(el.querySelector('.adm-crumbs')?.textContent).toContain('Content');

    await harness.navigateByUrl('/admin/evaluation/reports');
    harness.detectChanges();
    expect(el.querySelector('.adm-topbar-title')?.textContent).toContain('Reports');
    expect(el.querySelector('.adm-crumbs')?.textContent).toContain('Evaluation');
  });

  it('a student is sent to the student dashboard', async () => {
    login('STUDENT');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin');
    expect(TestBed.inject(Router).url).toBe('/student/dashboard');
  });

  it('a visitor who is not logged in is sent to /login', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/quiz');
    expect(TestBed.inject(Router).url).toBe('/login');
  });
});
