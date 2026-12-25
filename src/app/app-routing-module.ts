import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StudentShell } from './shared/student-shell/student-shell';
import { authGuard } from './core/auth.guard';
import { adminRoutes } from './admin/admin.routes';
import { landingRoutes } from './landing/landing-routing.module';
import { loginRoutes } from './login/login-routing.module';
import { registerRoutes } from './register/register-routing.module';
import { dashboardRoutes } from './student/dashboard/dashboard-routing.module';
import { profileRoutes } from './student/profile/profile-routing.module';
import { academicsRoutes } from './student/academics/academics-routing.module';
import { skillsRoutes } from './student/skills/skills-routing.module';
import { interestsRoutes } from './student/interests/interests-routing.module';
import { quizRoutes } from './student/quiz/quiz-routing.module';
import { skillTestRoutes } from './student/skill-test/skill-test-routing.module';
import { cvRoutes } from './student/cv/cv-routing.module';
import { recommendationRoutes } from './student/recommendations/recommendations-routing.module';
import { bookmarksRoutes } from './student/bookmarks/bookmarks-routing.module';

const routes: Routes = [
  ...landingRoutes,
  ...loginRoutes,
  ...registerRoutes,
  // Admin panel (own layout, ADMIN role only)
  ...adminRoutes,
  // All student pages share one layout, so the sidebar is created once and never re-renders
  // when navigating between pages.
  {
    path: '',
    component: StudentShell,
    canActivate: [authGuard],
    children: [
      ...dashboardRoutes,
      ...profileRoutes,
      ...academicsRoutes,
      ...skillsRoutes,
      ...interestsRoutes,
      ...quizRoutes,
      ...skillTestRoutes,
      ...cvRoutes,
      ...recommendationRoutes,
      ...bookmarksRoutes
    ]
  },
  { path: 'signup', redirectTo: 'register' },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
