import { Injectable, signal, computed, effect } from '@angular/core';
import { v4 as uuidv4 } from 'uuid';
import { TripPlan, TripItem, ScheduledItem, DaySchedule, Currency, ExpenseCategory } from '../models/trip-item.model';
import { generateSampleTripPlan, EXCHANGE_RATES, CATEGORY_COLORS, CATEGORY_ICONS } from '../data/sample-data';

const STORAGE_KEY = 'travel-planner-data';

@Injectable({
  providedIn: 'root'
})
export class TripService {
  private readonly tripPlan = signal<TripPlan>(this.loadFromStorage());
  
  public readonly tripPlan$ = computed(() => this.tripPlan());
  public readonly inspirationPool$ = computed(() => this.tripPlan().inspirationPool);
  public readonly days$ = computed(() => this.tripPlan().days);
  public readonly selectedCurrency$ = computed(() => this.tripPlan().selectedCurrency);
  public readonly title$ = computed(() => this.tripPlan().title);
  public readonly description$ = computed(() => this.tripPlan().description);

  public readonly totalBudget$ = computed(() => {
    const plan = this.tripPlan();
    let total = 0;
    plan.days.forEach(day => {
      day.items.forEach(item => {
        total += item.estimatedCost;
      });
    });
    return total;
  });

  public readonly budgetByCategory$ = computed(() => {
    const plan = this.tripPlan();
    const categories: Record<ExpenseCategory, number> = {
      accommodation: 0,
      food: 0,
      transport: 0,
      ticket: 0,
      shopping: 0,
      other: 0
    };

    plan.days.forEach(day => {
      day.items.forEach(item => {
        categories[item.expenseCategory] += item.estimatedCost;
      });
    });

    return categories;
  });

  constructor() {
    effect(() => {
      this.saveToStorage(this.tripPlan());
    });
  }

