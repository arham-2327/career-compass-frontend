import { Component } from '@angular/core';

// Persistent layout for all student pages: the sidebar is created once and stays on screen
// while only the page inside <router-outlet> changes (no flicker when navigating).
@Component({
  selector: 'app-student-shell',
  templateUrl: './student-shell.html',
  styleUrl: './student-shell.scss',
  standalone: false
})
export class StudentShell {}