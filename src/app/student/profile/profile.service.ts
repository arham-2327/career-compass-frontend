import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ProfileSkill } from './profile-skills.service';

export type SectionId = 'personal' | 'academic' | 'skills' | 'interests' | 'goals' | 'family';
export type GradeType = 'percentage' | 'gpa' | 'marks';

export interface SubjectResult { name: string; obtained: number; total: number; }

export interface UploadedFile { name: string; size: number; mimeType: string; uploadedAt: string; }

/** What the AI read from a marksheet. A suggestion only: nothing is saved until the student presses Save. */
export interface MarksheetSuggestion {
  documentType: string;
  detectedLevel: string | null;
  institution: string;
  program: string;
  subjects: { name: string; obtained: number; total: number }[];
  overall: { type: GradeType; value: number; total: number | null } | null;
  warnings: string[];
  cached: boolean;
}

/** URL-safe names of the education levels (must match the backend). */
export const LEVEL_SLUGS: Record<string, string> = {
  'High School': 'high-school', 'Intermediate / A-Levels': 'intermediate', 'Diploma': 'diploma', 'Bachelor': 'bachelor', 'Master': 'master', 'PhD': 'phd'
};

export type EntryMode = 'overall' | 'semester';

/** One semester of a degree: its own result and subjects (its marksheet is in `marksheets` under "<level>#<number>"). */
export interface SemesterData { number: number; gradeValue: number | null; marksTotal: number | null; subjects: SubjectResult[]; }

/** Degrees (Bachelor / Master / PhD) can be entered semester by semester. */
export const SEMESTER_LEVELS = ['Bachelor', 'Master', 'PhD'];
export const MAX_SEMESTERS = 16;

/** The student's details for one education level. */
export interface LevelDetails { mode: EntryMode; field: string; institution: string; gradeType: GradeType; gradeValue: number | null; marksTotal: number | null; }

export interface FamilyMemberData { relation: string; profession: string; }

export interface ProfileData {
  personal: { fullName: string; email: string; phone: string; city: string };
  /** Present when the student uploaded a photo (the image itself is fetched separately). */
  photo: { updatedAt: string } | null;
  academic: {
    level: string;
    mode: EntryMode;
    field: string;
    institution: string;
    gradeType: GradeType;
    gradeValue: number | null;
    marksTotal: number | null;
    /** Details of every education level the student filled in (includes the selected one). */
    levels: Record<string, LevelDetails>;
    /** Semester results per degree level. */
    semesters: Record<string, SemesterData[]>;
    /** Subject results per education level. */
    subjects: Record<string, SubjectResult[]>;
    /** Uploaded marksheet/transcript per education level (metadata only). */
    marksheets: Record<string, UploadedFile>;
  };
  skills: ProfileSkill[];
  interests: string[];
  goals: { text: string; preferredField: string; jobType: string; path: string; customFields: string[] };
  /** Optional: what the student's family members do (professions only, never names). */
  family: { members: FamilyMemberData[]; influence: string | null; note: string };
  /** Which sections count as complete (decided by the backend). */
  sections: Record<SectionId, boolean>;
  completion: number;
}

/** HTTP access to the logged-in student's profile. Every save returns the fresh profile. */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly url = `${environment.apiUrl}/profile`;

  constructor(private readonly http: HttpClient) {}

  get(): Promise<ProfileData> {
    return firstValueFrom(this.http.get<ProfileData>(this.url));
  }

  savePersonal(body: { fullName: string; phone: string; city: string }): Promise<ProfileData> {
    return firstValueFrom(this.http.put<ProfileData>(`${this.url}/personal`, body));
  }

  saveAcademic(body: {
    level: string; field: string; institution: string; gradeType: GradeType;
    gradeValue: number | null; marksTotal: number | null; subjects: Record<string, SubjectResult[]>;
    mode?: EntryMode; levels?: Record<string, LevelDetails>; semesters?: Record<string, SemesterData[]>;
  }): Promise<ProfileData> {
    return firstValueFrom(this.http.put<ProfileData>(`${this.url}/academic`, body));
  }

  saveSkills(skills: { name: string; level: string }[]): Promise<ProfileData> {
    return firstValueFrom(this.http.put<ProfileData>(`${this.url}/skills`, { skills }));
  }

  saveInterests(interests: string[]): Promise<ProfileData> {
    return firstValueFrom(this.http.put<ProfileData>(`${this.url}/interests`, { interests }));
  }

  saveFamily(body: { members: FamilyMemberData[]; influence: string | null; note: string }): Promise<ProfileData> {
    return firstValueFrom(this.http.put<ProfileData>(`${this.url}/family`, body));
  }

  saveGoals(body: { text: string; preferredField: string; jobType: string; path: string; customFields: string[] }): Promise<ProfileData> {
    return firstValueFrom(this.http.put<ProfileData>(`${this.url}/goals`, body));
  }

  // ---- Files (sent as multipart form data; downloads need the login token, so they come back as Blobs) ----
  uploadPhoto(file: File): Promise<ProfileData> {
    return firstValueFrom(this.http.put<ProfileData>(`${this.url}/photo`, this.form(file)));
  }

  deletePhoto(): Promise<ProfileData> {
    return firstValueFrom(this.http.delete<ProfileData>(`${this.url}/photo`));
  }

  photoBlob(): Promise<Blob> {
    return firstValueFrom(this.http.get(`${this.url}/photo`, { responseType: 'blob' }));
  }

  /** URL of a marksheet. `key` is a level ("Bachelor") or one semester of it ("Bachelor#3"). */
  private marksheetUrl(key: string): string {
    const [level, sem] = key.split('#');
    return `${this.url}/academic/marksheets/${LEVEL_SLUGS[level!]}${sem ? '/semesters/' + sem : ''}`;
  }

  uploadMarksheet(key: string, file: File): Promise<ProfileData> {
    return firstValueFrom(this.http.put<ProfileData>(this.marksheetUrl(key), this.form(file)));
  }

  deleteMarksheet(key: string): Promise<ProfileData> {
    return firstValueFrom(this.http.delete<ProfileData>(this.marksheetUrl(key)));
  }

  /** Asks the server to read the uploaded marksheet with AI. `refresh` ignores the cached reading. */
  extractMarksheet(key: string, refresh = false): Promise<MarksheetSuggestion> {
    return firstValueFrom(this.http.post<MarksheetSuggestion>(`${this.marksheetUrl(key)}/extract${refresh ? '?refresh=1' : ''}`, {}));
  }

  marksheetBlob(key: string): Promise<Blob> {
    return firstValueFrom(this.http.get(this.marksheetUrl(key), { responseType: 'blob' }));
  }

  private form(file: File): FormData {
    const body = new FormData();
    body.append('file', file, file.name);
    return body;
  }
}
