import { Routes } from '@angular/router';
import { EvaluationCasesPage } from './evaluation-cases.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const evaluationCasesRoutes: Routes = [
  { path: 'evaluation/cases', component: EvaluationCasesPage, data: { section: 'Evaluation', title: 'Evaluation cases' } }
];
