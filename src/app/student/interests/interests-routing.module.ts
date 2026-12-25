import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InterestsPage } from './interests.page';

export const interestsRoutes: Routes = [
  { path: 'student/interests', component: InterestsPage }
];

@NgModule({
  imports: [RouterModule.forChild(interestsRoutes)],
  exports: [RouterModule]
})
export class InterestsRoutingModule {}
