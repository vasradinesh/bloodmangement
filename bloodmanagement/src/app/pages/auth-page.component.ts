import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  OnDestroy,
  signal
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-auth-page',
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.css',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuthPageComponent implements OnDestroy {
  private readonly formBuilder = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly statusMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isLoading = signal(false);

  // Attempt tracking
  protected readonly attemptsLeft = signal<number | null>(null);
  // Lockout countdown in seconds (null = not locked)
  protected readonly lockoutSeconds = signal<number | null>(null);

  private countdownTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly loginForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  protected readonly registerForm = this.formBuilder.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    phone: ['', [Validators.required, Validators.minLength(7)]],
    role: ['ROLE_USER', [Validators.required]]
  });

  ngOnDestroy(): void {
    this.clearTimer();
  }

  protected get isLocked(): boolean {
    return (this.lockoutSeconds() ?? 0) > 0;
  }

  protected formatCountdown(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0
      ? `${m}m ${s.toString().padStart(2, '0')}s`
      : `${s}s`;
  }

  protected async login(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    if (this.isLocked) return;

    await this.runTask(async () => {
      const { email, password } = this.loginForm.getRawValue();
      const response = await firstValueFrom(this.api.login({
        email: String(email ?? ''),
        password: String(password ?? '')
      }));
      // Success — clear any lockout state
      this.clearTimer();
      this.attemptsLeft.set(null);
      this.lockoutSeconds.set(null);
      this.auth.storeAuthResponse(response);
      this.statusMessage.set('Signed in successfully.');
      await this.router.navigate([this.auth.defaultRouteByRole()]);
    });
  }

  protected async register(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    await this.runTask(async () => {
      const payload = this.registerForm.getRawValue();
      const response = await firstValueFrom(this.api.register({
        name: String(payload.name ?? ''),
        email: String(payload.email ?? ''),
        password: String(payload.password ?? ''),
        phone: String(payload.phone ?? ''),
        role: this.normalizeRoleForBackend(String(payload.role ?? 'ROLE_USER')),
        status: 'active'
      }));
      this.statusMessage.set(response);
      this.mode.set('login');
    });
  }

  protected setMode(mode: 'login' | 'register'): void {
    this.mode.set(mode);
    this.statusMessage.set(null);
    this.errorMessage.set(null);
  }

  private async runTask(task: () => Promise<void>): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    try {
      await task();
    } catch (error) {
      this.handleLoginError(error);
    } finally {
      this.isLoading.set(false);
    }
  }

  private handleLoginError(error: unknown): void {
    const raw = this.extractMessage(error);

    // "Account locked for 5 minutes after 3 failed attempts."
    // "Account locked due to too many failed attempts. Try again in 287 seconds."
    const lockedMatch = raw.match(/Try again in (\d+) seconds/i)
      ?? raw.match(/locked.*?(\d+)\s*seconds/i);

    if (lockedMatch) {
      const secs = parseInt(lockedMatch[1], 10);
      this.startCountdown(secs);
      this.attemptsLeft.set(0);
      return;
    }

    // "Invalid password. 2 attempt(s) remaining before account is locked."
    const attemptsMatch = raw.match(/(\d+)\s*attempt/i);
    if (attemptsMatch) {
      this.attemptsLeft.set(parseInt(attemptsMatch[1], 10));
      this.errorMessage.set(raw);
      return;
    }

    // Generic error
    this.errorMessage.set(raw);
  }

  private startCountdown(seconds: number): void {
    this.clearTimer();
    this.lockoutSeconds.set(seconds);
    this.cdr.markForCheck();

    this.countdownTimer = setInterval(() => {
      const current = this.lockoutSeconds() ?? 0;
      if (current <= 1) {
        this.lockoutSeconds.set(null);
        this.attemptsLeft.set(null);
        this.errorMessage.set(null);
        this.clearTimer();
      } else {
        this.lockoutSeconds.set(current - 1);
      }
      // Force OnPush to re-render every tick
      this.cdr.markForCheck();
    }, 1000);
  }

  private clearTimer(): void {
    if (this.countdownTimer !== null) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  private extractMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const msg = typeof error.error === 'string' ? error.error : error.error?.message;
      return msg ?? error.statusText ?? `Error ${error.status}`;
    }
    if (error instanceof Error) return error.message;
    return 'Request failed. Check the backend connection and try again.';
  }

  private normalizeRoleForBackend(role: string): string {
    const value = role.trim().toUpperCase();
    return value.startsWith('ROLE_') ? value : `ROLE_${value}`;
  }
}
