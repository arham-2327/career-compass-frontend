import { Injectable } from '@angular/core';

export interface SkillItem { id: number; name: string; check?: boolean; }
export interface EduItem { id: number; degree: string; institution: string; period: string; check?: boolean; }
export interface CertItem { id: number; name: string; issuer: string; year: string; check?: boolean; }
export interface ProjectItem { id: number; title: string; description: string; check?: boolean; }
export interface ExpItem { id: number; role: string; company: string; period: string; description: string; check?: boolean; }

export interface CvData {
  technical: SkillItem[];
  soft: SkillItem[];
  education: EduItem[];
  certifications: CertItem[];
  projects: ProjectItem[];
  experience: ExpItem[];
}

const KEY = 'cc.cv.data';
let seq = 1;
export const uid = (): number => seq++;

@Injectable({ providedIn: 'root' })
export class CvService {
  /**
   * INTEGRATION POINT: send the file to your backend and return what it extracted, e.g.
   *   const body = new FormData(); body.append('cv', file);
   *   return firstValueFrom(this.http.post<CvData>('/api/cv/extract', body));
   * Items the backend is unsure about can be returned with check: true so the student looks at them.
   * Here we simulate the analysis delay and return sample data.
   */
  async extract(_file: File): Promise<CvData> {
    await new Promise((resolve) => setTimeout(resolve, 3400));
    const skill = (name: string, check = false): SkillItem => ({ id: uid(), name, check });
    return {
      technical: [skill('Python'), skill('JavaScript'), skill('SQL'), skill('Git'), skill('HTML/CSS'), skill('React', true)],
      soft: [skill('Communication'), skill('Teamwork'), skill('Problem solving')],
      education: [
        { id: uid(), degree: 'BSc in Computer Science', institution: 'Stanford University', period: '2021 – 2025' },
        { id: uid(), degree: 'Higher Secondary (Pre-Engineering)', institution: 'City College', period: '2019 – 2021', check: true }
      ],
      certifications: [
        { id: uid(), name: 'Google Data Analytics Certificate', issuer: 'Coursera', year: '2024' },
        { id: uid(), name: 'Cloud Practitioner', issuer: 'AWS', year: '2024', check: true }
      ],
      projects: [
        { id: uid(), title: 'Student Portal', description: 'Web app for course registration built with React and Node.js.' },
        { id: uid(), title: 'Sales Dashboard', description: 'Interactive dashboard that analyses monthly sales using Python and SQL.' }
      ],
      experience: [
        { id: uid(), role: 'Software Intern', company: 'TechNova', period: 'Jun – Aug 2024', description: 'Built REST API endpoints, fixed bugs and wrote unit tests as part of a 5-person team.' }
      ]
    };
  }

  // Replace with an API call that saves the verified data to the student profile.
  save(data: CvData): void {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage unavailable */ }
  }

  load(): CvData | null {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as CvData) : null;
    } catch { return null; }
  }
}
