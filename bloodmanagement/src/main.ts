import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanMatchFn, Router, Routes, provideRouter } from '@angular/router';

import { App } from './app/app';
import { authInterceptor } from './app/core/auth.interceptor';
import { AuthService } from './app/core/auth.service';
import { AuthPageComponent } from './app/pages/auth-page.component';
import { DashboardPageComponent } from './app/pages/dashboard-page.component';

const redirectIfAuthenticated: CanMatchFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isAuthenticated() ? router.createUrlTree(['/dashboard']) : true;
};

const requireAuthentication: CanMatchFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isAuthenticated() ? true : router.createUrlTree(['/login']);
};

const requireRoles = (roles: string[]): CanMatchFn => {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    return authService.hasAnyRole(roles) ? true : router.createUrlTree([authService.defaultRouteByRole()]);
  };
};

const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard'
  },
  {
    path: 'login',
    canMatch: [redirectIfAuthenticated],
    component: AuthPageComponent
  },
  {
    path: 'forgot-password',
    canMatch: [redirectIfAuthenticated],
    loadComponent: () => import('./app/pages/forgot-password.component').then((m) => m.ForgotPasswordComponent)
  },
  {
    path: 'reset-password/:token',
    loadComponent: () => import('./app/pages/reset-password.component').then((m) => m.ResetPasswordComponent)
  },
  {
    path: 'dashboard',
    canMatch: [requireAuthentication],
    component: DashboardPageComponent
  },
  {
    path: 'admin',
    canMatch: [requireRoles(['ROLE_ADMIN'])],
    loadComponent: () => import('./app/pages/admin-page.component').then((m) => m.AdminPageComponent),
    children: [
      { path: '', redirectTo: 'users', pathMatch: 'full' },
      { path: 'users', loadComponent: () => import('./app/pages/admin/admin-users.component').then(m => m.AdminUsersComponent) },
      { path: 'donations', loadComponent: () => import('./app/pages/admin/admin-donations.component').then(m => m.AdminDonationsComponent) },
      { path: 'requests', loadComponent: () => import('./app/pages/admin/admin-requests.component').then(m => m.AdminRequestsComponent) },
      { path: 'stock', loadComponent: () => import('./app/pages/admin/admin-stock.component').then(m => m.AdminStockComponent) },
      { path: 'reports', loadComponent: () => import('./app/pages/admin/admin-reports.component').then(m => m.AdminReportsComponent) },
    ]
  },
  {
    path: 'donor',
    canMatch: [requireRoles(['ROLE_DONOR'])],
    loadComponent: () => import('./app/pages/donor-page.component').then((m) => m.DonorPageComponent)
  },
  {
    path: 'hospital',
    canMatch: [requireRoles(['ROLE_HOSPITAL'])],
    loadComponent: () => import('./app/pages/hospital-page.component').then((m) => m.HospitalPageComponent)
  },
  {
    path: 'user',
    canMatch: [requireRoles(['ROLE_USER'])],
    loadComponent: () => import('./app/pages/user-page.component').then((m) => m.UserPageComponent)
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];

bootstrapApplication(App, {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor]))
  ]
}).catch((error) => console.error(error));
