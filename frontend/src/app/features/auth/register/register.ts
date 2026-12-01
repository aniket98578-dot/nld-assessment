import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UserAccess, UserRole } from '../../../shared/models/api.models';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private readonly fb = inject(FormBuilder);

  protected readonly isSubmitting = signal(false);
  protected readonly statusMessage = signal<string | null>(null);

  protected readonly registerForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['USER' as UserRole, [Validators.required]],
    access: ['CREATE' as UserAccess],
  });

  protected get isUserRole(): boolean {
    return this.registerForm.controls.role.value === 'USER';
  }

  protected onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    // Registration API integration will be implemented in the next phase.
    this.statusMessage.set(
      'Registration form validated. Backend registration integration will be enabled in the next phase.'
    );
  }
}
