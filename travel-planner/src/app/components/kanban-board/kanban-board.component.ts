import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CdkDrag, CdkDragDrop, CdkDropList, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { TripService } from '../../services/trip.service';
import { ScheduledItem, TripItem, DaySchedule, ExpenseCategory } from '../../models/trip-item.model';
import { CATEGORY_NAMES, CATEGORY_COLORS, CATEGORY_ICONS } from '../../data/sample-data';

@Component({
  selector: 'app-kanban-board',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    DragDropModule
  ],
  templateUrl: './kanban-board.component.html',
  styleUrl: './kanban-board.component.scss'
})
export class KanbanBoardComponent {
  private readonly tripService = inject(TripService);
  private readonly fb = inject(FormBuilder);

  public readonly days = computed(() => this.tripService.days$());
  public readonly title = computed(() => this.tripService.title$());
  public readonly description = computed(() => this.tripService.description$());

  public readonly editingItem = signal<ScheduledItem | null>(null);
  public readonly isEditingTitle = signal(false);

  public readonly categories: ExpenseCategory[] = ['accommodation', 'food', 'transport', 'ticket', 'shopping', 'other'];
  public readonly categoryNames = CATEGORY_NAMES;
  public readonly categoryColors = CATEGORY_COLORS;
  public readonly categoryIcons = CATEGORY_ICONS;

  public itemForm: FormGroup;
  public titleForm: FormGroup;

  constructor() {
    this.itemForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(50)]],
      notes: ['', [Validators.maxLength(200)]],
      durationMinutes: [60, [Validators.required, Validators.min(15), Validators.max(480)]],
      estimatedCost: [0, [Validators.min(0)]],
      expenseCategory: ['other' as ExpenseCategory, [Validators.required]],
      startTimeMinutes: [480, [Validators.required, Validators.min(0), Validators.max(1439)]]
    });

    this.titleForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(50)]],
      description: ['', [Validators.maxLength(200)]]
    });

    effect(() => {
      const item = this.editingItem();
      if (item) {
        this.itemForm.patchValue({
          name: item.name,
          notes: item.notes,
          durationMinutes: item.durationMinutes,
          estimatedCost: item.estimatedCost,
          expenseCategory: item.expenseCategory,
          startTimeMinutes: item.startTimeMinutes
        });
      }
    });

    effect(() => {
      this.titleForm.patchValue({
        title: this.title(),
        description: this.description()
      });
    });
  }

  get connectedDropLists(): string[] {
    return this.days().map((_, index) => `day-${index}`);
  }

  drop(event: CdkDragDrop<ScheduledItem[] | TripItem[]>, dayIndex?: number): void {
    const previousData = event.previousContainer.data;
    const currentData = event.container.data;

    if (event.previousContainer === event.container) {
      if (dayIndex !== undefined) {
        const items = [...this.days()[dayIndex].items];
        moveItemInArray(items, event.previousIndex, event.currentIndex);
        this.tripService.reorderItemsInDay(dayIndex, items);
      }
    } else {
      const draggedItem = previousData[event.previousIndex];
      
      if ('source' in event.previousContainer.data && event.previousContainer.data['source'] === 'inspiration') {
        if (dayIndex !== undefined) {
          const item = draggedItem as TripItem;
          const startTime = this.calculateStartTime(dayIndex, event.currentIndex);
          this.tripService.scheduleItem(item, dayIndex, startTime);
        }
      } else {
        const item = draggedItem as ScheduledItem;
        const fromDayIndex = item.dayIndex;
        
        if (dayIndex !== undefined) {
          const newStartTime = this.calculateStartTime(dayIndex, event.currentIndex);
          this.tripService.moveItemBetweenDays(item.id, fromDayIndex, dayIndex, newStartTime);
        }
      }
    }
  }

  private calculateStartTime(dayIndex: number, insertIndex: number): number {
    const day = this.days()[dayIndex];
    if (!day || day.items.length === 0) {
      return 480;
    }

    if (insertIndex === 0) {
      const firstItem = day.items[0];
      return Math.max(0, firstItem.startTimeMinutes - 60);
    }

    if (insertIndex >= day.items.length) {
      const lastItem = day.items[day.items.length - 1];
      return lastItem.startTimeMinutes + lastItem.durationMinutes + 15;
    }

    const prevItem = day.items[insertIndex - 1];
    const nextItem = day.items[insertIndex];
    const gapStart = prevItem.startTimeMinutes + prevItem.durationMinutes;
    const gapEnd = nextItem.startTimeMinutes;
    const gapDuration = gapEnd - gapStart;

    if (gapDuration >= 60) {
      return gapStart + 15;
    }

    return gapStart;
  }

  openEditForm(item: ScheduledItem): void {
    this.editingItem.set(item);
  }

  closeEditForm(): void {
    this.editingItem.set(null);
    this.itemForm.reset();
  }

  submitEditForm(): void {
    if (this.itemForm.invalid) return;

    const editingItem = this.editingItem();
    if (!editingItem) return;

    const formValue = this.itemForm.value;
    const updatedItem: ScheduledItem = {
      ...editingItem,
      name: formValue.name,
      notes: formValue.notes,
      durationMinutes: formValue.durationMinutes,
      estimatedCost: formValue.estimatedCost,
      expenseCategory: formValue.expenseCategory,
      startTimeMinutes: formValue.startTimeMinutes
    };

    this.tripService.updateScheduledItem(updatedItem);
    this.closeEditForm();
  }

  removeItem(item: ScheduledItem): void {
    this.tripService.moveItemToInspirationPool(item.id);
  }

  deleteItem(item: ScheduledItem): void {
    this.tripService.removeScheduledItem(item.id);
  }

  addDay(): void {
    this.tripService.addDay();
  }

  removeDay(dayIndex: number): void {
    if (this.days().length <= 1) return;
    this.tripService.removeDay(dayIndex);
  }

  startEditTitle(): void {
    this.isEditingTitle.set(true);
    this.titleForm.patchValue({
      title: this.title(),
      description: this.description()
    });
  }

  cancelEditTitle(): void {
    this.isEditingTitle.set(false);
  }

  saveTitle(): void {
    if (this.titleForm.invalid) return;
    const value = this.titleForm.value;
    this.tripService.updateTitle(value.title);
    this.tripService.updateDescription(value.description);
    this.isEditingTitle.set(false);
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

  formatTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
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

  getDayItems(day: DaySchedule): ScheduledItem[] {
    return [...day.items].sort((a, b) => a.startTimeMinutes - b.startTimeMinutes);
  }

  getGapsForDay(dayIndex: number): Array<{ start: number; end: number; duration: number }> {
    return this.tripService.getGapsForDay(dayIndex);
  }

  formatTimeForInput(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  updateStartTimeFromTimeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) {
      const [hours, minutes] = input.value.split(':').map(Number);
      const totalMinutes = hours * 60 + minutes;
      this.itemForm.get('startTimeMinutes')?.setValue(totalMinutes);
    }
  }
}
