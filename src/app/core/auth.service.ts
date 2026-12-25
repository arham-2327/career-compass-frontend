import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { ProfileSkillsService } from '../student/profile/profile-skills.service';

export type Role = 'STUDENT' | 'ADMIN';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

interface AuthResponse {
  token: string;
  user: AuthUser;
}

const TOKEN_KEY = 'cc.auth.token';
// Data that still lives in the browser (it moves to the backend in later steps). It belongs to one
// account, so it is wiped on logout so the next person on this browser never sees it.
const LOCAL_DATA_PREFIXES = ['cc.rec.', 'cc.quiz.', 'cc.skilltest.', 'cc.cv.', 'cc.profile.', 'career-compass.'];

/**
 * Bearer-token login (the backend lives on another domain).
 * `restore()` runs once at app start so the first screen already knows who is logged in.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = environment.apiUrl;
  private current: AuthUser | null = null;

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
    private readonly skills: ProfileSkillsService
  ) {}

  get user(): AuthUser | null { return this.current; }
  get isLoggedIn(): boolean { return !!this.current; }
  get isAdmin(): boolean { return this.current?.role === 'ADMIN'; }
  get token(): string | null { return this.read(TOKEN_KEY); }

  /** Called once while the app starts: validate a saved token and load the data the pages read synchronously. */
  async restore(): Promise<void> {
    if (!this.token) { return; }
    try {
      const { user } = await firstValueFrom(this.http.get<{ user: AuthUser }>(`${this.api}/auth/me`));
      this.current = user;
      await this.skills.load();
    } catch {
      // Expired or invalid token (or the API is down): continue as logged out.
      this.clearSession();
    }
  }

  async login(email: string, password: string): Promise<AuthUser> {
    const res = await firstValueFrom(this.http.post<AuthResponse>(`${this.api}/auth/login`, { email, password }));
    return this.startSession(res);
  }

  async register(name: string, email: string, password: string): Promise<AuthUser> {
    const res = await firstValueFrom(this.http.post<AuthResponse>(`${this.api}/auth/register`, { name, email, password }));
    return this.startSession(res);
  }

  logout(redirect = true): void {
    this.clearSession();
    if (redirect) { void this.router.navigate(['/login']); }
  }

  /** The profile page renamed the account. */
  updateName(name: string): void {
    if (this.current) { this.current = { ...this.current, name }; }
  }

  private async startSession(res: AuthResponse): Promise<AuthUser> {
    // A different account may have used this browser before: never mix their leftover local data in.
    this.wipeLocalData();
    this.write(TOKEN_KEY, res.token);
    this.current = res.user;
    await this.skills.load();
    return res.user;
  }

  private clearSession(): void {
    this.current = null;
    this.skills.clear();
    this.remove(TOKEN_KEY);
    this.wipeLocalData();
  }

  private wipeLocalData(): void {
    try {
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) { keys.push(k); } }
      keys.filter((k) => LOCAL_DATA_PREFIXES.some((p) => k.startsWith(p))).forEach((k) => localStorage.removeItem(k));
    } catch { /* storage unavailable */ }
  }

  private read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
  private write(key: string, value: string): void { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } }
  private remove(key: string): void { try { localStorage.removeItem(key); } catch { /* storage unavailable */ } }
}

/** Turns an HTTP error from the API into a message that is safe to show to the user. */
export function apiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const e = err as { status?: number; error?: { error?: { message?: string; details?: { message: string }[] } } };
  if (e?.status === 0) { return 'Cannot reach the server. Check your connection and try again.'; }
  const api = e?.error?.error;
  const first = api?.details?.[0]?.message;
  return first ?? api?.message ?? fallback;
}

/** The machine-readable error code the API sends (e.g. AI_NOT_CONFIGURED), or ''. */
export function apiErrorCode(err: unknown): string {
  return (err as { error?: { error?: { code?: string } } })?.error?.error?.code ?? '';
}

/** Field-level errors returned by the API (`details: [{ field, message }]`), keyed by field name. */
export function apiFieldErrors(err: unknown): Record<string, string> {
  const details = (err as { error?: { error?: { details?: { field: string; message: string }[] } } })?.error?.error?.details;
  const out: Record<string, string> = {};
  if (Array.isArray(details)) { for (const d of details) { if (d.field && !out[d.field]) { out[d.field] = d.message; } } }
  return out;
}
