import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AcademicsPage } from './academics.page';

export const academicsRoutes: Routes = [
  { path: 'student/academics', component: AcademicsPage }
];

@NgModule({
  imports: [RouterModule.forChild(academicsRoutes)],
  exports: [RouterModule]
})
export class AcademicsRoutingModule {}
