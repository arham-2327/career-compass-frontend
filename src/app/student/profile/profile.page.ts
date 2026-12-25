import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit } from '@angular/core';
import { apiErrorCode, apiErrorMessage, apiFieldErrors, AuthService } from '../../core/auth.service';
import { ProfileSkillsService } from './profile-skills.service';
import { SelectOption } from '../../shared/select/app-select';
import { EntryMode, GradeType, LevelDetails, MAX_SEMESTERS, MarksheetSuggestion, SEMESTER_LEVELS, SemesterData, ProfileData, ProfileService, SectionId, SubjectResult, UploadedFile } from './profile.service';

interface AutofillSnapshot {
  level: string; semester: number | null; subjects: SubjectRow[]; field: string; institution: string;
  gradeType: GradeType; gradeValue: number | null; marksTotal: number | null;
}

type Level = 'Beginner' | 'Intermediate' | 'Advanced';

interface Step {
  id: SectionId;
  label: string;
  icon: string;
  title: string;
  description: string;
  /** Optional steps never count towards the completion percentage. */
  optional?: boolean;
}

interface FamilyRow {
  id: number;
  relation: string;
  /** A profession from the list, or 'Other' (then `custom` holds the student's own words). */
  profession: string;
  custom: string;
}

interface Skill {
  name: string;
  level: Level;
}

interface SubjectRow {
  id: number;
  name: string;
  obtained: string | number | null;
  total: string | number | null;
}

interface AcademicForm {
  level: string;
  /** How the result of the selected level is entered (degrees may choose semester-wise). */
  mode?: EntryMode;
  field: string;
  institution: string;
  gradeType: GradeType;
  gradeValue: number | null;
  marksTotal: number | null;
}

/** One semester of a degree. */
interface SemesterRow {
  id: number;
  number: number;
  gradeValue: number | null;
  marksTotal: number | null;
  subjects: SubjectRow[];
}

interface LevelOption {
  value: string;
  label: string;
  hint: string;
  icon: string;
}

interface Interest {
  id: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-profile',
  standalone: false,
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss']
})
export class ProfilePage implements OnInit, OnDestroy {
  readonly steps: Step[] = [
    { id: 'personal', label: 'Personal Info', icon: 'person_outline', title: 'Personal information', description: 'Basic details so we know who you are.' },
    { id: 'academic', label: 'Academic Info', icon: 'school', title: 'Academic information', description: 'Your education and results help match courses and universities.' },
    { id: 'skills', label: 'Skills', icon: 'bolt', title: 'Your skills', description: 'Add what you can do and how confident you are.' },
    { id: 'interests', label: 'Interests', icon: 'favorite_border', title: 'Your interests', description: 'Pick the areas that excite you. Choose at least 3.' },
    { id: 'goals', label: 'Career Goals', icon: 'flag', title: 'Career goals & preferences', description: 'Tell us where you want to go and how you like to work.' },
    { id: 'family', label: 'Family Background', icon: 'groups', title: 'Family background', description: 'Optional. What do the people in your family do? It helps us understand your background and is never used to limit your options.', optional: true }
  ];
  active: SectionId = 'personal';

  // ---- Section data ----
  personal = { fullName: '', email: '', phone: '', city: '' };
  photo: string | null = null;
  photoBusy = false;

  academic: AcademicForm = {
    level: 'Bachelor',
    mode: 'overall',
    field: '',
    institution: '',
    gradeType: 'gpa' as GradeType,
    gradeValue: null as number | null,
    marksTotal: null as number | null
  };

  skills: Skill[] = [];
  newSkill = '';
  newSkillLevel: Level = 'Beginner';
  readonly levels: Level[] = ['Beginner', 'Intermediate', 'Advanced'];
  readonly suggestedSkills = ['JavaScript', 'SQL', 'Data Analysis', 'Teamwork', 'Problem Solving', 'Public Speaking', 'Figma', 'Excel'];

  readonly interestOptions: Interest[] = [
    { id: 'tech', label: 'Technology', icon: 'memory' },
    { id: 'ai', label: 'Data & AI', icon: 'psychology' },
    { id: 'design', label: 'Design', icon: 'palette' },
    { id: 'business', label: 'Business', icon: 'business_center' },
    { id: 'finance', label: 'Finance', icon: 'account_balance' },
    { id: 'health', label: 'Healthcare', icon: 'health_and_safety' },
    { id: 'eng', label: 'Engineering', icon: 'engineering' },
    { id: 'edu', label: 'Education', icon: 'menu_book' },
    { id: 'science', label: 'Science & Research', icon: 'science' },
    { id: 'media', label: 'Media & Writing', icon: 'edit_note' },
    { id: 'law', label: 'Law & Policy', icon: 'gavel' },
    { id: 'marketing', label: 'Marketing', icon: 'campaign' },
    { id: 'security', label: 'Cybersecurity', icon: 'shield' },
    { id: 'env', label: 'Environment', icon: 'eco' },
    { id: 'arts', label: 'Arts & Culture', icon: 'theater_comedy' },
    { id: 'startup', label: 'Entrepreneurship', icon: 'rocket_launch' }
  ];
  selectedInterests = new Set<string>();

  goals = {
    text: '',
    preferredField: '',
    jobType: 'Full-time',
    path: 'work'
  };
  // ---- Family background (optional) ----
  family = { members: [] as FamilyRow[], influence: null as string | null, note: '' };
  private familyRowId = 1;
  readonly familyNoteMax = 400;
  readonly maxFamilyMembers = 12;
  readonly familyRelations = ['Father', 'Mother', 'Brother', 'Sister', 'Uncle', 'Aunt', 'Grandfather', 'Grandmother', 'Other'];
  readonly familyProfessions = [
    'Engineer', 'Doctor', 'Nurse / Healthcare worker', 'Teacher / Professor', 'Business owner / Entrepreneur', 'Lawyer', 'Accountant / Finance', 'Banker',
    'IT / Software professional', 'Government employee', 'Armed forces / Police', 'Farmer / Agriculture', 'Scientist / Researcher', 'Artist / Designer',
    'Journalist / Media', 'Technician / Skilled trade', 'Driver / Transport', 'Homemaker', 'Retired', 'Other'
  ];
  /** Options for the styled dropdowns (the plain lists above are still used to validate and load saved values). */
  readonly relationOptions: SelectOption[] = [
    { value: 'Father', label: 'Father', hint: 'Parent', icon: 'person' },
    { value: 'Mother', label: 'Mother', hint: 'Parent', icon: 'face' },
    { value: 'Brother', label: 'Brother', hint: 'Sibling', icon: 'person_outline' },
    { value: 'Sister', label: 'Sister', hint: 'Sibling', icon: 'face' },
    { value: 'Uncle', label: 'Uncle', hint: 'Relative', icon: 'person_outline' },
    { value: 'Aunt', label: 'Aunt', hint: 'Relative', icon: 'face' },
    { value: 'Grandfather', label: 'Grandfather', hint: 'Grandparent', icon: 'elderly' },
    { value: 'Grandmother', label: 'Grandmother', hint: 'Grandparent', icon: 'elderly' },
    { value: 'Other', label: 'Other', hint: 'Another relative', icon: 'groups' }
  ];
  readonly professionOptions: SelectOption[] = [
    { value: 'Engineer', label: 'Engineer', icon: 'engineering' },
    { value: 'Doctor', label: 'Doctor', icon: 'medical_services' },
    { value: 'Nurse / Healthcare worker', label: 'Nurse / Healthcare worker', icon: 'health_and_safety' },
    { value: 'Teacher / Professor', label: 'Teacher / Professor', icon: 'school' },
    { value: 'Business owner / Entrepreneur', label: 'Business owner / Entrepreneur', icon: 'business_center' },
    { value: 'Lawyer', label: 'Lawyer', icon: 'gavel' },
    { value: 'Accountant / Finance', label: 'Accountant / Finance', icon: 'calculate' },
    { value: 'Banker', label: 'Banker', icon: 'account_balance' },
    { value: 'IT / Software professional', label: 'IT / Software professional', icon: 'computer' },
    { value: 'Government employee', label: 'Government employee', icon: 'domain' },
    { value: 'Armed forces / Police', label: 'Armed forces / Police', icon: 'shield' },
    { value: 'Farmer / Agriculture', label: 'Farmer / Agriculture', icon: 'agriculture' },
    { value: 'Scientist / Researcher', label: 'Scientist / Researcher', icon: 'science' },
    { value: 'Artist / Designer', label: 'Artist / Designer', icon: 'palette' },
    { value: 'Journalist / Media', label: 'Journalist / Media', icon: 'article' },
    { value: 'Technician / Skilled trade', label: 'Technician / Skilled trade', icon: 'build' },
    { value: 'Driver / Transport', label: 'Driver / Transport', icon: 'local_shipping' },
    { value: 'Homemaker', label: 'Homemaker', icon: 'home' },
    { value: 'Retired', label: 'Retired', icon: 'weekend' },
    { value: 'Other', label: 'Other (type it yourself)', hint: 'Not in the list', icon: 'edit' }
  ];
  readonly influenceOptions = [
    { value: 'Low', label: 'Not much', hint: 'I mostly decide on my own', icon: 'explore' },
    { value: 'Medium', label: 'Somewhat', hint: 'I consider their views', icon: 'balance' },
    { value: 'High', label: 'A lot', hint: 'Their expectations matter to me', icon: 'diversity_3' }
  ];

