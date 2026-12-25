import { Routes } from '@angular/router';
import { EvaluationFeedbackPage } from './evaluation-feedback.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const evaluationFeedbackRoutes: Routes = [
  { path: 'evaluation/feedback', component: EvaluationFeedbackPage, data: { section: 'Evaluation', title: 'Student feedback' } }
];
