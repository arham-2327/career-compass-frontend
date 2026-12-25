import { Injectable } from '@angular/core';

export type Difficulty = 1 | 2 | 3;
export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface SkillOption {
  id: string;
  name: string;
  icon: string;
  field: string;
  description: string;
  topics: string[];
}

export interface McqQuestion {
  id: number;
  text: string;
  code?: string;
  options: string[];
  correct: number; // index into options
  explanation: string;
  difficulty: Difficulty;
}

export interface SkillTestResult {
  skillId: string;
  skillName: string;
  total: number;
  correct: number;
  percent: number;      // % of questions answered correctly
  points: number;       // weighted by difficulty
  maxPoints: number;
  level: SkillLevel;
  byDifficulty: { difficulty: Difficulty; label: string; correct: number; total: number }[];
  durationSec: number;
  takenAt: string;
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };

const RESULTS_KEY = 'cc.skilltest.results';

const SKILLS: SkillOption[] = [
  { id: 'python', name: 'Python', icon: 'terminal', field: 'Programming', description: 'Syntax, data structures and core language behaviour.', topics: ['Syntax', 'Lists & dicts', 'Functions', 'Generators'] },
  { id: 'javascript', name: 'JavaScript', icon: 'javascript', field: 'Web development', description: 'Language fundamentals, async code and common gotchas.', topics: ['Variables', 'Arrays', 'Promises', 'Scope'] },
  { id: 'sql', name: 'SQL', icon: 'storage', field: 'Data & databases', description: 'Querying, joins, grouping and database basics.', topics: ['SELECT', 'JOINs', 'GROUP BY', 'Indexes'] },
  { id: 'data-analysis', name: 'Data Analysis', icon: 'insights', field: 'Data & AI', description: 'Statistics, charts and thinking with data.', topics: ['Statistics', 'Charts', 'Cleaning', 'Inference'] }
];

