import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { OrderStatus, OrderSummary } from '../../../shared/models/api.models';

@Component({
  selector: 'app-order-list',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe],
  templateUrl: './order-list.html',
  styleUrl: './order-list.scss',
})
export class OrderList {
  private readonly fb = inject(FormBuilder);
  protected readonly authService = inject(AuthService);

  protected readonly filterForm = this.fb.nonNullable.group({
    status: ['' as OrderStatus | ''],
    from: [''],
    to: [''],
  });

  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);

  protected canCancel(order: OrderSummary): boolean {
    return (
      this.authService.hasAccess(['CREATE']) &&
      (order.status === 'PENDING' || order.status === 'CONFIRMED')
    );
  }

  protected onResetFilters(): void {
    this.filterForm.reset({ status: '', from: '', to: '' });
  }
}
