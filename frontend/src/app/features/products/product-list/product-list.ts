import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { Product } from '../../../shared/models/api.models';

@Component({
  selector: 'app-product-list',
  imports: [ReactiveFormsModule, CurrencyPipe, RouterLink],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList {
  protected readonly authService = inject(AuthService);
  protected readonly cartService = inject(CartService);

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly products = signal<Product[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);

  protected onAddToCart(product: Product): void {
    this.cartService.addItem(product, 1);
  }
}