// ---- Sample question bank (replace with AI-generated questions from the backend) ----
const BANK: Record<string, Omit<McqQuestion, 'id'>[]> = {
  python: [
    { difficulty: 1, text: 'Which of these creates a list in Python?', options: ['{1, 2, 3}', '[1, 2, 3]', '(1, 2, 3)', '<1, 2, 3>'], correct: 1, explanation: 'Square brackets create a list. Curly braces make a set or dict, and parentheses make a tuple.' },
    { difficulty: 1, text: "What does len('career') return?", options: ['5', '6', '7', 'It raises an error'], correct: 1, explanation: "'career' has 6 characters, so len() returns 6." },
    { difficulty: 1, text: 'Which keyword is used to define a function?', options: ['func', 'def', 'define', 'fn'], correct: 1, explanation: 'Functions are defined with the def keyword.' },
    { difficulty: 2, text: 'What type does 3 / 2 produce in Python 3?', options: ['int', 'float', 'double', 'decimal'], correct: 1, explanation: 'The / operator always returns a float in Python 3 (1.5). Use // for integer division.' },
    { difficulty: 2, text: 'Which expression builds a list of the squares of 0 to 4?', options: ['[x * x for x in range(5)]', '[x ^ 2 for x in range(5)]', 'list(x ** 2 in range(5))', '[for x in range(5): x * x]'], correct: 0, explanation: 'A list comprehension with x * x over range(5) gives [0, 1, 4, 9, 16]. ^ is XOR, not power.' },
    { difficulty: 2, text: "What does d.get('k', 0) return when 'k' is not a key in d?", options: ['It raises KeyError', 'None', '0', "It adds 'k' with value 0"], correct: 2, explanation: 'get() returns the default value (0) without changing the dictionary or raising an error.' },
    { difficulty: 3, text: 'What does this code print?', code: 'def f(a, b=[]):\n    b.append(a)\n    return b\n\nprint(f(1), f(2))', options: ['[1] [2]', '[1, 2] [1, 2]', '[1] [1, 2]', 'It raises an error'], correct: 1, explanation: 'The default list is created once and shared between calls, so both calls modify and return the same list.' },
    { difficulty: 3, text: 'Which statement about generators is true?', options: ['They store every value in memory', 'They produce values lazily using yield', 'They can only be iterated twice', 'They must be defined inside a class'], correct: 1, explanation: 'Generators yield one value at a time and keep their state, which saves memory for large sequences.' },
    { difficulty: 3, text: 'What does the @staticmethod decorator do?', options: ['The method gets no automatic self or cls argument', 'It makes the method private', 'It runs the method at import time', 'It stops the method being called on instances'], correct: 0, explanation: 'A static method behaves like a plain function placed in the class namespace: no self or cls is passed.' }
  ],
  javascript: [
    { difficulty: 1, text: 'Which keyword declares a block-scoped variable that can be reassigned?', options: ['var', 'let', 'const', 'static'], correct: 1, explanation: 'let is block-scoped and reassignable. const is block-scoped but cannot be reassigned. var is function-scoped.' },
    { difficulty: 1, text: "What does typeof 'hello' return?", options: ["'text'", "'string'", "'char'", "'str'"], correct: 1, explanation: "typeof returns the string 'string' for text values." },
    { difficulty: 1, text: 'Which array method adds an element to the end?', options: ['push()', 'pop()', 'shift()', 'concat()'], correct: 0, explanation: 'push() appends to the end. pop() removes from the end and shift() removes from the start.' },
    { difficulty: 2, text: "What is the result of '5' + 3 ?", options: ['8', "'53'", 'NaN', 'It throws an error'], correct: 1, explanation: "With a string operand, + concatenates, so the number 3 is converted to '3' and the result is '53'." },
    { difficulty: 2, text: 'Which of these expressions is true?', options: ["'1' === 1", 'null === undefined', "'1' == 1", 'NaN == NaN'], correct: 2, explanation: "== converts types, so '1' == 1 is true. === does not convert, and NaN is never equal to anything, even itself." },
    { difficulty: 2, text: 'What does Array.prototype.map() return?', options: ['The original array, modified', 'A new array of transformed values', 'A single combined value', 'undefined'], correct: 1, explanation: 'map() returns a new array with the callback result for each element and does not modify the original.' },
    { difficulty: 3, text: 'What does typeof null return?', options: ["'null'", "'undefined'", "'object'", "'number'"], correct: 2, explanation: "This is a long-standing quirk of JavaScript: typeof null is 'object'." },
    { difficulty: 3, text: 'What does this code log?', code: 'for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i));\n}', options: ['0 1 2', '3 3 3', 'undefined three times', '0 0 0'], correct: 1, explanation: 'var is function-scoped, so all callbacks share one i. By the time they run, the loop has finished and i is 3.' },
    { difficulty: 3, text: "What does a Promise's .then() method always return?", options: ['The resolved value', 'A new Promise', 'undefined', 'The callback function'], correct: 1, explanation: '.then() returns a new Promise, which is what allows chaining.' }
  ],
  sql: [
    { difficulty: 1, text: 'Which clause filters rows before they are grouped?', options: ['HAVING', 'WHERE', 'ORDER BY', 'LIMIT'], correct: 1, explanation: 'WHERE filters individual rows before GROUP BY. HAVING filters groups afterwards.' },
    { difficulty: 1, text: 'Which statement retrieves data from a table?', options: ['GET', 'SELECT', 'FETCH', 'READ'], correct: 1, explanation: 'SELECT is the SQL statement used to query data.' },
    { difficulty: 1, text: 'Which keyword removes duplicate rows from a result?', options: ['UNIQUE', 'DISTINCT', 'DIFFERENT', 'REMOVE'], correct: 1, explanation: 'SELECT DISTINCT returns only unique rows.' },
    { difficulty: 2, text: 'Which JOIN returns every row from the left table, plus matching rows from the right?', options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'RIGHT JOIN'], correct: 1, explanation: 'LEFT JOIN keeps all left rows and fills right columns with NULL when there is no match.' },
    { difficulty: 2, text: 'Which clause filters groups created by GROUP BY?', options: ['WHERE', 'HAVING', 'FILTER', 'ON'], correct: 1, explanation: 'HAVING is applied after grouping, so it can use aggregates such as COUNT() or SUM().' },
    { difficulty: 2, text: 'How does COUNT(column) differ from COUNT(*)?', options: ['COUNT(column) ignores NULL values', 'COUNT(*) ignores NULL values', 'There is no difference', 'COUNT(*) only counts unique rows'], correct: 0, explanation: 'COUNT(*) counts all rows. COUNT(column) counts only rows where that column is not NULL.' },
    { difficulty: 3, text: 'Which query returns the second-highest salary?', options: ['SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp)', 'SELECT salary FROM emp ORDER BY salary LIMIT 2', 'SELECT MIN(salary) FROM emp', 'SELECT salary FROM emp WHERE salary = 2'], correct: 0, explanation: 'It finds the maximum among salaries lower than the overall maximum, which is the second-highest value.' },
    { difficulty: 3, text: 'What is the main purpose of a database index?', options: ['Speed up reads on a column, at some cost to writes', 'Encrypt the column data', 'Enforce foreign keys', 'Compress the table on disk'], correct: 0, explanation: 'Indexes make lookups faster but must be updated on every write, so they add some write cost and storage.' },
    { difficulty: 3, text: 'Which statement about window functions is true?', options: ['They collapse rows the way GROUP BY does', 'They calculate across related rows without collapsing them', 'They only work together with JOINs', 'They cannot use ORDER BY'], correct: 1, explanation: 'Window functions (OVER ...) compute values across a set of rows while keeping each row in the result.' }
  ],
  'data-analysis': [
    { difficulty: 1, text: 'Which measure is most affected by outliers?', options: ['Median', 'Mean', 'Mode', 'Quartiles'], correct: 1, explanation: 'One very large or small value pulls the mean towards it. The median is much more robust.' },
    { difficulty: 1, text: 'What is a bar chart best used for?', options: ['Showing a trend over time only', 'Comparing values between categories', 'Showing correlation of two continuous variables', 'Showing the shape of a distribution'], correct: 1, explanation: 'Bar charts compare quantities across separate categories.' },
    { difficulty: 1, text: 'What does "cleaning" data usually involve?', options: ['Fixing errors, duplicates and missing values', 'Deleting the dataset', 'Drawing charts', 'Training a model'], correct: 0, explanation: 'Cleaning prepares raw data by fixing mistakes, removing duplicates and handling missing values.' },
    { difficulty: 2, text: 'A correlation of -0.9 between two variables means:', options: ['There is no relationship', 'A strong positive relationship', 'A strong negative relationship', 'A weak negative relationship'], correct: 2, explanation: 'The sign shows direction (negative) and the size shows strength (0.9 is strong).' },
    { difficulty: 2, text: 'Which chart is best for showing how a metric changes month by month?', options: ['Pie chart', 'Line chart', 'Stacked pie', 'Histogram'], correct: 1, explanation: 'Line charts make trends over time easy to read.' },
    { difficulty: 2, text: 'What is the median of a dataset?', options: ['The average of all values', 'The middle value when the data is sorted', 'The most frequent value', 'The largest value'], correct: 1, explanation: 'The median is the middle value of the sorted data.' },
    { difficulty: 3, text: 'Why does correlation not imply causation?', options: ['Correlated variables are always unrelated', 'A third factor or coincidence may explain the link', 'Correlation is always zero', 'Causation cannot be studied'], correct: 1, explanation: 'Two variables can move together because of a hidden common cause or by chance.' },
    { difficulty: 3, text: 'A dataset is 95% class A and 5% class B. Which metric can be misleading?', options: ['Precision', 'Accuracy', 'Recall', 'F1 score'], correct: 1, explanation: 'Always predicting class A would give 95% accuracy while missing every B, so accuracy hides the problem.' },
    { difficulty: 3, text: 'What does a p-value below 0.05 usually suggest?', options: ['The result is certainly true', 'The result would be unlikely if there were no real effect', 'The effect is large', 'The sample is biased'], correct: 1, explanation: 'It means data this extreme would be unlikely under the null hypothesis. It says nothing about effect size.' }
  ]
};

