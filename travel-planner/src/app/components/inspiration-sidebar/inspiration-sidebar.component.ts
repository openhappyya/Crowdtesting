import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { TripService } from '../../services/trip.service';
import { TripItem, ExpenseCategory } from '../../models/trip-item.model';
import { CATEGORY_NAMES, CATEGORY_COLORS, CATEGORY_ICONS } from '../../data/sample-data';

@Component({
  selector: 'app-inspiration-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    CdkDrag,
    CdkDropList
  ],
  templateUrl: './inspiration-sidebar.component.html',
  styleUrl: './inspiration-sidebar.component.scss'
})
export class InspirationSidebarComponent {
  private readonly tripService = inject(TripService);
  private readonly fb = inject(FormBuilder);

  public readonly inspirationPool = computed(() => this.tripService.inspirationPool$());
  public readonly isAddingItem = signal(false);
  public readonly editingItem = signal<TripItem | null>(null);

  public readonly categories: ExpenseCategory[] = ['accommodation', 'food', 'transport', 'ticket', 'shopping', 'other'];
  public readonly categoryNames = CATEGORY_NAMES;
  public readonly categoryColors = CATEGORY_COLORS;
  public readonly categoryIcons = CATEGORY_ICONS;

  public itemForm: FormGroup;

  constructor() {
    this.itemForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(50)]],
      notes: ['', [Validators.maxLength(200)]],
      durationMinutes: [60, [Validators.required, Validators.min(15), Validators.max(480)]],
      estimatedCost: [0, [Validators.min(0)]],
      expenseCategory: ['other' as ExpenseCategory, [Validators.required]]
    });

    effect(() => {
      const item = this.editingItem();
      if (item) {
        this.itemForm.patchValue({
          name: item.name,
          notes: item.notes,
          durationMinutes: item.durationMinutes,
          estimatedCost: item.estimatedCost,
          expenseCategory: item.expenseCategory
        });
      }
    });
  }

  openAddForm(): void {
    this.isAddingItem.set(true);
    this.editingItem.set(null);
    this.itemForm.reset({
      name: '',
      notes: '',
      durationMinutes: 60,
      estimatedCost: 0,
      expenseCategory: 'other'
    });
  }

  openEditForm(item: TripItem): void {
    this.isAddingItem.set(true);
    this.editingItem.set(item);
  }

  closeForm(): void {
    this.isAddingItem.set(false);
    this.editingItem.set(null);
    this.itemForm.reset();
  }

  submitForm(): void {
    if (this.itemForm.invalid) return;

    const formValue = this.itemForm.value;
    const editingItem = this.editingItem();

    if (editingItem) {
      const updatedItem: TripItem = {
        ...editingItem,
        name: formValue.name,
        notes: formValue.notes,
        durationMinutes: formValue.durationMinutes,
        estimatedCost: formValue.estimatedCost,
        expenseCategory: formValue.expenseCategory
      };
      this.tripService.updateInspirationItem(updatedItem);
    } else {
      this.tripService.addToInspirationPool({
        name: formValue.name,
        notes: formValue.notes,
        durationMinutes: formValue.durationMinutes,
        estimatedCost: formValue.estimatedCost,
        expenseCategory: formValue.expenseCategory
      });
    }

    this.closeForm();
  }

  removeItem(itemId: string): void {
    this.tripService.removeFromInspirationPool(itemId);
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
