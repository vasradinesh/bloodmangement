import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-admin-reports',
  templateUrl: './admin-reports.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminReportsComponent {
  private readonly api = inject(ApiService);

  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected async downloadStockReport(): Promise<void> {
    await this.download(() => firstValueFrom(this.api.downloadBloodStockReport()), 'blood-stock-report.xlsx');
  }

  protected async downloadRequestReport(): Promise<void> {
    await this.download(() => firstValueFrom(this.api.downloadBloodRequestReport()), 'blood-request-report.xlsx');
  }

  private async download(loader: () => Promise<Blob>, fileName: string): Promise<void> {
    await this.run(async () => {
      const blob = await loader();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      this.message.set(`${fileName} download started.`);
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
