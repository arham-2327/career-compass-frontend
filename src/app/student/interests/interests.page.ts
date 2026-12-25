import { Component, OnInit } from '@angular/core';

interface InterestTag {
  id: string;
  name: string;
  category: string;
  description?: string;
  relatedCareers?: string[];
}

interface StudentInterest {
  id: string;
  tagId: string;
  tagName: string;
  category: string;
  dateAdded: string;
  isCustom: boolean;
}

@Component({
  selector: 'app-interests',
  standalone: false,
  templateUrl: './interests.page.html',
  styleUrls: ['./interests.page.scss']
})
export class InterestsPage implements OnInit {
  // Canonical Interest Tags
  interestTags: InterestTag[] = [
    { 
      id: 'i1', 
      name: 'Artificial Intelligence', 
      category: 'Technology',
      description: 'Machine learning, neural networks, and AI systems',
      relatedCareers: ['AI Engineer', 'Machine Learning Specialist', 'Data Scientist']
    },
    { 
      id: 'i2', 
      name: 'Data Analysis', 
      category: 'Technology',
      description: 'Analyzing and interpreting complex data sets',
      relatedCareers: ['Data Analyst', 'Business Intelligence Analyst', 'Data Scientist']
    },
    { 
      id: 'i3', 
      name: 'Web Development', 
      category: 'Technology',
      description: 'Building and maintaining websites and web applications',
      relatedCareers: ['Frontend Developer', 'Full-Stack Developer', 'Web Designer']
    },
    { 
      id: 'i4', 
      name: 'Mobile Development', 
      category: 'Technology',
      description: 'Creating applications for mobile devices',
      relatedCareers: ['iOS Developer', 'Android Developer', 'Mobile App Developer']
    },
    { 
      id: 'i5', 
      name: 'Cloud Computing', 
      category: 'Technology',
      description: 'Working with cloud platforms and services',
      relatedCareers: ['Cloud Architect', 'DevOps Engineer', 'Cloud Solutions Engineer']
    },
    { 
      id: 'i6', 
      name: 'Cybersecurity', 
      category: 'Technology',
      description: 'Protecting systems and networks from threats',
      relatedCareers: ['Security Analyst', 'Penetration Tester', 'Security Engineer']
    },
    { 
      id: 'i7', 
      name: 'Game Development', 
      category: 'Creative',
      description: 'Designing and building video games',
      relatedCareers: ['Game Developer', 'Game Designer', 'Graphics Programmer']
    },
    { 
      id: 'i8', 
      name: 'UI/UX Design', 
      category: 'Creative',
      description: 'Designing user interfaces and experiences',
      relatedCareers: ['UX Designer', 'UI Designer', 'Product Designer']
    },
    { 
      id: 'i9', 
      name: 'Graphic Design', 
      category: 'Creative',
      description: 'Creating visual content and designs',
      relatedCareers: ['Graphic Designer', 'Visual Designer', 'Brand Designer']
    },
    { 
      id: 'i10', 
      name: 'Business Analytics', 
      category: 'Business',
      description: 'Using data to drive business decisions',
      relatedCareers: ['Business Analyst', 'Strategy Consultant', 'Operations Analyst']
    },
    { 
      id: 'i11', 
      name: 'Product Management', 
      category: 'Business',
      description: 'Overseeing product development and strategy',
      relatedCareers: ['Product Manager', 'Product Owner', 'Technical Product Manager']
    },
    { 
      id: 'i12', 
      name: 'Entrepreneurship', 
      category: 'Business',
      description: 'Starting and running businesses',
      relatedCareers: ['Startup Founder', 'Business Owner', 'Entrepreneur']
    },
    { 
      id: 'i13', 
      name: 'Research & Development', 
      category: 'Science',
      description: 'Conducting research and innovation',
      relatedCareers: ['Research Scientist', 'R&D Engineer', 'Academic Researcher']
    },
    { 
      id: 'i14', 
      name: 'Robotics', 
      category: 'Science',
      description: 'Designing and building robotic systems',
      relatedCareers: ['Robotics Engineer', 'Automation Engineer', 'Mechatronics Engineer']
    },
    { 
      id: 'i15', 
      name: 'IoT & Embedded Systems', 
      category: 'Science',
      description: 'Internet of Things and embedded devices',
      relatedCareers: ['IoT Engineer', 'Embedded Systems Developer', 'Hardware Engineer']
    },
    { 
      id: 'i16', 
      name: 'Digital Marketing', 
      category: 'Business',
      description: 'Online marketing and advertising',
      relatedCareers: ['Digital Marketing Manager', 'SEO Specialist', 'Content Strategist']
    },
    { 
      id: 'i17', 
      name: 'Content Creation', 
      category: 'Creative',
      description: 'Creating engaging digital content',
      relatedCareers: ['Content Creator', 'Technical Writer', 'Video Producer']
    },
    { 
      id: 'i18', 
      name: 'Teaching & Education', 
      category: 'Education',
      description: 'Educating and training others',
      relatedCareers: ['Teacher', 'Corporate Trainer', 'Educational Technology Specialist']
    }
  ];

