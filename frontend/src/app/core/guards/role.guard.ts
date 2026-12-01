import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserAccess, UserRole } from '../../shared/models/api.models';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const allowedRoles = route.data['roles'] as UserRole[] | undefined;
  const allowedAccess = route.data['access'] as UserAccess[] | undefined;

  if (allowedRoles && !authService.hasRole(allowedRoles)) {
    return router.createUrlTree(['/products']);
  }

  if (allowedAccess && !authService.hasAccess(allowedAccess)) {
    return router.createUrlTree(['/products']);
  }

  return true;
};
