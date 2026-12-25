import { NgModule, inject, provideAppInitializer } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { AuthService } from './core/auth.service';
import { authInterceptor } from './core/auth.interceptor';
import { AuthPage } from './shared/auth-page/auth-page';
import { LandingPage } from './landing/landing.page';
import { LoginPage } from './login/login.page';
import { RegisterPage } from './register/register.page';

// Student Pages
import { DashboardPage } from './student/dashboard/dashboard.page';
import { ProfilePage } from './student/profile/profile.page';
import { AcademicsPage } from './student/academics/academics.page';
import { SkillsPage } from './student/skills/skills.page';
import { InterestsPage } from './student/interests/interests.page';
import { QuizPage } from './student/quiz/quiz.page';
import { QuizResultPage } from './student/quiz/quiz-result.page';
import { SkillTestPage } from './student/skill-test/skill-test.page';
import { CvPage } from './student/cv/cv.page';
import { GeneratePage } from './student/recommendations/generate/generate.page';
import { RecommendationsPage } from './student/recommendations/recommendations.page';
import { HistoryPage } from './student/recommendations/history/history.page';
import { BookmarksPage } from './student/bookmarks/bookmarks.page';

// Shared Layout
import { StudentLayoutComponent } from './shared/layout/student-layout.component';
import { StudentShell } from './shared/student-shell/student-shell';
import { UserMenu } from './shared/user-menu/user-menu';
import { AppSelect } from './shared/select/app-select';

@NgModule({
  declarations: [
    App,
    AuthPage,
    LandingPage,
    LoginPage,
    RegisterPage,
    // Student Pages
    DashboardPage,
    ProfilePage,
    AcademicsPage,
    SkillsPage,
    InterestsPage,
    QuizPage,
    QuizResultPage,
    SkillTestPage,
    CvPage,
    GeneratePage,
    RecommendationsPage,
    HistoryPage,
    BookmarksPage,
    // Shared Components
    StudentLayoutComponent,
    StudentShell,
    UserMenu
  ],
  imports: [
    BrowserModule,
    CommonModule,
    FormsModule,
    AppSelect, // standalone styled dropdown
    AppRoutingModule
  ],
  providers: [
    provideHttpClient(withInterceptors([authInterceptor])),
    // Before the first screen: validate the saved token and load the profile skills other pages read synchronously.
    provideAppInitializer(() => inject(AuthService).restore())
  ],
  bootstrap: [App]
})
export class AppModule { }
