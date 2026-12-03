import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, map } from 'rxjs';
import { extractApiError } from '../../core/services/api.constants';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { ProductService } from '../../core/services/product.service';
import { Product } from '../../shared/models/api.models';

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  private readonly orderService = inject(OrderService);
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cartService = inject(CartService);

  protected readonly isSubmitting = signal(false);
  protected readonly isRefreshing = signal(false);
  protected readonly notifyRequested = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly infoMessage = signal<string | null>(null);

  protected onQuantityChange(sku: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.value.trim()) {
      return;
    }
    const parsed = Math.trunc(Number(input.value));
    if (!Number.isNaN(parsed) && parsed >= 1) {
      this.cartService.updateQuantity(sku, parsed);
    }
  }

  protected onQuantityBlur(sku: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const parsed = Math.trunc(Number(input.value));
    if (!input.value.trim() || Number.isNaN(parsed) || parsed < 1) {
      input.value = '1';
      this.cartService.updateQuantity(sku, 1);
    }
  }

  protected onRemoveItem(sku: string): void {
    this.cartService.removeItem(sku);
    if (!this.cartService.hasEmptyStock()) {
      this.notifyRequested.set(false);
      this.errorMessage.set(null);
    }
  }

  protected onRefreshStock(conflictMessage?: string): void {
    const items = this.cartService.items();
    if (items.length === 0 || this.isRefreshing()) {
      return;
    }

    this.isRefreshing.set(true);
    if (!conflictMessage) {
      this.errorMessage.set(null);
      this.infoMessage.set(null);
    }

    const requests = items.map((item) =>
      this.productService
        .getProducts({ search: item.product.sku, limit: 10 })
        .pipe(map((res) => res.data.items))
    );

    forkJoin(requests)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isRefreshing.set(false))
      )
      .subscribe({
        next: (batches) => {
          const freshProducts: Product[] = batches.flat();
          this.cartService.syncProducts(freshProducts);

          if (this.cartService.hasEmptyStock()) {
            this.infoMessage.set(null);
            this.errorMessage.set(
              conflictMessage
                ? `${conflictMessage}. Someone else ordered this item and stock is now empty—please try refreshing again later or click Notify Me.`
                : 'Stock is still empty for one or more items. Try refreshing again later or click Notify Me.'
            );
          } else {
            this.notifyRequested.set(false);
            if (conflictMessage) {
              this.errorMessage.set(
                `${conflictMessage}. Someone else ordered this item—live stock has been refreshed, please review your quantities.`
              );
            } else {
              this.errorMessage.set(null);
              this.infoMessage.set(
                'Stock refreshed. All cart items are available to order.'
              );
            }
          }
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            extractApiError(
              err,
              'Could not refresh stock. Please refresh the page and try again.'
            )
          );
        },
      });
  }

  protected onNotifyMe(): void {
    this.notifyRequested.set(true);
    this.errorMessage.set(null);
    this.infoMessage.set(
      'Notification requested. You can click Refresh Stock anytime to re-check availability.'
    );
  }

  protected onPlaceOrder(): void {
    const items = this.cartService.items();
    if (
      items.length === 0 ||
      this.isSubmitting() ||
      this.cartService.hasEmptyStock()
    ) {
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.infoMessage.set(null);

    this.orderService
      .createOrder({
        items: items.map((item) => ({
          sku: item.product.sku,
          qty: item.quantity,
        })),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: (response) => {
          this.cartService.clearCart();
          void this.router.navigate(['/orders'], {
            queryParams: { created: response.data.order_number },
          });
        },
        error: (err: unknown) => {
          const baseMessage = extractApiError(
            err,
            'Failed to place order. Please try again.'
          );
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.onRefreshStock(baseMessage);
            return;
          }
          this.errorMessage.set(baseMessage);
        },
      });
  }
}
