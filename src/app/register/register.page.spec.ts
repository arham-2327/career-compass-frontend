import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { provideHttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { RegisterPage } from './register.page';
import { AuthPage } from '../shared/auth-page/auth-page';

describe('RegisterPage', () => {
  let fixture: ComponentFixture<RegisterPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [provideHttpClient()],
      declarations: [RegisterPage, AuthPage]
    }).compileComponents();
    fixture = TestBed.createComponent(RegisterPage);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
