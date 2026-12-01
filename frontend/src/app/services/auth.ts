import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';

export interface Utilisateur {
  id_utilisateur: number;
  pseudo: string;
  email: string;
  role: 'ROLE_USER' | 'ROLE_ADMIN';
}

interface LoginResponse {
  message: string;
  token: string;
  utilisateur: Utilisateur;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api/auth';

  private token = signal<string | null>(null);

  utilisateur = signal<Utilisateur | null>(null);

  estConnecte = computed(() =>
    this.utilisateur() !== null
  );

  estAdmin = computed(() =>
    this.utilisateur()?.role === 'ROLE_ADMIN'
  );

  private expirationTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.restaurerSession();
  }

  private expirationToken(token: string): number {
    try {
      const payload = JSON.parse(
        atob(token.split('.')[1]
          .replace(/-/g, '+')
          .replace(/_/g, '/'))
      );

      return typeof payload.exp === 'number'
        ? payload.exp * 1000
        : 0;
    } catch {
      return 0;
    }
  }

  private programmerExpiration(token: string): void {
    if (this.expirationTimer !== null) {
      clearTimeout(this.expirationTimer);
    }

    const duree = this.expirationToken(token) - Date.now();

    if (duree <= 0) {
      this.logout();
      return;
    }

    this.expirationTimer = setTimeout(
      () => this.logout(),
      Math.min(duree, 2147483647)
    );
  }

  private restaurerSession(): void {
    const token = sessionStorage.getItem('melo_token');
    const utilisateur = sessionStorage.getItem('melo_utilisateur');

    if (!token || !utilisateur ||
        this.expirationToken(token) <= Date.now()) {
      this.logout();
      return;
    }

    try {
      this.token.set(token);
      this.utilisateur.set(JSON.parse(utilisateur));

      this.programmerExpiration(token);

      this.getProfile().subscribe({
        next: data => {
          if (this.token() !== token) return;

          this.utilisateur.set(data);

          sessionStorage.setItem(
            'melo_utilisateur',
            JSON.stringify(data)
          );
        },
        error: err => {
          if (
            this.token() === token &&
            [401, 403, 404].includes(err.status)
          ) {
            this.logout();
          }
        }
      });

    } catch {
      this.logout();
    }
  }

  register(pseudo: string, email: string, mot_de_passe: string) {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/register`,
      { pseudo, email, mot_de_passe }
    );
  }

  login(email: string, mot_de_passe: string) {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      { email, mot_de_passe }
    ).pipe(
      tap(response => {

        this.token.set(response.token);
        this.utilisateur.set(response.utilisateur);

        sessionStorage.setItem(
          'melo_token',
          response.token
        );

        sessionStorage.setItem(
          'melo_utilisateur',
          JSON.stringify(response.utilisateur)
        );

        this.programmerExpiration(response.token);
      })
    );
  }

  logout(): void {

    if (this.expirationTimer !== null) {
      clearTimeout(this.expirationTimer);
      this.expirationTimer = null;
    }

    this.token.set(null);
    this.utilisateur.set(null);

    sessionStorage.removeItem('melo_token');
    sessionStorage.removeItem('melo_utilisateur');
  }

  getToken(): string | null {
    const token = this.token();

    if (token && this.expirationToken(token) <= Date.now()) {
      this.logout();
      return null;
    }

    return token;
  }

  getProfile() {
    return this.http.get<Utilisateur>(
      `${this.apiUrl}/profile`,
      {
        headers: {
          Authorization: `Bearer ${this.getToken()}`
        }
      }
    );
  }
}