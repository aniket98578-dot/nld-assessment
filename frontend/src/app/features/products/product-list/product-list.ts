import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  map,
  merge,
  startWith,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { extractApiError } from '../../../core/services/api.constants';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { ProductService } from '../../../core/services/product.service';
import { Product } from '../../../shared/models/api.models';

interface ProductQueryState {
  search: string;
  page: number;
}

@Component({
  selector: 'app-product-list',
  imports: [ReactiveFormsModule, CurrencyPipe, RouterLink],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authService = inject(AuthService);
  protected readonly cartService = inject(CartService);

  protected readonly pageSize = 10;
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly products = signal<Product[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly cartFeedback = signal<string | null>(null);
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly total = signal(0);

  private readonly pageTrigger$ = new Subject<ProductQueryState>();

  ngOnInit(): void {
    const searchQuery$ = this.searchControl.valueChanges.pipe(
      startWith(this.searchControl.value),
      map((value) => value.trim()),
      debounceTime(300),
      distinctUntilChanged(),
      map((search): ProductQueryState => ({ search, page: 1 }))
    );

    merge(searchQuery$, this.pageTrigger$)
      .pipe(
        tap(({ page }) => {
          this.page.set(page);
          this.isLoading.set(true);
          this.errorMessage.set(null);
        }),
        switchMap(({ search, page }) =>
          this.productService
            .getProducts({ search, page, limit: this.pageSize })
            .pipe(
              catchError((err: unknown) => {
                this.isLoading.set(false);
                this.errorMessage.set(
                  extractApiError(err, 'Failed to load products.')
                );
                return EMPTY;
              })
            )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((response) => {
        this.isLoading.set(false);
        this.products.set(response.data.items);
        this.page.set(response.data.page);
        this.totalPages.set(response.data.totalPages);
        this.total.set(response.data.total);
      });
  }

  protected getCartQuantity(sku: string): number {
    return (
      this.cartService.items().find((item) => item.product.sku === sku)
        ?.quantity ?? 0
    );
  }

  protected canAddToCart(product: Product): boolean {
    return (
      this.authService.hasAccess(['CREATE']) &&
      product.stock_qty > 0 &&
      this.getCartQuantity(product.sku) < product.stock_qty
    );
  }

  protected onAddToCart(product: Product): void {
    if (!this.canAddToCart(product)) {
      return;
    }
    this.cartService.addItem(product, 1);
    this.cartFeedback.set(`Added "${product.name}" to cart.`);
  }

  protected onPreviousPage(): void {
    if (this.page() > 1 && !this.isLoading()) {
      this.pageTrigger$.next({
        search: this.searchControl.value.trim(),
        page: this.page() - 1,
      });
    }
  }

  protected onNextPage(): void {
    if (this.page() < this.totalPages() && !this.isLoading()) {
      this.pageTrigger$.next({
        search: this.searchControl.value.trim(),
        page: this.page() + 1,
      });
    }
  }
}
