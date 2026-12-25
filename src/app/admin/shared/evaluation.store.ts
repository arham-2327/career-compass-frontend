import { Injectable } from '@angular/core';
import { computeMetrics, finalRating, isRelevant, Metrics, MIN_POOL } from './evaluation-metrics';

export type CaseStatus = 'Pending' | 'In Progress' | 'Completed';

export interface Candidate {
  career: string;
  /** Position in the system's top 5 (1 to 5), or null for a career the admin added to the pool. */
  rank: number | null;
  /** One entry per expert (same order as EvalCase.experts); null = not rated yet. */
  ratings: (number | null)[];
  comments: string[];
  /** Added by an expert and never produced by the AI (hidden from students). */
  evaluationOnly?: boolean;
}

export interface EvalCase {
  id: number;
  student: string;
  education: string;
  field: string;
  createdAt: string;
  status: CaseStatus;
  experts: string[];
  candidates: Candidate[];
  riasec: Record<'R' | 'I' | 'A' | 'S' | 'E' | 'C', number>;
  skills: { name: string; level: string; verified: boolean }[];
  goal: string;
  /** What the student told us about their family (D24). Experts see the same inputs the AI had. */
  family: FamilyBackground;
}

export interface FamilyBackground {
  members: { relation: string; profession: string }[];
  influence: string | null;
  note: string;
}

export interface CaseSummary {
  poolSize: number;
  unrated: number;
  ratedCells: number;
  ready: boolean;
  metrics: Metrics | null;
  reason: string;
}

type Ratings = (number | null)[];
const c = (career: string, rank: number | null, ratings: Ratings, extra: Partial<Candidate> = {}): Candidate =>
  ({ career, rank, ratings, comments: ratings.map(() => ''), ...extra });

