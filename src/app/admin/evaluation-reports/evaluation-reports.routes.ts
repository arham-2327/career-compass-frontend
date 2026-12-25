import { Routes } from '@angular/router';
import { EvaluationReportsPage } from './evaluation-reports.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const evaluationReportsRoutes: Routes = [
  { path: 'evaluation/reports', component: EvaluationReportsPage, data: { section: 'Evaluation', title: 'Reports' } }
];
