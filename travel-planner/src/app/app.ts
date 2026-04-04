import { Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { InspirationSidebarComponent } from './components/inspiration-sidebar/inspiration-sidebar.component';
import { KanbanBoardComponent } from './components/kanban-board/kanban-board.component';
import { TimelineViewComponent } from './components/timeline-view/timeline-view.component';
import { BudgetDashboardComponent } from './components/budget-dashboard/budget-dashboard.component';
import { PosterGeneratorComponent } from './components/poster-generator/poster-generator.component';
import { TripService } from './services/trip.service';
import { Currency } from './models/trip-item.model';

type ViewMode = 'kanban' | 'timeline' | 'budget' | 'poster';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    InspirationSidebarComponent,
    KanbanBoardComponent,
    TimelineViewComponent,
    BudgetDashboardComponent,
    PosterGeneratorComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly tripService = inject(TripService);

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  public readonly currentView = signal<ViewMode>('kanban');
  public readonly showSidebar = signal(true);
  public readonly isExporting = signal(false);
  public readonly showImportModal = signal(false);
  public readonly importError = signal<string | null>(null);

  public readonly title = computed(() => this.tripService.title$());
  public readonly totalBudget = computed(() => this.tripService.totalBudget$());
  public readonly selectedCurrency = computed(() => this.tripService.selectedCurrency$());

  public readonly views: Array<{ id: ViewMode; name: string; icon: string }> = [
    { id: 'kanban', name: '看板', icon: '📋' },
    { id: 'timeline', name: '时间轴', icon: '📊' },
    { id: 'budget', name: '预算', icon: '💰' },
    { id: 'poster', name: '海报', icon: '🖼️' }
  ];

  public readonly currencies: Currency[] = ['CNY', 'JPY', 'USD'];
  public readonly currencyNames: Record<Currency, string> = {
    CNY: '人民币',
    JPY: '日元',
    USD: '美元'
  };

  switchView(view: ViewMode): void {
    this.currentView.set(view);
  }

  toggleSidebar(): void {
    this.showSidebar.update(prev => !prev);
  }

  switchCurrency(currency: Currency): void {
    this.tripService.switchCurrency(currency);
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

  exportData(): void {
    this.isExporting.set(true);
    
    try {
      const jsonData = this.tripService.exportToJson();
      const blob = new Blob([jsonData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${this.title()}-行程规划.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      this.isExporting.set(false);
    }
  }

  openImportModal(): void {
    this.showImportModal.set(true);
    this.importError.set(null);
  }

  closeImportModal(): void {
    this.showImportModal.set(false);
    this.importError.set(null);
  }

  triggerFileInput(): void {
    this.fileInput.nativeElement.click();
  }

  handleFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const success = this.tripService.importFromJson(content);
        
        if (success) {
          this.closeImportModal();
        } else {
          this.importError.set('文件格式不正确，请确保是有效的行程规划JSON文件');
        }
      } catch (error) {
        this.importError.set('文件解析失败，请检查文件格式');
      }
    };
    reader.readAsText(file);
    
    input.value = '';
  }

  resetToSample(): void {
    if (confirm('确定要重置为示例数据吗？当前所有修改将丢失。')) {
      this.tripService.resetToSample();
    }
  }
}
