// Student usefulness survey answers (Doc 5.3, "Student Feedback"). Reported separately from the ranking metrics.
// Sample data: replace with API data when the feedback endpoints exist.

export interface Usefulness {
  id: number;
  student: string | null;
  date: string;
  /** 1 (strongly disagree) to 5 (strongly agree) */
  interests: number;
  skills: number;
  academics: number;
  understanding: number;
  /** Overall usefulness: 1 Not useful ... 5 Very useful */
  overall: number;
  comment: string;
}

export const USEFULNESS_QUESTIONS = [
  { key: 'interests' as const, text: 'The careers are relevant to my interests' },
  { key: 'skills' as const, text: 'The careers match my existing skills' },
  { key: 'academics' as const, text: 'The careers match my academic background' },
  { key: 'understanding' as const, text: 'The recommendations helped me understand my options' }
];

export const OVERALL_LABELS = ['', 'Not useful', 'Slightly useful', 'Average', 'Useful', 'Very useful'];

const u = (id: number, student: string | null, date: string, interests: number, skills: number, academics: number, understanding: number, overall: number, comment: string): Usefulness =>
  ({ id, student, date, interests, skills, academics, understanding, overall, comment });

export const USEFULNESS: Usefulness[] = [
  u(1, 'Ayesha Khan', '18 Dec 2026', 5, 4, 5, 5, 5, 'It matched my web development goals and explained why.'),
  u(2, 'Bilal Ahmed', '17 Dec 2026', 4, 4, 4, 5, 4, 'Good list. I would like to see more management roles.'),
  u(3, null, '17 Dec 2026', 4, 3, 4, 4, 4, ''),
  u(4, 'Hira Siddiqui', '16 Dec 2026', 5, 5, 4, 5, 5, 'Very accurate for design.'),
  u(5, 'Usman Tariq', '15 Dec 2026', 4, 4, 3, 4, 4, 'Embedded systems was a great suggestion.'),
  u(6, 'Sana Malik', '15 Dec 2026', 3, 3, 4, 3, 3, 'Too many science careers that I already knew about.'),
  u(7, 'Zain Abbas', '14 Dec 2026', 4, 4, 4, 4, 4, 'Helpful.'),
  u(8, null, '13 Dec 2026', 2, 3, 3, 3, 3, 'Two of the five did not fit me.'),
  u(9, 'Maryam Noor', '12 Dec 2026', 5, 4, 5, 5, 5, 'The skill-gap view is what made it useful.'),
  u(10, 'Hamza Raza', '11 Dec 2026', 4, 5, 4, 4, 4, ''),
  u(11, 'Fatima Zahra', '10 Dec 2026', 5, 4, 5, 5, 5, 'It understood I like teaching.'),
  u(12, 'Ali Hassan', '9 Dec 2026', 3, 4, 3, 4, 4, 'Roadmap steps were clear.'),
  u(13, null, '8 Dec 2026', 4, 4, 5, 4, 4, ''),
  u(14, 'Noor Fatima', '7 Dec 2026', 4, 3, 4, 4, 4, 'Good starting point.')
];
