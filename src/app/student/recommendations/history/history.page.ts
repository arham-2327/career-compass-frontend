import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { RecRun, RecommendationService } from '../recommendation.service';

@Component({
  selector: 'app-recommendation-history-page',
  standalone: false,
  templateUrl: './history.page.html',
  styleUrl: './history.page.scss'
})
export class HistoryPage {
  runs: RecRun[];

  constructor(private readonly recs: RecommendationService, private readonly router: Router) {
    this.runs = this.recs.history();
  }

  dateLabel(run: RecRun): string {
    return new Date(run.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  }

  timeLabel(run: RecRun): string {
    return new Date(run.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }

  view(run: RecRun): void {
    this.recs.makeCurrent(run.id);
    this.router.navigate(['/student/recommendations']);
  }
}