  readonly goalMax = 600;
  readonly levelOptions: LevelOption[] = [
    { value: 'High School', label: 'High School', hint: 'Matric / O-Levels / Grades 9–10', icon: 'backpack' },
    { value: 'Intermediate / A-Levels', label: 'Intermediate / A-Levels', hint: 'FSc / FA / A-Levels / Grades 11–12', icon: 'menu_book' },
    { value: 'Diploma', label: 'Diploma', hint: 'Technical or professional diploma', icon: 'workspace_premium' },
    { value: 'Bachelor', label: 'Bachelor', hint: 'Undergraduate degree', icon: 'school' },
    { value: 'Master', label: 'Master', hint: 'Postgraduate degree', icon: 'military_tech' },
    { value: 'PhD', label: 'PhD', hint: 'Doctoral research', icon: 'science' }
  ];

  // ---- Education level dropdown ----
  levelOpen = false;

  get selectedLevel(): LevelOption {
    return this.levelOptions.find((o) => o.value === this.academic.level) ?? this.levelOptions[0];
  }

  // School-level programmes have a "Discipline" (e.g. Science, Commerce); degrees have a field of study.
  get fieldLabel(): string {
    return ['High School', 'Intermediate / A-Levels', 'Diploma'].includes(this.academic.level) ? 'Discipline' : 'Degree / field of study';
  }

  toggleLevel(): void { this.levelOpen = !this.levelOpen; }

  /** Each education level keeps its own details. Switching saves what is on screen and shows the other level's details. */
  private detailsByLevel: Record<string, LevelDetails> = {};

  private currentDetails(): LevelDetails {
    const a = this.academic;
    const calc = this.semesterMode ? this.semesterOverall() : null;
    return {
      mode: this.isDegree ? a.mode ?? 'overall' : 'overall', field: a.field, institution: a.institution, gradeType: a.gradeType,
      gradeValue: this.semesterMode ? calc?.value ?? null : a.gradeValue,
      marksTotal: this.semesterMode ? calc?.total ?? null : a.marksTotal
    };
  }

  private static hasDetails(d: LevelDetails | undefined): boolean {
    return !!d && !!(d.field.trim() || d.institution.trim() || (d.gradeValue !== null && d.gradeValue !== undefined));
  }

  switchLevel(value: string): void {
    if (value === this.academic.level) { return; }
    this.detailsByLevel[this.academic.level] = this.currentDetails();
    const next = this.detailsByLevel[value] ?? { mode: 'overall' as EntryMode, field: '', institution: '', gradeType: 'percentage' as GradeType, gradeValue: null, marksTotal: null };
    this.academic = { level: value, ...next };
    this.errors = {};
  }

  pickLevel(value: string): void {
    this.switchLevel(value);
    this.levelOpen = false;
  }

  /** One chip per education level that has something entered (details, subjects or a marksheet). */
  get levelChips(): { level: string; label: string; icon: string; institution: string; result: string; subjects: number; semesters: number; hasFile: boolean; active: boolean }[] {
    return this.levelOptions.flatMap((o) => {
      const active = o.value === this.academic.level;
      const d = active ? this.currentDetails() : this.detailsByLevel[o.value];
      const subjects = (this.subjectsByLevel[o.value] ?? []).filter((r) => this.rowValid(r)).length;
      const semesters = (this.semestersByLevel[o.value] ?? []).length;
      const hasFile = !!this.marksheets[o.value] || Object.keys(this.marksheets).some((k) => k.startsWith(o.value + '#'));
      if (!ProfilePage.hasDetails(d) && !subjects && !hasFile && !semesters) { return []; }
      let result = '';
      if (d && d.gradeValue !== null && d.gradeValue !== undefined) {
        result = d.gradeType === 'gpa' ? `GPA ${d.gradeValue}` : d.gradeType === 'percentage' ? `${d.gradeValue}%` : `${d.gradeValue}${d.marksTotal ? '/' + d.marksTotal : ''}`;
      }
      return [{ level: o.value, label: o.label, icon: o.icon, institution: d?.institution.trim() ?? '', result, subjects, semesters, hasFile, active }];
    });
  }

