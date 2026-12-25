import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ProfileSkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ProfileSkill {
  name: string;
  level: ProfileSkillLevel;
  /** Set by a Skill Test (backend only). */
  verifiedLevel?: ProfileSkillLevel | null;
}

/**
 * The student's profile skills, read synchronously by other screens (recommendations, skill gap, quiz status).
 * The source of truth is the backend: `load()` fills this cache after login / on app start, and the
 * profile page keeps it in step after every save.
 */
@Injectable({ providedIn: 'root' })
export class ProfileSkillsService {
  private skills: ProfileSkill[] = [];

  constructor(private readonly http: HttpClient) {}

  get(): ProfileSkill[] {
    return this.skills.map((s) => ({ ...s }));
  }

  set(skills: ProfileSkill[]): void {
    this.skills = skills.map((s) => ({ ...s }));
  }

  async load(): Promise<void> {
    const res = await firstValueFrom(this.http.get<{ skills: ProfileSkill[] }>(`${environment.apiUrl}/profile`));
    this.set(res.skills);
  }

  clear(): void {
    this.skills = [];
  }
}
