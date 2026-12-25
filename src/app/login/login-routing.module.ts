import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { guestGuard } from '../core/auth.guard';
import { LoginPage } from './login.page';

export const loginRoutes: Routes = [
  { path: 'login', component: LoginPage, canActivate: [guestGuard] }
];

@NgModule({
  imports: [RouterModule.forChild(loginRoutes)],
  exports: [RouterModule]
})
export class LoginRoutingModule {}
