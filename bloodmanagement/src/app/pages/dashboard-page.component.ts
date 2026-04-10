import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-dashboard-page',
  template: `
    <section class="container py-4">
      <div class="row g-3">
        <div class="col-12">
          <div class="card border-0 shadow-sm bg-white">
            <div class="card-body">
              <h2 class="h4 mb-1">Welcome to Blood Management System</h2>
              <p class="text-muted mb-0">Signed in as {{ email() || 'unknown' }} · Role {{ roleLabel() }}</p>
            </div>
          </div>
        </div>

        @if (isUser()) {
          <div class="col-12 col-md-6 col-xl-3">
            <a class="text-decoration-none" routerLink="/user">
              <div class="card h-100 border-0 shadow-sm card-link">
                <div class="card-body">
                  <h3 class="h5">User Operations</h3>
                  <p class="text-muted mb-0">Search blood groups, donors, and hospitals.</p>
                </div>
              </div>
            </a>
          </div>
        }

        @if (isDonor()) {
          <div class="col-12 col-md-6 col-xl-3">
            <a class="text-decoration-none" routerLink="/donor">
              <div class="card h-100 border-0 shadow-sm card-link">
                <div class="card-body">
                  <h3 class="h5">Donor Operations</h3>
                  <p class="text-muted mb-0">Manage donor profile and donation history.</p>
                </div>
              </div>
            </a>
          </div>
        }

        @if (isHospital()) {
          <div class="col-12 col-md-6 col-xl-3">
            <a class="text-decoration-none" routerLink="/hospital">
              <div class="card h-100 border-0 shadow-sm card-link">
                <div class="card-body">
                  <h3 class="h5">Hospital Operations</h3>
                  <p class="text-muted mb-0">Save hospital and create blood requests.</p>
                </div>
              </div>
            </a>
          </div>
        }

        @if (isAdmin()) {
          <div class="col-12 col-md-6 col-xl-3">
            <a class="text-decoration-none" routerLink="/admin">
              <div class="card h-100 border-0 shadow-sm card-link">
                <div class="card-body">
                  <h3 class="h5">Admin Operations</h3>
                  <p class="text-muted mb-0">User approvals, stock management, and reports.</p>
                </div>
              </div>
            </a>
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .card-link {
        transition: transform 160ms ease, box-shadow 160ms ease;
      }

      .card-link:hover {
        transform: translateY(-2px);
        box-shadow: 0 1rem 2rem rgba(13, 110, 253, 0.12) !important;
      }
    `
  ],
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardPageComponent {
  private readonly auth = inject(AuthService);

  protected readonly roleLabel = this.auth.primaryRole;
  protected readonly email = this.auth.email;
  protected readonly isAdmin = computed(() => this.auth.hasRole('ROLE_ADMIN'));
  protected readonly isDonor = computed(() => this.auth.hasRole('ROLE_DONOR'));
  protected readonly isHospital = computed(() => this.auth.hasRole('ROLE_HOSPITAL'));
  protected readonly isUser = computed(() => this.auth.hasRole('ROLE_USER'));
}