  onLevelKey(event: KeyboardEvent): void {
    const i = this.levelOptions.findIndex((o) => o.value === this.academic.level);
    if (event.key === 'Escape') { this.levelOpen = false; return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.levelOpen) { this.levelOpen = true; return; }
      const n = Math.min(this.levelOptions.length - 1, Math.max(0, i + (event.key === 'ArrowDown' ? 1 : -1)));
      this.switchLevel(this.levelOptions[n].value);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocClick(event: Event): void {
    const el = this.host.nativeElement;
    if (this.levelOpen && !el.querySelector('.level-select-wrap')?.contains(event.target as Node)) { this.levelOpen = false; }
    if (this.fieldOpen && !el.querySelector('.field-select-wrap')?.contains(event.target as Node)) { this.fieldOpen = false; }
  }

  // ---- Subject-wise results (kept separately for each education level) ----
  private subjectsByLevel: Record<string, SubjectRow[]> = {};
  /** Uploaded marksheets by education level, as stored on the server. */
  private marksheets: Record<string, UploadedFile> = {};
  marksheetBusy = false;
  private rowId = 1;
  readonly marksheetMaxMb = 5;

  private readonly subjectSuggestions: Record<string, string[]> = {
    'High School': ['English', 'Urdu', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science'],
    'Intermediate / A-Levels': ['Mathematics', 'Physics', 'Chemistry', 'English', 'Computer Science', 'Biology'],
    'Diploma': ['Mathematics', 'Programming Fundamentals', 'Electronics', 'Communication Skills', 'Workshop Practice'],
    'Bachelor': ['Programming Fundamentals', 'Calculus', 'Data Structures', 'Database Systems', 'Operating Systems'],
    'Master': ['Research Methods', 'Advanced Algorithms', 'Machine Learning', 'Thesis'],
    'PhD': ['Research Methodology', 'Advanced Seminar', 'Thesis / Dissertation']
  };

  get subjects(): SubjectRow[] {
    return (this.subjectsByLevel[this.academic.level] ??= []);
  }

  get suggestions(): string[] { return this.suggestionsOf(null); }

  suggestionsOf(sem: SemesterRow | null): string[] {
    const have = new Set(this.rowsOf(sem).map((r) => r.name.trim().toLowerCase()));
    return (this.subjectSuggestions[this.academic.level] ?? []).filter((n) => !have.has(n.toLowerCase()));
  }

  /** The subject rows being edited: a semester's rows, or the whole level's rows when `sem` is null. */
  rowsOf(sem: SemesterRow | null): SubjectRow[] { return sem ? sem.subjects : this.subjects; }

  get subjectLabel(): string {
    return ['Bachelor', 'Master', 'PhD', 'Diploma'].includes(this.academic.level) ? 'Course / subject' : 'Subject';
  }

  /** Test helper: seeds the subject rows of a level. */
  subjectsByLevelForTest(level: string, rows: SubjectRow[]): void { this.subjectsByLevel[level] = rows; }

  get marksheet(): UploadedFile | null { return this.marksheetOf(null); }

  /** Marksheets are stored under the level ("Bachelor") or one semester of it ("Bachelor#3"). */
  private keyOf(sem: SemesterRow | null, level = this.academic.level): string { return sem ? `${level}#${sem.number}` : level; }
  private errKey(sem: SemesterRow | null): string { return sem ? 'marksheet-' + sem.number : 'marksheet'; }
  marksheetOf(sem: SemesterRow | null): UploadedFile | null { return this.marksheets[this.keyOf(sem)] ?? null; }
  scopeLabel(sem: SemesterRow | null): string { return sem ? `${this.academic.level} · Semester ${sem.number}` : this.academic.level; }

  addSubject(name = '', sem: SemesterRow | null = null): void {
    const row = { id: this.rowId++, name, obtained: '', total: '100' };
    if (sem) { sem.subjects = [...sem.subjects, row]; } else { this.subjectsByLevel[this.academic.level] = [...this.subjects, row]; }
    delete this.errors['subjects'];
  }

  removeSubject(row: SubjectRow, sem: SemesterRow | null = null): void {
    if (sem) { sem.subjects = sem.subjects.filter((r) => r !== row); } else { this.subjectsByLevel[this.academic.level] = this.subjects.filter((r) => r !== row); }
  }

  trackRow(_: number, row: SubjectRow): number { return row.id; }

  private num(v: string | number | null): number { return v === null || v === undefined || String(v).trim() === '' ? NaN : Number(v); }

  // number inputs bound with ngModel yield numbers (or null), so never call string methods on them directly
  rowTouched(r: SubjectRow): boolean { return !!(r.name.trim() || (r.obtained !== null && String(r.obtained).trim() !== '')); }

  rowValid(r: SubjectRow): boolean {
    const o = this.num(r.obtained), t = this.num(r.total);
    return !!r.name.trim() && o >= 0 && t > 0 && o <= t;
  }

  rowPercent(r: SubjectRow): number | null {
    return this.rowValid(r) ? (this.num(r.obtained) / this.num(r.total)) * 100 : null;
  }

  // Percentage scale: A+ 90+, A 80+, B 70+, C 60+, D 50+, E 40+ (passing mark is 40%), below 40 is F (fail)
  gradeLetter(p: number | null): string {
    if (p === null) { return '—'; }
    return p >= 90 ? 'A+' : p >= 80 ? 'A' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : p >= 40 ? 'E' : 'F';
  }

  gradeTone(p: number | null): string {
    return p === null ? '' : p >= 80 ? 'top' : p >= 60 ? 'mid' : p >= 40 ? 'low' : 'fail';
  }

  get summary() { return this.summaryOf(null); }

  summaryOf(sem: SemesterRow | null) {
    const valid = this.rowsOf(sem).filter((r) => this.rowValid(r));
    const obtained = valid.reduce((a, r) => a + this.num(r.obtained), 0);
    const total = valid.reduce((a, r) => a + this.num(r.total), 0);
    const percent = total > 0 ? (obtained / total) * 100 : null;
    return { count: valid.length, obtained, total, percent, letter: this.gradeLetter(percent), tone: this.gradeTone(percent) };
  }

  useSummaryAsOverall(sem: SemesterRow | null = null): void {
    const sum = this.summaryOf(sem);
    const p = sum.percent;
    if (p === null) { return; }
    if (sem) {
      // A semester keeps the result type chosen for the level.
      if (this.academic.gradeType === 'marks') { sem.gradeValue = Number(sum.obtained.toFixed(1)); sem.marksTotal = sum.total; }
      else if (this.academic.gradeType === 'percentage') { sem.gradeValue = Number(p.toFixed(1)); }
      this.showToast(`Semester ${sem.number} result updated.`);
      return;
    }
    this.academic.gradeType = 'percentage';
    this.academic.gradeValue = Number(p.toFixed(1));
    delete this.errors['grade'];
    this.showToast('Overall result set to ' + p.toFixed(1) + '%.');
  }

  async onMarksheet(event: Event, sem: SemesterRow | null = null): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const ek = this.errKey(sem);
    delete this.errors[ek];
    if (!file) { return; }
    // Quick checks for a friendly message; the server checks the real file content again.
    if (!/^(application\/pdf|image\/(png|jpe?g|webp))$/.test(file.type)) { this.errors[ek] = 'Upload a PDF, PNG, JPG or WebP file.'; return; }
    if (file.size > this.marksheetMaxMb * 1024 * 1024) { this.errors[ek] = 'File must be smaller than ' + this.marksheetMaxMb + ' MB.'; return; }

    const level = this.academic.level;
    this.marksheetBusy = true;
    try {
      this.marksheets = (await this.profileApi.uploadMarksheet(this.keyOf(sem, level), file)).academic.marksheets;
      this.showToast(`Marksheet saved for ${this.scopeLabel(sem)}.`);
      this.marksheetBusy = false;
      await this.autoFill(level, false, sem);
    } catch (err) {
      this.errors[ek] = apiErrorMessage(err, 'The file could not be uploaded.');
    } finally {
      this.marksheetBusy = false;
      this.cdr.markForCheck();
    }
  }

  // ---- AI auto-fill from the marksheet. It only pre-fills the form (a suggestion); nothing is saved until Save. ----
  autofill: { key: string; busy: boolean; tone: 'ok' | 'info' | 'warn'; message: string; warnings: string[]; undo: AutofillSnapshot | null } | null = null;

  get autofillShown() { return this.autofillOf(null); }

  autofillOf(sem: SemesterRow | null) { return this.autofill && this.autofill.key === this.keyOf(sem) ? this.autofill : null; }

  async autoFill(level: string, refresh: boolean, sem: SemesterRow | null = null): Promise<void> {
    const key = this.keyOf(sem, level);
    this.autofill = { key, busy: true, tone: 'info', message: 'Reading your marksheet…', warnings: [], undo: null };
    this.cdr.markForCheck();
    try {
      const s = await this.profileApi.extractMarksheet(key, refresh);
      this.applySuggestion(level, s, sem);
    } catch (err) {
      const code = apiErrorCode(err);
      const message = code === 'AI_NOT_CONFIGURED' ? 'Auto-fill is not available yet. Your file is saved; please enter the details below.'
        : code === 'AI_BUSY' || code === 'RATE_LIMITED' ? apiErrorMessage(err, 'Auto-fill is busy. Please try again later.')
        : 'Could not read the marksheet automatically. Please enter the details below.';
      this.autofill = { key, busy: false, tone: code === 'AI_NOT_CONFIGURED' ? 'info' : 'warn', message, warnings: [], undo: null };
    } finally {
      this.cdr.markForCheck();
    }
  }

  private applySuggestion(level: string, s: MarksheetSuggestion, sem: SemesterRow | null): void {
    const key = this.keyOf(sem, level);
    if (s.detectedLevel && s.detectedLevel !== level) {
      this.autofill = { key, busy: false, tone: 'warn', warnings: [], undo: null,
        message: `This looks like a ${s.detectedLevel} marksheet, so nothing was filled in. Upload it under "${s.detectedLevel}", or fill this level manually.` };
      return;
    }
    const current = level === this.academic.level;
    const undo: AutofillSnapshot = {
      level, semester: sem ? sem.number : null,
      subjects: this.rowsOf(sem).map((r) => ({ ...r })),
      field: this.academic.field, institution: this.academic.institution,
      gradeType: this.academic.gradeType,
      gradeValue: sem ? sem.gradeValue : this.academic.gradeValue,
      marksTotal: sem ? sem.marksTotal : this.academic.marksTotal
    };
    const warnings = [...s.warnings];

    // Subjects: update rows with the same name, add new ones, keep everything the student typed.
    const rows = this.rowsOf(sem).map((r) => ({ ...r }));
    let changed = 0;
    for (const sub of s.subjects) {
      const existing = rows.find((r) => r.name.trim().toLowerCase() === sub.name.toLowerCase());
      if (existing) { existing.obtained = sub.obtained; existing.total = sub.total; } else { rows.push({ id: this.rowId++, name: sub.name, obtained: sub.obtained, total: sub.total }); }
      changed++;
    }
    if (s.subjects.length) {
      if (sem) { sem.subjects = rows; } else { this.subjectsByLevel[level] = rows; }
      delete this.errors['subjects'];
    }

    // Details and overall result: only into empty fields, so typed answers are never overwritten.
    const filled: string[] = [];
    if (current) {
      const program = s.program || '';
      if (!this.academic.field.trim() && program) { this.academic.field = program; filled.push('field'); delete this.errors['field']; }
      if (!this.academic.institution.trim() && s.institution) { this.academic.institution = s.institution; filled.push('institution'); delete this.errors['institution']; }
      if (!sem && this.academic.gradeValue === null && s.overall) {
        this.academic.gradeType = s.overall.type; this.academic.gradeValue = s.overall.value;
        if (s.overall.type === 'marks') { this.academic.marksTotal = s.overall.total; }
        filled.push('overall result'); delete this.errors['grade'];
      }
      if (sem && sem.gradeValue === null && s.overall) {
        if (s.overall.type === this.academic.gradeType) {
          sem.gradeValue = s.overall.value;
          if (s.overall.type === 'marks') { sem.marksTotal = s.overall.total; }
          filled.push('semester result');
        } else {
          warnings.push(`The marksheet shows its result as ${s.overall.type}, but this level uses ${this.academic.gradeType}, so the semester result was not filled in.`);
        }
      }
    }
    if (changed) { filled.unshift(`${changed} subject${changed === 1 ? '' : 's'}`); }

    this.autofill = filled.length
      ? { key, busy: false, tone: 'ok', warnings, undo,
          message: `Filled from your marksheet: ${filled.join(', ')}. Please check the numbers, then press Save.` }
      : { key, busy: false, tone: 'info', warnings, undo: null,
          message: 'We could not find anything new to fill in from this file. Please enter the details below.' };
  }

  undoAutofill(): void {
    const a = this.autofill;
    if (!a?.undo) { return; }
    const u = a.undo;
    const sem = u.semester === null ? null : (this.semestersByLevel[u.level] ?? []).find((x) => x.number === u.semester) ?? null;
    if (u.semester !== null && !sem) { return; }
    if (sem) {
      sem.subjects = u.subjects; sem.gradeValue = u.gradeValue; sem.marksTotal = u.marksTotal;
    } else {
      this.subjectsByLevel[u.level] = u.subjects;
      if (u.level === this.academic.level) {
        this.academic.field = u.field; this.academic.institution = u.institution;
        this.academic.gradeType = u.gradeType; this.academic.gradeValue = u.gradeValue; this.academic.marksTotal = u.marksTotal;
      }
    }
    this.autofill = { key: a.key, busy: false, tone: 'info', message: 'Auto-fill undone.', warnings: [], undo: null };
    this.cdr.markForCheck();
  }

  async removeMarksheet(sem: SemesterRow | null = null): Promise<void> {
    const ek = this.errKey(sem);
    delete this.errors[ek];
    this.marksheetBusy = true;
    try {
      this.marksheets = (await this.profileApi.deleteMarksheet(this.keyOf(sem))).academic.marksheets;
    } catch (err) {
      this.errors[ek] = apiErrorMessage(err, 'The file could not be removed.');
    } finally {
      this.marksheetBusy = false;
      this.cdr.markForCheck();
    }
  }

  /** Opens the saved marksheet in a new tab (it is downloaded with the login token, then shown from memory). */
  async viewMarksheet(sem: SemesterRow | null = null): Promise<void> {
    const ek = this.errKey(sem);
    delete this.errors[ek];
    try {
      const blob = await this.profileApi.marksheetBlob(this.keyOf(sem));
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      this.errors[ek] = apiErrorMessage(err, 'The file could not be opened.');
      this.cdr.markForCheck();
    }
  }

  // ---- Semester-wise results (Bachelor / Master / PhD) ----
  private semestersByLevel: Record<string, SemesterRow[]> = {};

  get isDegree(): boolean { return SEMESTER_LEVELS.includes(this.academic.level); }
  get semesterMode(): boolean { return this.isDegree && this.academic.mode === 'semester'; }
  get semesters(): SemesterRow[] { return (this.semestersByLevel[this.academic.level] ??= []); }
  get canAddSemester(): boolean { return this.semesters.length < MAX_SEMESTERS; }

  setMode(mode: EntryMode): void {
    this.academic.mode = mode;
    delete this.errors['grade'];
    delete this.errors['semesters'];
    if (mode === 'semester' && this.semesters.length === 0) { this.addSemester(); }
  }

  /** Adds the lowest semester number that is still free (1, 2, 3, ...). */
  addSemester(): void {
    if (!this.canAddSemester) { return; }
    const used = new Set(this.semesters.map((x) => x.number));
    let n = 1;
    while (used.has(n)) { n++; }
    this.semestersByLevel[this.academic.level] = [...this.semesters, { id: this.rowId++, number: n, gradeValue: null, marksTotal: null, subjects: [] }].sort((x, y) => x.number - y.number);
    delete this.errors['semesters'];
  }

  async removeSemester(sem: SemesterRow): Promise<void> {
    if (this.marksheetOf(sem)) { await this.removeMarksheet(sem); }
    this.semestersByLevel[this.academic.level] = this.semesters.filter((x) => x !== sem);
    if (this.autofill?.key === this.keyOf(sem)) { this.autofill = null; }
    this.cdr.markForCheck();
  }

  trackSemester(_: number, s: SemesterRow): number { return s.id; }

  semesterPercent(sem: SemesterRow): number | null {
    const v = sem.gradeValue;
    if (v === null || v === undefined || isNaN(Number(v))) { return null; }
    if (this.academic.gradeType === 'percentage') { return Number(v); }
    if (this.academic.gradeType === 'marks') { return sem.marksTotal && Number(sem.marksTotal) > 0 ? (Number(v) / Number(sem.marksTotal)) * 100 : null; }
    return (Number(v) / 4) * 100;
  }

  semesterError(sem: SemesterRow): string {
    const v = sem.gradeValue;
    if (v === null || v === undefined) { return ''; }
    const t = this.academic.gradeType;
    if (isNaN(Number(v)) || Number(v) < 0) { return 'Enter a valid result.'; }
    if (t === 'percentage' && Number(v) > 100) { return 'Percentage must be between 0 and 100.'; }
    if (t === 'gpa' && Number(v) > 4) { return 'GPA must be between 0 and 4.0.'; }
    if (t === 'marks' && sem.marksTotal !== null && Number(v) > Number(sem.marksTotal)) { return 'Marks cannot be more than the total marks.'; }
    return '';
  }

  /** Overall result calculated from the semesters (a simple average; marks are added up). */
  semesterOverall(): { value: number; total: number | null } | null {
    const done = this.semesters.filter((x) => x.gradeValue !== null && x.gradeValue !== undefined && !isNaN(Number(x.gradeValue)) && !this.semesterError(x));
    if (!done.length) { return null; }
    const type = this.academic.gradeType;
    if (type === 'marks') {
      const withTotal = done.filter((x) => x.marksTotal && Number(x.marksTotal) > 0);
      if (!withTotal.length) { return null; }
      return { value: withTotal.reduce((a, x) => a + Number(x.gradeValue), 0), total: withTotal.reduce((a, x) => a + Number(x.marksTotal), 0) };
    }
    const mean = done.reduce((a, x) => a + Number(x.gradeValue), 0) / done.length;
    return { value: Number(mean.toFixed(2)), total: null };
  }

  /** The overall result in use: calculated from the semesters in semester mode, otherwise what was typed. */
  get overallValue(): number | null {
    return this.semesterMode ? this.semesterOverall()?.value ?? null : this.academic.gradeValue;
  }

  fileSize(bytes: number): string {
    return bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }
  // ---- Preferred field: searchable dropdown of real-world roles + user-added fields (saved permanently) ----
  readonly fieldGroups: { label: string; items: string[] }[] = [
    { label: 'Software & IT', items: ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full-Stack Developer', 'Mobile App Developer', 'DevOps Engineer', 'Cloud Engineer', 'QA / Test Engineer', 'Cybersecurity Analyst', 'Game Developer', 'Network Engineer', 'IT Support Specialist'] },
    { label: 'Data & AI', items: ['Data Analyst', 'Data Scientist', 'Data Engineer', 'Machine Learning Engineer', 'AI Engineer', 'Business Intelligence Analyst'] },
    { label: 'Design & Product', items: ['UI/UX Designer', 'Graphic Designer', 'Product Designer', 'Product Manager', 'Animator / Motion Designer'] },
    { label: 'Business & Finance', items: ['Business Analyst', 'Project Manager', 'Accountant', 'Financial Analyst', 'Marketing Specialist', 'Digital Marketer', 'HR Specialist', 'Entrepreneur'] },
    { label: 'Engineering', items: ['Mechanical Engineer', 'Electrical Engineer', 'Electronics Engineer', 'Civil Engineer', 'Chemical Engineer'] },
    { label: 'Healthcare & Science', items: ['Doctor', 'Nurse', 'Pharmacist', 'Research Scientist', 'Lab Technician'] },
    { label: 'Education & Other', items: ['Teacher / Lecturer', 'Content Writer', 'Lawyer', 'Journalist', 'Other'] }
  ];
  /** The student's own preferred fields. They are saved on the server together with the career goals. */
  customFields: string[] = [];
  fieldOpen = false;
  fieldQuery = '';
  addingField = false;
  newFieldName = '';
  newFieldError = '';

  private matchesField(name: string): boolean {
    return name.toLowerCase().includes(this.fieldQuery.trim().toLowerCase());
  }

  get visibleCustomFields(): string[] { return this.customFields.filter((f) => this.matchesField(f)); }

  get visibleFieldGroups(): { label: string; items: string[] }[] {
    return this.fieldGroups.map((g) => ({ label: g.label, items: g.items.filter((i) => this.matchesField(i)) })).filter((g) => g.items.length);
  }

  /** The text the user typed, if it is not already an existing option. */
  get addableField(): string {
    const q = this.fieldQuery.trim().replace(/\s+/g, ' ');
    if (!q) { return ''; }
    const all = [...this.customFields, ...this.fieldGroups.flatMap((g) => g.items)];
    return all.some((f) => f.toLowerCase() === q.toLowerCase()) ? '' : q;
  }

  toggleField(): void {
    this.fieldOpen = !this.fieldOpen;
    this.fieldQuery = '';
    this.cancelAddField();
    if (this.fieldOpen) {
      // The menu is a fixed overlay under the field, so it never stretches or clips the page layout.
      // If the field sits too low on screen, bring it up first so the whole menu fits below it.
      const trigger = this.host.nativeElement.querySelector<HTMLElement>('#pfield');
      if (trigger && window.innerHeight - trigger.getBoundingClientRect().bottom < 420) {
        trigger.scrollIntoView({ block: 'start', behavior: 'auto' });
        window.scrollBy(0, -140); // keep clear of the sticky header
      }
      this.fieldOrigin = { x: 0, y: 0 };
      this.placeFieldMenu();
      setTimeout(() => { this.calibrateFieldMenu(); this.host.nativeElement.querySelector<HTMLInputElement>('.field-search input')?.focus({ preventScroll: true }); this.cdr.markForCheck(); });
    }
  }

  fieldPos = { top: 0, left: 0, width: 0 };
  // Offset of the menu's containing block from the viewport (0,0 normally; non-zero if an ancestor has a transform/filter).
  private fieldOrigin = { x: 0, y: 0 };
  private fieldWant = { top: 0, left: 0 };
  fieldScrollMax = 260;

  private placeFieldMenu(): void {
    const trigger = this.host.nativeElement.querySelector<HTMLElement>('#pfield');
    if (!trigger) { return; }
    const r = trigger.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) { this.fieldOpen = false; return; } // field scrolled out of view
    const top = r.bottom + 8;
    const room = window.innerHeight - top - 16;
    this.fieldWant = { top, left: r.left };
    this.fieldPos = { top: top - this.fieldOrigin.y, left: r.left - this.fieldOrigin.x, width: r.width };
    this.fieldScrollMax = Math.max(120, Math.min(300, room - 140)); // 140 = search box + footer button + padding
  }

  // Measure where the menu really landed and correct for any containing-block offset.
  private calibrateFieldMenu(): void {
    const menu = this.host.nativeElement.querySelector<HTMLElement>('.field-menu');
    if (!menu) { return; }
    const m = menu.getBoundingClientRect();
    this.fieldOrigin = { x: this.fieldOrigin.x + (m.left - this.fieldWant.left), y: this.fieldOrigin.y + (m.top - this.fieldWant.top) };
    this.placeFieldMenu();
    this.cdr.markForCheck();
  }

  private reposition = (): void => {
    if (!this.fieldOpen) { return; }
    this.placeFieldMenu();
    this.cdr.markForCheck();
  };

  pickField(name: string): void {
    this.goals.preferredField = name;
    this.fieldOpen = false;
  }

  startAddField(): void {
    this.addingField = true;
    this.newFieldName = this.fieldQuery.trim();
    this.newFieldError = '';
    setTimeout(() => { this.host.nativeElement.querySelector<HTMLInputElement>('.new-field input')?.focus(); this.cdr.markForCheck(); });
  }

  cancelAddField(): void {
    this.addingField = false;
    this.newFieldName = '';
    this.newFieldError = '';
  }

  saveNewField(): void {
    const name = this.newFieldName.trim().replace(/s+/g, ' ');
    if (!name) { this.newFieldError = 'Enter a field name.'; return; }
    if (name.length > 60) { this.newFieldError = 'Keep it under 60 characters.'; return; }
    const all = [...this.customFields, ...this.fieldGroups.flatMap((g) => g.items)];
    const existing = all.find((f) => f.toLowerCase() === name.toLowerCase());
    if (existing) { this.newFieldError = `"${existing}" is already in the list.`; return; }
    this.fieldQuery = name;
    this.addCustomField();
  }

  onNewFieldKey(event: KeyboardEvent): void {
    if (event.key === 'Enter') { event.preventDefault(); this.saveNewField(); }
    if (event.key === 'Escape') { event.stopPropagation(); this.cancelAddField(); }
  }

  addCustomField(): void {
    const name = this.addableField;
    if (!name) { return; }
    this.customFields = [...this.customFields, name];
    this.cancelAddField();
    this.pickField(name);
    this.showToast(`“${name}” added. Press Save Career Goals to keep it.`);
  }

  removeCustomField(name: string, event: Event): void {
    event.stopPropagation();
    this.customFields = this.customFields.filter((f) => f !== name);
    if (this.goals.preferredField === name) { this.goals.preferredField = ''; }
  }

  onFieldKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') { this.fieldOpen = false; }
    if (event.key === 'Enter' && this.fieldOpen) {
      event.preventDefault();
      if (this.addableField) { this.addCustomField(); }
      else {
        const first = this.visibleCustomFields[0] ?? this.visibleFieldGroups[0]?.items[0];
        if (first) { this.pickField(first); }
      }
    }
  }

