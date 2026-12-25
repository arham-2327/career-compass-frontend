import { ChangeDetectorRef, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { ProfileSkillsService } from '../profile/profile-skills.service';
import { CvData, CvService, uid } from './cv.service';

type Stage = 'upload' | 'uploading' | 'analyzing' | 'review' | 'saved';
type SkillList = 'technical' | 'soft';

const MAX_MB = 5;
const ALLOWED_EXT = ['pdf', 'docx'];

@Component({
  selector: 'app-cv-page',
  standalone: false,
  templateUrl: './cv.page.html',
  styleUrl: './cv.page.scss'
})
export class CvPage implements OnDestroy {
  @ViewChild('picker') private picker!: ElementRef<HTMLInputElement>;

  readonly maxMb = MAX_MB;
  stage: Stage = 'upload';
  dragging = false;
  file: File | null = null;
  fileError = '';
  progress = 0;

  readonly steps = ['Reading your CV', 'Finding skills, education and experience', 'Organising the details'];
  step = 0;

  data: CvData = { technical: [], soft: [], education: [], certifications: [], projects: [], experience: [] };
  newTech = '';
  newSoft = '';
  saving = false;
  addedSkills = 0;

  private uploadTimer?: ReturnType<typeof setInterval>;
  private stepTimer?: ReturnType<typeof setInterval>;
  private cancelled = false;

  // The app runs without zone.js, so timers and async work must tell Angular to refresh the screen.
  constructor(
    private readonly cv: CvService,
    private readonly skillStore: ProfileSkillsService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnDestroy(): void {
    this.stopTimers();
  }

  // ---- Derived ----
  get totalItems(): number {
    const d = this.data;
    return d.technical.length + d.soft.length + d.education.length + d.certifications.length + d.projects.length + d.experience.length;
  }

  get needCheck(): number {
    const d = this.data;
    return [...d.technical, ...d.soft, ...d.education, ...d.certifications, ...d.projects, ...d.experience].filter((i) => i.check).length;
  }

  get sizeLabel(): string {
    if (!this.file) { return ''; }
    const kb = this.file.size / 1024;
    return kb < 1024 ? `${Math.max(1, Math.round(kb))} KB` : `${(kb / 1024).toFixed(1)} MB`;
  }

  get fileKind(): string {
    return this.file?.name.split('.').pop()?.toUpperCase() ?? '';
  }

  trackId = (_: number, item: { id: number }) => item.id;

  // ---- Choosing a file ----
  browse(): void {
    this.picker.nativeElement.click();
  }

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // allows choosing the same file again
    if (file) { this.handleFile(file); }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging = false;
    const files = event.dataTransfer?.files;
    if (files && files.length > 1) { this.fileError = 'Please upload one file at a time.'; return; }
    if (files?.[0]) { this.handleFile(files[0]); }
  }

  private handleFile(file: File): void {
    this.fileError = '';
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXT.includes(ext)) { this.fileError = 'This file type isn’t supported. Please upload a PDF or DOCX file.'; return; }
    if (file.size > MAX_MB * 1024 * 1024) { this.fileError = `This file is too large. The maximum size is ${MAX_MB} MB.`; return; }
    if (file.size === 0) { this.fileError = 'This file looks empty. Please choose another file.'; return; }
    this.file = file;
    this.startUpload();
  }

  // ---- Upload (simulated progress) → analyse ----
  private startUpload(): void {
    this.cancelled = false;
    this.progress = 0;
    this.stage = 'uploading';
    this.scrollTop();
    clearInterval(this.uploadTimer);
    this.uploadTimer = setInterval(() => {
      this.progress = Math.min(100, this.progress + 3 + Math.random() * 7);
      if (this.progress >= 100) {
        clearInterval(this.uploadTimer);
        setTimeout(() => this.analyze(), 350);
      }
      this.cdr.markForCheck();
    }, 90);
  }

  private async analyze(): Promise<void> {
    if (this.cancelled || !this.file) { return; }
    this.step = 0;
    this.stage = 'analyzing';
    this.cdr.markForCheck();
    clearInterval(this.stepTimer);
    this.stepTimer = setInterval(() => {
      if (this.step < this.steps.length - 1) { this.step++; }
      this.cdr.markForCheck();
    }, 1100);

    try {
      const result = await this.cv.extract(this.file);
      if (this.cancelled) { return; }
      this.data = result;
      this.stage = 'review';
      this.scrollTop();
    } catch {
      this.stage = 'upload';
      this.fileError = 'We couldn’t read this CV. Please try again or use a different file.';
    } finally {
      clearInterval(this.stepTimer);
      this.cdr.markForCheck();
    }
  }

  cancel(): void {
    this.cancelled = true;
    this.stopTimers();
    this.file = null;
    this.stage = 'upload';
  }

  uploadAnother(): void {
    this.cancel();
    this.scrollTop();
  }

  // ---- Editing: skills ----
  addSkill(list: SkillList): void {
    const value = (list === 'technical' ? this.newTech : this.newSoft).trim();
    if (!value) { return; }
    const exists = this.data[list].some((s) => s.name.toLowerCase() === value.toLowerCase());
    if (!exists) { this.data[list] = [...this.data[list], { id: uid(), name: value }]; }
    if (list === 'technical') { this.newTech = ''; } else { this.newSoft = ''; }
  }

  removeSkill(list: SkillList, id: number): void {
    this.data[list] = this.data[list].filter((s) => s.id !== id);
  }

  // ---- Editing: structured sections ----
  addEducation(): void { this.data.education = [...this.data.education, { id: uid(), degree: '', institution: '', period: '' }]; }
  addCertification(): void { this.data.certifications = [...this.data.certifications, { id: uid(), name: '', issuer: '', year: '' }]; }
  addProject(): void { this.data.projects = [...this.data.projects, { id: uid(), title: '', description: '' }]; }
  addExperience(): void { this.data.experience = [...this.data.experience, { id: uid(), role: '', company: '', period: '', description: '' }]; }

  remove(section: 'education' | 'certifications' | 'projects' | 'experience', id: number): void {
    const lists = this.data as unknown as Record<string, { id: number }[]>;
    lists[section] = lists[section].filter((i) => i.id !== id);
  }

  // Once the student touches an item we treat it as checked.
  checked(item: { check?: boolean }): void {
    item.check = false;
  }

  // ---- Confirm and save ----
  async save(): Promise<void> {
    this.saving = true;
    try {
      // Drop blank rows the student added but never filled in
      const d = this.data;
      d.education = d.education.filter((e) => e.degree.trim() || e.institution.trim());
      d.certifications = d.certifications.filter((c) => c.name.trim());
      d.projects = d.projects.filter((p) => p.title.trim());
      d.experience = d.experience.filter((x) => x.role.trim() || x.company.trim());

      await new Promise((resolve) => setTimeout(resolve, 900)); // API call will be added during integration
      this.cv.save(d);

      // Add the verified skills to the student's profile (existing ones keep their level)
      const existing = this.skillStore.get();
      const known = new Set(existing.map((s) => s.name.toLowerCase()));
      const fresh = [...d.technical, ...d.soft]
        .filter((s) => !known.has(s.name.toLowerCase()))
        .map((s) => ({ name: s.name, level: 'Beginner' as const }));
      this.addedSkills = fresh.length;
      this.skillStore.set([...existing, ...fresh]);

      this.stage = 'saved';
      this.scrollTop();
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  private stopTimers(): void {
    clearInterval(this.uploadTimer);
    clearInterval(this.stepTimer);
  }

  private scrollTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
