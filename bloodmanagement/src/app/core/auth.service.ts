import { computed, Injectable, signal } from '@angular/core';

import { AuthResp } from './api.models';

interface SessionState {
  token: string;
  email: string;
  roles: string[];
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly storageKey = 'bloodmanagement.session';
  private readonly sessionSignal = signal<SessionState | null>(this.readSession());

  readonly isAuthenticated = computed(() => this.sessionSignal() !== null);
  readonly email = computed(() => this.sessionSignal()?.email ?? '');
  readonly roles = computed(() => this.sessionSignal()?.roles ?? []);
  readonly primaryRole = computed(() => this.normalizeRole(this.roles()[0] ?? 'GUEST'));

  get token(): string {
    return this.sessionSignal()?.token ?? '';
  }

  hasRole(role: string): boolean {
    return this.roles().some((currentRole) => this.normalizeRole(currentRole) === this.normalizeRole(role));
  }

  hasAnyRole(roles: string[]): boolean {
    return roles.some((role) => this.hasRole(role));
  }

  defaultRouteByRole(): string {
    if (this.hasRole('ROLE_ADMIN')) {
      return '/admin';
    }

    if (this.hasRole('ROLE_DONOR')) {
      return '/donor';
    }

    if (this.hasRole('ROLE_HOSPITAL')) {
      return '/hospital';
    }

    if (this.hasRole('ROLE_USER')) {
      return '/user';
    }

    return '/dashboard';
  }

  storeAuthResponse(response: AuthResp | string): void {
    const token = typeof response === 'string' ? response : this.extractToken(response);

    if (!token) {
      return;
    }

    const session = this.decodeToken(token);

    if (!session) {
      return;
    }

    this.sessionSignal.set(session);
    localStorage.setItem(this.storageKey, JSON.stringify(session));
  }

  logout(): void {
    this.sessionSignal.set(null);
    localStorage.removeItem(this.storageKey);
  }

  private readSession(): SessionState | null {
    const storedValue = localStorage.getItem(this.storageKey);

    if (!storedValue) {
      return null;
    }

    try {
      return JSON.parse(storedValue) as SessionState;
    } catch {
      localStorage.removeItem(this.storageKey);
      return null;
    }
  }

  private extractToken(response: AuthResp): string | null {
    return response.token ?? response.jwtToken ?? response.accessToken ?? response.authToken ?? null;
  }

  private decodeToken(token: string): SessionState | null {
    const parts = token.split('.');

    if (parts.length < 2) {
      return null;
    }

    try {
      const payload = JSON.parse(this.decodeBase64Url(parts[1])) as Record<string, unknown>;
      const email = this.readString(payload, ['sub', 'email', 'username']);
      const roles = this.readRoles(payload);

      return {
        token,
        email,
        roles
      };
    } catch {
      return null;
    }
  }

  private readString(payload: Record<string, unknown>, keys: string[]): string {
    for (const key of keys) {
      const value = payload[key];

      if (typeof value === 'string' && value.trim().length > 0) {
        return value;
      }
    }

    return '';
  }

  private readRoles(payload: Record<string, unknown>): string[] {
    const roles = payload['roles'];

    if (!Array.isArray(roles)) {
      return [];
    }

    return roles.filter((role): role is string => typeof role === 'string' && role.length > 0);
  }

  private decodeBase64Url(value: string): string {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');

    return decodeURIComponent(
      atob(padded)
        .split('')
        .map((character) => `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join('')
    );
  }

  private normalizeRole(role: string): string {
    return role.replace(/^ROLE_/, '');
  }
}
