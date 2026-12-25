import { Routes } from '@angular/router';
import { EvaluationResultsPage } from './evaluation-results.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const evaluationResultsRoutes: Routes = [
  { path: 'evaluation/results', component: EvaluationResultsPage, data: { section: 'Evaluation', title: 'Results' } }
];