  readonly jobTypes = ['Full-time', 'Part-time', 'Internship', 'Freelance', 'Remote'];
  readonly paths = [
    { value: 'study', label: 'Higher studies', hint: 'Masters, PhD or more', icon: 'school' },
    { value: 'work', label: 'Start working', hint: 'Join the industry soon', icon: 'work_outline' },
    { value: 'both', label: 'Both / not sure', hint: 'Keep options open', icon: 'alt_route' }
  ];

  // ---- UI state ----
  saving: SectionId | null = null;
  saved = new Set<SectionId>();
  errors: Record<string, string> = {};
  toast = '';
  toastError = false;
  loading = true;
  loadError = '';
  private toastTimer?: ReturnType<typeof setTimeout>;

  // The app runs without zone.js, so timers and async work must tell Angular to refresh the screen.
  constructor(
    private readonly skillStore: ProfileSkillsService,
    private readonly profileApi: ProfileService,
    private readonly auth: AuthService,
    private readonly cdr: ChangeDetectorRef,
    private readonly host: ElementRef<HTMLElement>
  ) {
    // capture: true also catches scrolling of inner containers, not just the window
    document.addEventListener('scroll', this.reposition, { capture: true, passive: true });
    window.addEventListener('resize', this.reposition);
  }

  ngOnInit(): void {
    void this.load();
  }