  // Student's Selected Interests
  studentInterests: StudentInterest[] = [
    {
      id: 'si1',
      tagId: 'i1',
      tagName: 'Artificial Intelligence',
      category: 'Technology',
      dateAdded: '2024-01-10',
      isCustom: false
    },
    {
      id: 'si2',
      tagId: 'i2',
      tagName: 'Data Analysis',
      category: 'Technology',
      dateAdded: '2024-01-10',
      isCustom: false
    },
    {
      id: 'si3',
      tagId: 'i3',
      tagName: 'Web Development',
      category: 'Technology',
      dateAdded: '2024-02-15',
      isCustom: false
    }
  ];

  // UI State
  searchQuery = '';
  selectedCategory = 'all';
  customInterestText = '';
  showAddCustomModal = false;
  saving = false;
  showInterestDetails: string | null = null;

  ngOnInit() {
    // Load data from API in actual implementation
  }

  get categories(): string[] {
    const categories = new Set(this.interestTags.map(t => t.category));
    return Array.from(categories).sort();
  }

  get filteredInterestTags(): InterestTag[] {
    let tags = this.interestTags;

    // Filter out already selected interests
    const selectedTagIds = this.studentInterests.map(i => i.tagId);
    tags = tags.filter(t => !selectedTagIds.includes(t.id));

    // Filter by search query
    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      tags = tags.filter(t => 
        t.name.toLowerCase().includes(query) || 
        t.description?.toLowerCase().includes(query)
      );
    }

    // Filter by category
    if (this.selectedCategory !== 'all') {
      tags = tags.filter(t => t.category === this.selectedCategory);
    }

    return tags;
  }

  get groupedStudentInterests(): { [category: string]: StudentInterest[] } {
    const grouped: { [category: string]: StudentInterest[] } = {};
    
    this.studentInterests.forEach(interest => {
      if (!grouped[interest.category]) {
        grouped[interest.category] = [];
      }
      grouped[interest.category].push(interest);
    });

    return grouped;
  }

  get interestStats() {
    return {
      total: this.studentInterests.length,
      byCategory: this.categories.reduce((acc, cat) => {
        acc[cat] = this.studentInterests.filter(i => i.category === cat).length;
        return acc;
      }, {} as { [key: string]: number })
    };
  }

  async addInterest(tag: InterestTag) {
    this.saving = true;

    try {
      // API call will be added during integration
      await new Promise(resolve => setTimeout(resolve, 300));

      const newInterest: StudentInterest = {
        id: 'si' + Date.now(),
        tagId: tag.id,
        tagName: tag.name,
        category: tag.category,
        dateAdded: new Date().toISOString().split('T')[0],
        isCustom: false
      };

      this.studentInterests.push(newInterest);
    } catch (error) {
      console.error('Error adding interest:', error);
    } finally {
      this.saving = false;
    }
  }

  async removeInterest(interestId: string) {
    if (confirm('Are you sure you want to remove this interest?')) {
      this.studentInterests = this.studentInterests.filter(i => i.id !== interestId);
      // API call will be added during integration
    }
  }

  openAddCustomModal() {
    this.showAddCustomModal = true;
    this.customInterestText = '';
  }

  closeAddCustomModal() {
    this.showAddCustomModal = false;
    this.customInterestText = '';
  }

  async addCustomInterest() {
    if (!this.customInterestText.trim()) {
      return;
    }

    if (this.customInterestText.length > 100) {
      alert('Interest name must be less than 100 characters');
      return;
    }

    this.saving = true;

    try {
      // API call will be added during integration
      await new Promise(resolve => setTimeout(resolve, 500));

      const newInterest: StudentInterest = {
        id: 'si' + Date.now(),
        tagId: 'custom-' + Date.now(),
        tagName: this.customInterestText.trim(),
        category: 'Other',
        dateAdded: new Date().toISOString().split('T')[0],
        isCustom: true
      };

      this.studentInterests.push(newInterest);
      this.closeAddCustomModal();
    } catch (error) {
      console.error('Error adding custom interest:', error);
    } finally {
      this.saving = false;
    }
  }

  toggleInterestDetails(tagId: string) {
    this.showInterestDetails = this.showInterestDetails === tagId ? null : tagId;
  }

  getInterestTag(tagId: string): InterestTag | undefined {
    return this.interestTags.find(t => t.id === tagId);
  }

  getCategoryIcon(category: string): string {
    const icons: { [key: string]: string } = {
      'Technology': 'computer',
      'Creative': 'palette',
      'Business': 'business_center',
      'Science': 'science',
      'Education': 'school',
      'Other': 'interests'
    };
    return icons[category] || 'interests';
  }

  getCategoryColor(category: string): string {
    const colors: { [key: string]: string } = {
      'Technology': 'blue',
      'Creative': 'purple',
      'Business': 'orange',
      'Science': 'green',
      'Education': 'indigo',
      'Other': 'neutral'
    };
    return colors[category] || 'neutral';
  }
}
