import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { GeneratePage } from './generate/generate.page';
import { RecommendationsPage } from './recommendations.page';
import { HistoryPage } from './history/history.page';

export const recommendationRoutes: Routes = [
  { path: 'student/generate', component: GeneratePage },
  { path: 'student/recommendations', component: RecommendationsPage },
  { path: 'student/recommendations/history', component: HistoryPage }
];

@NgModule({
  imports: [RouterModule.forChild(recommendationRoutes)],
  exports: [RouterModule]
})
export class RecommendationsRoutingModule {}
