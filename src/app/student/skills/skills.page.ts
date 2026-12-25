import { Component, OnInit } from '@angular/core';

interface Skill {
  id: string;
  name: string;
  category: string;
  description?: string;
}

interface StudentSkill {
  id: string;
  skillId: string;
  skillName: string;
  category: string;
  proficiencyLevel: number; // 0-3: 0=missing, 1=beginner, 2=intermediate, 3=advanced
  assessmentSource: 'self-reported' | 'course-based' | 'quiz-verified' | 'admin-verified';
  dateAdded: string;
  supportedLevel?: number;
}

@Component({
  selector: 'app-skills',
  standalone: false,
  templateUrl: './skills.page.html',
  styleUrls: ['./skills.page.scss']
})
export class SkillsPage implements OnInit {
  // Master Skills List
  masterSkills: Skill[] = [
    { id: 's1', name: 'Python', category: 'Programming Languages', description: 'General-purpose programming language' },
    { id: 's2', name: 'JavaScript', category: 'Programming Languages', description: 'Web development language' },
    { id: 's3', name: 'Java', category: 'Programming Languages', description: 'Object-oriented programming' },
    { id: 's4', name: 'C++', category: 'Programming Languages', description: 'Systems programming language' },
    { id: 's5', name: 'SQL', category: 'Database', description: 'Database query language' },
    { id: 's6', name: 'React', category: 'Web Development', description: 'JavaScript library for UIs' },
    { id: 's7', name: 'Angular', category: 'Web Development', description: 'Web application framework' },
    { id: 's8', name: 'Node.js', category: 'Web Development', description: 'JavaScript runtime' },
    { id: 's9', name: 'Machine Learning', category: 'AI & Data Science', description: 'ML algorithms and models' },
    { id: 's10', name: 'Data Analysis', category: 'AI & Data Science', description: 'Analyzing and interpreting data' },
    { id: 's11', name: 'Deep Learning', category: 'AI & Data Science', description: 'Neural networks' },
    { id: 's12', name: 'TensorFlow', category: 'AI & Data Science', description: 'ML framework' },
    { id: 's13', name: 'Git', category: 'Tools & Technologies', description: 'Version control system' },
    { id: 's14', name: 'Docker', category: 'Tools & Technologies', description: 'Containerization platform' },
    { id: 's15', name: 'AWS', category: 'Cloud Computing', description: 'Amazon Web Services' },
    { id: 's16', name: 'Azure', category: 'Cloud Computing', description: 'Microsoft cloud platform' },
    { id: 's17', name: 'REST APIs', category: 'Web Development', description: 'RESTful web services' },
    { id: 's18', name: 'MongoDB', category: 'Database', description: 'NoSQL database' },
    { id: 's19', name: 'PostgreSQL', category: 'Database', description: 'Relational database' },
    { id: 's20', name: 'Data Visualization', category: 'AI & Data Science', description: 'Visual data representation' }
  ];

  // Student's Skills
  studentSkills: StudentSkill[] = [
    {
      id: 'ss1',
      skillId: 's1',
      skillName: 'Python',
      category: 'Programming Languages',
      proficiencyLevel: 3,
      assessmentSource: 'course-based',
      dateAdded: '2024-01-15',
      supportedLevel: 3
    },
    {
      id: 'ss2',
      skillId: 's2',
      skillName: 'JavaScript',
      category: 'Programming Languages',
      proficiencyLevel: 2,
      assessmentSource: 'self-reported',
      dateAdded: '2024-02-10',
      supportedLevel: 2
    },
    {
      id: 'ss3',
      skillId: 's5',
      skillName: 'SQL',
      category: 'Database',
      proficiencyLevel: 2,
      assessmentSource: 'course-based',
      dateAdded: '2024-03-05',
      supportedLevel: 2
    },
    {
      id: 'ss4',
      skillId: 's9',
      skillName: 'Machine Learning',
      category: 'AI & Data Science',
      proficiencyLevel: 2,
      assessmentSource: 'self-reported',
      dateAdded: '2024-04-20',
      supportedLevel: 1
    }
  ];

  proficiencyLevels = [
    { value: 1, label: 'Beginner', description: 'Basic understanding and limited experience', color: 'neutral' },
    { value: 2, label: 'Intermediate', description: 'Moderate experience, can work independently', color: 'primary' },
    { value: 3, label: 'Advanced', description: 'Extensive experience, can mentor others', color: 'success' }
  ];

  // UI State
  searchQuery = '';
  selectedCategory = 'all';
  showAddSkillModal = false;
  selectedSkillToAdd: Skill | null = null;
  newSkillProficiency = 2;
  saving = false;

  // View Mode
  viewMode: 'grid' | 'list' = 'grid';

