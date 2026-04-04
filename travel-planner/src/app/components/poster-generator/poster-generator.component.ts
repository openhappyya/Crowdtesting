import { Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import html2canvas from 'html2canvas';
import { TripService } from '../../services/trip.service';
import { PosterTemplate, ScheduledItem, DaySchedule } from '../../models/trip-item.model';
import { CATEGORY_NAMES, CATEGORY_COLORS, CATEGORY_ICONS } from '../../data/sample-data';

@Component({
  selector: 'app-poster-generator',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './poster-generator.component.html',
  styleUrl: './poster-generator.component.scss'
})
export class PosterGeneratorComponent {
  private readonly tripService = inject(TripService);

  @ViewChild('posterContainer') posterContainer!: ElementRef<HTMLDivElement>;

  public readonly title = computed(() => this.tripService.title$());
  public readonly description = computed(() => this.tripService.description$());
  public readonly days = computed(() => this.tripService.days$());
  public readonly totalBudget = computed(() => this.tripService.totalBudget$());
  public readonly selectedCurrency = computed(() => this.tripService.selectedCurrency$());

  public readonly selectedTemplate = signal<PosterTemplate>('modern');
  public readonly isGenerating = signal(false);

  public readonly templates: Array<{ id: PosterTemplate; name: string; icon: string }> = [
    { id: 'modern', name: '现代简约', icon: '🎨' },
    { id: 'elegant', name: '优雅经典', icon: '✨' },
    { id: 'adventure', name: '冒险探索', icon: '🌍' }
  ];

  public readonly categoryNames = CATEGORY_NAMES;
  public readonly categoryColors = CATEGORY_COLORS;
  public readonly categoryIcons = CATEGORY_ICONS;

  selectTemplate(template: PosterTemplate): void {
    this.selectedTemplate.set(template);
  }

  getSortedItems(day: DaySchedule): ScheduledItem[] {
    return [...day.items].sort((a, b) => a.startTimeMinutes - b.startTimeMinutes);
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
    return this.tripService.getCurrencySymbol(this.selectedCurrency());
  }

  convertCost(amount: number): number {
    return this.tripService.convertCurrency(
      amount,
      this.tripService.tripPlan$().baseCurrency,
      this.selectedCurrency()
    );
  }

  formatCurrency(amount: number): string {
    const converted = this.convertCost(amount);
    const symbol = this.getCurrencySymbol();
    return `${symbol}${converted.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }

  async generatePoster(): Promise<void> {
    if (!this.posterContainer) return;

    this.isGenerating.set(true);

    try {
      const canvas = await html2canvas(this.posterContainer.nativeElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: null
      });

      const link = document.createElement('a');
      link.download = `${this.title()}-行程海报.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Failed to generate poster:', error);
    } finally {
      this.isGenerating.set(false);
    }
  }
}
