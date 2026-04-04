export type ExpenseCategory = 'accommodation' | 'food' | 'transport' | 'ticket' | 'shopping' | 'other';

export interface TripItem {
  id: string;
  name: string;
  notes: string;
  durationMinutes: number;
  estimatedCost: number;
  expenseCategory: ExpenseCategory;
  icon: string;
  color: string;
}

export interface ScheduledItem extends TripItem {
  dayIndex: number;
  startTimeMinutes: number;
  order: number;
}

export interface DaySchedule {
  dayIndex: number;
  date: string;
  title: string;
  items: ScheduledItem[];
}

export type Currency = 'CNY' | 'JPY' | 'USD';

export interface ExchangeRate {
  currency: Currency;
  rate: number;
  symbol: string;
}

export interface TripPlan {
  id: string;
  title: string;
  description: string;
  startDate: string;
  totalDays: number;
  inspirationPool: TripItem[];
  days: DaySchedule[];
  baseCurrency: Currency;
  selectedCurrency: Currency;
}

export type PosterTemplate = 'modern' | 'elegant' | 'adventure';

export interface PosterConfig {
  template: PosterTemplate;
  title: string;
  subtitle: string;
  showBudget: boolean;
  showTimeline: boolean;
}
