import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { SlicePipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { DonationProxy } from '../../core/api.models';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-admin-donations',
  templateUrl: './admin-donations.component.html',
  imports: [SlicePipe],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminDonationsComponent implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly donations = signal<DonationProxy[]>([]);

  ngOnInit(): void { this.load(); }

  protected async load(): Promise<void> {
    await this.run(async () => {
      this.donations.set(await firstValueFrom(this.api.getAllDonations()));
    });
  }

  protected async approve(id: number): Promise<void> {
    await this.run(async () => {
      const msg = await firstValueFrom(this.api.approveDonor(id));
      this.message.set(msg);
      await this.load();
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
