import { Component } from '@angular/core';

@Component({
  selector: 'app-student-layout',
  standalone: false,
  templateUrl: './student-layout.component.html',
  styleUrls: ['./student-layout.component.css']
})
export class StudentLayoutComponent {
  sidebarOpen = true;
  
  studentName = 'Arham Khan';
  studentEmail = 'arham@example.com';

  navigationItems = [
    { 
      label: 'Dashboard', 
      icon: 'dashboard', 
      route: '/student/dashboard',
      active: true 
    },
    { 
      label: 'Profile', 
      icon: 'person', 
      route: '/student/profile',
      active: false 
    },
    { 
      label: 'Academic Records', 
      icon: 'school', 
      route: '/student/academics',
      active: false 
    },
    { 
      label: 'Skills', 
      icon: 'code', 
      route: '/student/skills',
      active: false 
    },
    { 
      label: 'Interests', 
      icon: 'favorite', 
      route: '/student/interests',
      active: false 
    },
    { 
      label: 'Career Goals', 
      icon: 'flag', 
      route: '/student/career-goals',
      active: false 
    },
    { 
      label: 'Recommendations', 
      icon: 'lightbulb', 
      route: '/student/recommendations',
      active: false 
    },
    { 
      label: 'History', 
      icon: 'history', 
      route: '/student/recommendation-history',
      active: false 
    }
  ];

  toggleSidebar() {
    this.sidebarOpen = !this.sidebarOpen;
  }

  logout() {
    // Logout logic will be added during integration
    console.log('Logout clicked');
  }
}