  ngOnInit() {
    // Load data from API in actual implementation
  }

  get categories(): string[] {
    const categories = new Set(this.masterSkills.map(s => s.category));
    return Array.from(categories).sort();
  }

  get filteredMasterSkills(): Skill[] {
    let skills = this.masterSkills;

    // Filter out already added skills
    const addedSkillIds = this.studentSkills.map(s => s.skillId);
    skills = skills.filter(s => !addedSkillIds.includes(s.id));

    // Filter by search query
    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      skills = skills.filter(s => 
        s.name.toLowerCase().includes(query) || 
        s.description?.toLowerCase().includes(query)
      );
    }

    // Filter by category
    if (this.selectedCategory !== 'all') {
      skills = skills.filter(s => s.category === this.selectedCategory);
    }

    return skills;
  }

  get groupedStudentSkills(): { [category: string]: StudentSkill[] } {
    const grouped: { [category: string]: StudentSkill[] } = {};
    
    this.studentSkills.forEach(skill => {
      if (!grouped[skill.category]) {
        grouped[skill.category] = [];
      }
      grouped[skill.category].push(skill);
    });

    return grouped;
  }

  get skillStats() {
    return {
      total: this.studentSkills.length,
      beginner: this.studentSkills.filter(s => s.proficiencyLevel === 1).length,
      intermediate: this.studentSkills.filter(s => s.proficiencyLevel === 2).length,
      advanced: this.studentSkills.filter(s => s.proficiencyLevel === 3).length,
      verified: this.studentSkills.filter(s => s.assessmentSource !== 'self-reported').length
    };
  }

  openAddSkillModal(skill: Skill) {
    this.selectedSkillToAdd = skill;
    this.newSkillProficiency = 2;
    this.showAddSkillModal = true;
  }

  closeAddSkillModal() {
    this.showAddSkillModal = false;
    this.selectedSkillToAdd = null;
  }

  async addSkill() {
    if (!this.selectedSkillToAdd) return;

    this.saving = true;

    try {
      // API call will be added during integration
      await new Promise(resolve => setTimeout(resolve, 500));

      const newStudentSkill: StudentSkill = {
        id: 'ss' + Date.now(),
        skillId: this.selectedSkillToAdd.id,
        skillName: this.selectedSkillToAdd.name,
        category: this.selectedSkillToAdd.category,
        proficiencyLevel: this.newSkillProficiency,
        assessmentSource: 'self-reported',
        dateAdded: new Date().toISOString().split('T')[0],
        supportedLevel: this.newSkillProficiency
      };

      this.studentSkills.push(newStudentSkill);
      this.closeAddSkillModal();
    } catch (error) {
      console.error('Error adding skill:', error);
    } finally {
      this.saving = false;
    }
  }

  async updateProficiency(skillId: string, newLevel: number) {
    const skill = this.studentSkills.find(s => s.id === skillId);
    if (skill) {
      skill.proficiencyLevel = newLevel;
      // API call will be added during integration
      console.log('Updated proficiency:', skill.skillName, newLevel);
    }
  }

  async removeSkill(skillId: string) {
    if (confirm('Are you sure you want to remove this skill?')) {
      this.studentSkills = this.studentSkills.filter(s => s.id !== skillId);
      // API call will be added during integration
    }
  }

  getProficiencyLabel(level: number): string {
    const proficiency = this.proficiencyLevels.find(p => p.value === level);
    return proficiency?.label || 'Unknown';
  }

  getProficiencyColor(level: number): string {
    const proficiency = this.proficiencyLevels.find(p => p.value === level);
    return proficiency?.color || 'neutral';
  }

  getAssessmentBadgeColor(source: string): string {
    switch (source) {
      case 'admin-verified': return 'success';
      case 'quiz-verified': return 'primary';
      case 'course-based': return 'primary';
      case 'self-reported': return 'warning';
      default: return 'neutral';
    }
  }

  getAssessmentLabel(source: string): string {
    switch (source) {
      case 'admin-verified': return 'Admin Verified';
      case 'quiz-verified': return 'Quiz Verified';
      case 'course-based': return 'Course Based';
      case 'self-reported': return 'Self-Reported';
      default: return 'Unknown';
    }
  }

  getSkillStatus(skill: StudentSkill): 'strong' | 'weak' | 'missing' | 'unknown' {
    // This would be calculated based on required level in actual implementation
    if (skill.proficiencyLevel === 3) return 'strong';
    if (skill.proficiencyLevel === 2) return 'weak';
    if (skill.proficiencyLevel === 1) return 'weak';
    return 'missing';
  }

  toggleViewMode() {
    this.viewMode = this.viewMode === 'grid' ? 'list' : 'grid';
  }
}