  /** Loads the profile from the backend (also used by the Retry button). */
  async load(): Promise<void> {
    this.loading = true;
    this.loadError = '';
    try {
      this.applyProfile(await this.profileApi.get());
    } catch (err) {
      this.loadError = apiErrorMessage(err, 'We could not load your profile.');
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  private applyProfile(p: ProfileData): void {
    this.personal = { ...p.personal };
    this.academic = {
      level: p.academic.level,
      mode: p.academic.mode ?? 'overall',
      field: p.academic.field,
      institution: p.academic.institution,
      gradeType: p.academic.gradeType,
      gradeValue: p.academic.gradeValue,
      marksTotal: p.academic.marksTotal
    };
    this.detailsByLevel = { ...p.academic.levels };
    delete this.detailsByLevel[p.academic.level];
    this.semestersByLevel = {};
    for (const [level, list] of Object.entries(p.academic.semesters ?? {})) {
      this.semestersByLevel[level] = list.map((x) => ({ id: this.rowId++, number: x.number, gradeValue: x.gradeValue, marksTotal: x.marksTotal, subjects: x.subjects.map((r) => ({ id: this.rowId++, name: r.name, obtained: r.obtained, total: r.total })) }));
    }
    this.subjectsByLevel = {};
    for (const [level, rows] of Object.entries(p.academic.subjects)) {
      this.subjectsByLevel[level] = rows.map((r) => ({ id: this.rowId++, name: r.name, obtained: r.obtained, total: r.total }));
    }
    this.skills = p.skills.map((s) => ({ name: s.name, level: s.level }));
    this.selectedInterests = new Set(p.interests);
    const { customFields, ...goals } = p.goals;
    this.goals = goals;
    this.customFields = customFields;
    this.marksheets = p.academic.marksheets;
    if (p.photo) { void this.loadPhoto(); } else { this.setPhoto(null); }
    this.family = {
      members: p.family.members.map((m) => {
        const known = this.familyProfessions.includes(m.profession) && m.profession !== 'Other';
        return { id: this.familyRowId++, relation: m.relation, profession: known ? m.profession : 'Other', custom: known ? '' : m.profession };
      }),
      influence: p.family.influence,
      note: p.family.note
    };
    this.skillStore.set(p.skills);
    this.auth.updateName(p.personal.fullName);
  }

  ngOnDestroy(): void {
    this.setPhoto(null);
    document.removeEventListener('scroll', this.reposition, true);
    window.removeEventListener('resize', this.reposition);
    clearTimeout(this.toastTimer);
  }

  /** Small details under the name in the summary card; only what the student has filled in (the email is always there). */
  get summaryItems(): { icon: string; text: string }[] {
    const field = this.academic.field.trim();
    const items = [
      { icon: 'mail_outline', text: this.personal.email },
      { icon: 'place', text: this.personal.city.trim() },
      { icon: 'school', text: field ? `${field} (${this.academic.level})` : '' },
      { icon: 'account_balance', text: this.academic.institution.trim() }
    ];
    return items.filter((i) => !!i.text);
  }

  // ---- Completion ----
  isComplete(id: SectionId): boolean {
    switch (id) {
      case 'personal': return !!(this.personal.fullName.trim() && this.personal.phone.trim() && this.personal.city.trim());
      case 'academic': return !!(this.academic.level && this.academic.field.trim() && this.academic.institution.trim() && this.overallValue !== null);
      case 'skills': return this.skills.length >= 3;
      case 'interests': return this.selectedInterests.size >= 3;
      case 'goals': return this.goals.text.trim().length >= this.goalMin && !!this.goals.preferredField && !!this.goals.jobType && !!this.goals.path;
      case 'family': return this.family.members.length > 0 && this.family.members.every((m) => !!this.professionOf(m));
    }
  }

  /** A step is done when its data meets the requirements, or once the student has saved it successfully. */
  isDone(id: SectionId): boolean {
    return this.isComplete(id) || this.saved.has(id);
  }

  /** The steps that count towards completion (the optional family step does not). */
  get requiredSteps(): Step[] {
    return this.steps.filter((s) => !s.optional);
  }

  get completedCount(): number {
    return this.requiredSteps.filter((s) => this.isDone(s.id)).length;
  }

  get completion(): number {
    return Math.round((this.completedCount / this.requiredSteps.length) * 100);
  }

  get activeStep(): Step {
    return this.steps.find((s) => s.id === this.active)!;
  }

  get activeIndex(): number {
    return this.steps.findIndex((s) => s.id === this.active);
  }

  stepHint(id: SectionId): string {
    if (this.isDone(id)) { return 'Complete'; }
    switch (id) {
      case 'skills': return `${this.skills.length}/3 skills`;
      case 'interests': return `${this.selectedInterests.size}/3 selected`;
      case 'family': return 'Optional';
      default: return 'Incomplete';
    }
  }

  go(id: SectionId): void {
    this.active = id;
    this.errors = {};
  }

  next(): void {
    if (this.activeIndex < this.steps.length - 1) { this.go(this.steps[this.activeIndex + 1].id); }
  }

  back(): void {
    if (this.activeIndex > 0) { this.go(this.steps[this.activeIndex - 1].id); }
  }

  // ---- Photo ----
  async onPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    delete this.errors['photo'];
    if (!file) { return; }
    // Quick checks for a friendly message; the server checks the real file content again.
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { this.errors['photo'] = 'Choose a PNG, JPG or WebP image.'; return; }
    if (file.size > 2 * 1024 * 1024) { this.errors['photo'] = 'Image must be smaller than 2 MB.'; return; }

    this.photoBusy = true;
    try {
      await this.profileApi.uploadPhoto(file);
      this.setPhoto(URL.createObjectURL(file));
      this.showToast('Profile picture saved.');
    } catch (err) {
      this.errors['photo'] = apiErrorMessage(err, 'The picture could not be uploaded.');
    } finally {
      this.photoBusy = false;
      this.cdr.markForCheck();
    }
  }

  async removePhoto(): Promise<void> {
    delete this.errors['photo'];
    this.photoBusy = true;
    try {
      await this.profileApi.deletePhoto();
      this.setPhoto(null);
    } catch (err) {
      this.errors['photo'] = apiErrorMessage(err, 'The picture could not be removed.');
    } finally {
      this.photoBusy = false;
      this.cdr.markForCheck();
    }
  }

  /** Shows the stored photo (downloaded with the login token and displayed from memory). */
  private async loadPhoto(): Promise<void> {
    try {
      this.setPhoto(URL.createObjectURL(await this.profileApi.photoBlob()));
    } catch {
      this.setPhoto(null); // the page still works without the picture
    }
    this.cdr.markForCheck();
  }

  private setPhoto(url: string | null): void {
    if (this.photo) { URL.revokeObjectURL(this.photo); }
    this.photo = url;
  }

  // ---- Skills ----
  addSkill(name = this.newSkill, level: Level = this.newSkillLevel): void {
    const clean = name.trim();
    delete this.errors['skill'];
    if (!clean) { this.errors['skill'] = 'Type a skill name first.'; return; }
    if (this.skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      this.errors['skill'] = `"${clean}" is already in your list.`;
      return;
    }
    this.skills = [...this.skills, { name: clean, level }];
    this.newSkill = '';
  }

  removeSkill(skill: Skill): void {
    this.skills = this.skills.filter((s) => s !== skill);
  }

  hasSkill(name: string): boolean {
    return this.skills.some((s) => s.name.toLowerCase() === name.toLowerCase());
  }

  levelNo(level: Level): number {
    return this.levels.indexOf(level) + 1;
  }

  // ---- Interests ----
  toggleInterest(id: string): void {
    const next = new Set(this.selectedInterests);
    next.has(id) ? next.delete(id) : next.add(id);
    this.selectedInterests = next;
  }

  // ---- Family background ----
  addFamilyMember(): void {
    delete this.errors['family'];
    if (this.family.members.length >= this.maxFamilyMembers) { this.errors['family'] = `You can add up to ${this.maxFamilyMembers} family members.`; return; }
    this.family.members = [...this.family.members, { id: this.familyRowId++, relation: 'Father', profession: '', custom: '' }];
  }

  removeFamilyMember(row: FamilyRow): void {
    this.family.members = this.family.members.filter((m) => m !== row);
    delete this.errors['family'];
  }

  /** The profession that will be saved for a row: the chosen one, or the student's own words for "Other". */
  professionOf(row: FamilyRow): string {
    return (row.profession === 'Other' ? row.custom : row.profession).trim().replace(/\s+/g, ' ');
  }

  trackFamily(_: number, row: FamilyRow): number { return row.id; }

  get familyNoteLeft(): number { return this.familyNoteMax - this.family.note.length; }

  // ---- Goals ----
  /** The goals text only has to be filled in (no minimum length); same rule as the server. */
  readonly goalMin = 1;

  get goalsNeeded(): number { return Math.max(0, this.goalMin - this.goals.text.trim().length); }

  get goalsLeft(): number {
    return this.goalMax - this.goals.text.length;
  }

  // ---- Save per section ----
  validate(id: SectionId): boolean {
    this.errors = {};
    if (id === 'personal') {
      if (this.personal.fullName.trim().length < 2) { this.errors['fullName'] = 'Please enter your full name.'; }
      if (this.personal.phone && !/^[+()\d\s-]{7,20}$/.test(this.personal.phone)) { this.errors['phone'] = 'Enter a valid phone number.'; }
    }
    if (id === 'academic') {
      if (!this.academic.field.trim()) { this.errors['field'] = 'Field of study is required.'; }
      if (!this.academic.institution.trim()) { this.errors['institution'] = 'Institution name is required.'; }
      const v = this.semesterMode ? null : this.academic.gradeValue;
      if (v !== null && v !== undefined) {
        if (isNaN(v)) { this.errors['grade'] = 'Enter a number.'; }
        else if (this.academic.gradeType === 'percentage' && (v < 0 || v > 100)) { this.errors['grade'] = 'Percentage must be between 0 and 100.'; }
        else if (this.academic.gradeType === 'gpa' && (v < 0 || v > 4)) { this.errors['grade'] = 'GPA must be between 0 and 4.0.'; }
        else if (this.academic.gradeType === 'marks' && v < 0) { this.errors['grade'] = 'Marks cannot be negative.'; }
      }
    }
    if (id === 'academic' && this.semesterMode) {
      if (!this.semesters.some((x) => x.gradeValue !== null && x.gradeValue !== undefined && !isNaN(Number(x.gradeValue)))) { this.errors['semesters'] = 'Add at least one semester with its result.'; }
      for (const sem of this.semesters) {
        const msg = this.semesterError(sem);
        if (msg) { this.errors['semesters'] = `Semester ${sem.number}: ${msg}`; break; }
        if (sem.subjects.some((r) => this.rowTouched(r) && !this.rowValid(r))) { this.errors['semesters'] = `Semester ${sem.number}: each subject needs a name, marks obtained, and total marks (obtained cannot exceed total).`; break; }
      }
    }
    if (id === 'academic' && this.subjects.some((r) => this.rowTouched(r) && !this.rowValid(r))) {
      this.errors['subjects'] = 'Each subject needs a name, marks obtained, and total marks (obtained cannot exceed total).';
    }
    if (id === 'skills' && this.skills.length === 0) { this.errors['skill'] = 'Add at least one skill.'; }
    if (id === 'interests' && this.selectedInterests.size === 0) { this.errors['interests'] = 'Select at least one interest.'; }
    if (id === 'goals') {
      const len = this.goals.text.trim().length;
      if (len < this.goalMin) { this.errors['goals'] = 'Write a few words about your career goals.'; }
      if (!this.goals.preferredField) { this.errors['preferredField'] = 'Choose your preferred field.'; }
    }
    if (id === 'family') {
      const seen = new Set<string>();
      for (const m of this.family.members) {
        const p = this.professionOf(m);
        if (!p) { this.errors['family'] = 'Choose a profession for every family member (or remove the empty row).'; break; }
        if (p.length < 2 || p.length > 60) { this.errors['family'] = 'A profession must be between 2 and 60 characters.'; break; }
        const key = `${m.relation}|${p.toLowerCase()}`;
        if (seen.has(key)) { this.errors['family'] = 'The same relation and profession is listed twice.'; break; }
        seen.add(key);
      }
    }
    return Object.keys(this.errors).length === 0;
  }

  async save(id: SectionId): Promise<void> {
    if (!this.validate(id)) { return; }
    this.saving = id;
    try {
      const res = await this.send(id);
      // Keep every screen that reads the profile in step with what the server now holds.
      this.skillStore.set(res.skills);
      this.auth.updateName(res.personal.fullName);
      if (id === 'skills') { this.skills = res.skills.map((s) => ({ name: s.name, level: s.level })); }
      this.saved = new Set(this.saved).add(id);
      this.showToast(`${this.steps.find((s) => s.id === id)!.label} saved successfully.`);
    } catch (err) {
      this.showApiErrors(id, err);
    } finally {
      this.saving = null;
      this.cdr.markForCheck();
    }
  }

  private send(id: SectionId): Promise<ProfileData> {
    switch (id) {
      case 'personal':
        return this.profileApi.savePersonal({ fullName: this.personal.fullName, phone: this.personal.phone, city: this.personal.city });
      case 'academic':
        return this.profileApi.saveAcademic({
          level: this.academic.level,
          field: this.academic.field,
          institution: this.academic.institution,
          gradeType: this.academic.gradeType,
          mode: this.isDegree ? this.academic.mode ?? 'overall' : 'overall',
          gradeValue: this.semesterMode ? this.semesterOverall()?.value ?? null : this.academic.gradeValue,
          marksTotal: this.academic.gradeType === 'marks' ? (this.semesterMode ? this.semesterOverall()?.total ?? null : this.academic.marksTotal) : null,
          subjects: this.subjectsPayload(),
          levels: this.otherLevelsPayload(),
          semesters: this.semestersPayload()
        });
      case 'skills':
        return this.profileApi.saveSkills(this.skills.map((s) => ({ name: s.name, level: s.level })));
      case 'interests':
        return this.profileApi.saveInterests([...this.selectedInterests]);
      case 'family':
        return this.profileApi.saveFamily({
          members: this.family.members.map((m) => ({ relation: m.relation, profession: this.professionOf(m) })),
          influence: this.family.influence,
          note: this.family.note.trim()
        });
      case 'goals':
        return this.profileApi.saveGoals({ text: this.goals.text, preferredField: this.goals.preferredField, jobType: this.goals.jobType, path: this.goals.path, customFields: this.customFields });
    }
  }

  /** Subject results of every education level; blank rows are skipped (the others were checked by validate()). */
  /** Details of the levels other than the selected one (only levels that have something in them). */
  private otherLevelsPayload(): Record<string, LevelDetails> {
    const out: Record<string, LevelDetails> = {};
    for (const [level, d] of Object.entries(this.detailsByLevel)) {
      if (level !== this.academic.level && (ProfilePage.hasDetails(d) || (d.mode === 'semester' && (this.semestersByLevel[level] ?? []).length))) {
        out[level] = { ...d, marksTotal: d.gradeType === 'marks' ? d.marksTotal : null };
      }
    }
    return out;
  }

  /** Semester results of every degree level (the result type of a level applies to all its semesters). */
  private semestersPayload(): Record<string, SemesterData[]> {
    const out: Record<string, SemesterData[]> = {};
    for (const level of SEMESTER_LEVELS) {
      const list = this.semestersByLevel[level] ?? [];
      if (!list.length) { continue; }
      const type = level === this.academic.level ? this.academic.gradeType : this.detailsByLevel[level]?.gradeType ?? 'percentage';
      out[level] = [...list].sort((a, b) => a.number - b.number).map((x) => ({
        number: x.number,
        gradeValue: x.gradeValue === null || x.gradeValue === undefined || isNaN(Number(x.gradeValue)) ? null : Number(x.gradeValue),
        marksTotal: type === 'marks' && x.marksTotal ? Number(x.marksTotal) : null,
        subjects: x.subjects.filter((r) => this.rowTouched(r) && this.rowValid(r)).map((r) => ({ name: r.name.trim(), obtained: this.num(r.obtained), total: this.num(r.total) }))
      }));
    }
    return out;
  }

  private subjectsPayload(): Record<string, SubjectResult[]> {
    const out: Record<string, SubjectResult[]> = {};
    for (const [level, rows] of Object.entries(this.subjectsByLevel)) {
      const valid = rows.filter((r) => this.rowTouched(r) && this.rowValid(r));
      if (valid.length) { out[level] = valid.map((r) => ({ name: r.name.trim(), obtained: this.num(r.obtained), total: this.num(r.total) })); }
    }
    return out;
  }

  /** Shows the server's field errors next to the inputs they belong to, or the message as a toast. */
  private showApiErrors(id: SectionId, err: unknown): void {
    const fields = apiFieldErrors(err);
    const keyMap: Record<string, string> = {
      fullName: 'fullName', phone: 'phone', field: 'field', institution: 'institution', gradeValue: 'grade',
      marksTotal: 'grade', skills: 'skill', interests: 'interests', members: 'family'
    };
    this.errors = {};
    for (const [field, message] of Object.entries(fields)) {
      const key = keyMap[field.split('.')[0]] ?? (field.startsWith('subjects') ? 'subjects' : '');
      if (key && !this.errors[key]) { this.errors[key] = message; }
    }
    this.showToast(apiErrorMessage(err, 'We could not save this section. Please try again.'), true);
  }

  showToast(message: string, isError = false): void {
    this.toast = message;
    this.toastError = isError;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast = ''; this.cdr.markForCheck(); }, 3200);
  }
}