@Injectable({ providedIn: 'root' })
export class SkillTestService {
  readonly skills = SKILLS;

  getSkill(id: string): SkillOption | undefined {
    return this.skills.find((s) => s.id === id);
  }

  /** Finds the test (if any) for a skill name taken from the student's profile. */
  findByName(name: string): SkillOption | null {
    const n = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const aliases: Record<string, string> = {
      js: 'javascript', 'java script': 'javascript', py: 'python',
      'data analytics': 'data-analysis', 'data analysis': 'data-analysis',
      mysql: 'sql', postgresql: 'sql', postgres: 'sql'
    };
    const id = aliases[n];
    return this.skills.find((s) => s.id === id || s.name.toLowerCase() === n) ?? null;
  }

  /**
   * INTEGRATION POINT: replace the body with a call to your backend, e.g.
   *   return firstValueFrom(this.http.post<McqQuestion[]>('/api/skill-tests/generate', { skillId }));
   * The backend asks the AI for MCQs and returns them WITHOUT the answer key
   * (and checks answers server-side). Here we simulate the AI delay and use sample data.
   */
  async generateQuestions(skillId: string): Promise<McqQuestion[]> {
    await new Promise((resolve) => setTimeout(resolve, 3600));
    const bank = BANK[skillId] ?? [];
    return bank.map((q, i) => ({ ...q, id: i + 1 }));
  }

  evaluate(skill: SkillOption, questions: McqQuestion[], answers: (number | null)[], durationSec: number): SkillTestResult {
    let correct = 0, points = 0, maxPoints = 0;
    const tally: Record<Difficulty, { correct: number; total: number }> = { 1: { correct: 0, total: 0 }, 2: { correct: 0, total: 0 }, 3: { correct: 0, total: 0 } };

    questions.forEach((q, i) => {
      maxPoints += q.difficulty;
      tally[q.difficulty].total++;
      if (answers[i] === q.correct) {
        correct++;
        points += q.difficulty;
        tally[q.difficulty].correct++;
      }
    });

    const weighted = maxPoints ? (points / maxPoints) * 100 : 0;
    const level: SkillLevel = weighted >= 75 ? 'Advanced' : weighted >= 40 ? 'Intermediate' : 'Beginner';

    return {
      skillId: skill.id,
      skillName: skill.name,
      total: questions.length,
      correct,
      percent: questions.length ? Math.round((correct / questions.length) * 100) : 0,
      points,
      maxPoints,
      level,
      byDifficulty: ([1, 2, 3] as Difficulty[]).map((d) => ({ difficulty: d, label: DIFFICULTY_LABEL[d], ...tally[d] })),
      durationSec,
      takenAt: new Date().toISOString()
    };
  }

  // ---- Stored results (per skill) ----
  getResults(): Record<string, SkillTestResult> {
    try {
      const raw = localStorage.getItem(RESULTS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, SkillTestResult>) : {};
    } catch { return {}; }
  }

  saveResult(result: SkillTestResult): void {
    try {
      localStorage.setItem(RESULTS_KEY, JSON.stringify({ ...this.getResults(), [result.skillId]: result }));
    } catch { /* storage unavailable */ }
  }
}
