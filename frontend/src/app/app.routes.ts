import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'products',
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register/register').then((m) => m.Register),
  },
  {
    path: 'products',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'USER'], access: ['VIEW', 'CREATE'] },
    loadComponent: () =>
      import('./features/products/product-list/product-list').then(
        (m) => m.ProductList
      ),
  },
  {
    path: 'cart',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'USER'], access: ['CREATE'] },
    loadComponent: () => import('./features/cart/cart').then((m) => m.Cart),
  },
  {
    path: 'orders',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'USER'], access: ['VIEW', 'CREATE'] },
    loadComponent: () =>
      import('./features/orders/order-list/order-list').then(
        (m) => m.OrderList
      ),
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
