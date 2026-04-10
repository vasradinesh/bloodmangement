import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.css',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResetPasswordComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly token = signal('');
  protected readonly tokenValid = signal<boolean | null>(null); // null = checking
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isSamePasswordError = signal(false);
  protected readonly done = signal(false);

  protected readonly resetForm = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required, Validators.minLength(6)]]
  });

  ngOnInit(): void {
    const t = this.route.snapshot.paramMap.get('token') ?? '';
    this.token.set(t);
    this.validateToken(t);
  }

  private async validateToken(token: string): Promise<void> {
    try {
      await firstValueFrom(this.api.validateResetToken(token));
      this.tokenValid.set(true);
    } catch {
      this.tokenValid.set(false);
    }
  }

  protected async resetPassword(): Promise<void> {
    if (this.resetForm.invalid) { this.resetForm.markAllAsTouched(); return; }

    const { newPassword, confirmPassword } = this.resetForm.getRawValue();
    if (newPassword !== confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.isSamePasswordError.set(false);
    try {
      await firstValueFrom(this.api.resetPasswordByToken(this.token(), String(newPassword)));
      this.done.set(true);
    } catch (e) {
      const msg = this.describe(e);
      if (msg.toLowerCase().includes('different from your current')) {
        this.isSamePasswordError.set(true);
      } else {
        this.errorMessage.set(msg);
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  private describe(e: unknown): string {
    if (e instanceof HttpErrorResponse) {
      if (e.error && typeof e.error === 'object' && e.error.message) {
        return e.error.message;
      }
      if (typeof e.error === 'string' && e.error.trim()) return e.error;
      return e.statusText || `Request failed (${e.status})`;
    }
    return e instanceof Error ? e.message : 'Something went wrong.';
  }
}
