import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild } from '@angular/core';

interface Step {
  title: string;
  text: string;
  icon: string;
}

interface Feature {
  title: string;
  text: string;
  icon: string;
}

const NAV_HEIGHT = 84; // floating pill nav: 14px top pad + 64px bar + 6px bottom pad
// Extra scroll distance that keeps the section pinned after the last card is reached, so the
// (eased) card motion always finishes before the page moves on to the next section.
const END_HOLD = 260;

@Component({
  selector: 'app-landing-page',
  templateUrl: './landing.page.html',
  styleUrl: './landing.page.scss',
  standalone: false
})
export class LandingPage implements AfterViewInit, OnDestroy {
  readonly year = new Date().getFullYear();

  @ViewChild('fsSection', { static: true }) private sectionRef!: ElementRef<HTMLElement>;
  @ViewChild('fsTrack', { static: true }) private trackRef!: ElementRef<HTMLElement>;
  @ViewChild('fsBar', { static: true }) private barRef!: ElementRef<HTMLElement>;

  private rafId = 0;
  private current = 0; // smoothed progress (0..1)
  private target = 0;  // raw scroll progress (0..1)
  private maxShift = 0;
  private pinned = false;

  // Illustrative sample data for the hero preview only
  readonly sampleMatches = [
    { title: 'Software Engineer', field: 'Technology', score: 92 },
    { title: 'Data Analyst', field: 'Analytics', score: 87 },
    { title: 'UX Designer', field: 'Design', score: 81 }
  ];

  readonly steps: Step[] = [
    { title: 'Create your profile', text: 'Tell us about your grades, subjects and background in a few minutes.', icon: 'person_outline' },
    { title: 'Take the quiz', text: 'Answer a short quiz that uncovers your skills, interests and strengths.', icon: 'quiz' },
    { title: 'Get AI recommendations', text: 'Receive career and course matches ranked by how well they fit you.', icon: 'auto_awesome' },
    { title: 'Follow your roadmap', text: 'Work through a clear, step-by-step plan from where you are to where you want to be.', icon: 'route' }
  ];

  readonly features: Feature[] = [
    { title: 'Career Recommendations', text: 'Discover careers that match your strengths, interests and personality.', icon: 'work_outline' },
    { title: 'Course Suggestions', text: 'Find the degrees and programs that lead toward the career you want.', icon: 'school' },
    { title: 'Skill-Gap Analysis', text: 'See which skills you already have and which ones to build next.', icon: 'insights' },
    { title: 'Learning Roadmap', text: 'Get a personalised timeline of courses, skills and milestones.', icon: 'timeline' },
    { title: 'University Guidance', text: 'Compare universities and programs that suit your profile and goals.', icon: 'account_balance' },
    { title: 'CV Analyzer', text: 'Upload your CV and receive clear feedback to make it stand out.', icon: 'description' }
  ];

  constructor(private zone: NgZone) {}

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      window.addEventListener('scroll', this.onScroll, { passive: true });
      window.addEventListener('resize', this.onResize);
      this.onResize();
      this.setupReveal();
    });
  }

  private observer?: IntersectionObserver;

  // Fade/slide elements in as they enter the viewport
  private setupReveal(): void {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.landing .reveal'));
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    this.observer = new IntersectionObserver(entries => {
      for (const en of entries) {
        if (en.isIntersecting) { (en.target as HTMLElement).classList.add('in'); this.observer?.unobserve(en.target); }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(e => this.observer!.observe(e));
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onResize);
    cancelAnimationFrame(this.rafId);
    this.observer?.disconnect();
  }

  scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---- Horizontal scroll driven by vertical page scroll ----
  private onResize = (): void => {
    const section = this.sectionRef.nativeElement;
    const track = this.trackRef.nativeElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pinned = window.innerWidth > 760 && !reduce;
    section.classList.toggle('pinned', this.pinned);

    if (this.pinned) {
      this.maxShift = Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
      // Section is tall enough that scrolling it moves the track by exactly maxShift.
      section.style.height = `${this.maxShift + END_HOLD + window.innerHeight - NAV_HEIGHT}px`;
    } else {
      this.maxShift = 0;
      section.style.height = '';
      track.style.transform = '';
      this.barRef.nativeElement.style.transform = '';
      this.cards().forEach(c => { c.style.removeProperty('--s'); c.style.removeProperty('--o'); });
    }
    this.onScroll();
  };

  private onScroll = (): void => {
    if (!this.pinned || this.maxShift === 0) { return; }
    const top = this.sectionRef.nativeElement.getBoundingClientRect().top;
    this.target = Math.min(1, Math.max(0, (NAV_HEIGHT - top) / this.maxShift));
    if (!this.rafId) { this.rafId = requestAnimationFrame(this.tick); }
  };

  private tick = (): void => {
    this.rafId = 0;
    const diff = this.target - this.current;
    // Ease toward the target for a smooth, slightly weighted feel (works both directions).
    this.current = Math.abs(diff) < 0.0003 ? this.target : this.current + diff * 0.12;
    this.render();
    if (this.current !== this.target) { this.rafId = requestAnimationFrame(this.tick); }
  };

  private render(): void {
    this.trackRef.nativeElement.style.transform = `translate3d(${-this.current * this.maxShift}px,0,0)`;
    this.barRef.nativeElement.style.transform = `scaleX(${this.current})`;

    // The "focus" point travels from the first card's resting spot to the last card's resting spot,
    // so the first card is fully active at the start and the last card at the end.
    const cards = this.cards();
    const vw = document.documentElement.clientWidth;
    const first = cards[0];
    const last = cards[cards.length - 1];
    const start = first.offsetLeft + first.offsetWidth / 2;
    const end = last.offsetLeft + last.offsetWidth / 2 - this.maxShift;
    const focus = start + (end - start) * this.current;
    const reach = vw / 2;
    for (const card of cards) {
      const r = card.getBoundingClientRect();
      const d = Math.min(1, Math.abs(r.left + r.width / 2 - focus) / reach);
      card.style.setProperty('--s', (1 - d * 0.05).toFixed(3));
      card.style.setProperty('--o', (1 - d * 0.4).toFixed(3));
    }
  }

  private cards(): HTMLElement[] {
    return Array.from(this.trackRef.nativeElement.children) as HTMLElement[];
  }
}
