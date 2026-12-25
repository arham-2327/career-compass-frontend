import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { App } from './app';
import { AuthPage } from './shared/auth-page/auth-page';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        RouterModule.forRoot([]),
        FormsModule
      ],
      providers: [provideHttpClient()],
      declarations: [
        App,
        AuthPage
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AuthPage);
    fixture.componentInstance.mode = 'login';
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the login form', async () => {
    const fixture = TestBed.createComponent(AuthPage);
    fixture.componentInstance.mode = 'login';
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h2')?.textContent).toContain('Welcome back');
    expect(compiled.querySelector('input[name="fullName"]')).toBeFalsy();
    expect(compiled.querySelector('a[href="/register"]')).toBeTruthy();
  });
});
