import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { extractApiError } from '../../../core/services/api.constants';
import { AuthService } from '../../../core/services/auth.service';
import {
  RegisterRequest,
  UserAccess,
  UserRole,
} from '../../../shared/models/api.models';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly registerForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['USER' as UserRole, [Validators.required]],
    access: ['VIEW' as UserAccess],
  });

  protected get isUserRole(): boolean {
    return this.registerForm.controls.role.value === 'USER';
  }

  protected onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { email, password, role, access } = this.registerForm.getRawValue();
    const payload: RegisterRequest =
      role === 'USER' ? { email, password, role, access } : { email, password, role };

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.authService
      .register(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: () => {
          void this.router.navigate(['/login'], {
            queryParams: { registered: '1' },
          });
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            extractApiError(err, 'Registration failed. Please try again.')
          );
        },
      });
  }
}
