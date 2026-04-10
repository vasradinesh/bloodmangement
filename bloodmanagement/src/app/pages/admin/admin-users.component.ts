import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { PageResponse, UsersProxy } from '../../core/api.models';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-admin-users',
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.css',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminUsersComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);

  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly usersPage = signal<PageResponse<UsersProxy> | null>(null);
  protected readonly currentPage = signal(0);
  protected readonly pageSize = 10;
  protected readonly editingUser = signal<UsersProxy | null>(null);

  protected readonly editForm = this.fb.group({
    id: [null as number | null],
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    role: ['ROLE_USER', [Validators.required]],
    phone: ['', [Validators.required]],
    status: ['active', [Validators.required]]
  });

  ngOnInit(): void {
    this.loadUsers(0);
  }

  protected async loadUsers(page = 0): Promise<void> {
    await this.run(async () => {
      const result = await firstValueFrom(this.api.getUsersPaged(page, this.pageSize));
      this.usersPage.set(result);
      this.currentPage.set(page);
    });
  }

  protected openEdit(user: UsersProxy): void {
    this.editingUser.set(user);
    this.editForm.patchValue({
      id: user.id ?? null,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      status: user.status
    });
    this.message.set(null);
    this.error.set(null);
  }

  protected closeEdit(): void {
    this.editingUser.set(null);
  }

  protected async saveEdit(): Promise<void> {
    if (this.editForm.invalid) { this.editForm.markAllAsTouched(); return; }
    await this.run(async () => {
      const v = this.editForm.getRawValue();
      const payload: UsersProxy = {
        id: v.id ?? undefined,
        name: v.name ?? '',
        email: v.email ?? '',
        role: v.role ?? 'ROLE_USER',
        phone: v.phone ?? '',
        status: v.status ?? 'active'
      };
      await firstValueFrom(this.api.updateUserByEmail(payload.email, payload));
      this.message.set(`User ${payload.email} updated.`);
      this.editingUser.set(null);
      await this.loadUsers(this.currentPage());
    });
  }

  protected async deleteUser(user: UsersProxy): Promise<void> {
    if (!confirm(`Delete user ${user.name} (${user.email})?`)) return;
    await this.run(async () => {
      await firstValueFrom(this.api.deleteUser(user.id!));
      this.message.set(`User ${user.email} deleted.`);
      await this.loadUsers(this.currentPage());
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
