import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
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
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authService = inject(AuthService);
  protected readonly cartService = inject(CartService);

  protected readonly pageSize = 10;
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly products = signal<Product[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly showAddForm = signal(false);
  protected readonly editingProductId = signal<number | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly total = signal(0);

  protected readonly createForm = this.fb.nonNullable.group({
    name: [
      '',
      [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.maxLength(255),
      ],
    ],
    sku: [
      '',
      [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.maxLength(100),
      ],
    ],
    price: [
      0,
      [Validators.required, Validators.min(0), Validators.max(99999999.99)],
    ],
    stock_qty: [
      0,
      [
        Validators.required,
        Validators.min(0),
        Validators.max(2147483647),
        Validators.pattern(/^\d+$/),
      ],
    ],
  });

  protected readonly editForm = this.fb.nonNullable.group({
    name: [
      '',
      [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.maxLength(255),
      ],
    ],
    price: [
      0,
      [Validators.required, Validators.min(0), Validators.max(99999999.99)],
    ],
    stock_qty: [
      0,
      [
        Validators.required,
        Validators.min(0),
        Validators.max(2147483647),
        Validators.pattern(/^\d+$/),
      ],
    ],
  });

  private readonly refreshTrigger$ = new Subject<ProductQueryState>();

  ngOnInit(): void {
    const searchQuery$ = this.searchControl.valueChanges.pipe(
      startWith(this.searchControl.value),
      map((value) => value.trim()),
      debounceTime(300),
      distinctUntilChanged(),
      map((search): ProductQueryState => ({ search, page: 1 }))
    );

    merge(searchQuery$, this.refreshTrigger$)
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
      this.authService.canPlaceOrder() &&
      product.stock_qty > 0 &&
      this.getCartQuantity(product.sku) < product.stock_qty
    );
  }

  protected onAddToCart(product: Product): void {
    if (!this.canAddToCart(product)) {
      return;
    }
    this.cartService.addItem(product, 1);
    this.feedbackMessage.set(`Added "${product.name}" to cart.`);
  }

  protected onToggleAddForm(): void {
    const nextState = !this.showAddForm();
    this.showAddForm.set(nextState);
    this.errorMessage.set(null);
    if (nextState) {
      this.createForm.reset({ name: '', sku: '', price: 0, stock_qty: 0 });
    }
  }

  protected onCreateProduct(): void {
    if (this.createForm.invalid || this.isSaving()) {
      this.createForm.markAllAsTouched();
      return;
    }

    const raw = this.createForm.getRawValue();
    this.isSaving.set(true);
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);

    this.productService
      .createProduct({
        name: raw.name.trim(),
        sku: raw.sku.trim(),
        price: Number(raw.price),
        stock_qty: Math.trunc(Number(raw.stock_qty)),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false))
      )
      .subscribe({
        next: (response) => {
          this.showAddForm.set(false);
          this.feedbackMessage.set(
            `Product "${response.data.name}" (${response.data.sku}) created.`
          );
          this.refreshTrigger$.next({
            search: this.searchControl.value.trim(),
            page: this.page(),
          });
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            extractApiError(err, 'Failed to create product.')
          );
        },
      });
  }

  protected onStartEdit(product: Product): void {
    this.editingProductId.set(product.id);
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);
    this.editForm.reset({
      name: product.name,
      price: product.price,
      stock_qty: product.stock_qty,
    });
  }

  protected onCancelEdit(): void {
    this.editingProductId.set(null);
  }

  protected onSaveEdit(productId: number): void {
    if (this.editForm.invalid || this.isSaving()) {
      this.editForm.markAllAsTouched();
      return;
    }

    const raw = this.editForm.getRawValue();
    this.isSaving.set(true);
    this.errorMessage.set(null);

    this.productService
      .updateProduct(productId, {
        name: raw.name.trim(),
        price: Number(raw.price),
        stock_qty: Math.trunc(Number(raw.stock_qty)),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false))
      )
      .subscribe({
        next: (response) => {
          this.editingProductId.set(null);
          this.products.update((current) =>
            current.map((item) =>
              item.id === productId ? response.data : item
            )
          );
          this.feedbackMessage.set(
            `Updated "${response.data.name}" (Stock: ${response.data.stock_qty}).`
          );
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            extractApiError(err, 'Failed to update product.')
          );
        },
      });
  }

  protected onPreviousPage(): void {
    if (this.page() > 1 && !this.isLoading()) {
      this.refreshTrigger$.next({
        search: this.searchControl.value.trim(),
        page: this.page() - 1,
      });
    }
  }

  protected onNextPage(): void {
    if (this.page() < this.totalPages() && !this.isLoading()) {
      this.refreshTrigger$.next({
        search: this.searchControl.value.trim(),
        page: this.page() + 1,
      });
    }
  }
}
