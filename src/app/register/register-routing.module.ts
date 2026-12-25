import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { guestGuard } from '../core/auth.guard';
import { RegisterPage } from './register.page';

export const registerRoutes: Routes = [
  { path: 'register', component: RegisterPage, canActivate: [guestGuard] }
];

@NgModule({
  imports: [RouterModule.forChild(registerRoutes)],
  exports: [RouterModule]
})
export class RegisterRoutingModule {}
