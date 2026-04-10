import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { BloodStockProxy } from '../../core/api.models';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-admin-stock',
  templateUrl: './admin-stock.component.html',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminStockComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);

  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly stockForm = this.fb.group({
    bloodGroup: ['', [Validators.required]],
    unitsAvailable: [1, [Validators.required, Validators.min(1)]]
  });

  protected async saveStock(): Promise<void> {
    if (this.stockForm.invalid) { this.stockForm.markAllAsTouched(); return; }
    await this.run(async () => {
      const v = this.stockForm.getRawValue();
      const payload: BloodStockProxy = {
        bloodGroup: v.bloodGroup ?? '',
        unitsAvailable: v.unitsAvailable ?? 1
      };
      const msg = await firstValueFrom(this.api.addBloodStock(payload));
      this.message.set(msg);
      this.stockForm.reset({ bloodGroup: '', unitsAvailable: 1 });
    });
  }

  private async run(task: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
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
