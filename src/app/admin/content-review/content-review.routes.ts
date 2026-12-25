import { Routes } from '@angular/router';
import { ContentReviewPage } from './content-review.page';

// Paths are relative to /admin (see admin.routes.ts). `data` feeds the shell's top bar.
export const contentReviewRoutes: Routes = [
  { path: 'content', component: ContentReviewPage, data: { section: 'Content', title: 'AI content review' } }
];
