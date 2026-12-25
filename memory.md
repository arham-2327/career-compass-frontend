# Career Compass: project memory (single source of truth)

> Read this file first in every session. It records **what the project is, how it must work, what has been decided, and what is still open.**
> It is built from `AI_Career_Recommendation_System_FYP_Documentation_Updated.docx` (referred to as **"the Doc"**) plus the owner's later decisions (section 3). **Where they conflict, section 3 wins over the Doc.** Section 14 lists the Doc's errors and gaps and how each one is resolved here.
> Last updated: 2026-12-16.

---

## 1. Purpose

**AI-Based Student Course and Career Recommendation System** (app name in UI: *Career Compass*), a Final Year Project (FYP).

It helps students (primarily in Pakistan) decide **what career to pursue and what to learn next**. The student gives their academic background, marks, skills, interests, career goals and optionally a CV. The system measures their **interests** (RIASEC quiz) and **real skill strength** (AI-generated skill tests), then uses **Google Gemini** to produce:

- the **top 5 careers** with match %, explanation, job roles, required skills, salary/demand/scope (estimated) and **career videos**;
- **courses** for each career (title, platform, link, price, level, duration, skills covered);
- a **skill-gap analysis** (have / improve / missing / not enough information);
- a **personalised learning roadmap**;
- **Pakistani university and degree** suggestions.

Everything the AI says is **guidance, never a guarantee**. The UI must say so and mark uncertain facts as "Estimated".

Supporting features: bookmarks, course progress tracking, feedback/ratings, CV analyzer, dashboard, recommendation history, admin panel, and a **Recommendation Evaluation module** (Precision@5, Recall@5, NDCG@5 with expert ratings) to prove recommendation quality.

---

## 2. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Frontend | **Angular 21** (this repo), TypeScript 5.9, Vitest | App runs **without zone.js** (timers/async must trigger change detection: see section 12). Module-based pages (`standalone: false`), custom SCSS, hand-built SVG charts. Tailwind is installed but pages use their own SCSS (`src/app/student/_shell.scss`). No Angular Material / PrimeNG / Chart.js. |
| Backend | **Node.js + Express.js** (to be created, separate folder/repo) | Recommend TypeScript. |
| ORM | **Prisma** (decided) | MySQL provider. Use `prisma migrate`; seed with `prisma db seed`. |
| Database | **MySQL** | |
| AI | **Google Gemini API** | Called **only from the backend**; the key never reaches the browser. Use structured JSON output (response schema) and validate every response (zod). |

---

**Backend project:** `D:\wamp64\www\career-compass-backend` (separate git repo, remote `github.com/arham-2327/career-compass-backend`, branch `main`, **no commits yet**; nothing has been committed or pushed). Its own `README.md` has setup and the endpoint list.

**Backend status (2026-12-19), build step 1 done:**
- **TypeScript** (decided) + Express 5 + **Prisma 7.10.1** (MySQL through the `@prisma/adapter-mariadb` driver adapter; client generated into `src/generated/prisma`, git-ignored) + zod 4 + jsonwebtoken + bcryptjs + helmet + express-rate-limit; tests with Vitest + Supertest. `mysql2` and `nodemon` were removed (not needed).
- Database `career_compass` on WAMP MySQL 8.2 (`root`, empty password, `127.0.0.1:3306`). First migration `init_auth_profile_quiz` applied: `User`, `StudentProfile`, `AcademicRecord`, `ProfileSkill`, `Interest`, `QuizConfig`, `QuizStatement`, `QuizProgress`, `QuizResult`.
- Seeded: **30 RIASEC statements** (interleaved order) and the admin **`admin@web.com`**. The admin password is in the backend `.env` (`ADMIN_PASSWORD`, not committed). The seed never overwrites an existing password, so **after editing `ADMIN_PASSWORD` run `npm run admin:reset-password`** in the backend (it also logs out old sessions). Do not paste the password into chat or commit it.
- Working endpoints: `GET /api/health`, `POST /api/auth/register|login`, `GET /api/auth/me`, `GET /api/admin/ping` (admin guard). Bearer JWT (24h) with `tokenVersion` invalidation, bcrypt (12 rounds), per-IP rate limit on auth routes, CORS limited to `FRONTEND_ORIGIN`, one error shape `{ error: { message, code, details? } }`. Public registration can never create an admin. **19 tests pass**; `npm run build` + `npm start` verified.
- Known/accepted: `npm audit` reports 3 high items in the Prisma CLI's `effect` dependency (ReDoS, dev tooling only); the suggested fix downgrades Prisma to v6, so it is deliberately not applied. Revisit when Prisma publishes a patched 7.x.
- Not yet built: build step 3 onwards (section 16): quiz endpoints (`/api/quiz/*`, admin statement CRUD), Gemini client, skill tests, CV, recommendations, etc.

