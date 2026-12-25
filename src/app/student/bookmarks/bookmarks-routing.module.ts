import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BookmarksPage } from './bookmarks.page';

export const bookmarksRoutes: Routes = [
  { path: 'student/bookmarks', component: BookmarksPage }
];

@NgModule({
  imports: [RouterModule.forChild(bookmarksRoutes)],
  exports: [RouterModule]
})
export class BookmarksRoutingModule {}
