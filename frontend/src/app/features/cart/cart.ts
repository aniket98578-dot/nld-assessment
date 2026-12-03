import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { extractApiError } from '../../core/services/api.constants';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cartService = inject(CartService);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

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
  }

  protected onPlaceOrder(): void {
    const items = this.cartService.items();
    if (items.length === 0 || this.isSubmitting()) {
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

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
          this.errorMessage.set(
            extractApiError(err, 'Failed to place order. Please try again.')
          );
        },
      });
  }
}
