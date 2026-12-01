import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  protected readonly cartService = inject(CartService);

  protected readonly isSubmitting = signal(false);
  protected readonly statusMessage = signal<string | null>(null);

  protected onQuantityChange(sku: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const parsed = Number(input.value);
    if (!Number.isNaN(parsed)) {
      this.cartService.updateQuantity(sku, parsed);
    }
  }

  protected onRemoveItem(sku: string): void {
    this.cartService.removeItem(sku);
  }

  protected onPlaceOrder(): void {
    if (this.cartService.items().length === 0) {
      return;
    }

    // Transactional order creation will connect to POST /orders in the next phase.
    this.statusMessage.set(
      'Order submission will connect to POST /orders in the next phase.'
    );
  }
}
