import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  catchError,
  debounceTime,
  EMPTY,
  finalize,
  map,
  merge,
  startWith,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { extractApiError } from '../../../core/services/api.constants';
import { AuthService } from '../../../core/services/auth.service';
import { OrderService } from '../../../core/services/order.service';
import { OrderStatus, OrderSummary } from '../../../shared/models/api.models';

interface OrderQueryState {
  status: OrderStatus | '';
  from: string;
  to: string;
  page: number;
}

@Component({
  selector: 'app-order-list',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe],
  templateUrl: './order-list.html',
  styleUrl: './order-list.scss',
})
export class OrderList implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly orderService = inject(OrderService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authService = inject(AuthService);

  protected readonly pageSize = 10;
  protected readonly filterForm = this.fb.nonNullable.group({
    status: ['' as OrderStatus | ''],
    from: [''],
    to: [''],
  });

  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly cancellingOrderId = signal<number | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(
    this.buildInitialCreatedMessage()
  );
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly total = signal(0);

  private readonly pageTrigger$ = new Subject<OrderQueryState>();

  ngOnInit(): void {
    const filterQuery$ = this.filterForm.valueChanges.pipe(
      startWith(this.filterForm.getRawValue()),
      debounceTime(200),
      map(
        (): OrderQueryState => ({
          ...this.filterForm.getRawValue(),
          page: 1,
        })
      )
    );

    merge(filterQuery$, this.pageTrigger$)
      .pipe(
        tap(({ page }) => {
          this.page.set(page);
          this.isLoading.set(true);
          this.errorMessage.set(null);
        }),
        switchMap(({ status, from, to, page }) => {
          if (from && to && from > to) {
            this.isLoading.set(false);
            this.errorMessage.set(
              '"From Date" cannot be later than "To Date".'
            );
            return EMPTY;
          }
          return this.orderService
            .getOrders({
              status,
              from,
              to,
              page,
              limit: this.pageSize,
            })
            .pipe(
              catchError((err: unknown) => {
                this.isLoading.set(false);
                this.errorMessage.set(
                  extractApiError(err, 'Failed to load orders.')
                );
                return EMPTY;
              })
            );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((response) => {
        this.isLoading.set(false);
        this.orders.set(response.data.items);
        this.page.set(response.data.page);
        this.totalPages.set(response.data.totalPages);
        this.total.set(response.data.total);
      });
  }

  protected canCancel(order: OrderSummary): boolean {
    return (
      this.authService.hasAccess(['CREATE']) &&
      (order.status === 'PENDING' || order.status === 'CONFIRMED')
    );
  }

  protected onCancelOrder(order: OrderSummary): void {
    if (!this.canCancel(order) || this.cancellingOrderId() !== null) {
      return;
    }

    this.cancellingOrderId.set(order.id);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.orderService
      .cancelOrder(order.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cancellingOrderId.set(null))
      )
      .subscribe({
        next: (response) => {
          this.orders.update((current) =>
            current.map((entry) =>
              entry.id === order.id ? response.data : entry
            )
          );
          this.successMessage.set(
            `Order ${response.data.order_number} cancelled and stock restored.`
          );
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            extractApiError(err, 'Failed to cancel order.')
          );
        },
      });
  }

  protected onResetFilters(): void {
    this.filterForm.reset({ status: '', from: '', to: '' });
  }

  protected onPreviousPage(): void {
    if (this.page() > 1 && !this.isLoading()) {
      this.pageTrigger$.next({
        ...this.filterForm.getRawValue(),
        page: this.page() - 1,
      });
    }
  }

  protected onNextPage(): void {
    if (this.page() < this.totalPages() && !this.isLoading()) {
      this.pageTrigger$.next({
        ...this.filterForm.getRawValue(),
        page: this.page() + 1,
      });
    }
  }

  private buildInitialCreatedMessage(): string | null {
    const orderNumber = this.route.snapshot.queryParamMap.get('created');
    return orderNumber ? `Order ${orderNumber} placed successfully.` : null;
  }
}
