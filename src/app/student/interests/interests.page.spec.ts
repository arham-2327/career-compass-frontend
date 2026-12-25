import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UserMenu } from '../../shared/user-menu/user-menu';
import { InterestsPage } from './interests.page';

describe('InterestsPage', () => {
  let fixture: ComponentFixture<InterestsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), FormsModule],
      providers: [provideHttpClient()],
      declarations: [InterestsPage, UserMenu]
    }).compileComponents();
    fixture = TestBed.createComponent(InterestsPage);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
