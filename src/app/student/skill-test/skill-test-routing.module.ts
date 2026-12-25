import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SkillTestPage } from './skill-test.page';

export const skillTestRoutes: Routes = [
  { path: 'student/skill-test', component: SkillTestPage }
];

@NgModule({
  imports: [RouterModule.forChild(skillTestRoutes)],
  exports: [RouterModule]
})
export class SkillTestRoutingModule {}
