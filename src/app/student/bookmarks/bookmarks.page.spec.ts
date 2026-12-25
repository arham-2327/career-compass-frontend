import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UserMenu } from '../../shared/user-menu/user-menu';
import { BookmarksPage } from './bookmarks.page';

describe('BookmarksPage', () => {
  let fixture: ComponentFixture<BookmarksPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), FormsModule],
      providers: [provideHttpClient()],
      declarations: [BookmarksPage, UserMenu]
    }).compileComponents();
    fixture = TestBed.createComponent(BookmarksPage);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
