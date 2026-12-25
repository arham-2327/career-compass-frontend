import { Injectable } from '@angular/core';

export type Cat = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
export const CATS: Cat[] = ['R', 'I', 'A', 'S', 'E', 'C'];

export interface Question {
  id: number;
  text: string;
  cat: Cat;
}

export interface TypeInfo {
  key: Cat;
  name: string;
  nickname: string;
  icon: string;
  description: string;
  strengths: string[];
  likes: string[];
  careers: string[];
}

export interface QuizResult {
  scores: Record<Cat, number>; // 0-100
  completedAt: string;
}

export interface QuizProgress {
  answers: (number | null)[];
  index: number;
  savedAt: string;
}

export const SCALE = [
  { value: 1, label: 'Strongly disagree' },
  { value: 2, label: 'Disagree' },
  { value: 3, label: 'Neutral' },
  { value: 4, label: 'Agree' },
  { value: 5, label: 'Strongly agree' }
];

const PROGRESS_KEY = 'cc.quiz.progress';
const RESULT_KEY = 'cc.quiz.result';

// 5 statements per RIASEC category, interleaved so categories aren't obvious.
const BANK: Record<Cat, string[]> = {
  R: [
    'I enjoy building or repairing things with my hands.',
    'I like working with tools, machines or equipment.',
    'I prefer hands-on or outdoor work over desk work.',
    'I enjoy figuring out how mechanical or electronic things work.',
    'I like practical tasks where I can see physical results.'
  ],
  I: [
    'I enjoy solving complex problems and puzzles.',
    'I like researching a topic in depth.',
    'I am curious about how and why things work.',
    'I enjoy analysing data to find patterns.',
    'I like running experiments to test ideas.'
  ],
  A: [
    'I enjoy expressing myself through art, writing or music.',
    'I like coming up with original ideas.',
    'I prefer work that lets me be creative.',
    'I enjoy designing things that look good.',
    'I like work that has few fixed rules.'
  ],
  S: [
    'I enjoy helping people with their problems.',
    'I like teaching or explaining things to others.',
    'I feel energised when working in a team.',
    'I am good at listening and understanding feelings.',
    'I enjoy volunteering or community work.'
  ],
  E: [
    'I enjoy leading a group towards a goal.',
    'I like persuading others to see my point of view.',
    'I am comfortable taking risks to achieve something.',
    'I enjoy starting new projects or ventures.',
    'I like competing and winning.'
  ],
  C: [
    'I like keeping things organised and tidy.',
    'I enjoy working with numbers and records.',
    'I prefer clear instructions and a steady routine.',
    'I pay close attention to detail.',
    'I like planning tasks step by step.'
  ]
};

const TYPES: Record<Cat, TypeInfo> = {
  R: {
    key: 'R', name: 'Realistic', nickname: 'The Doer', icon: 'build',
    description: 'You like practical, hands-on work with tools, machines or the outdoors, and enjoy seeing real results from what you do.',
    strengths: ['Practical problem solving', 'Technical aptitude', 'Working with equipment'],
    likes: ['Hands-on, tangible tasks', 'Clear goals and visible results'],
    careers: ['Mechanical Engineer', 'Electrician', 'Network Technician']
  },
  I: {
    key: 'I', name: 'Investigative', nickname: 'The Thinker', icon: 'biotech',
    description: 'You are curious and analytical. You enjoy digging into problems, researching ideas and understanding how things work.',
    strengths: ['Analytical thinking', 'Research and curiosity', 'Learning complex topics'],
    likes: ['Solving open-ended problems', 'Working with data and ideas'],
    careers: ['Data Scientist', 'Software Engineer', 'Research Scientist']
  },
  A: {
    key: 'A', name: 'Artistic', nickname: 'The Creator', icon: 'palette',
    description: 'You are imaginative and expressive. You do your best work when you can create, design and try original ideas.',
    strengths: ['Creativity and originality', 'Visual and design sense', 'Expressing ideas'],
    likes: ['Flexible, open-ended work', 'Freedom to create and experiment'],
    careers: ['UX Designer', 'Graphic Designer', 'Content Creator']
  },
  S: {
    key: 'S', name: 'Social', nickname: 'The Helper', icon: 'diversity_3',
    description: 'You care about people. You enjoy teaching, supporting and working with others to make a difference.',
    strengths: ['Communication and empathy', 'Teaching and mentoring', 'Teamwork'],
    likes: ['Working with and for people', 'Collaborative, supportive teams'],
    careers: ['Teacher', 'Counsellor', 'HR Specialist']
  },
  E: {
    key: 'E', name: 'Enterprising', nickname: 'The Persuader', icon: 'rocket_launch',
    description: 'You are energetic and ambitious. You like to lead, influence others and turn ideas into action.',
    strengths: ['Leadership and initiative', 'Persuasion and influence', 'Comfort with risk'],
    likes: ['Leading projects and people', 'Competitive, fast-moving settings'],
    careers: ['Entrepreneur', 'Product Manager', 'Marketing Manager']
  },
  C: {
    key: 'C', name: 'Conventional', nickname: 'The Organiser', icon: 'fact_check',
    description: 'You are careful and dependable. You like structure, accuracy and keeping systems running smoothly.',
    strengths: ['Organisation and planning', 'Attention to detail', 'Working with numbers and records'],
    likes: ['Clear processes and routines', 'Accuracy and well-defined tasks'],
    careers: ['Accountant', 'Business Analyst', 'Project Coordinator']
  }
};

@Injectable({ providedIn: 'root' })
export class QuizService {
  readonly scale = SCALE;
  readonly types = TYPES;
  readonly cats = CATS;
  readonly questions: Question[] = this.buildQuestions();

  private buildQuestions(): Question[] {
    const list: Question[] = [];
    for (let i = 0; i < 5; i++) {
      for (const cat of CATS) {
        list.push({ id: list.length + 1, text: BANK[cat][i], cat });
      }
    }
    return list;
  }

  // ---- Auto-save / resume ----
  loadProgress(): QuizProgress | null {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) { return null; }
      const p = JSON.parse(raw) as QuizProgress;
      if (!Array.isArray(p.answers) || p.answers.length !== this.questions.length) { return null; }
      return p;
    } catch { return null; }
  }

  saveProgress(answers: (number | null)[], index: number): string {
    const savedAt = new Date().toISOString();
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify({ answers, index, savedAt } as QuizProgress)); } catch { /* storage unavailable */ }
    return savedAt;
  }

  clearProgress(): void {
    try { localStorage.removeItem(PROGRESS_KEY); } catch { /* ignore */ }
  }

  // ---- Result ----
  compute(answers: (number | null)[]): QuizResult {
    const sums: Record<Cat, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    this.questions.forEach((q, i) => (sums[q.cat] += answers[i] ?? 1));
    const scores = {} as Record<Cat, number>;
    for (const cat of CATS) {
      // 5 questions, each 1-5 => 5..25, mapped to 0..100
      scores[cat] = Math.round(((sums[cat] - 5) / 20) * 100);
    }
    return { scores, completedAt: new Date().toISOString() };
  }

  saveResult(result: QuizResult): void {
    try { localStorage.setItem(RESULT_KEY, JSON.stringify(result)); } catch { /* ignore */ }
  }

  getResult(): QuizResult | null {
    try {
      const raw = localStorage.getItem(RESULT_KEY);
      return raw ? (JSON.parse(raw) as QuizResult) : null;
    } catch { return null; }
  }

  clearResult(): void {
    try { localStorage.removeItem(RESULT_KEY); } catch { /* ignore */ }
  }
}
