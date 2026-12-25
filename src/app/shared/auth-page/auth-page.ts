import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { apiErrorMessage, AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-auth-page',
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.css',
  standalone: false
})
export class AuthPage {
  @Input() mode: 'login' | 'signup' = 'signup';
  protected fullName = '';
  protected email = '';
  protected password = '';
  protected confirmPassword = '';
  protected showPassword = false;
  protected showConfirmPassword = false;
  protected message = '';
  protected isError = false;
  protected submitting = false;

  // The app runs without zone.js, so async work must tell Angular to refresh the screen.
  constructor(
    private readonly router: Router,
    private readonly auth: AuthService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  protected get isLogin(): boolean {
    return this.mode === 'login';
  }

  protected get passwordMismatch(): boolean {
    return !this.isLogin && this.confirmPassword.length > 0 && this.password !== this.confirmPassword;
  }

  protected async submitForm(): Promise<void> {
    if (this.passwordMismatch || this.submitting) { return; }

    this.submitting = true;
    this.message = '';
    this.isError = false;
    try {
      const user = this.isLogin
        ? await this.auth.login(this.email.trim(), this.password)
        : await this.auth.register(this.fullName.trim(), this.email.trim(), this.password);
      await this.router.navigate([user.role === 'ADMIN' ? '/admin' : '/student/dashboard']);
    } catch (err) {
      this.message = apiErrorMessage(err, this.isLogin ? 'Could not log you in. Please try again.' : 'Could not create your account. Please try again.');
      this.isError = true;
    } finally {
      this.submitting = false;
      this.cdr.markForCheck();
    }
  }

  protected forgotPassword(): void {
    this.message = 'Password recovery will be available soon.';
    this.isError = false;
  }

  protected googleSignIn(): void {
    this.message = 'Google sign-in will be available soon.';
    this.isError = false;
  }
}
