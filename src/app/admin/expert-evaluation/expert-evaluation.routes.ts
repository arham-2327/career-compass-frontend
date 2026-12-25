import { Routes } from '@angular/router';
import { ExpertEvaluationPage } from './expert-evaluation.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const expertEvaluationRoutes: Routes = [
  { path: 'evaluation/review', component: ExpertEvaluationPage, data: { section: 'Evaluation', title: 'Expert evaluation' } },
  { path: 'evaluation/review/:id', component: ExpertEvaluationPage, data: { section: 'Evaluation', title: 'Expert evaluation' } }
];
