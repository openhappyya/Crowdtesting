import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TripService } from '../../services/trip.service';
import { ScheduledItem, DaySchedule } from '../../models/trip-item.model';
import { CATEGORY_NAMES, CATEGORY_COLORS } from '../../data/sample-data';

@Component({
  selector: 'app-timeline-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './timeline-view.component.html',
  styleUrl: './timeline-view.component.scss'
})
export class TimelineViewComponent {
  private readonly tripService = inject(TripService);

  public readonly days = computed(() => this.tripService.days$());
  public readonly selectedDayIndex = signal(0);

  public readonly categoryNames = CATEGORY_NAMES;
  public readonly categoryColors = CATEGORY_COLORS;

  public readonly timeSlots = Array.from({ length: 24 }, (_, i) => i);

  get selectedDay(): DaySchedule | undefined {
    return this.days()[this.selectedDayIndex()];
  }

  get sortedItems(): ScheduledItem[] {
    const day = this.selectedDay;
    if (!day) return [];
    return [...day.items].sort((a, b) => a.startTimeMinutes - b.startTimeMinutes);
  }

  get gaps(): Array<{ start: number; end: number; duration: number }> {
    return this.tripService.getGapsForDay(this.selectedDayIndex());
  }

  selectDay(index: number): void {
    this.selectedDayIndex.set(index);
  }

  getItemTop(item: ScheduledItem): number {
    return (item.startTimeMinutes / 1440) * 100;
  }

  getItemHeight(item: ScheduledItem): number {
    return (item.durationMinutes / 1440) * 100;
  }

  getGapTop(gap: { start: number; end: number; duration: number }): number {
    return (gap.start / 1440) * 100;
  }

  getGapHeight(gap: { start: number; end: number; duration: number }): number {
    return (gap.duration / 1440) * 100;
  }

  formatTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) {
      return `${mins}分钟`;
    }
    if (mins === 0) {
      return `${hours}小时`;
    }
    return `${hours}小时${mins}分钟`;
  }

  getCurrencySymbol(): string {
    return this.tripService.getCurrencySymbol(this.tripService.selectedCurrency$());
  }

  convertCost(amount: number): number {
    return this.tripService.convertCurrency(
      amount,
      this.tripService.tripPlan$().baseCurrency,
      this.tripService.selectedCurrency$()
    );
  }
}