// ---- Sample data (replace with API data when the evaluation endpoints exist) ----
const SAMPLE: EvalCase[] = [
  {
    id: 1, student: 'Ayesha Khan', education: 'BSc Computer Science · NUST', field: 'Software & IT', createdAt: '2 Dec 2026', status: 'Completed',
    experts: ['Dr. Sadia Rehman', 'Mr. Imran Qureshi'],
    riasec: { R: 38, I: 86, A: 61, S: 44, E: 52, C: 70 },
    skills: [{ name: 'JavaScript', level: 'Advanced', verified: true }, { name: 'HTML/CSS', level: 'Advanced', verified: true }, { name: 'Python', level: 'Intermediate', verified: false }, { name: 'SQL', level: 'Beginner', verified: true }],
    goal: 'I want to build web products and later move into a product team.',
    family: { members: [{ relation: 'Father', profession: 'Engineer' }, { relation: 'Mother', profession: 'Teacher / Professor' }, { relation: 'Brother', profession: 'IT / Software professional' }], influence: 'Medium', note: 'My parents would like me to study medicine, but I prefer technology.' },
    candidates: [
      c('Frontend Developer', 1, [3, 3]), c('Web Developer', 2, [3, 3]), c('Software Engineer', 3, [3, 2]), c('Data Analyst', 4, [2, 2]), c('Graphic Designer', 5, [0, 1]),
      c('UI/UX Designer', null, [3, 2]), c('Database Administrator', null, [2, 2]), c('DevOps Engineer', null, [1, 1]), c('QA Engineer', null, [2, 1]),
      c('Mobile App Developer', null, [2, 3]), c('Cybersecurity Analyst', null, [1, 1])
    ]
  },
  {
    id: 2, student: 'Bilal Ahmed', education: 'MBA · LUMS', field: 'Business & Management', createdAt: '4 Dec 2026', status: 'Completed',
    experts: ['Dr. Sadia Rehman', 'Mr. Imran Qureshi', 'Ms. Hina Farooq'],
    riasec: { R: 22, I: 58, A: 40, S: 64, E: 91, C: 55 },
    skills: [{ name: 'Communication', level: 'Advanced', verified: false }, { name: 'Excel', level: 'Intermediate', verified: true }, { name: 'Data Analysis', level: 'Intermediate', verified: true }],
    goal: 'I want to lead products or projects in a growing company.',
    family: { members: [{ relation: 'Father', profession: 'Business owner / Entrepreneur' }, { relation: 'Uncle', profession: 'Banker' }], influence: 'High', note: '' },
    candidates: [
      c('Business Analyst', 1, [3, 3, 2]), c('Product Manager', 2, [3, 2, 3]), c('Marketing Manager', 3, [2, 2, 2]), c('Project Manager', 4, [3, 3, 3]), c('Accountant', 5, [0, 1, 0]),
      c('Financial Analyst', null, [2, 2, 1]), c('HR Specialist', null, [1, 1, 1]), c('Entrepreneur', null, [2, 3, 2]), c('Operations Manager', null, [2, 2, 3]),
      c('Sales Manager', null, [1, 2, 1]), c('Management Consultant', null, [3, 2, 2])
    ]
  },
  {
    id: 3, student: 'Hira Siddiqui', education: 'BS Design · NCA', field: 'Design & Creative', createdAt: '6 Dec 2026', status: 'Completed',
    experts: ['Dr. Sadia Rehman', 'Mr. Imran Qureshi'],
    riasec: { R: 30, I: 49, A: 93, S: 60, E: 47, C: 36 },
    skills: [{ name: 'Figma', level: 'Advanced', verified: true }, { name: 'Illustration', level: 'Advanced', verified: false }, { name: 'User research', level: 'Beginner', verified: false }],
    goal: 'I want to design digital products people enjoy using.',
    family: { members: [{ relation: 'Mother', profession: 'Artist / Designer' }, { relation: 'Father', profession: 'Government employee' }], influence: 'Low', note: 'My family supports creative careers.' },
    candidates: [
      c('UI/UX Designer', 1, [3, 3]), c('Graphic Designer', 2, [3, 2]), c('Product Designer', 3, [3, 3]), c('Animator', 4, [2, 1]), c('Content Writer', 5, [1, 0]),
      c('Brand Designer', null, [2, 2]), c('Frontend Developer', null, [2, 1]), c('Art Director', null, [2, 2]), c('Photographer', null, [1, 1]),
      c('Illustrator', null, [3, 2]), c('Marketing Specialist', null, [1, 1])
    ]
  },
  {
    id: 4, student: 'Usman Tariq', education: 'BE Electrical Engineering · UET', field: 'Engineering', createdAt: '9 Dec 2026', status: 'In Progress',
    experts: ['Dr. Sadia Rehman', 'Mr. Imran Qureshi'],
    riasec: { R: 88, I: 72, A: 28, S: 35, E: 41, C: 60 },
    skills: [{ name: 'Circuit design', level: 'Intermediate', verified: false }, { name: 'C++', level: 'Intermediate', verified: true }, { name: 'MATLAB', level: 'Beginner', verified: false }],
    goal: 'I want to work with embedded systems and electronics.',
    family: { members: [{ relation: 'Father', profession: 'Technician / Skilled trade' }, { relation: 'Brother', profession: 'Engineer' }], influence: 'Medium', note: '' },
    candidates: [
      c('Electrical Engineer', 1, [3, null]), c('Electronics Engineer', 2, [3, null]), c('Embedded Systems Engineer', 3, [2, null]), c('Network Engineer', 4, [1, null]), c('Software Engineer', 5, [null, null]),
      c('Robotics Engineer', null, [3, null]), c('Power Systems Engineer', null, [2, null]), c('Telecom Engineer', null, [null, null]), c('Automation Engineer', null, [null, null]), c('IoT Developer', null, [2, null])
    ]
  },
  {
    id: 5, student: 'Sana Malik', education: 'FSc Pre-Medical · Punjab College', field: 'Healthcare & Science', createdAt: '15 Dec 2026', status: 'Pending',
    experts: [],
    riasec: { R: 40, I: 82, A: 35, S: 90, E: 30, C: 52 },
    skills: [{ name: 'Biology', level: 'Advanced', verified: true }, { name: 'Communication', level: 'Intermediate', verified: false }],
    goal: 'I want to become a doctor or work in medical research.',
    family: { members: [{ relation: 'Father', profession: 'Doctor' }, { relation: 'Mother', profession: 'Nurse / Healthcare worker' }, { relation: 'Uncle', profession: 'Doctor' }], influence: 'High', note: 'My family expects me to become a doctor.' },
    candidates: [
      c('Doctor', 1, []), c('Pharmacist', 2, []), c('Research Scientist', 3, []), c('Nurse', 4, []), c('Lab Technician', 5, [])
    ]
  },
  {
    id: 6, student: 'Zain Abbas', education: 'BBA · IBA Karachi', field: 'Business & Finance', createdAt: '16 Dec 2026', status: 'Pending',
    experts: [],
    riasec: { R: 25, I: 60, A: 33, S: 49, E: 85, C: 78 },
    skills: [{ name: 'Excel', level: 'Advanced', verified: true }, { name: 'Accounting', level: 'Intermediate', verified: false }],
    goal: 'I want to work in finance and eventually start something of my own.',
    family: { members: [], influence: null, note: '' },
    candidates: [
      c('Financial Analyst', 1, []), c('Accountant', 2, []), c('Business Analyst', 3, []), c('Entrepreneur', 4, []), c('Marketing Specialist', 5, [])
    ]
  }
];

