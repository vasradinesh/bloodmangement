import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { BloodRequestHistory, BloodRequestProxy, HospitalProxy } from '../core/api.models';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-hospital-page',
  templateUrl: './hospital-page.component.html',
  styleUrl: './hospital-page.component.css',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HospitalPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly api = inject(ApiService);

  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly requestHistory = signal<BloodRequestHistory[]>([]);

  protected readonly hospitalForm = this.formBuilder.group({
    hospitalName: ['', [Validators.required]],
    address: ['', [Validators.required]],
    contactNumber: ['', [Validators.required]],
    licenseNumber: ['', [Validators.required]],
    userId: [null as number | null, [Validators.required]],
    userName: ['', [Validators.required]],
    userEmail: ['', [Validators.required, Validators.email]],
    userPassword: [''],
    userRole: ['ROLE_HOSPITAL'],
    userPhone: ['', [Validators.required]],
    userStatus: ['active']
  });

  protected readonly requestForm = this.formBuilder.group({
    hospitalId: [null as number | null, [Validators.required]],
    bloodGroup: ['', [Validators.required]],
    quantity: [1, [Validators.required, Validators.min(1)]]
  });

  protected async saveHospital(): Promise<void> {
    if (this.hospitalForm.invalid) {
      this.hospitalForm.markAllAsTouched();
      return;
    }

    await this.runTask(async () => {
      const values = this.hospitalForm.getRawValue();
      const payload: HospitalProxy = {
        hospitalName: values.hospitalName ?? '',
        address: values.address ?? '',
        contactNumber: values.contactNumber ?? '',
        licenseNumber: values.licenseNumber ?? '',
        users: {
          id: values.userId ?? 0,
          name: values.userName ?? '',
          email: values.userEmail ?? '',
          password: values.userPassword || undefined,
          role: values.userRole ?? 'ROLE_HOSPITAL',
          phone: values.userPhone ?? '',
          status: values.userStatus ?? 'active'
        }
      };

      const response = await firstValueFrom(this.api.saveHospital(payload));
      this.message.set(response);
    });
  }

  protected async createRequest(): Promise<void> {
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      return;
    }

    await this.runTask(async () => {
      const values = this.requestForm.getRawValue();
      const payload: BloodRequestProxy = {
        bloodGroup: values.bloodGroup ?? '',
        quantity: values.quantity ?? 1,
        hospital: values.hospitalId ? { id: values.hospitalId } : undefined
      };

      const response = await firstValueFrom(this.api.createBloodRequest(payload));
      this.message.set(response);
    });
  }

  protected async loadHistory(): Promise<void> {
    await this.runTask(async () => {
      this.requestHistory.set(await firstValueFrom(this.api.getBloodRequestHistory()));
      this.message.set('Loaded blood requests.');
    });
  }

  private async runTask(task: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);

    try {
      await task();
    } catch (error) {
      this.error.set(this.describeError(error));
    } finally {
      this.busy.set(false);
    }
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const backendMessage = typeof error.error === 'string' ? error.error : error.error?.message;
      return `Request failed (${error.status}). ${backendMessage ?? error.statusText}`;
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'Request failed.';
  }
}
