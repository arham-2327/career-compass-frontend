import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UserMenu } from '../../shared/user-menu/user-menu';
import { SkillsPage } from './skills.page';

describe('SkillsPage', () => {
  let fixture: ComponentFixture<SkillsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), FormsModule],
      providers: [provideHttpClient()],
      declarations: [SkillsPage, UserMenu]
    }).compileComponents();
    fixture = TestBed.createComponent(SkillsPage);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
