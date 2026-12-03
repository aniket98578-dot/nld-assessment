import { computed, Injectable, signal } from '@angular/core';
import { CartItem, Product } from '../../shared/models/api.models';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly itemsSignal = signal<CartItem[]>([]);

  readonly items = this.itemsSignal.asReadonly();
  readonly itemCount = computed(() =>
    this.itemsSignal().reduce((total, item) => total + item.quantity, 0)
  );
  readonly totalAmount = computed(() =>
    this.itemsSignal().reduce(
      (total, item) => total + Number(item.product.price) * item.quantity,
      0
    )
  );
  readonly hasEmptyStock = computed(() =>
    this.itemsSignal().some((item) => item.product.stock_qty < 1)
  );

  addItem(product: Product, quantity = 1): void {
    const safeQuantity = Math.max(1, quantity);
    this.itemsSignal.update((current) => {
      const existing = current.find(
        (entry) => entry.product.sku === product.sku
      );
      if (!existing) {
        return [...current, { product, quantity: safeQuantity }];
      }
      return current.map((entry) =>
        entry.product.sku === product.sku
          ? {
              ...entry,
              quantity: Math.min(
                product.stock_qty,
                entry.quantity + safeQuantity
              ),
            }
          : entry
      );
    });
  }

  updateQuantity(sku: string, quantity: number): void {
    if (quantity < 1) {
      this.removeItem(sku);
      return;
    }
    this.itemsSignal.update((current) =>
      current.map((entry) =>
        entry.product.sku === sku
          ? {
              ...entry,
              quantity: Math.min(entry.product.stock_qty, quantity),
            }
          : entry
      )
    );
  }

  removeItem(sku: string): void {
    this.itemsSignal.update((current) =>
      current.filter((entry) => entry.product.sku !== sku)
    );
  }

  clearCart(): void {
    this.itemsSignal.set([]);
  }

  syncProducts(freshProducts: Product[]): void {
    const bySku = new Map(freshProducts.map((p) => [p.sku, p]));
    this.itemsSignal.update((current) =>
      current.map((entry) => {
        const latest = bySku.get(entry.product.sku);
        return latest ? { ...entry, product: latest } : entry;
      })
    );
  }
}
