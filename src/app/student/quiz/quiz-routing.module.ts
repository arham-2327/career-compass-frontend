import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { QuizPage } from './quiz.page';
import { QuizResultPage } from './quiz-result.page';

export const quizRoutes: Routes = [
  { path: 'student/quiz', component: QuizPage },
  { path: 'student/quiz/result', component: QuizResultPage }
];

@NgModule({
  imports: [RouterModule.forChild(quizRoutes)],
  exports: [RouterModule]
})
export class QuizRoutingModule {}
