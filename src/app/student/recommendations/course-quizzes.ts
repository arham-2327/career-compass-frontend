export interface QuizQuestion {
  question: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
}

/** Questions a student must get right to finish a course: pass with at least PASS_CORRECT of them. */
export const PASS_CORRECT = 2;

// [question, options, index of the correct option]
type Row = [string, string[], number];
const make = (rows: Row[]): QuizQuestion[] => rows.map(([question, options, answer]) => ({ question, options, answer }));

// ---- Sample course quizzes, one per skill (the backend will replace this) ----
export const COURSE_QUIZZES: Record<string, QuizQuestion[]> = {
  'Python': make([
    ['Which keyword defines a function in Python?', ['func', 'def', 'function', 'lambda only'], 1],
    ['What does len([4, 8, 15]) return?', ['2', '3', '15', '27'], 1],
    ['Which of these is a Python dictionary?', ['[1, 2, 3]', '(1, 2, 3)', '{"a": 1}', '{1, 2, 3}'], 2]
  ]),
  'JavaScript': make([
    ['Which keyword declares a block-scoped variable that can be reassigned?', ['var', 'let', 'const', 'static'], 1],
    ['What does "3" + 4 evaluate to?', ['7', '"34"', 'NaN', 'Error'], 1],
    ['Which method adds an item to the end of an array?', ['push()', 'pop()', 'shift()', 'unshift()'], 0]
  ]),
  'SQL': make([
    ['Which clause filters rows before they are grouped?', ['HAVING', 'ORDER BY', 'WHERE', 'LIMIT'], 2],
    ['Which statement reads data from a table?', ['INSERT', 'SELECT', 'UPDATE', 'DELETE'], 1],
    ['What does an INNER JOIN return?', ['All rows from both tables', 'Only rows with a match in both tables', 'Only rows from the left table', 'Only unmatched rows'], 1]
  ]),
  'Git': make([
    ['Which command saves your staged changes to the history?', ['git push', 'git commit', 'git add', 'git fetch'], 1],
    ['Which command creates a new branch and switches to it?', ['git branch -d x', 'git merge x', 'git checkout -b x', 'git clone x'], 2],
    ['What does git clone do?', ['Copies a remote repository to your machine', 'Deletes a branch', 'Undoes the last commit', 'Merges two branches'], 0]
  ]),
  'Problem solving': make([
    ['What is a good first step when facing a complex problem?', ['Start coding straight away', 'Define the problem clearly', 'Ask someone else to solve it', 'Pick the fastest fix'], 1],
    ['Breaking a big problem into smaller parts is called…', ['Decomposition', 'Duplication', 'Delegation', 'Debugging'], 0],
    ['After you apply a solution, what should you do?', ['Move on immediately', 'Check that it actually works', 'Delete your notes', 'Wait for a complaint'], 1]
  ]),
  'Data Analysis': make([
    ['Which value is least affected by extreme outliers?', ['Mean', 'Median', 'Sum', 'Range'], 1],
    ['What is the first thing to do with a messy dataset?', ['Build a model', 'Clean and inspect it', 'Publish a chart', 'Delete half of it'], 1],
    ['Which chart best shows a trend over time?', ['Pie chart', 'Line chart', 'Scatter of names', 'Word cloud'], 1]
  ]),
  'Excel': make([
    ['Which formula adds the numbers in cells A1 to A5?', ['=ADD(A1:A5)', '=SUM(A1:A5)', '=TOTAL(A1,A5)', '=PLUS(A1:A5)'], 1],
    ['What does VLOOKUP do?', ['Finds a value in the first column and returns a value from the same row', 'Sorts a column', 'Counts blank cells', 'Draws a chart'], 0],
    ['Which feature summarises large tables quickly?', ['Pivot table', 'Spell check', 'Freeze panes', 'Track changes'], 0]
  ]),
  'Communication': make([
    ['Active listening means…', ['Preparing your reply while they talk', 'Fully focusing and confirming you understood', 'Staying silent', 'Taking notes only'], 1],
    ['Which is the clearest way to give feedback?', ['Be specific and kind', 'Be vague', 'Wait a few months', 'Send it to the group'], 0],
    ['Before sending an important email you should…', ['Add more jargon', 'Check tone, clarity and the recipient', 'Mark it urgent', 'Skip the subject line'], 1]
  ]),
  'Figma': make([
    ['What is a "frame" in Figma?', ['A container for a screen or layout', 'A colour palette', 'A comment thread', 'A plugin'], 0],
    ['What are components used for?', ['Reusable design elements', 'Exporting PDFs only', 'Sharing passwords', 'Deleting layers'], 0],
    ['Which feature makes a layout adapt when resized?', ['Auto layout', 'Blur', 'Mask', 'Boolean groups'], 0]
  ]),
  'User research': make([
    ['Which method asks users directly about their needs?', ['Interviews', 'Server logs only', 'Code review', 'Load testing'], 0],
    ['A good interview question is…', ['Leading', 'Open-ended', 'A yes/no only', 'About your opinion'], 1],
    ['What is usability testing?', ['Watching users try to complete tasks with a product', 'Fixing bugs', 'Writing documentation', 'Choosing brand colours'], 0]
  ]),
  'Creativity': make([
    ['Brainstorming works best when you first…', ['Judge every idea', 'Generate many ideas without judging', 'Pick one idea', 'Work alone in silence'], 1],
    ['Which helps you see a problem differently?', ['Ignoring constraints', 'Reframing the question', 'Repeating the usual approach', 'Skipping research'], 1],
    ['Creative work improves most with…', ['Fast feedback and iteration', 'One final version', 'No deadlines', 'Avoiding examples'], 0]
  ]),
  'HTML/CSS': make([
    ['Which tag creates the largest heading?', ['<h6>', '<head>', '<h1>', '<title>'], 2],
    ['Which CSS property changes text colour?', ['font-color', 'text-style', 'color', 'foreground'], 2],
    ['What does display: flex do?', ['Hides an element', 'Creates a flexible one-dimensional layout', 'Adds a shadow', 'Loads a font'], 1]
  ]),
  'Teamwork': make([
    ['When a teammate is struggling, you should…', ['Ignore it', 'Offer help and share context', 'Take over silently', 'Report them immediately'], 1],
    ['Healthy disagreement in a team should be…', ['Avoided', 'Handled respectfully, focusing on the goal', 'Settled by volume', 'Left for later'], 1],
    ['Clear roles help a team because…', ['They remove all meetings', 'Everyone knows who is responsible', 'They stop change', 'They replace goals'], 1]
  ]),
  'Leadership': make([
    ['A good leader mainly…', ['Does all the work', 'Sets direction and supports the team', 'Avoids decisions', 'Takes all credit'], 1],
    ['Delegating a task means…', ['Giving it away and disappearing', 'Assigning it with clear expectations and support', 'Doing it twice', 'Asking for approval of every step'], 1],
    ['When the team makes a mistake, a leader should…', ['Find someone to blame', 'Focus on learning and a fix', 'Hide it', 'Cancel the project'], 1]
  ]),
  'Networking': make([
    ['What does an IP address identify?', ['A device on a network', 'A website colour', 'A file type', 'A password'], 0],
    ['Which protocol is used for secure web browsing?', ['HTTP', 'FTP', 'HTTPS', 'Telnet'], 2],
    ['What does DNS do?', ['Encrypts files', 'Translates domain names to IP addresses', 'Blocks viruses', 'Stores emails'], 1]
  ]),
  'Linux': make([
    ['Which command lists files in a directory?', ['ls', 'cd', 'rm', 'cat'], 0],
    ['Which command shows your current directory?', ['pwd', 'who', 'dir', 'path'], 0],
    ['What does chmod do?', ['Changes file permissions', 'Moves a file', 'Copies a folder', 'Shows disk space'], 0]
  ]),
  'Attention to detail': make([
    ['Before submitting your work you should…', ['Hope for the best', 'Review it carefully for errors', 'Add more content', 'Ask for a deadline extension'], 1],
    ['A checklist helps because it…', ['Replaces thinking', 'Makes sure no step is missed', 'Slows everything down', 'Is only for beginners'], 1],
    ['You notice a small inconsistency in a report. You…', ['Ignore it', 'Fix it or flag it', 'Delete the report', 'Wait for someone else'], 1]
  ]),
  'Public speaking': make([
    ['The best way to calm nerves before a talk is to…', ['Skip practice', 'Practise out loud beforehand', 'Read from slides word for word', 'Talk very fast'], 1],
    ['A strong presentation opening should…', ['Apologise', 'Grab attention and state the point', 'List every detail', 'Read the agenda slowly'], 1],
    ['Good eye contact helps you…', ['Look rude', 'Connect with the audience', 'Forget your slides', 'Speak louder'], 1]
  ]),
  'Patience': make([
    ['A learner keeps getting an answer wrong. You…', ['Give up', 'Explain it again in a different way', 'Tell them to try harder', 'Move on without comment'], 1],
    ['Patience mostly means…', ['Never feeling frustrated', 'Staying calm and giving people time', 'Doing nothing', 'Lowering standards'], 1],
    ['Progress in a new skill is usually…', ['Instant', 'Gradual, with setbacks', 'Impossible', 'Linear'], 1]
  ]),
  'CAD': make([
    ['What does CAD stand for?', ['Computer-Aided Design', 'Central Automated Drawing', 'Core Assembly Data', 'Computed Angle Diagram'], 0],
    ['A 2D sketch is usually turned into a 3D part by…', ['Extruding it', 'Printing it', 'Deleting it', 'Renaming it'], 0],
    ['Why use constraints in a sketch?', ['To keep geometry controlled and predictable', 'To add colour', 'To shrink the file', 'To hide dimensions'], 0]
  ]),
  'Mathematics': make([
    ['What is the derivative of x²?', ['x', '2x', 'x³', '2'], 1],
    ['What is 15% of 200?', ['15', '20', '30', '45'], 2],
    ['If 3x + 2 = 11, what is x?', ['2', '3', '4', '9'], 1]
  ])
};
