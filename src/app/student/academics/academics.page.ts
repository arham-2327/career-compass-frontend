import { Component, OnInit } from '@angular/core';

interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  domain: string;
  semester: number;
  prerequisites?: string[];
}

interface StudentCourse {
  id: string;
  courseId: string;
  courseName: string;
  courseCode: string;
  grade: string | number;
  gradeType: 'percentage' | 'gpa' | 'letter';
  semester: number;
  year: number;
  credits: number;
  status: 'self-reported' | 'verified' | 'pending';
  completionStatus: 'completed' | 'in-progress' | 'dropped';
  requestedCourseName?: string;
}

@Component({
  selector: 'app-academics',
  standalone: false,
  templateUrl: './academics.page.html',
  styleUrls: ['./academics.page.scss']
})
export class AcademicsPage implements OnInit {
  // Available Courses
  availableCourses: Course[] = [
    { id: 'cs101', code: 'CS 101', name: 'Introduction to Programming', credits: 4, domain: 'Computer Science', semester: 1 },
    { id: 'cs102', code: 'CS 102', name: 'Data Structures', credits: 4, domain: 'Computer Science', semester: 2, prerequisites: ['cs101'] },
    { id: 'cs201', code: 'CS 201', name: 'Algorithms', credits: 4, domain: 'Computer Science', semester: 3, prerequisites: ['cs102'] },
    { id: 'cs301', code: 'CS 301', name: 'Database Systems', credits: 3, domain: 'Computer Science', semester: 4 },
    { id: 'math201', code: 'MATH 201', name: 'Calculus II', credits: 4, domain: 'Mathematics', semester: 2 },
    { id: 'stat101', code: 'STAT 101', name: 'Introduction to Statistics', credits: 3, domain: 'Statistics', semester: 2 }
  ];

  // Student's Completed Courses
  completedCourses: StudentCourse[] = [
    {
      id: 'sc1',
      courseId: 'cs101',
      courseName: 'Introduction to Programming',
      courseCode: 'CS 101',
      grade: 92,
      gradeType: 'percentage',
      semester: 1,
      year: 2021,
      credits: 4,
      status: 'verified',
      completionStatus: 'completed'
    },
    {
      id: 'sc2',
      courseId: 'cs102',
      courseName: 'Data Structures',
      courseCode: 'CS 102',
      grade: 88,
      gradeType: 'percentage',
      semester: 2,
      year: 2022,
      credits: 4,
      status: 'verified',
      completionStatus: 'completed'
    },
    {
      id: 'sc3',
      courseId: 'cs201',
      courseName: 'Algorithms',
      courseCode: 'CS 201',
      grade: 85,
      gradeType: 'percentage',
      semester: 3,
      year: 2022,
      credits: 4,
      status: 'self-reported',
      completionStatus: 'completed'
    },
    {
      id: 'sc4',
      courseId: 'math201',
      courseName: 'Calculus II',
      courseCode: 'MATH 201',
      grade: 90,
      gradeType: 'percentage',
      semester: 2,
      year: 2022,
      credits: 4,
      status: 'verified',
      completionStatus: 'completed'
    }
  ];

  // Form Data
  newCourse = {
    courseId: '',
    grade: '',
    gradeType: 'percentage' as 'percentage' | 'gpa' | 'letter',
    semester: 1,
    year: new Date().getFullYear(),
    customCourseName: ''
  };

  gradeTypes = [
    { value: 'percentage', label: 'Percentage (0-100)' },
    { value: 'gpa', label: 'GPA (0.0-4.0)' },
    { value: 'letter', label: 'Letter Grade (A-F)' }
  ];