**Build step 2 done (2026-12-19): profile API + frontend connected to the backend**
- **Backend:** migration `profile_sections` (`MarksType` gained `MARKS`; `StudentProfile.marksTotal`; `AcademicRecord` is now `level / subject / obtained / total / sortOrder`). Module `src/modules/profile`: `GET /api/profile` returns everything the profile page needs plus which sections are complete (same rules as the UI) and the completion %; `PUT /api/profile/personal|academic|skills|interests|goals` (one per Save button, each returns the fresh profile). The user id always comes from the token. Skills are synced by name (case-insensitive): added, re-levelled or removed, and **`verifiedLevel`/`source` of a kept skill are never overwritten**. Academic subject rows are replaced as a whole. Vocabularies (education levels, job types, paths, 16 interest ids) are enforced in `profile.constants.ts`. **87 backend tests pass.**
- **Frontend (new `src/app/core/`):** `AuthService` (Bearer token in `localStorage` key `cc.auth.token`, `restore()` runs at app start through `provideAppInitializer`, login/register/logout), `authInterceptor` (adds the header to calls to `environment.apiUrl` only; a 401 while logged in logs out), `authGuard` / `guestGuard` / `adminGuard`. `environment.ts` (`apiUrl: http://localhost:4000/api`) and `environment.production.ts` (placeholder URL; wired with `fileReplacements` in `angular.json`). Student shell routes are behind `authGuard`; login/register behind `guestGuard`.
- **Shared styled dropdown `AppSelect`** (`src/app/shared/select/`, standalone, works with `ngModel`): options with icon/hint, optional search, keyboard support, `position: fixed` menu that flips upwards when there is no room. The family-background rows use it for Relation and Profession. Use it instead of a plain `<select>` for new student-side forms (the older selects were not migrated).
- **Profile page now has 6 steps (D24):** Personal, Academic, Skills, Interests, Career goals and the optional **Family background** (relation + profession rows with an "Other" free-text profession, influence cards, optional note, privacy note). The step is marked *Optional* and the completion bar / dashboard checklist still count only the 5 required sections.
- **Connected pages:** login/register (real errors, loading state), user menu (real name/email, real logout; the **notification bell stays with sample notices**, D21 amended), **Profile page** (loads from API, per-section save, field errors from the server, loading/error + Retry; **consent UI removed**, D1), **Dashboard** (name and the 5-item completion checklist come from the profile). `ProfileSkillsService` is now an in-memory cache filled by `AuthService.restore()/login` and updated after each profile save, so `RecommendationService` still reads skills synchronously (no more default Python/Communication skills).
- **Still local-only (browser) on purpose until later steps:** quiz progress/result, skill-test results, CV data, recommendations, bookmarks, course progress. **They are wiped on logout and on login** (`cc.rec.*`, `cc.quiz.*`, `cc.skilltest.*`, `cc.cv.*`, `cc.profile.*`, `career-compass.*`) so two accounts on one browser never see each other's leftovers. Remove these prefixes from `AuthService.LOCAL_DATA_PREFIXES` as each area moves to the backend.
- **Orphan pages:** `student/academics`, `student/skills`, `student/interests` (catalogue-style, hardcoded data) are **not in the sidebar** and duplicate sections of the Profile page (their routes still exist, the dashboard's "Manage" link and the skill-test "Go to my skills" link still point at `/student/skills`). They were deliberately **not** connected. Plan: delete them or point those links to `/student/profile`.
- **Profile page uploads:** the photo and the marksheet of each education level are uploaded to the API as soon as the file is chosen (type and size checked in the browser first, and again by the server); the saved photo is shown from a Blob URL; **View** opens the saved marksheet in a new tab. The "My fields" list is saved with **Save Career Goals** (no more localStorage).
- **Known issues:** (1) ~~`ng build` (production) failed on the CLI default budgets~~ **fixed 2026-12-19**: `angular.json` budgets are now realistic (initial 1.5 MB warn / 2.5 MB error; component style 40 kB warn / 70 kB error) because every student page embeds the shared `_shell.scss` (~13 kB). The production build passes with no warnings and the `environment.production.ts` replacement is verified (**set the real backend URL in `src/environments/environment.production.ts` before deploying**, it is a placeholder). Tech debt: moving the shared shell styles into one global stylesheet would cut the duplicated CSS, but it changes style scoping, so it was not done. (2) `ng test` is green now (11 files, 40 tests): the old scaffold specs were fixed (they declare `UserMenu`, `FormsModule` and `provideHttpClient()`), and admin specs were added. (3) After login an admin now lands on `/admin` (see section 18). (4) The marksheet and photo are not stored anywhere yet.
- **Verified:** `ng build --configuration development` passes; API flow checked with curl from the Angular origin (CORS preflight for PUT + `Authorization`); all five sections saved over HTTP reach 100% completion. **Not verified in a real browser** (browser automation was declined), so click through login → register → profile → dashboard once.

**Profile page API coverage (audited 2025-12-25): every field of the six steps is now saved by the backend.** Personal (name, phone, city; email is read-only), **profile photo**, academic (level, field, institution, result, subject marks per level, **marksheet per level**), skills, interests, career goals (+ **the student's own preferred fields**), family background. Before the audit the photo, the marksheets and the "My fields" list lived only in the browser.

**File upload rules (profile photo ≤ 2 MB: PNG/JPG/WebP; marksheet ≤ 5 MB: PDF/PNG/JPG/WebP):** multer keeps the file in memory; the server decides the type from the **file's first bytes** (never from its name or the browser's Content-Type; SVG/HTML/anything else is refused); the file is stored at `UPLOAD_DIR/<userId>/<48 random hex>.<ext>` (the user id always comes from the token, the level from a fixed slug list, so a path can never be steered); the original name is only kept for display, sanitised; a replacement is written first and the old file removed after the database row is saved; files are returned only to their owner with `nosniff`, `Content-Security-Policy: default-src 'none'; sandbox` and `Cache-Control: private`; uploads are rate-limited. The Angular app downloads them as Blobs with the Bearer token (an `<img src>` cannot send the token). **Not built yet:** deleting a whole account should also call `removeUserFiles(userId)` (`src/utils/fileStore.ts`); the database rows already cascade.

**IMPORTANT: MySQL storage engine.** A default WAMP MySQL creates **MyISAM** tables (`my.ini`: `default_storage_engine=MYISAM`), which ignore foreign keys and transactions. This was found on 2025-12-25: no foreign key existed, deleting a user left their data behind and multi-step saves were not atomic. Migration `use_innodb_and_foreign_keys` cleaned the orphan rows, converted the 11 app tables to InnoDB and added the 8 foreign keys. Rules from now on: (1) **every new migration that creates a table must also contain `ALTER TABLE ... ENGINE = InnoDB`** on a server whose default is MyISAM (or set `default_storage_engine=InnoDB` in `my.ini` and restart MySQL, recommended); (2) `src/config/dbIntegrity.test.ts` fails if any table is not InnoDB, if the foreign keys are missing, if cascade delete stops working or if a failed transaction is not rolled back; (3) the server prints a warning at start-up when a table is not InnoDB.

**Backend snapshot (as of 2026-12-19, updated 2025-12-25)**, everything that exists in `D:\wamp64\www\career-compass-backend`:

```
prisma/
  schema.prisma            11 models: User, StudentProfile, AcademicRecord, ProfileSkill, Interest, FamilyMember, UserFile,
                           QuizConfig, QuizStatement, QuizProgress, QuizResult  (+ enums Role, SkillLevel,
                           SkillSource, MarksType[PERCENTAGE|GPA|MARKS], RiasecType)
  migrations/              init_auth_profile_quiz, profile_sections, family_background, profile_files_and_custom_fields, use_innodb_and_foreign_keys
  seed.ts                  30 RIASEC statements (only into an empty table) + admin from ADMIN_EMAIL/ADMIN_PASSWORD
  reset-admin-password.ts  `npm run admin:reset-password`
prisma.config.ts           datasource from DATABASE_URL, seed command
src/
  config/        env.ts (zod-validated), prisma.ts (PrismaClient + @prisma/adapter-mariadb)
  middleware/    auth.ts (requireAuth, requireRole), validate.ts (validateBody), errorHandler.ts
  modules/       auth (register/login/me), profile (GET + 5 PUT), health, admin (only GET /ping so far)
  utils/httpError.ts   types/express.d.ts (req.user)
  app.ts (helmet, CORS allow-list, json 1mb, routers, 404 + error handler)   server.ts (graceful shutdown)
  generated/prisma/    generated client (git-ignored)
```

- **Endpoints now:** `GET /api/health`, `POST /api/auth/register|login`, `GET /api/auth/me`, `GET|PUT /api/profile[/personal|academic|skills|interests|goals|family]`, `PUT|GET|DELETE /api/profile/photo`, `PUT|GET|DELETE /api/profile/academic/marksheets/:level`, `GET /api/admin/ping`. Nothing else exists yet (no quiz, skill-test, CV, recommendation, bookmark, feedback, evaluation or admin-content endpoints). The Admin Panel UI (section 18) is **frontend-only with sample data** until those endpoints are built.
- **Environment (`.env`, never committed; `.env.example` is):** `NODE_ENV, PORT (4000), DATABASE_URL (mysql://root@127.0.0.1:3306/career_compass), JWT_SECRET, JWT_EXPIRES_IN (24h), FRONTEND_ORIGIN (http://localhost:4200), ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, UPLOAD_DIR (default `uploads`, git-ignored, never a public folder), GEMINI_API_KEY / GEMINI_MODEL_PRO / GEMINI_MODEL_FAST (empty until the Gemini step)`.
- **Commands (backend folder):** `npm run dev` (tsx watch), `npm run build` + `npm start`, `npm run typecheck`, `npm test` (Vitest + Supertest, 87 tests, uses the dev database and only touches `vitest-*` users), `npm run prisma:migrate|generate|seed|studio`, `npm run admin:reset-password`.
- **Security in place:** bcrypt (12 rounds), JWT Bearer with `tokenVersion`, role read from the DB (not the token), per-IP rate limit on register/login, helmet, CORS only for `FRONTEND_ORIGIN` (no credentials), one error shape `{ error: { message, code, details? } }`, validated bodies (zod), public registration can only create STUDENTs.
- **Git:** neither repo has a commit yet; nothing has been pushed.

---

## 3. Decisions made by the owner (these override the Doc)

| # | Decision |
|---|---|
| D1 | **No AI-consent modal / consent gating.** Remove the existing consent UI from the profile page ([profile.page.ts](src/app/student/profile/profile.page.ts), [profile.page.html](src/app/student/profile/profile.page.html), [profile.page.scss](src/app/student/profile/profile.page.scss)). *Do not confuse with the **AI disclaimer banner** required by Doc 10.1, which stays.* |
| D2 | **Prisma** is the ORM. |
| D3 | **Careers and courses come only from the AI.** Only what the AI suggests is shown. No manually curated career/course catalogue is the source of truth. |
| D4 | **RIASEC quiz statements live in the backend** (the initial 30 are seeded from code) and the student's answers are **sent to the backend, which scores them.** *(RIASEC is a self-report scale, so there is no "correct" answer; the backend computes the 0–100 type scores. The RIASEC type of each statement must stay hidden from the browser.)* **Updated by D13: the admin can edit the statements** (see D13 and 6.1). |
| D5 | **Skill-test questions are generated by the AI**, and **correctness is decided by the AI** (see 6.2 for how this is implemented safely). |
| D6 | **Recommendations (careers) are provided by the AI.** |
| D7 | **Courses are suggested by the AI.** |
| D8 | **Skill gap is determined by the AI.** |
| D9 | **Roadmap is generated by the AI.** |
| D10 | **Career video links are provided by the AI** (and validated by the backend, see 5.4). |
| D11 | **A course counts as completed only after the student passes its quiz** (added during frontend work). A course whose skill is already on the profile/CV but whose quiz is not passed shows **"Course done, but quiz pending"**. |
| D12 | The Doc is the base of the implementation. Implementation follows it, with the corrections in section 14. |
| D13 | **The admin CAN add, edit, delete and reorder Interest Quiz statements** (Doc 6.6, UC-24, "Manage Interest Quiz" page are **kept**). Rules in 6.1. *(Supersedes the earlier "hardcoded and read-only" idea.)* |
| D14 | **Skill-test checking confirmed:** the AI produces the answer key + explanation when it generates the questions; the backend stores the key server-side and compares the student's answers on submit. No live AI call per answer. |
| D15 | **Course quiz confirmed:** the quiz of a course is the **Skill Test of the course's primary skill** (one assessment system). **Pass mark = weighted score ≥ 40%** (Intermediate or above). |
| D16 | **The Recommendation Evaluation module is implemented exactly as written in the Doc (its section "5", renumbered 17 in this file's errata):** same tables, endpoints, 0–3 rating scale, relevance threshold ≥ 2, Precision@5 / Recall@5 / NDCG@5, admin-entered expert ratings, phased build. *(Supersedes the earlier "experts rate only the 5 recommended careers" idea, which would make Recall@5 meaningless.)* How the "eligible career candidate set" is built is in section 10. |
| D17 | **Match %:** use Gemini's number, validated by the backend (range 0–100, exactly 5 careers, unique, sorted). Add a deterministic RIASEC + verified-skill blend later only if scores look inconsistent. |
| D18 | **Admin scope for careers/courses:** review/deactivate AI content only; no manual creation. Interest Quiz management is kept (D13). |
| D19 | **Email verification and password reset are NOT required now** (out of v1). Registration + login + hashed passwords only. |
| D20 | **Universities are AI-suggested only; only what the AI suggests is shown** (same rule as careers and courses, D3). **No admin-maintained university table:** the Doc's "Manage Universities" page and UC-25 are removed. |
| D21 | **Notifications backend is out of scope for now** (no table, no API). *Amended 2026-12-19:* the owner asked for the **bell icon back in the header**, so the bell and its panel are kept as a UI element in `UserMenu` showing **3 hardcoded sample notices** (read state in `localStorage` key `cc.notifications.read`). They are not real; replace them when a notifications feature is built or remove the bell before the final demo. |
| D22 | **Gemini setup:** API key from Google AI Studio, kept only in the backend `.env`. Two model env vars: `GEMINI_MODEL_PRO` (careers, skill gap, roadmap, universities) and `GEMINI_MODEL_FAST` (skill-test/course-quiz questions, CV interpretation). Use **stable** model ids, not previews (check the AI Studio model list; ids change). Always structured JSON output + zod validation. **No Google Search grounding at first;** links are protected by the validation in 5.4. Grounding may be tried later for universities/courses only after the current Gemini docs confirm it works together with structured output. |
| D23 | **Login uses `Authorization: Bearer <JWT>`** because the Angular frontend and the Express backend are deployed as **two separate projects on two different domains** (cookies would need `SameSite=None` plus CSRF tokens). Details in section 9. |
| D24 | **Family background is part of the student profile (added 2026-12-19).** An **optional** 6th profile step lists what family members do (relation + profession, e.g. Father · Engineer, Mother · Doctor), how much family expectations influence the student (Low/Medium/High) and a short free note. It is sent to Gemini together with the profile, interests, skills and quiz results so recommendations can take the student's background into account. **Rules:** only the profession is stored, never names; the step never counts towards the completion %; the AI must treat it as a **weak contextual signal, never a filter** (it must not remove careers because of it, and its explanation should say when it used it). |

---

## 4. Actors and student journey

**Student** (primary) and **Admin**. No separate expert login in v1: the admin records expert ratings.

Student journey (the order the UI guides them through):

1. Register / log in.
2. **Profile**: personal info, academic info and marks, skills (with self-declared level), interests, career goals, and *(optional)* **family background** (the professions of family members, D24).
3. **Interest Quiz** (30 RIASEC statements, auto-save + resume, review, submit) → interest profile (0–100 per type).
4. **Skill Tests** for the skills listed in the profile (AI MCQs, timed) → score, answer review, **verified skill level**.
5. *(Optional)* **CV upload** → extracted skills/education/etc. → student reviews and confirms → merged into the profile.
6. **Generate Recommendations** (enabled only when the minimum data exists).
7. View **top 5 careers**, career details (+ videos), courses, skill gap, roadmap, universities.
8. Bookmark careers/courses, track course progress, take course quizzes, tick roadmap steps, give feedback.
9. Dashboard summarises everything; History lists past runs.

Minimum data to generate (Doc 10.4 "enabled only when minimum required data is available"): **profile with at least 3 skills + completed Interest Quiz.** Skill tests and CV improve accuracy but are not blocking. *(Matches current frontend `RecommendationService.status()`.)*

---

## 5. AI workflow (backend)

### 5.1 Principle
**The AI proposes; the backend validates, stores and enforces.** Anything numeric that must be reproducible (timers, scoring arithmetic, metrics, thresholds) is computed by the backend, not the AI. The Doc says the same: *"AI-generated information is treated as guidance… the backend must validate response formats and prevent unsupported or fabricated facts"* and *"Gemini API will not be used to calculate [evaluation] metrics."*

### 5.2 Inputs sent to Gemini (minimise personal data)
Send facts, **not identity**: no name, email, phone. Send: education level/degree/field, marks/GPA, self-declared skills + levels, **verified skill levels** (from skill tests), CV-extracted data (skills, education, certifications, projects, experience), interests, **RIASEC scores (0–100 per type)**, career goals/preferences, **family background** (list of `relation: profession` such as `Father: Engineer`, the influence level and the note; **no names**; D24), and (for universities) city/budget/field preferences.

### 5.3 Generation pipeline (`POST /api/recommendations/generate`)
1. Collect and validate inputs; reject with a clear error if the minimum data is missing.
2. **Stage A: careers.** Gemini returns exactly 5 careers: `name`, `field`, `matchPercentage`, `explanation`, `jobRoles[]`, `requiredSkills[{name, type: technical|soft, importance}]`, `learningDirection`, `salaryRange` (+ `estimated: true`), `demand`, `futureScope`.
3. **Stage B: per career, in parallel** (keeps each response small and timeouts manageable): `courses[]`, `skillGap{have, improve, missing, unknown}`, `roadmap[]`, `videos[]`.
4. Backend **validates** (zod): exactly 5 careers, unique names, `0 ≤ match ≤ 100`, required fields present, enums valid, URLs well-formed. On invalid output: **retry once**, then fail with a friendly error and a Retry button (frontend already has this state).
5. **Normalise and sort** by match, assign `rank` 1–5.
6. **Verify links** (5.4), then **persist** the whole run in one transaction.
7. Return the run to the frontend.

Cross-checks the backend applies to the AI's skill gap (AI decides, backend prevents contradictions):
- A skill with a **verified skill test level** must not be `missing`. Beginner → `improve`; Intermediate/Advanced → `have`.
- Source reliability order: **skill test > self-declared profile > CV only.** CV-only or self-declared-only skills are marked `have` but flagged **"not verified"** (this is the "quiz pending" idea).
- Skills the AI cannot judge go to **`unknown` ("Not enough information")**, never silently `missing`.

**Prompt rule for family background (D24):** tell Gemini it is *optional context about the student's environment, to be used only as a weak signal*. It may raise awareness of related fields or note that a family expectation differs from the student's own interests, but it must **not** exclude, down-rank or force a career because of a family member's job, and the student's own interests, verified skills and goals always outweigh it. When the signal is used, the career's "why this suits you" text should say so. Treat the free note as untrusted text (prompt-injection hygiene, 5.5).

### 5.4 Link validation (videos and courses)
LLMs invent URLs, so **no AI link is shown unchecked.**
- **YouTube:** extract the video id, then check `https://www.youtube.com/oembed?url=…`. Drop the video if it does not resolve. (The old hardcoded `career-videos.ts` was verified the same way.)
- **Courses:** URL must be `https`, on an allow-list of platforms (Coursera, Udemy, YouTube, edX, Khan Academy, freeCodeCamp, Google/Microsoft Learn, etc.; "Other" allowed but flagged), and respond 2xx/3xx to a HEAD/GET with timeout. If it fails, drop the item or mark `linkVerified=false`.
- Show prices/durations/availability as "may change on the external platform" (Doc 6.4, 10.4).
- *Option to evaluate when implementing:* Gemini's Google Search grounding tool, which returns real sources (check current availability and pricing in the Gemini docs first).

### 5.5 AI operations (missing from the Doc, required)
- Model name, API key, timeouts, retry count in **environment variables**; prompts versioned in code (`promptVersion` stored with each run).
- Store `rawResponse` JSON of every run for audit and evaluation.
- **Rate-limit AI endpoints per user** (cost control) and cache where safe (e.g. skill-test question sets).
- Treat all user-provided text (skills, goals, CV text) as **untrusted**; sanitise and delimit it in prompts to resist prompt injection.
- Log AI latency/failures; never log API keys or personal data.

---

## 6. Assessments

### 6.1 Interest Quiz (RIASEC): decision D4
- **30 statements, 5 per type** (R, I, A, S, E, C), shown **one at a time, in a fixed mixed order**; the type of a statement is **never sent to the browser**.
- Scale 1–5 (Strongly disagree … Strongly agree).
- Backend: `GET /api/quiz/statements` returns `{id, text}` only. `PUT /api/quiz/progress` auto-saves answers (resume later). `POST /api/quiz/submit` takes all 30 answers, **the backend computes** each type's score: `sum(5 answers) → 0–100` (`(sum − 5) / 20 × 100`), stores it, returns the profile (top types, description, strengths, example careers).
- The first 30 statements come from a Prisma **seed file**; after seeding they are **normal database rows that the admin manages** (D13: Admin → *Manage Interest Quiz*: add, edit, delete, reorder, activate/deactivate; Doc 10.5).
- **Admin rules (enforced by the backend, not only by the UI):**
  - Exactly **5 active statements per RIASEC type = 30 total** are required for the quiz to be served. The score formula `(sum − 5) / 20 × 100` depends on 5 answers per type.
  - The page shows a counter per type; **deleting/deactivating a statement that would leave a type below 5 is blocked, or allowed only as a draft that cannot be published** (Doc 10.5 asks for a warning, we enforce it).
  - Statement text and type only; the answer scale is fixed (1–5), so no options are entered. Validate length, non-empty, no duplicates.
  - The type is shown **only in the admin UI**, never in student responses.
- **Versioning:** keep a `quizVersion` that increases when the active set changes. Saved results store the version and scores they were computed with (old results are never recalculated). A student's **in-progress answers** are keyed by statement id and the quiz version; if the version changed since they started, tell them the quiz was updated and restart it.
- Result is career guidance only, **not a psychological diagnosis** (show on result page).
- Current frontend: the 30 statements and their categories are in `quiz.service.ts` (`BANK`); they must move to the backend.

### 6.2 Skill Test: decision D5
- Offered **only for skills in the student's profile** (CV-confirmed skills are merged into the profile, so they are testable too).
- **Generation:** `POST /api/skill-tests/start {skillId}` → backend asks Gemini for MCQs in three difficulties with options, **the correct option** and an **explanation**. Backend validates (valid format, 4 options, exactly one correct, explanation present: NFR-15), then **stores the full question set including the answer key on the server** in an `attempt` row with `startedAt` / `expiresAt`, and returns the questions **without** answers or explanations.
- **Checking:** the **AI decides what is correct at generation time** (the answer key it produced). At submission the backend compares the student's choices with that stored key. *This is how D5 is implemented: the AI is the authority on correctness, but a live second AI call per answer is not used (cost, latency, nondeterminism).* (Confirmed as D14.) An optional second Gemini pass can cross-check the key before storing it if question errors appear in testing.
- **Timer enforced on the backend** (NFR-15): reject/auto-close submissions after `expiresAt` (+ small grace). Frontend timer is cosmetic. Frontend currently uses 1 minute per question.
- **Scoring:** Easy = 1, Medium = 2, Hard = 3 points. `weighted% = points earned / max points × 100`.
- **Levels (config, defaults taken from the current frontend):** `< 40%` Beginner, `40–74%` Intermediate, `≥ 75%` Advanced.
- **Size (config default):** 9 questions = 3 Easy + 3 Medium + 3 Hard (max 18 points), 1 minute per question → 9 minutes.
- Result: score, weighted points, percent, level, **answer review with explanations**, and "Update Profile Skill Level" (copies the verified level to the profile skill; the self-declared level is kept separately).
- Quick estimate, **not a certificate** (show on result page).
- Any skill name must work (not only Python/JS/SQL/Data Analysis as in the current mock). Normalise names (`js` → JavaScript) and cache question sets per skill+level so retakes do not always cost an AI call. Retake = new attempt; keep history.

### 6.3 How they combine
Interest profile + verified skills + optional CV (+ academics, goals) → recommendations (Doc 6.2.3). The match % is **estimated alignment, not a job guarantee**.

---

## 7. Careers, courses, skill gap, roadmap, videos (all AI: D3, D6–D10)

**Careers (top 5)**: fields in 5.3. Persisted as `Career` rows (unique by normalised name) so bookmarks, evaluation and history can reference them. They are created by the AI pipeline only.

**Courses** (Doc 6.4): `title, platform, url, price (FREE|PAID), level, duration, skillsCovered[], category`. Linked to the career and to the skill each course covers.

**Course status model (D11, extends Doc 7.6):**

| Status | Meaning |
|---|---|
| `NOT_STARTED` | Student does not have the skill and has not started. |
| `IN_PROGRESS` | Student pressed *Start*. |
| `QUIZ_PENDING` (**derived**, "Course done, but quiz pending") | Skill already on profile/CV but quiz not passed. |
| `COMPLETED` | Student **passed the course quiz.** |

- **Course quiz = the Skill Test of the course's primary skill** (same AI generation, backend-checked engine as 6.2, so there is one assessment system, not two). Pass rule (D15, config `COURSE_PASS_PERCENT=40`): weighted ≥ 40% (Intermediate or above).
- Passing completes the course **and** records the verified skill level, which feeds skill-gap, roadmap and future recommendations (a skill mastered for one career counts for every career).
- Only `COMPLETED` is stored as final; `QUIZ_PENDING` is computed at read time.

**Skill gap (Doc 7.1 + UI 10.4):** four groups: **Have**, **Improve** (weak), **Missing**, **Not enough information.** Each missing/weak skill lists suggested courses. Dashboard counts: possessed / weak / missing. Skills confirmed by a test outrank self-reported ones.

**Roadmap (Doc 7.2):** ordered steps (Month 1, Month 2, …), each with title, skills covered, recommended courses/projects. The student can **tick steps done** (stored per user+career); progress % = done / total. Regenerate button re-runs Stage B for that career.

**Career videos (D10, new):** 3 per career (kinds: *Day in the life*, *How to get started*, *Overview*) validated per 5.4. Shown on the Career Details page and recommendation cards. Replace `src/app/student/recommendations/career-videos.ts`.

**Universities (Doc 7.3):** Pakistani universities and degree programs matched to marks, field, city, budget. **Merit/fee are always "Estimated, verify on the official website."** **Source: Gemini only (D20)**, with these safeguards because universities and their fees are easy to fabricate:
- Request structured output: `universityName, degreeProgram, city, meritOrEligibility (estimated), feeRange (estimated), admissionRequirements, officialWebsite, whyItFits`.
- Backend validates the shape and drops duplicates; checks the `officialWebsite` is `https` and responds (HEAD/GET with timeout); **flags (does not hide) entries whose domain does not look like a Pakistani university domain** (e.g. not `*.edu.pk`) as "unverified".
- Show merit, fee and admission info with the **"Estimated" label** and the disclaimer from Doc 10.4 (merit/fees change every year; verify on the official website; admission is not guaranteed).
- Results are generated on request from the profile/preferences (field, marks, city, budget) and **stored** with the run so they stay stable and can be bookmarked.

---

## 8. Data model outline (Prisma). Names to align when the schema is written

```
User(id, name, email*, passwordHash, role STUDENT|ADMIN, createdAt)
StudentProfile(userId*, phone, city, educationLevel, degree, institution, marksType, marksValue, marksTotal, careerGoals, preferredField, jobType, studyWorkPref, familyInfluence LOW|MEDIUM|HIGH?, familyNote, customFields JSON [the student's own preferred fields])
AcademicRecord(id, userId, course/subject, grade/marks, term…)
ProfileSkill(id, userId, name, declaredLevel, verifiedLevel?, source PROFILE|CV, verifiedAt?)
Interest(id, userId, label)
UserFile(id, userId, kind PHOTO|MARKSHEET, level ''|education level, originalName, mimeType, size, storedName)   -- unique(userId, kind, level): one photo + one marksheet per level; bytes on disk, not in MySQL
FamilyMember(id, userId, relation FATHER|MOTHER|BROTHER|SISTER|UNCLE|AUNT|GRANDFATHER|GRANDMOTHER|OTHER, profession, sortOrder)   -- optional, professions only (D24)
QuizStatement(id, text, type R|I|A|S|E|C, order, active)    -- seeded first, then admin-managed (D13)
QuizProgress(userId*, quizVersion, answers JSON keyed by statementId, updatedAt)
QuizResult(id, userId, quizVersion, scores JSON, completedAt)  -- keep history; never recalculated
SkillTestAttempt(id, userId, skill, questions JSON incl. answerKey, startedAt, expiresAt, submittedAt?, answers JSON?, points, maxPoints, percent, level, status)
CvUpload(id, userId, fileRef, extracted JSON, confirmedAt?)  -- file retention policy: see 13
RecommendationRun(id, userId, createdAt, promptVersion, inputSnapshot JSON, rawResponse JSON)
RecommendationItem(id, runId, careerId, rank, matchPercentage, explanation, skillGap JSON, roadmap JSON)
Career(id, normalizedName*, name, field, description, jobRoles JSON, skills JSON, salaryRange, demand, futureScope, source AI|EVALUATION, active)   -- EVALUATION rows are never shown to students
CareerVideo(id, careerId, youtubeId, title, channel?, kind, verifiedAt)
Course(id, careerId?, title, platform, url, price, level, duration, skills JSON, category, linkVerified)
CourseProgress(userId, courseId, status NOT_STARTED|IN_PROGRESS|COMPLETED, completedAt?)   -- QUIZ_PENDING derived
RoadmapProgress(userId, runItemId, stepKey, doneAt)
Bookmark(userId, type CAREER|COURSE, targetId)              -- unique(userId,type,targetId)
Feedback(id, userId, runId?, itemId?, careerId?, stars 1-5, helpful?, comment, createdAt)   -- reused by evaluation
UniversityRecommendation(id, userId, runId?, filters JSON, items JSON, createdAt)   -- AI output stored as generated (D20); no University master table
-- Evaluation module (Doc 5.8)
EvaluationCase(id, studentId, recommendationRunId, status PENDING|IN_PROGRESS|COMPLETED, createdAt, completedAt?)
EvaluationCaseCareer(id, caseId, careerId, finalRelevanceRating?, isRelevant?)
ExpertCareerReview(id, caseCareerId, expertId?, expertName, relevanceRating 0-3, comments?, createdAt)
EvaluationResult(id, caseId, precisionAt5, recallAt5, ndcgAt5, relevantCount, relevantInTop5, calculatedAt)
```
Index/unique where it matters: `User.email`, `Career.normalizedName`, bookmarks, `(userId, skill)` for profile skills. Use transactions when saving a run. Keep original runs immutable (NFR-17).

---

## 9. API outline (REST, JSON, `/api`)

- **Auth:** `POST /auth/register`, `/auth/login`, `/auth/logout`, `GET /auth/me`. **Bearer-token auth (D23):** login returns a signed JWT (`sub` = user id, `role`, expiry) and the client sends `Authorization: Bearer <token>` on every request; bcrypt hashing (NFR-04); no cookies, no CSRF token needed.
  - **Token lifetime:** one access token, about **24 hours** (`JWT_EXPIRES_IN`), secret in `JWT_SECRET`. No refresh token and no password reset in v1 (D19); when it expires the user logs in again. Logout is client-side (discard the token); optional `tokenVersion` on `User` to invalidate old tokens (e.g. after password change or account deletion).
  - **Backend:** `requireAuth` middleware verifies the token and loads the user; `requireRole('ADMIN')` guards admin routes (TC-41). CORS allow-list from `FRONTEND_ORIGIN` env (the Angular domain), allowed header `Authorization`, **no `credentials`**.
  - **Frontend:** add `provideHttpClient(withInterceptors([...]))`; an interceptor adds the header and, on **401**, clears the token and redirects to `/login`; `environment.apiUrl` holds the backend domain; route guards for student/admin; store the token in `localStorage` (or `sessionStorage`) under one key. Because it is readable by JavaScript, keep a strict CSP, never render raw HTML from the API or AI (Angular escapes by default; do not use `innerHTML`/`bypassSecurityTrust*`), and keep the 24-hour expiry. Roles `STUDENT` / `ADMIN` enforced by middleware.
- **Profile:** `GET/PUT /profile`, `/profile/academics`, `/profile/skills` (CRUD), `/profile/interests`, `/profile/goals`, `PUT /profile/family` (optional); **uploads:** `PUT|GET|DELETE /profile/photo` and `PUT|GET|DELETE /profile/academic/marksheets/:level` (`:level` = `high-school|intermediate|diploma|bachelor|master|phd`); completion % computed server-side over the 5 required sections (family is excluded). `PUT /profile/goals` also carries `customFields` (the student's own preferred fields; left out = unchanged).
- **Interest quiz:** `GET /quiz/statements`, `GET/PUT /quiz/progress`, `POST /quiz/submit`, `GET /quiz/result`.
- **Skill tests:** `GET /skill-tests` (skills + status + level), `POST /skill-tests/:skillId/start`, `POST /skill-tests/attempts/:id/submit`, `GET /skill-tests/attempts/:id/result`.
- **CV:** `POST /cv` (multer, PDF/DOCX, size limit) → extraction; `GET /cv`; `PUT /cv/confirm` (merge into profile).
- **Recommendations:** `POST /recommendations/generate`, `GET /recommendations/current`, `GET /recommendations/history`, `GET /recommendations/:runId`, `POST /recommendations/:runId/items/:id/regenerate-roadmap`.
- **Careers & courses:** `GET /careers/:id` (details + videos + courses), `GET /courses` (search/filter: free/paid, level, duration, platform, category; paginated), `GET /skill-gap/:careerId`, `GET /roadmap/:careerId`.
- **Learning:** `PUT /courses/:id/status`, `POST /courses/:id/quiz/start|submit` (delegates to skill-test engine), `PUT /roadmap/:itemId/steps/:stepKey`.
- **Saved & feedback:** `GET/POST/DELETE /bookmarks`, `POST /feedback`.
- **Universities (AI, D20):** `POST /universities/recommend {field?, marks?, city?, budget?}` (calls Gemini, validates, stores, returns) and `GET /universities/recommendations` (latest stored).
- **Dashboard:** `GET /dashboard`, one aggregated call (profile completion, top matches, RIASEC, course stats, skill-gap counts, roadmap progress, bookmarks, history).
- **Admin:** user/content stats, feedback list, AI-content review (view/deactivate careers & courses), **Interest Quiz statements CRUD + reorder + per-type counts** (`GET/POST /admin/quiz/statements`, `PUT/DELETE /admin/quiz/statements/:id`, `PUT /admin/quiz/statements/reorder`), and the **evaluation endpoints** exactly as in Doc 5.9: `GET/POST /admin/evaluations`, `GET /admin/evaluations/:id`, `POST …/:id/careers`, `POST …/:id/reviews`, `POST …/:id/calculate`, `GET …/:id/results`, `GET /admin/evaluations/summary`, `GET /admin/evaluations/feedback`. **All require admin auth** (TC-41).

Cross-cutting: zod validation, central error handler with one error shape, `helmet`, CORS for the Angular origin, rate limiting (login + AI), pagination, request IDs.

---

## 10. Recommendation Evaluation module (Doc section "5", renumbered 17 in section 14)

- Lives in the **Admin panel**. Admin records ratings from experts (no expert login in v1).
- Flow (as in the Doc, D16): create evaluation case from a student's stored run → **define the eligible candidate set** (below) → experts rate **every candidate** **0–3** (0 Not relevant, 1 Slightly, 2 Moderately, 3 Highly) **without seeing the match %** → ratings aggregated (default **mean**, configurable) → **relevant = final rating ≥ 2** → metrics computed by the backend.
- **Precision@5** = relevant in top 5 / 5. **Recall@5** = relevant in top 5 / total relevant in candidate set. **NDCG@5** = DCG@5 / IDCG@5 with `DCG = Σ (2^rel_i − 1) / log2(i + 1)` using the 0–3 ratings; IDCG from the candidate set sorted by rating.
- Refuse or flag calculation when ground truth is incomplete (TC-38, NFR-23). Report **mean** P/R/NDCG across cases and state number of profiles and candidate-set size. **Never present planned numbers as achieved results** (Doc 5.15).
- Target dataset ≈ 20–30 profiles, 2–3 experts each. Student usefulness ratings (1–5) are collected by the normal feedback component and reported **separately** from the metrics.
- **Eligible candidate set (Doc 5.4, API `POST /api/admin/evaluations/:id/careers` "Add eligible careers to an evaluation case"):**
  - Creating a case **automatically adds the 5 recommended careers** of that run to `EvaluationCaseCareer`.
  - The admin then **adds more eligible careers** to reach a clearly defined pool. Source of extra careers: the `Career` table (every career the AI has ever produced for any student); if an expert wants a career that is not there, the admin can type a name, which creates an **evaluation-only `Career`** row (`source = EVALUATION`, hidden from students, so D3 "students only see AI-suggested content" still holds).
  - The backend **blocks metric calculation until the pool has at least `EVAL_MIN_POOL` careers** (default **10**, configurable) and **every candidate has at least one expert rating** (TC-38, NFR-23). The reported Recall@5 and NDCG@5 apply to **that pool only**, and the report states the pool size (Doc 5.4, 5.15).
  - Experts must be able to rate all candidates **without seeing the match %** or the system's rank.
  - Division guards: no relevant career in the pool (none rated ≥ 2) → Recall is `null`; NDCG is `null` only when the ideal DCG is 0 (every rating is 0). Never `NaN` and never 1 by default. (Implemented in `src/app/admin/shared/evaluation-metrics.ts` and covered by the Doc's worked examples in its spec.)
  - Why not "only the 5 recommended": it would make Recall@5 always 1.0 and NDCG@5 ordering-only, which the Doc warns against.
- Build in phases: (1) cases + expert rating UI, (2) the three metrics, (3) student-feedback analysis + charts.

---

## 11. Admin panel (after D3/D13: careers/courses become review-only; quiz management stays, see 14 E5/E6)

Pages: Admin Dashboard (counts + charts), **AI Content Review** (replaces "Manage Careers/Courses": list, search, **deactivate/hide** bad AI items; no manual creation), **Manage Interest Quiz** (kept, D13: statements with RIASEC type, status, actions, per-type counter 5/5, add/edit/reorder/delete with the safety rules in 6.1), Feedback & Analytics, **Recommendation Evaluation** (overview, cases, expert evaluation, results, student feedback analysis, reports). First admin account is created by a seed script (no public admin registration).

---

## 12. Frontend state (this repo) and what changes

**Built (Angular 21, all data currently mock/`localStorage`):** landing, login, register (auth pages look done but no real auth/guards), student shell + sidebar, **dashboard**, profile, academics, skills, interests, RIASEC quiz + result, skill test (4 skills hardcoded), CV page, generate recommendations, recommendations page, history, bookmarks.

**Routes are prefixed `/student/...`** (e.g. `/student/dashboard`, `/student/quiz`, `/student/skill-test`, `/student/generate`, `/student/recommendations`, `/student/recommendations/history`, `/student/bookmarks`, `/student/cv`, `/student/profile`, `/student/academics`, `/student/skills`, `/student/interests`). The Doc's page map uses unprefixed routes; keep the frontend's prefix and treat the Doc map as logical names.

**Dashboard (done recently):** profile completion, quick actions, top matches, RIASEC radar, bookmarks, **"Your plan for" career chips** (all 5 recommended careers; bookmarked ones show an icon) driving **Course progress (donut + course list), Skill-gap (Have/Missing + chips), Roadmap (tickable steps) and Suggested courses (Start / Take quiz)**; course quiz modal (pass = 2 of 3, sample questions, answers currently in the browser).

**`localStorage` keys that must become API calls** (service → endpoint area):
`cc.rec.history`, `cc.rec.bookmarks`, `cc.rec.ratings`, `cc.rec.roadmap`, `cc.rec.courses`, `cc.rec.completedCourses`, `cc.rec.courseQuiz`, `cc.quiz.progress`, `cc.quiz.result`, `cc.skilltest.results`, `cc.profile.skills`, CV data (`cv.service.ts`), `career-compass.custom-fields`.
"INTEGRATION POINT" comments in `recommendation.service.ts`, `cv.service.ts`, `skill-test.service.ts` mark where HTTP calls go.

**To remove / replace in the frontend**
- Consent UI (D1).
- `CATALOG`, `SKILL_COURSES` and `buildSampleRun` in `recommendation.service.ts`; `course-quizzes.ts` (answers must not live in the browser); `BANK` in `skill-test.service.ts`; quiz `BANK`/category mapping in `quiz.service.ts`; `career-videos.ts`; hardcoded dashboard sample data (student name "Alex Morgan", RIASEC scores, `history` list, `savedCourses`-style leftovers); hardcoded notification badge.
- Course quiz: switch to the skill-test engine (6.2) and server-side checking.
- Skill gap: add the **Improve** and **Not enough information** groups (frontend currently shows only Possessed/Missing).

**Pages the Doc requires that do not exist yet:** Career Details (with videos), Course Explorer (search/filters), Skill-Gap page, Roadmap page, University Recommendations, My Learning, Feedback component UI, 404/403 pages, route guards (student/admin), **entire Admin panel**, password strength + toasts + confirm dialogs where missing.

**Frontend coding notes:** no zone.js (call `ChangeDetectorRef.markForCheck()` after timers/async or use signals); pages are module-based with their own `*.module.ts` and routing modules; shared look in `src/app/student/_shell.scss`; Material Icons ligatures for icons; colours: brown ink `$ink`, olive green `$green`, gold `$gold`, cream `$bg` (avoid adding blue).

---

## 13. Non-functional and security requirements (Doc 12 + additions)

Hash passwords (bcrypt/argon2); HTTPS; Bearer JWT with a 24-hour expiry (D23); role checks on every admin route; input validation everywhere; parameterised queries (Prisma); CV upload: type/size limits, virus-safe handling, stored outside web root, **retention + delete-my-data** path (NFR-05); graceful handling of AI failure (NFR-06); recommendation and test records immutable once saved; DB backups (NFR-14); timestamps consistent (UTC); AI transparency banner on every AI page (NFR-11); estimated values labelled (NFR-12). Add: account deletion and audit of AI calls. (Password reset / email verification are **deferred**, D19.)

---

## 14. Errata: corrections and additions to the Doc

The `.docx` itself has **not** been edited; these are the amendments to apply to it (a revised copy can be generated on request).

| ID | Where in Doc | Problem | Resolution (used by this project) |
|---|---|---|---|
| E1 | Evaluation module | Numbered **"5."** after Section 16; clashes with Section 5 (Target Users). Sub-sections 5.1–5.18 and "Section 5.x" refs | Renumber to **17** (17.1–17.18). |
| E2 | Section 7 | Subsection **7.4 missing** (7.3 → 7.5) | Renumber 7.5–7.9 → 7.4–7.8 (or restore 7.4). |
| E3 | Section 11 table | Empty row between FR-14 and FR-15 | Delete the empty row. |
| E4 | Section 13 | UC-27–29 listed before admin UC-21–26; UC ids out of order; UC-30–34 only in the evaluation section | Order UC-01…UC-34 sequentially; merge UC tables. |
| E5 | 4.1, 6.6, 5.2, FR-11, UC-22/23, 10.5 | **Contradiction:** admin "adds/edits/deletes careers and courses" vs 4.2 ("no manually maintained skill-mapping knowledge base", admin "does not manually create AI-generated career/course mappings") and D3 | Careers/courses are **AI-only.** Admin = **review/deactivate** AI content. Update FR-11, UC-22, UC-23, section 6.6, 10.5 ("Manage Careers/Courses" → "AI Content Review"). |
| E6 | 4.1, 5.2, 6.6, FR-11, UC-24, 10.5 | Admin manages Interest Quiz statements (Doc is consistent here) | **Kept (D13).** The Doc is correct; only additions are needed: enforce 5-per-type on the backend (not just a warning), add quiz **versioning** so edits do not corrupt saved results or in-progress attempts, and keep the statement's RIASEC type hidden from students. |
| E7 | 6.2.2, FR-24–27, NFR-15 | Does not say who decides correctness | State: **AI produces the answer key + explanation at generation time; backend stores it server-side, enforces the timer and computes the weighted score** (6.2). |
| E8 | 7.3 vs 10.4 vs 10.5 | University fields differ: 7.3 and admin form list name/program/city; the page shows merit, fee, admission requirements, website | **Decided (D20):** universities are AI-only. Use the full UI field list (university, degree program, city, merit/eligibility, fee, admission requirements, website), label merit/fee "Estimated", and **delete** the admin "Manage Universities" page, UC-25 and the admin university fields from the Doc (4.1, 5.2, 6.6, 10.5, FR-11). |
| E9 | Section 8 step "calculates or validates the match scores" | Ambiguous | Gemini returns the match; backend **validates range, uniqueness, ordering** (and may blend with a deterministic RIASEC+skill fit, O4). |
| E10 | 5.2–5.6 (evaluation) | "approved ratings" implies an approval step that does not exist | Say "aggregated expert ratings". |
| E11 | 5.4 | Aggregation "average or median" undecided | **Mean**, configurable (E.g. `EVAL_AGGREGATION=mean`). |
| E12 | 5.4/5.6 | "Eligible career candidate set" undefined when careers are AI-generated | **Decided (D16):** the Doc's evaluation design is kept as written. The 5 recommended careers are added automatically; the admin adds more eligible careers through the Doc's own `POST /api/admin/evaluations/:id/careers` endpoint (from careers the AI has produced, or evaluation-only careers hidden from students) until the pool reaches `EVAL_MIN_POOL` (default 10). Amend 5.4 to name this procedure and the minimum pool size. |
| E13 | 6.2.2 | Number of questions, time limit, level cut-offs left "to be fixed" | Defaults set in 6.2 (9 questions, 3/3/3, 1 min/question, 40%/75%); stored as config. |
| E14 | Not in Doc | No consent feature in the Doc; frontend had one | D1: remove it. Keep the **AI disclaimer banner** (10.1). |
| E15 | 6.5, 10.4 | No career videos | Add "Career videos" section to Career Details, a functional requirement, and AI-provided validated links (5.4). |
| E16 | 7.6, 10.4 My Learning | Status is a free dropdown (Not Started/In Progress/Completed) | D11: **Completed requires passing the course quiz**; add derived "Course done, but quiz pending". Add FRs. |
| E17 | 7.1 vs 10.4 | Skill-gap has 3 groups in 7.1 and 4 in the UI; dashboard counts 3 | Use **4 groups** everywhere (Have / Improve / Missing / Not enough information). |
| E18 | 10.2 | Route names differ from the real app | Real routes use `/student/` prefix. |
| E19 | 10.1 | Recommends Angular Material/PrimeNG, Chart.js | App is custom SCSS with hand-built SVG charts; libraries are optional. Admin charts may use Chart.js/ApexCharts. |
| E20 | Cover page | "Prepared by / Supervisor / Department" blank | Owner to fill in. |
| E21 | 6.1/6.2, 7.8 | CV skills and testing not linked | CV-confirmed skills **merge into the profile** (`source = CV`) so they can be tested; "Update Profile Skill Level" writes `verifiedLevel`. |
| E22 | Missing | AI operations, rate limiting/cost control, secrets, prompt-injection handling, structured output, link validation, password reset/email verification (**deferred, D19**), first-admin seeding, account/data deletion, CV retention, CORS | Added in 5.4, 5.5, 13. |
| E23 | Frontend only | Notification bell with badge "3" is hardcoded and not in the Doc | **Decided (D21):** not built for now; remove the bell and its badge from the UI. |
| E24 | 7.7 vs evaluation | Feedback described twice | One `Feedback` table, linked to run/item/career (Doc 5.8 already says reuse). |
| E25 | 6.1, 10.4 (Profile Management) | The profile fields and tabs (Personal, Academic, Skills, Interests, Career Goals) have no family background, but the owner wants it as a recommendation input | **Added (D24):** a sixth optional tab "Family Background" (family members' professions, influence, note); add it to 6.1, to the Profile page description in 10.4 and as FR-45. Gemini receives it as a weak contextual signal (5.2). |

---

## 15. Open decisions (confirm before building the affected part)

| # | Question | Recommended default |
|---|---|---|
| ~~O1~~ | ~~Universities source~~ | **Resolved: D20** (AI-only, with the validation safeguards in section 7). |
| ~~O2~~ | ~~Skill-test checking~~ | **Resolved: D14.** (Optional later: a second Gemini "verifier" pass on the answer key, only if question errors show up in testing.) |
| ~~O3~~ | ~~Course quiz = skill test, pass mark~~ | **Resolved: D15** (pass ≥ 40%). |
| ~~O4~~ | ~~Match %~~ | **Resolved: D17** (Gemini's number, validated by the backend). |
| ~~O5~~ | ~~Admin scope for careers/courses~~ | **Resolved: D18** (review/deactivate only; quiz management kept, D13). |
| O6 | **Evaluation pool:** is a minimum of **10 candidates** per case (`EVAL_MIN_POOL`) acceptable, and should the admin be allowed to add an expert-suggested career that the AI never produced (hidden from students)? | Yes to both (section 10). Change the number if the experts cannot rate that many. |
| ~~O7~~ | ~~Notifications~~ | **Resolved: D21** (not for now). |
| ~~O8~~ | ~~Gemini model and grounding~~ | **Resolved: D22.** |
| ~~O9~~ | ~~Auth extras~~ | **Resolved: D19** (not required now; add later if needed). |
| ~~O10~~ | ~~Token style~~ | **Resolved: D23** (Bearer token, two domains). |

---

## 16. Build order

1. ✅ **DONE (2026-12-19) Backend skeleton:** Express + TS, Prisma schema + migrations + seeds (quiz statements, admin user), env config, error handling, auth. *(Next: step 2.)*
2. ✅ **DONE (2026-12-19)** Profile / academics / skills / interests APIs → connected the Profile page, login/register, user menu and dashboard (details under "Build step 2 done" in section 2). *(Next: step 3, the RIASEC quiz.)*
3. RIASEC quiz (backend scoring) → connect quiz + result.
4. Gemini client (structured output, zod, retry, logging) + **skill tests** → connect skill-test pages.
5. CV upload + extraction + confirm/merge.
6. **Recommendation pipeline** (careers, courses, skill gap, roadmap, videos, link validation) + history → connect generate/recommendations/dashboard.
7. Bookmarks, ratings/feedback, course progress + course quiz, roadmap ticks, dashboard aggregate endpoint.
8. Missing student pages: Career Details, Course Explorer, Skill-Gap, Roadmap, Universities, My Learning, 404/403, route guards.
9. Admin panel (content review, interest quiz management, feedback) and the **evaluation module** (phases in section 10).
10. Hardening: rate limits, caching, tests (unit + supertest), backups, docs, deployment.

After every step: connect the matching frontend part and test it end to end before moving on.

---

## 18. Admin panel UI (frontend, built 2026-12-19, sample data only)

**Status:** all pages are designed and clickable but use **hardcoded sample data**; the backend has no admin endpoints yet (only `GET /api/admin/ping`). Each page TS has a "Sample data (replace with API data)" comment where the API call goes. Nothing was verified in a real browser (automation declined); logic and rendering are covered by Angular unit tests (`ng test`, jsdom).

**Bug fixed 2026-12-19:** admin login showed a white screen because `AdminShell` read `route.firstChild.snapshot` in its constructor, where the child snapshot is still undefined. It now reads it safely and updates on `NavigationEnd`. `src/app/admin/admin-routing.spec.ts` opens every admin URL through the real router (lazy module + guard) so this cannot regress.

**Logo (2025-12-25):** the brand logo comes from the owner's `src/assets/web-system.png` (transparent compass + open book + "CAREER COMPASS" wordmark: dark green, gold, cream). Web-ready files are generated into `src/assets/logo/` and served at `/assets/logo/*` (only that folder is in the build; the big originals in `src/assets/` are source files and are not shipped): `career-compass-logo.png` (900x209, **for light backgrounds**), `career-compass-logo-light.png` (same logo with the dark-green parts turned cream, **for dark backgrounds**), `career-compass-mark.png` / `-mark-light.png` (icon only, 256) and `career-compass-mark-64.png` (favicon). Used in: student sidebar, admin sidebar (+ "ADMIN PANEL" tag) and the login/register brand panel (reversed version); landing nav (colour) and footer (reversed); browser tab icon. Do not put the colour logo on the dark brown sidebar (the dark green text disappears). Logo colours: dark green `~#1f3622`, gold `~#c99732`, cream `#fffdf8`.

**CSS rule to remember (also applies to the student pages):** never leave a `transform`, `filter`, `will-change` or an animation with fill-mode `both`/`forwards` on an ancestor of a modal, drawer or toast. It turns that ancestor into the containing block of `position: fixed` children (modal centred against the page instead of the screen, dim layer not covering the sidebar/top bar). `.adm-content` and the profile page's `.panel` / `.panel-body` / `.summary` use `animation: … backwards` for this reason (bug fixed 2026-12-19: the New evaluation case modal appeared off-centre).

**Access:** `/admin` is lazy-loaded (`AdminModule`, ~40 kB compressed, students never download it) behind `adminGuard` (role `ADMIN`). Logging in as admin (or opening /login while signed in) goes to `/admin`; students are redirected to `/student/dashboard`. The admin account is `admin@web.com` (password in the backend `.env`).

**Look & feel:** same theme as the student app (brown ink sidebar, olive green actions, gold accents, cream cards, Manrope). Shared design system = **`src/styles/admin.css`**, classes prefixed `adm-` (cards, KPI tiles, tables, badges, tabs, chips, segmented control, switches, modals, side drawer, toasts, meters, callouts, empty states), imported globally from `styles.css`. Keeping it global avoids the per-component style budget problem the student pages have. Pages only add small page-specific SCSS. No new libraries; charts are hand-built SVG like the student dashboard.

**Folder layout (`src/app/admin/`, one folder per page, as for the student app):**

| Folder | Route (under /admin) | Page |
|---|---|---|
| `admin-shell/` | (layout) | Sidebar with groups (Overview, Content, Insights, Recommendation evaluation), sticky top bar (breadcrumb + page title from route `data`), account menu with logout, mobile off-canvas menu |
| `dashboard/` | `/admin` | KPI tiles, registrations chart (7/30/90 days), rating summary, most recommended careers, latest feedback, service health, quick links |
| `content-review/` | `/content` | **AI content review**: Careers and Courses tabs, search/filters/pagination, flagged items, centered **review modal** (`adm-modal xl`: header with status, stats, roles, skills, estimated market info, videos with link status, Close / Hide-Show footer; Escape closes), hide/show with confirmation. **No "add" button on purpose** (D3/D18) |
| `interest-quiz/` | `/quiz` | **Manage the 30 RIASEC statements** (D13): per-type 5/5 counters, add/edit/delete/reorder/mix, active switch, live/draft/unpublished-changes banners, **publish bumps the version**, 5-per-type rule blocks publishing |
| `feedback/` | `/feedback` | Feedback & analytics: summary KPIs, rating distribution, weekly trend, most/least helpful, filterable feedback table |
| `evaluation-overview/` | `/evaluation` | Counts, mean Precision/Recall/NDCG, usefulness, dataset progress (x of 25 profiles), latest cases, how-it-works steps |
| `evaluation-cases/` | `/evaluation/cases` | Case list with status filters, pool and rating progress; **create a case from a stored run** (adds the 5 recommended careers) |
| `expert-evaluation/` | `/evaluation/review[/:id]` | Student profile card (RIASEC, skills, goal and the **family background** the student shared (professions, influence, note), so experts judge with the same inputs the AI had), candidate pool (min `MIN_POOL` = 10, add AI-produced or expert-suggested careers, recommended ones locked), **0–3 rating matrix per expert**, comments, add/remove experts; hides the match % and system rank (alphabetical order) |
| `evaluation-results/` | `/evaluation/results?case=<id>` | Gauges for the three metrics, system top 5 vs experts, relevant careers the system missed, and the full DCG/IDCG working; blocks metrics with a reason when the pool/ratings are incomplete |
| `evaluation-feedback/` | `/evaluation/feedback` | Student usefulness survey (1–5) and 4 agreement questions, responses with expandable answers |
| `evaluation-reports/` | `/evaluation/reports` | Mean metrics, per-profile grouped bars, expert-rating and usefulness distributions, per-case table, **CSV export**, "sample data, not results" warning |
| `shared/` | | `evaluation-metrics.ts` (the Doc's formulas: mean aggregation, relevant ≥ 2, P@5, R@5, NDCG@5; the real calculation stays on the backend), `evaluation.store.ts` (sample cases shared by all evaluation pages), `usefulness.data.ts` |

Every page folder has `<page>.page.ts/.html/.scss` and `<page>.routes.ts` (its route entries with `data: { section, title }`); `admin.module.ts` declares everything and assembles the routes; `admin.routes.ts` holds the single lazy guarded route.

**Differences from the Doc (all per decisions D3/D13/D18/D20):** no Manage Careers/Courses forms (review/hide only), no Manage Universities page, Manage Interest Quiz kept, evaluation pages follow Doc 5.7 (Overview, Cases, Expert Evaluation, Results, Student Feedback Analysis, Reports). The admin top bar has no notification bell (the bell is student-side only, D21).

**To wire up later (backend endpoints needed):** admin stats/dashboard, content list + hide/show (`PATCH` active flag on careers/courses), quiz statement CRUD + reorder + publish (`/api/admin/quiz/*`, version handling in section 6.1), feedback list/stats, and the nine evaluation endpoints from Doc 5.9 (+ `EVAL_MIN_POOL` config). Replace `EvaluationStore` sample data with API calls; keep `evaluation-metrics.ts` only for previews/tests.

---

## 19. Marksheet auto-fill (AI, built 2026-12-25)

- Upload a marksheet/transcript on the profile Academic step -> frontend automatically calls `POST /api/profile/academic/marksheets/:level/extract` (`?refresh=1` = "Auto-fill" button re-reads). Backend: `src/modules/ai/gemini.client.ts` (reusable: key in header, 60s timeout, 1 retry on bad JSON/5xx, errors AI_NOT_CONFIGURED 503 / AI_BUSY 429 / AI_FAILED 502), `profile/marksheet.extract.ts` (prompt + defensive zod normalisation), `marksheet.service.ts` (reads stored file, caches in `UserFile.extracted/extractedAt`; cache cleared when the file is replaced). Uses `GEMINI_MODEL_FAST` (must accept PDF/image input). Rate limit 15/hour per user.
- It is a SUGGESTION only: never writes academic records. Frontend fills only EMPTY details/overall, merges subjects by name (case-insensitive), has Undo, level-mismatch guard (detectedLevel != chosen level -> nothing filled), GPA only if on a 4.0 scale.
- Prompt treats the document as untrusted and forbids returning identifiers (name, roll no., CNIC). The document itself does go to Google Gemini (privacy hint shown under the upload box).
- Migration `20261225120000_marksheet_extraction_cache` is HAND-WRITTEN (only adds 2 columns). `prisma migrate dev` tried to drop the unique index that the userId FK needs (MySQL 1553): for UserFile changes write SQL by hand and use `migrate deploy`.
- Real-world accuracy is NOT verified: needs GEMINI_API_KEY + GEMINI_MODEL_FAST in backend .env. Tests use a mocked fetch.

## 20. Per-level academic details (built 2026-12-25)

- Table `AcademicDetail` (userId+level unique, InnoDB + FK; migration 20261225130000, hand-written, existing students' current-level data copied in). Each education level has its own discipline/institution/result. `StudentProfile.educationLevel` + its columns still mean "the selected level" (completion rule and downstream AI use them).
- API: `PUT /profile/academic` accepts `levels` (other levels' details, lenient validation); `GET` returns `academic.levels` (all levels, incl. selected).
- Frontend: switching level stashes the form and loads that level's details (blank if none). "Your education" chips above the form list every level that has details/subjects/marksheet; click = open that level. Passing mark is 40% (grade E = 40-49, F < 40).

## 21. Semester-wise results (Bachelor / Master / PhD, built 2026-12-25)

- Degrees choose: **Overall result** (CGPA/percentage/marks) or **Semester-wise**. Mode is stored per level (`AcademicDetail.entryMode`). Semesters: table `AcademicSemester` (userId, level, number 1..16, result), their subjects are `AcademicRecord` rows with `semester = n` (0 = whole level), their marksheet is a `UserFile` with level key `"<Level>#<n>"` (e.g. `Bachelor#3`). Migration 20261225140000 (hand-written, InnoDB + FK).
- All semesters of a level share the level's result type (GPA/percentage/marks). The overall result is CALCULATED by the frontend in semester mode (simple average; marks are summed) and sent as the level's gradeValue, so completion/AI keep using StudentProfile columns. Official credit-weighted CGPA may differ slightly (stated in UI).
- API: `PUT /profile/academic` takes `mode` and `semesters` (per level); marksheets: `PUT|GET|DELETE /academic/marksheets/:level/semesters/:n` and `POST .../extract`. Saving removes marksheets of semesters no longer in the list. Semesters only for Bachelor/Master/PhD.
- Frontend: reusable `#resultsBlock` template (subjects + result + marksheet upload + AI auto-fill) used for the whole level and for each semester card.

## 17. Working rules for future sessions

- **Do not re-introduce** the consent modal, hardcoded careers/courses/videos, or quiz answers/statement types in the browser.
- Interest Quiz statements are admin-editable (D13), so never hardcode their count or text in the frontend; always load them from the API.
- The evaluation module follows the Doc exactly (D16): candidate pool = the 5 recommended careers + careers the admin adds, minimum `EVAL_MIN_POOL`; metrics are computed mathematically on the backend, never by Gemini.
- Anything that must be trustworthy (scores, timers, correctness, metrics) is computed on the **backend**; the AI never calculates evaluation metrics.
- Treat the Doc as the specification; record any new decision in section 3 and any new conflict in section 14/15.
- Keep user-facing text in English, always with the AI-guidance disclaimer on AI pages and "Estimated" on uncertain facts.
- Frontend: after changes run `npx ng build --configuration development` to type-check templates.
- When unsure whether a behaviour is from the Doc or from an owner decision, check sections 3 and 14 first.
