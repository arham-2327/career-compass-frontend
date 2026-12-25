import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SkillsPage } from './skills.page';

export const skillsRoutes: Routes = [
  { path: 'student/skills', component: SkillsPage }
];

@NgModule({
  imports: [RouterModule.forChild(skillsRoutes)],
  exports: [RouterModule]
})
export class SkillsRoutingModule {}
