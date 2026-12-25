import { Routes } from '@angular/router';
import { InterestQuizPage } from './interest-quiz.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const interestQuizRoutes: Routes = [
  { path: 'quiz', component: InterestQuizPage, data: { section: 'Content', title: 'Interest quiz' } }
];