  private loadFromStorage(): TripPlan {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to load from storage:', e);
    }
    return generateSampleTripPlan();
  }

  private saveToStorage(plan: TripPlan): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
    } catch (e) {
      console.error('Failed to save to storage:', e);
    }
  }

  updateTitle(title: string): void {
    this.tripPlan.update(plan => ({ ...plan, title }));
  }

  updateDescription(description: string): void {
    this.tripPlan.update(plan => ({ ...plan, description }));
  }

  switchCurrency(currency: Currency): void {
    this.tripPlan.update(plan => ({ ...plan, selectedCurrency: currency }));
  }

  convertCurrency(amount: number, fromCurrency: Currency, toCurrency: Currency): number {
    const fromRate = EXCHANGE_RATES[fromCurrency].rate;
    const toRate = EXCHANGE_RATES[toCurrency].rate;
    return Math.round((amount / fromRate) * toRate * 100) / 100;
  }

  getCurrencySymbol(currency: Currency): string {
    return EXCHANGE_RATES[currency].symbol;
  }

  addToInspirationPool(item: Omit<TripItem, 'id' | 'icon' | 'color'>): void {
    const newItem: TripItem = {
      ...item,
      id: uuidv4(),
      icon: CATEGORY_ICONS[item.expenseCategory],
      color: CATEGORY_COLORS[item.expenseCategory]
    };
    this.tripPlan.update(plan => ({
      ...plan,
      inspirationPool: [...plan.inspirationPool, newItem]
    }));
  }

  removeFromInspirationPool(itemId: string): void {
    this.tripPlan.update(plan => ({
      ...plan,
      inspirationPool: plan.inspirationPool.filter(item => item.id !== itemId)
    }));
  }

  updateInspirationItem(item: TripItem): void {
    this.tripPlan.update(plan => ({
      ...plan,
      inspirationPool: plan.inspirationPool.map(i => 
        i.id === item.id ? { ...item, icon: CATEGORY_ICONS[item.expenseCategory], color: CATEGORY_COLORS[item.expenseCategory] } : i
      )
    }));
  }

  scheduleItem(item: TripItem, dayIndex: number, startTimeMinutes: number): void {
    const scheduledItem: ScheduledItem = {
      ...item,
      dayIndex,
      startTimeMinutes,
      order: this.getNextOrderForDay(dayIndex)
    };

    this.tripPlan.update(plan => {
      const newDays = [...plan.days];
      if (!newDays[dayIndex]) {
        newDays[dayIndex] = this.createEmptyDay(dayIndex);
      }
      newDays[dayIndex] = {
        ...newDays[dayIndex],
        items: [...newDays[dayIndex].items, scheduledItem].sort((a, b) => a.startTimeMinutes - b.startTimeMinutes)
      };

      return {
        ...plan,
        inspirationPool: plan.inspirationPool.filter(i => i.id !== item.id),
        days: newDays
      };
    });
  }

  moveItemToInspirationPool(itemId: string): void {
    const plan = this.tripPlan();
    let itemToMove: ScheduledItem | null = null;
    let sourceDayIndex = -1;

    for (let i = 0; i < plan.days.length; i++) {
      const day = plan.days[i];
      const itemIndex = day.items.findIndex(item => item.id === itemId);
      if (itemIndex !== -1) {
        itemToMove = day.items[itemIndex];
        sourceDayIndex = i;
        break;
      }
    }

    if (itemToMove && sourceDayIndex !== -1) {
      const { dayIndex, startTimeMinutes, order, ...tripItem } = itemToMove;
      this.tripPlan.update(p => {
        const newDays = [...p.days];
        newDays[sourceDayIndex] = {
          ...newDays[sourceDayIndex],
          items: newDays[sourceDayIndex].items.filter(item => item.id !== itemId)
        };
        return {
          ...p,
          inspirationPool: [...p.inspirationPool, tripItem],
          days: newDays
        };
      });
    }
  }

  moveItemBetweenDays(itemId: string, fromDayIndex: number, toDayIndex: number, newStartTime: number): void {
    this.tripPlan.update(plan => {
      const newDays = [...plan.days];
      let itemToMove: ScheduledItem | null = null;

      if (newDays[fromDayIndex]) {
        const itemIndex = newDays[fromDayIndex].items.findIndex(item => item.id === itemId);
        if (itemIndex !== -1) {
          itemToMove = {
            ...newDays[fromDayIndex].items[itemIndex],
            dayIndex: toDayIndex,
            startTimeMinutes: newStartTime
          };
          newDays[fromDayIndex] = {
            ...newDays[fromDayIndex],
            items: newDays[fromDayIndex].items.filter((_, i) => i !== itemIndex)
          };
        }
      }

      if (itemToMove) {
        if (!newDays[toDayIndex]) {
          newDays[toDayIndex] = this.createEmptyDay(toDayIndex);
        }
        newDays[toDayIndex] = {
          ...newDays[toDayIndex],
          items: [...newDays[toDayIndex].items, itemToMove].sort((a, b) => a.startTimeMinutes - b.startTimeMinutes)
        };
      }

      return { ...plan, days: newDays };
    });
  }

  reorderItemsInDay(dayIndex: number, items: ScheduledItem[]): void {
    this.tripPlan.update(plan => {
      const newDays = [...plan.days];
      if (newDays[dayIndex]) {
        newDays[dayIndex] = {
          ...newDays[dayIndex],
          items: items.map((item, index) => ({ ...item, order: index }))
        };
      }
      return { ...plan, days: newDays };
    });
  }

  updateScheduledItem(item: ScheduledItem): void {
    this.tripPlan.update(plan => {
      const newDays = plan.days.map(day => ({
        ...day,
        items: day.items.map(i => 
          i.id === item.id ? { ...item, icon: CATEGORY_ICONS[item.expenseCategory], color: CATEGORY_COLORS[item.expenseCategory] } : i
        )
      }));
      return { ...plan, days: newDays };
    });
  }

  removeScheduledItem(itemId: string): void {
    this.tripPlan.update(plan => ({
      ...plan,
      days: plan.days.map(day => ({
        ...day,
        items: day.items.filter(item => item.id !== itemId)
      }))
    }));
  }

  addDay(): void {
    this.tripPlan.update(plan => {
      const newDayIndex = plan.days.length;
      const newDay = this.createEmptyDay(newDayIndex);
      return {
        ...plan,
        totalDays: plan.totalDays + 1,
        days: [...plan.days, newDay]
      };
    });
  }

  removeDay(dayIndex: number): void {
    this.tripPlan.update(plan => {
      if (plan.days.length <= 1) return plan;
      
      const itemsToMove = plan.days[dayIndex]?.items || [];
      const newDays = plan.days
        .filter((_, i) => i !== dayIndex)
        .map((day, index) => ({
          ...day,
          dayIndex: index,
          title: `Day ${index + 1}`,
          items: day.items.map(item => ({ ...item, dayIndex: index }))
        }));

      return {
        ...plan,
        totalDays: plan.totalDays - 1,
        days: newDays,
        inspirationPool: [...plan.inspirationPool, ...itemsToMove.map(({ dayIndex: _, startTimeMinutes: __, order: ___, ...item }) => item)]
      };
    });
  }

  exportToJson(): string {
    return JSON.stringify(this.tripPlan(), null, 2);
  }

  importFromJson(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString) as TripPlan;
      if (this.isValidTripPlan(parsed)) {
        this.tripPlan.set(parsed);
        return true;
      }
    } catch (e) {
      console.error('Failed to import JSON:', e);
    }
    return false;
  }

  resetToSample(): void {
    this.tripPlan.set(generateSampleTripPlan());
  }

  private isValidTripPlan(data: unknown): data is TripPlan {
    if (typeof data !== 'object' || data === null) return false;
    const plan = data as Record<string, unknown>;
    return (
      typeof plan.id === 'string' &&
      typeof plan.title === 'string' &&
      Array.isArray(plan.days) &&
      Array.isArray(plan.inspirationPool)
    );
  }

  private createEmptyDay(dayIndex: number): DaySchedule {
    return {
      dayIndex,
      date: this.calculateDate(dayIndex),
      title: `Day ${dayIndex + 1}`,
      items: []
    };
  }

  private calculateDate(dayIndex: number): string {
    const startDate = new Date(this.tripPlan().startDate);
    const result = new Date(startDate);
    result.setDate(result.getDate() + dayIndex);
    return result.toISOString().split('T')[0];
  }

  private getNextOrderForDay(dayIndex: number): number {
    const day = this.tripPlan().days[dayIndex];
    return day ? day.items.length : 0;
  }

  getGapsForDay(dayIndex: number): Array<{ start: number; end: number; duration: number }> {
    const day = this.tripPlan().days[dayIndex];
    if (!day || day.items.length === 0) {
      return [{ start: 0, end: 1440, duration: 1440 }];
    }

    const gaps: Array<{ start: number; end: number; duration: number }> = [];
    const sortedItems = [...day.items].sort((a, b) => a.startTimeMinutes - b.startTimeMinutes);

    if (sortedItems[0].startTimeMinutes > 0) {
      gaps.push({
        start: 0,
        end: sortedItems[0].startTimeMinutes,
        duration: sortedItems[0].startTimeMinutes
      });
    }

    for (let i = 0; i < sortedItems.length - 1; i++) {
      const currentEnd = sortedItems[i].startTimeMinutes + sortedItems[i].durationMinutes;
      const nextStart = sortedItems[i + 1].startTimeMinutes;
      if (nextStart > currentEnd) {
        gaps.push({
          start: currentEnd,
          end: nextStart,
          duration: nextStart - currentEnd
        });
      }
    }

    const lastItemEnd = sortedItems[sortedItems.length - 1].startTimeMinutes + sortedItems[sortedItems.length - 1].durationMinutes;
    if (lastItemEnd < 1440) {
      gaps.push({
        start: lastItemEnd,
        end: 1440,
        duration: 1440 - lastItemEnd
      });
    }

    return gaps;
  }
}
