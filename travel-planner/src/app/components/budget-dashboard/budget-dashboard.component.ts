import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TripService } from '../../services/trip.service';
import { Currency, ExpenseCategory } from '../../models/trip-item.model';
import { CATEGORY_NAMES, CATEGORY_COLORS, CATEGORY_ICONS } from '../../data/sample-data';

@Component({
  selector: 'app-budget-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './budget-dashboard.component.html',
  styleUrl: './budget-dashboard.component.scss'
})
export class BudgetDashboardComponent {
  private readonly tripService = inject(TripService);

  public readonly totalBudget = computed(() => this.tripService.totalBudget$());
  public readonly budgetByCategory = computed(() => this.tripService.budgetByCategory$());
  public readonly selectedCurrency = computed(() => this.tripService.selectedCurrency$());

  public readonly currencies: Currency[] = ['CNY', 'JPY', 'USD'];
  public readonly currencySymbols: Record<Currency, string> = {
    CNY: '¥',
    JPY: '¥',
    USD: '$'
  };
  public readonly currencyNames: Record<Currency, string> = {
    CNY: '人民币',
    JPY: '日元',
    USD: '美元'
  };

  public readonly categoryNames = CATEGORY_NAMES;
  public readonly categoryColors = CATEGORY_COLORS;
  public readonly categoryIcons = CATEGORY_ICONS;

  public readonly categories: ExpenseCategory[] = ['accommodation', 'food', 'transport', 'ticket', 'shopping', 'other'];

  get nonZeroCategories(): Array<{ category: ExpenseCategory; amount: number; percentage: number }> {
    const total = this.totalBudget();
    if (total === 0) return [];

    const budget = this.budgetByCategory();
    return this.categories
      .filter(cat => budget[cat] > 0)
      .map(category => ({
        category,
        amount: budget[category],
        percentage: Math.round((budget[category] / total) * 100)
      }))
      .sort((a, b) => b.amount - a.amount);
  }

  get ringSegments(): Array<{ category: ExpenseCategory; percentage: number; offset: number }> {
    const nonZero = this.nonZeroCategories;
    if (nonZero.length === 0) return [];

    let offset = 0;
    return nonZero.map(item => {
      const segment = {
        category: item.category,
        percentage: item.percentage,
        offset
      };
      offset += item.percentage;
      return segment;
    });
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

  getStrokeDasharray(percentage: number): string {
    const circumference = 2 * Math.PI * 40;
    const dashLength = (percentage / 100) * circumference;
    return `${dashLength} ${circumference}`;
  }

  getStrokeDashoffset(offset: number): number {
    const circumference = 2 * Math.PI * 40;
    return (offset / 100) * circumference;
  }

  getCategoryPercentage(category: ExpenseCategory): number {
    const total = this.totalBudget();
    if (total === 0) return 0;
    const budget = this.budgetByCategory();
    return Math.round((budget[category] / total) * 100);
  }
}
