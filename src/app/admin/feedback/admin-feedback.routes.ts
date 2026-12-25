import { Routes } from '@angular/router';
import { AdminFeedbackPage } from './admin-feedback.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const adminFeedbackRoutes: Routes = [
  { path: 'feedback', component: AdminFeedbackPage, data: { section: 'Insights', title: 'Feedback & analytics' } }
];
