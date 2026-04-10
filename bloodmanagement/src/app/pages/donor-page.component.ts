import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SlicePipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';

import { DonationHistory, DonorDetailsProxy } from '../core/api.models';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-donor-page',
  templateUrl: './donor-page.component.html',
  styleUrl: './donor-page.component.css',
  imports: [ReactiveFormsModule, SlicePipe],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DonorPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly profile = signal<DonorDetailsProxy | null>(null);
  protected readonly profileLoading = signal(true);
  protected readonly donorHistory = signal<DonationHistory[]>([]);
  protected readonly historyLoading = signal(false);
  protected readonly editMode = signal(false);

  protected readonly donorForm = this.fb.group({
    bloodGroup: ['', [Validators.required, Validators.pattern(/^(A|B|AB|O)[+-]$/)]],
    age: [18, [Validators.required, Validators.min(18), Validators.max(50)]],
    gender: ['', [Validators.required]],
    city: ['', [Validators.required]],
    available: ['yes', [Validators.required]]
  });

  protected readonly donateForm = this.fb.group({
    quantity: [1, [Validators.required, Validators.min(1)]]
  });

  ngOnInit(): void {
    this.loadProfile();
    this.loadHistory();
  }

  protected async loadProfile(): Promise<void> {
    this.profileLoading.set(true);
    try {
      const email = this.auth.email();
      const p = await firstValueFrom(this.api.getDonorProfileByEmail(email));
      this.profile.set(p);
      this.donorForm.patchValue({
        bloodGroup: p.bloodGroup,
        age: p.age,
        gender: p.gender,
        city: p.city,
        available: p.available
      });
    } catch {
      this.profile.set(null);
    } finally {
      this.profileLoading.set(false);
    }
  }

  protected async loadHistory(): Promise<void> {
    this.historyLoading.set(true);
    try {
      const history = await firstValueFrom(this.api.getDonorHistory());
      this.donorHistory.set(history);
    } catch {
      // history may be empty
    } finally {
      this.historyLoading.set(false);
    }
  }

  protected async saveProfile(): Promise<void> {
    if (this.donorForm.invalid) { this.donorForm.markAllAsTouched(); return; }

    await this.run(async () => {
      const v = this.donorForm.getRawValue();
      const email = this.auth.email();

      // We need the user object — get it from profile or build minimal one
      const existingUser = this.profile()?.user;
      const payload: DonorDetailsProxy = {
        id: this.profile()?.id,
        bloodGroup: v.bloodGroup ?? '',
        age: v.age ?? 18,
        gender: v.gender ?? '',
        city: v.city ?? '',
        available: v.available ?? 'yes',
        user: existingUser ?? { email, name: '', role: 'ROLE_DONOR', phone: '', status: 'active' }
      };

      const msg = await firstValueFrom(this.api.saveOrUpdateDonor(payload));
      this.message.set(msg);
      this.editMode.set(false);
      await this.loadProfile();
    });
  }

  protected async donateBlood(): Promise<void> {
    if (this.donateForm.invalid) { this.donateForm.markAllAsTouched(); return; }

    await this.run(async () => {
      const quantity = this.donateForm.controls.quantity.value ?? 1;
      const email = this.auth.email();
      const msg = await firstValueFrom(this.api.donateByEmail(email, quantity));
      this.message.set(msg);
      this.donateForm.reset({ quantity: 1 });
      await this.loadHistory();
    });
  }

  private async run(task: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    this.message.set(null);
    try { await task(); }
    catch (e) { this.error.set(this.describe(e)); }
    finally { this.busy.set(false); }
  }

  private describe(e: unknown): string {
    if (e instanceof HttpErrorResponse) {
      return typeof e.error === 'string' ? e.error : (e.error?.message ?? `Error ${e.status}`);
    }
    return e instanceof Error ? e.message : 'Request failed.';
  }
}
