import { Component, ElementRef, HostListener } from '@angular/core';
import { AuthService } from '../../core/auth.service';

type Panel = 'none' | 'profile' | 'notifications';

interface Notice {
  id: number;
  icon: string;
  title: string;
  text: string;
  time: string;
}

const READ_KEY = 'cc.notifications.read';

@Component({
  selector: 'app-user-menu',
  templateUrl: './user-menu.html',
  styleUrl: './user-menu.scss',
  standalone: false
})
export class UserMenu {
  open: Panel = 'none';

  // Sample notifications. There is no notifications API yet (memory.md D21); replace with API data when it exists.
  readonly notices: Notice[] = [
    { id: 1, icon: 'auto_awesome', title: 'Your recommendations are ready', text: 'See your top 5 career matches.', time: '2 hours ago' },
    { id: 2, icon: 'person_outline', title: 'Complete your profile', text: 'Add your skills to improve your matches.', time: 'Yesterday' },
    { id: 3, icon: 'bolt', title: 'New skill test available', text: 'Test your Python skills in 9 minutes.', time: '3 days ago' }
  ];
  private read = new Set<number>(this.loadRead());

  constructor(private readonly host: ElementRef<HTMLElement>, private readonly auth: AuthService) {}

  // Always the logged-in account (the profile page updates it when the name is saved).
  get name(): string { return this.auth.user?.name ?? ''; }
  get email(): string { return this.auth.user?.email ?? ''; }
  get role(): string { return this.auth.isAdmin ? 'Admin' : 'Student'; }

  get initial(): string {
    return (this.name.trim().charAt(0) || '?').toUpperCase();
  }

  get unread(): number {
    return this.notices.filter((n) => !this.read.has(n.id)).length;
  }

  isUnread(n: Notice): boolean {
    return !this.read.has(n.id);
  }

  toggle(panel: Exclude<Panel, 'none'>): void {
    this.open = this.open === panel ? 'none' : panel;
  }

  close(): void {
    this.open = 'none';
  }

  markRead(n: Notice): void {
    this.read.add(n.id);
    this.saveRead();
  }

  markAllRead(): void {
    this.notices.forEach((n) => this.read.add(n.id));
    this.saveRead();
  }

  logout(): void {
    this.close();
    this.auth.logout();
  }

  // Close when clicking elsewhere or pressing Escape
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.open !== 'none' && !this.host.nativeElement.contains(event.target as Node)) { this.close(); }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  private loadRead(): number[] {
    try { return JSON.parse(localStorage.getItem(READ_KEY) ?? '[]') as number[]; } catch { return []; }
  }

  private saveRead(): void {
    try { localStorage.setItem(READ_KEY, JSON.stringify([...this.read])); } catch { /* storage unavailable */ }
  }
}
