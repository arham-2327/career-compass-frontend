import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UserMenu } from '../../shared/user-menu/user-menu';
import { AcademicsPage } from './academics.page';

describe('AcademicsPage', () => {
  let fixture: ComponentFixture<AcademicsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([]), FormsModule],
      providers: [provideHttpClient()],
      declarations: [AcademicsPage, UserMenu]
    }).compileComponents();
    fixture = TestBed.createComponent(AcademicsPage);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
