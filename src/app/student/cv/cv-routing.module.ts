import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CvPage } from './cv.page';

export const cvRoutes: Routes = [
  { path: 'student/cv', component: CvPage }
];

@NgModule({
  imports: [RouterModule.forChild(cvRoutes)],
  exports: [RouterModule]
})
export class CvRoutingModule {}
