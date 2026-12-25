import { Routes } from '@angular/router';
import { EvaluationOverviewPage } from './evaluation-overview.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const evaluationOverviewRoutes: Routes = [
  { path: 'evaluation', component: EvaluationOverviewPage, data: { section: 'Evaluation', title: 'Overview' } }
];
