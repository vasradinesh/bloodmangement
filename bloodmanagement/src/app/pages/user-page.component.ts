import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { DonorDetailsProxy, HospitalProxy, PageResponse } from '../core/api.models';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-user-page',
  templateUrl: './user-page.component.html',
  styleUrl: './user-page.component.css',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly api = inject(ApiService);

  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly bloodPage = signal<PageResponse<DonorDetailsProxy> | null>(null);
  protected readonly bloodCurrentPage = signal(0);
  protected readonly bloodSearchTerm = signal('');

  protected readonly cityPage = signal<PageResponse<DonorDetailsProxy> | null>(null);
  protected readonly cityCurrentPage = signal(0);
  protected readonly citySearchTerm = signal('');

  protected readonly donorsPage = signal<PageResponse<DonorDetailsProxy> | null>(null);
  protected readonly donorsCurrentPage = signal(0);

  protected readonly hospitalsPage = signal<PageResponse<HospitalProxy> | null>(null);
  protected readonly hospitalsCurrentPage = signal(0);

  protected readonly pageSize = 5;

  protected readonly bloodSearchForm = this.formBuilder.group({
    bloodGroup: ['', [Validators.required]]
  });

  protected readonly citySearchForm = this.formBuilder.group({
    city: ['', [Validators.required]]
  });

  protected async searchByBloodGroup(page = 0): Promise<void> {
    if (this.bloodSearchForm.invalid) { this.bloodSearchForm.markAllAsTouched(); return; }

    await this.runTask(async () => {
      const bloodGroup = String(this.bloodSearchForm.controls.bloodGroup.value ?? '');
      this.bloodSearchTerm.set(bloodGroup);
      const result = await firstValueFrom(this.api.searchBloodGroupPaged(bloodGroup, page, this.pageSize));
      this.bloodPage.set(result);
      this.bloodCurrentPage.set(page);
      this.message.set(`Found ${result.totalElements} donors for ${bloodGroup}.`);
    });
  }

  protected async searchByCity(page = 0): Promise<void> {
    if (this.citySearchForm.invalid) { this.citySearchForm.markAllAsTouched(); return; }

    await this.runTask(async () => {
      const city = String(this.citySearchForm.controls.city.value ?? '');
      this.citySearchTerm.set(city);
      const result = await firstValueFrom(this.api.searchDonorsByCityPaged(city, page, this.pageSize));
      this.cityPage.set(result);
      this.cityCurrentPage.set(page);
      this.message.set(`Found ${result.totalElements} donors in ${city}.`);
    });
  }

  protected async loadAllDonors(page = 0): Promise<void> {
    await this.runTask(async () => {
      const result = await firstValueFrom(this.api.searchDonorsPaged(page, this.pageSize));
      this.donorsPage.set(result);
      this.donorsCurrentPage.set(page);
      this.message.set(`Loaded donors (page ${page + 1} of ${result.totalPages}).`);
    });
  }

  protected async loadHospitals(page = 0): Promise<void> {
    await this.runTask(async () => {
      const result = await firstValueFrom(this.api.getHospitalsPaged(page, this.pageSize));
      this.hospitalsPage.set(result);
      this.hospitalsCurrentPage.set(page);
      this.message.set(`Loaded hospitals (page ${page + 1} of ${result.totalPages}).`);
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
    if (error instanceof Error) return error.message;
    return 'Request failed.';
  }
}
