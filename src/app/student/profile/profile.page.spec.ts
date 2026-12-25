import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ProfileService } from './profile.service';
import { provideHttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UserMenu } from '../../shared/user-menu/user-menu';
import { AppSelect } from '../../shared/select/app-select';
import { ProfilePage } from './profile.page';

describe('ProfilePage', () => {
  let fixture: ComponentFixture<ProfilePage>;
  const pick = (f: File) => ({ target: { files: [f], value: 'x' } }) as unknown as Event;
  const file = (name: string, type: string, bytes = 10) => new File([new Uint8Array(bytes)], name, { type });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), FormsModule, AppSelect],
      providers: [provideHttpClient()],
      declarations: [ProfilePage, UserMenu]
    }).compileComponents();
    fixture = TestBed.createComponent(ProfilePage);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('treats 40% as the passing mark when grading subjects', () => {
    const page = fixture.componentInstance;
    expect([39.9, 40, 49.9, 50, 95, null].map((p) => page.gradeLetter(p))).toEqual(['F', 'E', 'E', 'D', 'A+', '—']);
    expect(page.gradeTone(42.5)).toBe('low');
    expect(page.gradeTone(39)).toBe('fail');
  });

  describe('education levels keep their own details', () => {
    it('switching level stashes the current details and restores them when coming back', () => {
      const page = fixture.componentInstance;
      page.academic = { level: 'High School', field: 'Pre-Medical', institution: 'Punjab College', gradeType: 'marks', gradeValue: 1031, marksTotal: 1100 };
      page.switchLevel('Bachelor');
      expect(page.academic).toMatchObject({ level: 'Bachelor', field: '', institution: '', gradeValue: null });
      page.academic.field = 'Computer Science'; page.academic.institution = 'NUST'; page.academic.gradeType = 'gpa'; page.academic.gradeValue = 3.6;
      page.switchLevel('High School');
      expect(page.academic).toMatchObject({ field: 'Pre-Medical', institution: 'Punjab College', gradeType: 'marks', gradeValue: 1031, marksTotal: 1100 });
    });

    it('shows a clickable chip for each level that has data, and opening one shows its data', () => {
      const page = fixture.componentInstance;
      expect(page.levelChips).toEqual([]);
      page.academic = { level: 'High School', field: 'Pre-Medical', institution: 'Punjab College', gradeType: 'marks', gradeValue: 1031, marksTotal: 1100 };
      page.switchLevel('Bachelor');
      page.subjectsByLevelForTest('Bachelor', [{ id: 1, name: 'Calculus', obtained: 80, total: 100 }]);
      const chips = page.levelChips;
      expect(chips.map((c) => c.level)).toEqual(['High School', 'Bachelor']);
      expect(chips[0]).toMatchObject({ institution: 'Punjab College', result: '1031/1100', active: false });
      expect(chips[1]).toMatchObject({ active: true, subjects: 1 });

      fixture.detectChanges(); // runs ngOnInit; then pretend the profile finished loading
      page.loading = false; page.loadError = ''; page.active = 'academic';
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      const open = fixture.nativeElement.querySelectorAll('.lc-chip') as NodeListOf<HTMLButtonElement>;
      expect(open.length).toBe(2);
      open[0]!.click();
      expect(page.academic).toMatchObject({ level: 'High School', institution: 'Punjab College', gradeValue: 1031 });
    });
  });

  describe('semester-wise results (degrees)', () => {
    const degree = (page: ProfilePage) => { page.academic = { level: 'Bachelor', mode: 'overall', field: 'CS', institution: 'NUST', gradeType: 'gpa', gradeValue: null, marksTotal: null }; };

    it('is offered only for Bachelor, Master and PhD', () => {
      const page = fixture.componentInstance;
      for (const level of ['Bachelor', 'Master', 'PhD']) { page.academic.level = level; expect(page.isDegree).toBe(true); }
      for (const level of ['High School', 'Intermediate / A-Levels', 'Diploma']) { page.academic.level = level; expect(page.isDegree).toBe(false); expect(page.semesterMode).toBe(false); }
    });

    it('switching to semester-wise starts Semester 1; semesters take the lowest free number and stay sorted', () => {
      const page = fixture.componentInstance;
      degree(page);
      page.setMode('semester');
      expect(page.semesterMode).toBe(true);
      expect(page.semesters.map((s) => s.number)).toEqual([1]);
      page.addSemester(); page.addSemester();
      expect(page.semesters.map((s) => s.number)).toEqual([1, 2, 3]);
      page.semesters.splice(1, 1);                 // pretend semester 2 was removed
      page.addSemester();
      expect(page.semesters.map((s) => s.number)).toEqual([1, 2, 3]);
    });

    it('calculates the overall result from the semesters (GPA/percentage: average, marks: sum) and ignores invalid ones', () => {
      const page = fixture.componentInstance;
      degree(page);
      page.setMode('semester');
      page.addSemester(); page.addSemester();
      page.semesters[0]!.gradeValue = 3.0; page.semesters[1]!.gradeValue = 4.0; page.semesters[2]!.gradeValue = 9;   // 9 is invalid for GPA
      expect(page.semesterOverall()).toEqual({ value: 3.5, total: null });
      expect(page.overallValue).toBe(3.5);
      page.academic.gradeType = 'marks';
      page.semesters.forEach((s) => { s.gradeValue = 400; s.marksTotal = 500; });
      expect(page.semesterOverall()).toEqual({ value: 1200, total: 1500 });
    });

    it('counts the section as complete from the semesters alone, and asks for at least one result', () => {
      const page = fixture.componentInstance;
      degree(page);
      page.setMode('semester');
      expect(page.validate('academic')).toBe(false);
      expect(page.errors['semesters']).toContain('at least one semester');
      expect(page.isComplete('academic')).toBe(false);
      page.semesters[0]!.gradeValue = 3.4;
      expect(page.validate('academic')).toBe(true);
      expect(page.isComplete('academic')).toBe(true);
    });

    it('sends semesters with the calculated overall result and keeps each semester\'s subjects and marksheet key', async () => {
      const page = fixture.componentInstance;
      const api = TestBed.inject(ProfileService);
      const save = vi.spyOn(api, 'saveAcademic').mockResolvedValue({ academic: {}, sections: {}, completion: 0 } as never);
      degree(page);
      page.setMode('semester');
      page.semesters[0]!.gradeValue = 3.2;
      page.addSemester();
      page.semesters[1]!.gradeValue = 3.8;
      page.addSubject('OOP', page.semesters[1]!);
      page.semesters[1]!.subjects[0]!.obtained = 90;
      await page.save('academic');
      const body = save.mock.calls[0]![0];
      expect(body.mode).toBe('semester');
      expect(body.gradeValue).toBe(3.5);
      expect(body.semesters!['Bachelor']).toEqual([
        { number: 1, gradeValue: 3.2, marksTotal: null, subjects: [] },
        { number: 2, gradeValue: 3.8, marksTotal: null, subjects: [{ name: 'OOP', obtained: 90, total: 100 }] }
      ]);
    });

    it('uploads a semester marksheet under "<level>#<n>" and auto-fills that semester only', async () => {
      const page = fixture.componentInstance;
      const api = TestBed.inject(ProfileService);
      degree(page);
      page.setMode('semester');
      const sem = page.semesters[0]!;
      const upload = vi.spyOn(api, 'uploadMarksheet').mockResolvedValue({ academic: { marksheets: { 'Bachelor#1': { name: 's1.pdf', size: 10, mimeType: 'application/pdf', uploadedAt: '' } } } } as never);
      const extract = vi.spyOn(api, 'extractMarksheet').mockResolvedValue({
        documentType: 'Transcript', detectedLevel: 'Bachelor', institution: 'NUST', program: 'CS', cached: false, warnings: [],
        subjects: [{ name: 'Calculus', obtained: 80, total: 100 }], overall: { type: 'gpa', value: 3.4, total: null }
      } as never);
      await page.onMarksheet(pick(file('s1.pdf', 'application/pdf')), sem);
      expect(upload.mock.calls[0]![0]).toBe('Bachelor#1');
      expect(extract.mock.calls[0]![0]).toBe('Bachelor#1');
      expect(page.marksheetOf(sem)?.name).toBe('s1.pdf');
      expect(sem.subjects.map((r) => r.name)).toEqual(['Calculus']);
      expect(sem.gradeValue).toBe(3.4);
      expect(page.subjects.length).toBe(0);            // the level-wide list is untouched
      expect(page.autofillOf(sem)?.tone).toBe('ok');
      page.undoAutofill();
      expect(sem.subjects.length).toBe(0);
      expect(sem.gradeValue).toBeNull();
    });

    it('does not fill a semester result whose type differs from the level\'s result type', async () => {
      const page = fixture.componentInstance;
      const api = TestBed.inject(ProfileService);
      degree(page);
      page.setMode('semester');
      const sem = page.semesters[0]!;
      vi.spyOn(api, 'uploadMarksheet').mockResolvedValue({ academic: { marksheets: { 'Bachelor#1': { name: 's1.pdf', size: 1, mimeType: 'application/pdf', uploadedAt: '' } } } } as never);
      vi.spyOn(api, 'extractMarksheet').mockResolvedValue({ documentType: '', detectedLevel: 'Bachelor', institution: '', program: '', cached: false, warnings: [], subjects: [], overall: { type: 'percentage', value: 70, total: null } } as never);
      await page.onMarksheet(pick(file('s1.pdf', 'application/pdf')), sem);
      expect(sem.gradeValue).toBeNull();
      expect(page.autofillOf(sem)?.warnings.join(' ')).toContain('percentage');
    });

    it('renders the choice, the semester cards (each with its own upload box) and hides the level-wide block', () => {
      const page = fixture.componentInstance;
      fixture.detectChanges();
      page.loading = false; page.loadError = ''; page.active = 'academic';
      degree(page);
      fixture.changeDetectorRef.markForCheck(); fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelectorAll('.mode-opt').length).toBe(2);
      expect(el.querySelectorAll('.results-block').length).toBe(1);
      page.setMode('semester');
      fixture.changeDetectorRef.markForCheck(); fixture.detectChanges();
      expect(el.querySelectorAll('.sem-card').length).toBe(1);
      page.addSemester();
      fixture.changeDetectorRef.markForCheck(); fixture.detectChanges();
      expect(el.querySelectorAll('.sem-card .upload-box').length).toBe(2);
      (el.querySelectorAll('.mode-opt')[0] as HTMLButtonElement).click();
      fixture.changeDetectorRef.markForCheck(); fixture.detectChanges();
      expect(el.querySelector('.sem-card')).toBeNull();
      page.academic.level = 'High School';
      fixture.changeDetectorRef.markForCheck(); fixture.detectChanges();
      expect(el.querySelector('.mode-opt')).toBeNull();
    });

    it('chips show the number of semesters', () => {
      const page = fixture.componentInstance;
      degree(page);
      page.setMode('semester');
      page.addSemester();
      page.semesters[0]!.gradeValue = 3;
      expect(page.levelChips[0]).toMatchObject({ level: 'Bachelor', semesters: 2 });
    });
  });

  describe('career goals section', () => {
    it('has no minimum length: a short text counts, an empty one does not', () => {
      const page = fixture.componentInstance;
      page.goals.text = '   ';
      page.goals.preferredField = 'Software Engineer';
      expect(page.validate('goals')).toBe(false);
      expect(page.errors['goals']).toContain('few words');
      page.goals.text = 'Software Engineer';
      expect(page.validate('goals')).toBe(true);
      expect(page.isComplete('goals')).toBe(true);
    });

    it('also needs a preferred field', () => {
      const page = fixture.componentInstance;
      page.goals.text = 'Become a software engineer';
      page.goals.preferredField = '';
      expect(page.validate('goals')).toBe(false);
      expect(page.errors['preferredField']).toBeTruthy();
    });
  });

  describe('family background (optional section)', () => {
    it('is a step of the profile but does not count towards completion', () => {
      const page = fixture.componentInstance;
      expect(page.steps.map((x) => x.id)).toContain('family');
      expect(page.steps.find((x) => x.id === 'family')?.optional).toBe(true);
      expect(page.requiredSteps.length).toBe(5);
      expect(page.requiredSteps.some((x) => x.id === 'family')).toBe(false);

      page.addFamilyMember();
      page.family.members[0]!.profession = 'Engineer';
      expect(page.isComplete('family')).toBe(true);
      expect(page.completedCount).toBe(0);   // still none of the five required sections
      expect(page.completion).toBe(0);
    });

    it('adds and removes family members', () => {
      const page = fixture.componentInstance;
      page.addFamilyMember();
      page.addFamilyMember();
      expect(page.family.members.length).toBe(2);
      expect(page.family.members[0]!.id).not.toBe(page.family.members[1]!.id);
      page.removeFamilyMember(page.family.members[0]!);
      expect(page.family.members.length).toBe(1);
    });

    it('uses the typed profession when "Other" is chosen', () => {
      const page = fixture.componentInstance;
      page.addFamilyMember();
      const row = page.family.members[0]!;
      row.profession = 'Other';
      row.custom = '  Airline   pilot ';
      expect(page.professionOf(row)).toBe('Airline pilot');
      row.profession = 'Doctor';
      expect(page.professionOf(row)).toBe('Doctor');
    });

    it('asks for a profession on every row, and rejects duplicates', () => {
      const page = fixture.componentInstance;
      page.addFamilyMember();
      expect(page.validate('family')).toBe(false);
      expect(page.errors['family']).toContain('Choose a profession');

      page.family.members[0]!.profession = 'Doctor';
      expect(page.validate('family')).toBe(true);

      page.addFamilyMember();
      page.family.members[1]!.profession = 'Doctor';   // same relation (Father) + same profession
      expect(page.validate('family')).toBe(false);
      expect(page.errors['family']).toContain('twice');

      page.family.members[1]!.relation = 'Mother';
      expect(page.validate('family')).toBe(true);
    });

    it('an empty family section is valid, because the whole section is optional', () => {
      expect(fixture.componentInstance.validate('family')).toBe(true);
    });

    it('limits the number of family members', () => {
      const page = fixture.componentInstance;
      for (let i = 0; i < 15; i++) { page.addFamilyMember(); }
      expect(page.family.members.length).toBe(page.maxFamilyMembers);
      expect(page.errors['family']).toContain('up to');
    });
  });

  describe('uploads and the preferred-field list use the API, not the browser', () => {

    it('does not send a wrong photo type or an oversized photo to the server', async () => {
      const page = fixture.componentInstance;
      const upload = vi.spyOn(TestBed.inject(ProfileService), 'uploadPhoto');
      await page.onPhoto(pick(file('a.svg', 'image/svg+xml')));
      expect(page.errors['photo']).toContain('PNG, JPG or WebP');
      await page.onPhoto(pick(file('a.gif', 'image/gif')));
      expect(page.errors['photo']).toContain('PNG, JPG or WebP');
      await page.onPhoto(pick(file('big.png', 'image/png', 2 * 1024 * 1024 + 1)));
      expect(page.errors['photo']).toContain('2 MB');
      expect(upload).not.toHaveBeenCalled();
    });

    it('does not send a wrong marksheet type or an oversized marksheet to the server', async () => {
      const page = fixture.componentInstance;
      const upload = vi.spyOn(TestBed.inject(ProfileService), 'uploadMarksheet');
      await page.onMarksheet(pick(file('a.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')));
      expect(page.errors['marksheet']).toContain('PDF, PNG, JPG or WebP');
      await page.onMarksheet(pick(file('big.pdf', 'application/pdf', 5 * 1024 * 1024 + 1)));
      expect(page.errors['marksheet']).toContain('5 MB');
      expect(upload).not.toHaveBeenCalled();
    });

describe('auto-fill from marksheet (AI suggestion)', () => {
      const suggestion = (over: object = {}) => ({
        documentType: 'SSC', detectedLevel: 'High School', institution: 'BISE Lahore', program: 'Science',
        subjects: [{ name: 'Physics', obtained: 80, total: 100 }, { name: 'Maths', obtained: 90, total: 100 }],
        overall: { type: 'percentage', value: 85, total: null }, warnings: [], cached: false, ...over
      });
      const run = async (page: ProfilePage, s: object) => {
        const api = TestBed.inject(ProfileService);
        vi.spyOn(api, 'uploadMarksheet').mockResolvedValue({ academic: { marksheets: { 'High School': { name: 'm.pdf', size: 10, mimeType: 'application/pdf', uploadedAt: '' } } } } as never);
        const extract = vi.spyOn(api, 'extractMarksheet');
        'status' in s ? extract.mockRejectedValue(s) : extract.mockResolvedValue(s as never);
        page.academic.level = 'High School';
        await page.onMarksheet(pick(file('m.pdf', 'application/pdf')));
        return extract;
      };

      it('reads the marksheet right after upload and pre-fills empty fields without saving anything', async () => {
        const page = fixture.componentInstance;
        const save = vi.spyOn(TestBed.inject(ProfileService), 'saveAcademic');
        await run(page, suggestion());
        expect(page.subjects.map((r) => r.name)).toEqual(['Physics', 'Maths']);
        expect(page.academic.field).toBe('Science');
        expect(page.academic.institution).toBe('BISE Lahore');
        expect(page.academic.gradeType).toBe('percentage');
        expect(page.academic.gradeValue).toBe(85);
        expect(page.autofillShown?.tone).toBe('ok');
        expect(page.autofillShown?.message).toContain('press Save');
        expect(save).not.toHaveBeenCalled();
      });

      it('never overwrites what the student already typed, merges subjects by name, and can undo', async () => {
        const page = fixture.componentInstance;
        page.academic.level = 'High School';
        page.academic.field = 'Commerce'; page.academic.institution = 'My School'; page.academic.gradeValue = 70;
        page.subjectsByLevelForTest('High School', [{ id: 99, name: 'physics', obtained: 10, total: 100 }, { id: 98, name: 'Art', obtained: 50, total: 100 }]);
        await run(page, suggestion());
        expect(page.academic.field).toBe('Commerce');
        expect(page.academic.institution).toBe('My School');
        expect(page.academic.gradeValue).toBe(70);
        expect(page.subjects.map((r) => r.name)).toEqual(['physics', 'Art', 'Maths']);
        expect(page.subjects[0]!.obtained).toBe(80);
        page.undoAutofill();
        expect(page.subjects.map((r) => [r.name, r.obtained])).toEqual([['physics', 10], ['Art', 50]]);
        expect(page.autofillShown?.message).toContain('undone');
      });

      it('does not fill anything when the document is for another level', async () => {
        const page = fixture.componentInstance;
        await run(page, suggestion({ detectedLevel: 'Bachelor' }));
        expect(page.subjects.length).toBe(0);
        expect(page.academic.field).toBe('');
        expect(page.autofillShown?.tone).toBe('warn');
        expect(page.autofillShown?.message).toContain('Bachelor');
      });

      it('explains politely when AI is not set up or fails; the upload is still kept', async () => {
        const page = fixture.componentInstance;
        await run(page, { status: 503, error: { error: { code: 'AI_NOT_CONFIGURED', message: 'x' } } });
        expect(page.autofillShown?.message).toContain('not available yet');
        expect(page.marksheet?.name).toBe('m.pdf');
        await page.autoFill('High School', true);
        expect(page.autofillShown?.message).toContain('not available yet');
      });

      it('shows a manual-entry message for other failures', async () => {
        const page = fixture.componentInstance;
        await run(page, { status: 502, error: { error: { code: 'AI_FAILED', message: 'x' } } });
        expect(page.autofillShown?.tone).toBe('warn');
        expect(page.autofillShown?.message).toContain('enter the details');
      });
    });

    it('uploads a valid photo and shows it', async () => {
      const page = fixture.componentInstance;
      const api = TestBed.inject(ProfileService);
      vi.spyOn(api, 'uploadPhoto').mockResolvedValue({} as never);
      (URL as unknown as { createObjectURL: (f: unknown) => string }).createObjectURL = () => 'blob:photo-1';
      (URL as unknown as { revokeObjectURL: (u: string) => void }).revokeObjectURL = () => undefined;
      await page.onPhoto(pick(file('me.png', 'image/png')));
      expect(api.uploadPhoto).toHaveBeenCalledTimes(1);
      expect(page.photo).toBe('blob:photo-1');
      expect(page.errors['photo']).toBeUndefined();
    });

    it('shows the server message when an upload is refused', async () => {
      const page = fixture.componentInstance;
      vi.spyOn(TestBed.inject(ProfileService), 'uploadMarksheet').mockRejectedValue({ status: 400, error: { error: { message: 'Upload a PDF, PNG, JPG or WebP file.' } } });
      await page.onMarksheet(pick(file('fake.pdf', 'application/pdf')));
      expect(page.errors['marksheet']).toBe('Upload a PDF, PNG, JPG or WebP file.');
      expect(page.marksheetBusy).toBe(false);
    });

    it('keeps the preferred-field list in memory until the goals are saved (nothing in localStorage)', () => {
      const page = fixture.componentInstance;
      localStorage.removeItem('career-compass.custom-fields');
      page.fieldQuery = 'Space Architect';
      page.addCustomField();
      expect(page.customFields).toEqual(['Space Architect']);
      expect(localStorage.getItem('career-compass.custom-fields')).toBeNull();
    });
  });
});