/** Shared by every evaluation page so a case created or rated on one page shows up on the others. */
@Injectable({ providedIn: 'root' })
export class EvaluationStore {
  cases: EvalCase[] = structuredClone(SAMPLE);
  private nextId = 7;

  /** Careers the AI has produced so far (the admin picks extra eligible careers from here). */
  readonly knownCareers = [
    'Software Engineer', 'Data Analyst', 'UX Designer', 'Product Manager', 'Cybersecurity Analyst', 'Marketing Manager', 'Mechanical Engineer', 'Educator',
    'Machine Learning Engineer', 'Data Scientist', 'DevOps Engineer', 'Cloud Engineer', 'Mobile App Developer', 'Technical Writer', 'Civil Engineer', 'Biomedical Engineer'
  ];

  /** Students with a stored recommendation run that can become an evaluation case. */
  readonly runs = [
    { student: 'Noor Fatima', date: '14 Dec 2026', top: ['Data Analyst', 'Business Analyst', 'Software Engineer', 'Statistician', 'Accountant'] },
    { student: 'Saad Mahmood', date: '15 Dec 2026', top: ['Machine Learning Engineer', 'Data Scientist', 'Software Engineer', 'Research Scientist', 'Data Engineer'] },
    { student: 'Iqra Javed', date: '17 Dec 2026', top: ['UX Designer', 'Graphic Designer', 'Content Writer', 'Marketing Specialist', 'Product Designer'] },
    { student: 'Danish Ali', date: '18 Dec 2026', top: ['Civil Engineer', 'Project Manager', 'Architect', 'Surveyor', 'Site Engineer'] }
  ];

  get(id: number): EvalCase | undefined { return this.cases.find((x) => x.id === id); }

  /** Creates a Pending case; the system's five recommended careers are added automatically. */
  create(run: { student: string; date: string; top: string[] }): EvalCase {
    const created: EvalCase = {
      id: this.nextId++, student: run.student, education: 'Profile from the stored run', field: '', createdAt: '19 Dec 2026', status: 'Pending',
      experts: [], riasec: { R: 40, I: 60, A: 45, S: 50, E: 55, C: 50 }, skills: [], goal: 'Loaded from the student profile.',
      family: { members: [], influence: null, note: '' },
      candidates: run.top.map((career, i) => c(career, i + 1, []))
    };
    this.cases = [created, ...this.cases];
    return created;
  }

  summarize(k: EvalCase): CaseSummary {
    const poolSize = k.candidates.length;
    const unrated = k.candidates.filter((x) => finalRating(x.ratings) === null).length;
    const ratedCells = k.candidates.reduce((n, x) => n + x.ratings.filter((r) => r !== null).length, 0);
    let reason = '';
    if (!k.experts.length) { reason = 'No expert has been added yet.'; }
    else if (poolSize < MIN_POOL) { reason = `The candidate pool has ${poolSize} careers; at least ${MIN_POOL} are needed.`; }
    else if (unrated) { reason = `${unrated} candidate${unrated === 1 ? ' has' : 's have'} no expert rating yet.`; }
    const ready = !reason;
    const top = [...k.candidates].filter((x) => x.rank !== null).sort((a, b) => a.rank! - b.rank!).map((x) => finalRating(x.ratings));
    const metrics = ready ? computeMetrics({ top, pool: k.candidates.map((x) => finalRating(x.ratings)) }) : null;
    return { poolSize, unrated, ratedCells, ready, metrics, reason };
  }

  /** Status follows the data: nothing rated = Pending, ready for metrics = Completed, otherwise In Progress. */
  refreshStatus(k: EvalCase): void {
    const s = this.summarize(k);
    k.status = s.ready ? 'Completed' : s.ratedCells > 0 ? 'In Progress' : 'Pending';
  }

  get completed(): EvalCase[] { return this.cases.filter((x) => x.status === 'Completed'); }
  relevantCount(k: EvalCase): number { return k.candidates.filter((x) => isRelevant(finalRating(x.ratings))).length; }
}
