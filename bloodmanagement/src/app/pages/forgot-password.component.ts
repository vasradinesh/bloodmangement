import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../core/api.service';

type Step = 'choose' | 'email' | 'otp' | 'reset' | 'link-sent' | 'done';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly step = signal<Step>('choose');
  protected readonly method = signal<'otp' | 'link'>('otp');
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isSamePasswordError = signal(false);
  protected readonly verifiedEmail = signal('');

  protected readonly emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  protected readonly otpForm = this.fb.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
  });

  protected readonly resetForm = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required, Validators.minLength(6)]]
  });

  protected selectMethod(m: 'otp' | 'link'): void {
    this.method.set(m);
    this.step.set('email');
    this.errorMessage.set(null);
  }

  protected async sendOtp(): Promise<void> {
    if (this.emailForm.invalid) { this.emailForm.markAllAsTouched(); return; }
    await this.run(async () => {
      const email = String(this.emailForm.controls.email.value ?? '');
      await firstValueFrom(this.api.sendForgotPassword(email));
      this.verifiedEmail.set(email);
      this.step.set('otp');
    });
  }

  protected async sendLink(): Promise<void> {
    if (this.emailForm.invalid) { this.emailForm.markAllAsTouched(); return; }
    await this.run(async () => {
      const email = String(this.emailForm.controls.email.value ?? '');
      await firstValueFrom(this.api.sendResetLink(email));
      this.verifiedEmail.set(email);
      this.step.set('link-sent');
    });
  }

  protected async verifyOtp(): Promise<void> {
    if (this.otpForm.invalid) { this.otpForm.markAllAsTouched(); return; }
    await this.run(async () => {
      const otp = String(this.otpForm.controls.otp.value ?? '');
      await firstValueFrom(this.api.verifyOtp({ email: this.verifiedEmail(), otp }));
      this.step.set('reset');
    });
  }

  protected async resetPassword(): Promise<void> {
    if (this.resetForm.invalid) { this.resetForm.markAllAsTouched(); return; }
    const { newPassword, confirmPassword } = this.resetForm.getRawValue();
    if (newPassword !== confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }
    await this.run(async () => {
      await firstValueFrom(this.api.resetPassword({
        email: this.verifiedEmail(),
        newPassword: String(newPassword ?? '')
      }));
      this.step.set('done');
    });
  }

  protected goToLogin(): void { this.router.navigate(['/login']); }

  private async run(task: () => Promise<void>): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.isSamePasswordError.set(false);
    try { await task(); }
    catch (err) {
      const msg = this.describe(err);
      if (msg.toLowerCase().includes('different from your current')) {
        this.isSamePasswordError.set(true);
      } else {
        this.errorMessage.set(msg);
      }
    }
    finally { this.isLoading.set(false); }
  }

  private describe(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      // Backend returns { message, status, path, localDateTime }
      if (err.error && typeof err.error === 'object' && err.error.message) {
        return err.error.message;
      }
      if (typeof err.error === 'string' && err.error.trim()) {
        return err.error;
      }
      return err.statusText || `Request failed (${err.status})`;
    }
    return err instanceof Error ? err.message : 'Something went wrong.';
  }
}