  semesterOptions = Array.from({ length: 12 }, (_, i) => i + 1);
  yearOptions = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - 5 + i);

  // UI State
  showAddForm = false;
  showCustomCourseForm = false;
  searchQuery = '';
  filterDomain = 'all';
  sortBy: 'name' | 'code' | 'semester' = 'code';
  saving = false;
  errors: { [key: string]: string } = {};

  // Stats
  totalCredits = 0;
  averageGrade = 0;
  verifiedCount = 0;

  ngOnInit() {
    this.calculateStats();
  }

  get filteredCourses(): Course[] {
    let courses = this.availableCourses;

    // Filter by search query
    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      courses = courses.filter(c => 
        c.name.toLowerCase().includes(query) || 
        c.code.toLowerCase().includes(query)
      );
    }

    // Filter by domain
    if (this.filterDomain !== 'all') {
      courses = courses.filter(c => c.domain === this.filterDomain);
    }

    // Sort
    courses = [...courses].sort((a, b) => {
      if (this.sortBy === 'name') return a.name.localeCompare(b.name);
      if (this.sortBy === 'code') return a.code.localeCompare(b.code);
      return a.semester - b.semester;
    });

    return courses;
  }

  get domains(): string[] {
    const domains = new Set(this.availableCourses.map(c => c.domain));
    return Array.from(domains);
  }

  calculateStats() {
    this.totalCredits = this.completedCourses.reduce((sum, c) => sum + c.credits, 0);
    
    const percentageGrades = this.completedCourses
      .filter(c => c.gradeType === 'percentage' && typeof c.grade === 'number')
      .map(c => c.grade as number);
    
    if (percentageGrades.length > 0) {
      this.averageGrade = percentageGrades.reduce((sum, g) => sum + g, 0) / percentageGrades.length;
    }
    
    this.verifiedCount = this.completedCourses.filter(c => c.status === 'verified').length;
  }

  selectCourse(courseId: string) {
    this.newCourse.courseId = courseId;
    this.showAddForm = true;
    this.showCustomCourseForm = false;
  }

  openCustomCourseForm() {
    this.showCustomCourseForm = true;
    this.showAddForm = true;
    this.newCourse.courseId = '';
  }

  validateCourse(): boolean {
    this.errors = {};
    let isValid = true;

    if (!this.showCustomCourseForm && !this.newCourse.courseId) {
      this.errors['course'] = 'Please select a course';
      isValid = false;
    }

    if (this.showCustomCourseForm && !this.newCourse.customCourseName) {
      this.errors['customCourse'] = 'Please enter the course name';
      isValid = false;
    }

    if (!this.newCourse.grade) {
      this.errors['grade'] = 'Grade is required';
      isValid = false;
    } else {
      if (this.newCourse.gradeType === 'percentage') {
        const grade = Number(this.newCourse.grade);
        if (isNaN(grade) || grade < 0 || grade > 100) {
          this.errors['grade'] = 'Percentage must be between 0 and 100';
          isValid = false;
        }
      } else if (this.newCourse.gradeType === 'gpa') {
        const grade = Number(this.newCourse.grade);
        if (isNaN(grade) || grade < 0 || grade > 4.0) {
          this.errors['grade'] = 'GPA must be between 0.0 and 4.0';
          isValid = false;
        }
      }
    }

    return isValid;
  }

  async saveCourse() {
    if (!this.validateCourse()) {
      return;
    }

    this.saving = true;

    try {
      // API call will be added during integration
      await new Promise(resolve => setTimeout(resolve, 1000));

      const selectedCourse = this.availableCourses.find(c => c.id === this.newCourse.courseId);
      
      const newStudentCourse: StudentCourse = {
        id: 'sc' + Date.now(),
        courseId: this.newCourse.courseId,
        courseName: this.showCustomCourseForm ? this.newCourse.customCourseName : (selectedCourse?.name || ''),
        courseCode: selectedCourse?.code || 'CUSTOM',
        grade: this.newCourse.grade,
        gradeType: this.newCourse.gradeType,
        semester: this.newCourse.semester,
        year: this.newCourse.year,
        credits: selectedCourse?.credits || 3,
        status: 'self-reported',
        completionStatus: 'completed',
        requestedCourseName: this.showCustomCourseForm ? this.newCourse.customCourseName : undefined
      };

      this.completedCourses.unshift(newStudentCourse);
      this.calculateStats();
      this.resetForm();
    } catch (error) {
      console.error('Error saving course:', error);
    } finally {
      this.saving = false;
    }
  }

  deleteCourse(courseId: string) {
    if (confirm('Are you sure you want to remove this course from your records?')) {
      this.completedCourses = this.completedCourses.filter(c => c.id !== courseId);
      this.calculateStats();
    }
  }

  resetForm() {
    this.newCourse = {
      courseId: '',
      grade: '',
      gradeType: 'percentage',
      semester: 1,
      year: new Date().getFullYear(),
      customCourseName: ''
    };
    this.showAddForm = false;
    this.showCustomCourseForm = false;
    this.errors = {};
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'verified': return 'success';
      case 'self-reported': return 'warning';
      case 'pending': return 'neutral';
      default: return 'neutral';
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'verified': return 'verified';
      case 'self-reported': return 'schedule';
      case 'pending': return 'hourglass_empty';
      default: return 'help_outline';
    }
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'verified': return 'Verified by Admin';
      case 'self-reported': return 'Self-Reported';
      case 'pending': return 'Pending Verification';
      default: return 'Unknown';
    }
  }

  hasPrerequisites(course: Course): boolean {
    return course.prerequisites && course.prerequisites.length > 0 || false;
  }

  arePrerequisitesMet(course: Course): boolean {
    if (!this.hasPrerequisites(course)) return true;
    
    const completedCourseIds = this.completedCourses.map(c => c.courseId);
    return course.prerequisites!.every(prereq => completedCourseIds.includes(prereq));
  }
}
