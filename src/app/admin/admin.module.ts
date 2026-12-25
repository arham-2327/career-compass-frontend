import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { AdminShell } from './admin-shell/admin-shell';
import { AdminDashboardPage } from './dashboard/admin-dashboard.page';
import { ContentReviewPage } from './content-review/content-review.page';
import { InterestQuizPage } from './interest-quiz/interest-quiz.page';
import { AdminFeedbackPage } from './feedback/admin-feedback.page';
import { EvaluationOverviewPage } from './evaluation-overview/evaluation-overview.page';
import { EvaluationCasesPage } from './evaluation-cases/evaluation-cases.page';
import { ExpertEvaluationPage } from './expert-evaluation/expert-evaluation.page';
import { EvaluationResultsPage } from './evaluation-results/evaluation-results.page';
import { EvaluationFeedbackPage } from './evaluation-feedback/evaluation-feedback.page';
import { EvaluationReportsPage } from './evaluation-reports/evaluation-reports.page';
import { adminDashboardRoutes } from './dashboard/admin-dashboard.routes';
import { contentReviewRoutes } from './content-review/content-review.routes';
import { interestQuizRoutes } from './interest-quiz/interest-quiz.routes';
import { adminFeedbackRoutes } from './feedback/admin-feedback.routes';
import { evaluationOverviewRoutes } from './evaluation-overview/evaluation-overview.routes';
import { evaluationCasesRoutes } from './evaluation-cases/evaluation-cases.routes';
import { expertEvaluationRoutes } from './expert-evaluation/expert-evaluation.routes';
import { evaluationResultsRoutes } from './evaluation-results/evaluation-results.routes';
import { evaluationFeedbackRoutes } from './evaluation-feedback/evaluation-feedback.routes';
import { evaluationReportsRoutes } from './evaluation-reports/evaluation-reports.routes';

// All admin pages live in this lazy-loaded module, so students never download the admin code.
// The shell (sidebar + top bar) wraps every page; the pages' own routes live next to them (<page>.routes.ts).
const routes: Routes = [
  {
    path: '',
    component: AdminShell,
    children: [
      ...adminDashboardRoutes,
      ...contentReviewRoutes,
      ...interestQuizRoutes,
      ...adminFeedbackRoutes,
      ...evaluationOverviewRoutes,
      ...evaluationCasesRoutes,
      ...expertEvaluationRoutes,
      ...evaluationResultsRoutes,
      ...evaluationFeedbackRoutes,
      ...evaluationReportsRoutes
    ]
  }
];

@NgModule({
  declarations: [
    AdminShell,
    AdminDashboardPage,
    ContentReviewPage,
    InterestQuizPage,
    AdminFeedbackPage,
    EvaluationOverviewPage,
    EvaluationCasesPage,
    ExpertEvaluationPage,
    EvaluationResultsPage,
    EvaluationFeedbackPage,
    EvaluationReportsPage
  ],
  imports: [CommonModule, FormsModule, RouterModule.forChild(routes)]
})
export class AdminModule {}
