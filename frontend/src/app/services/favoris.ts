import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth';

@Injectable({
  providedIn: 'root'
})
export class FavorisService {

  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private apiUrl = 'http://localhost:3000/api/favoris';

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken()}`
    });
  }

  // ==========================
  // ALBUMS FAVORIS
  // ==========================

  getFavorisAlbums() {
    return this.http.get<any[]>(
      `${this.apiUrl}/albums`,
      { headers: this.getHeaders() }
    );
  }

  addFavoriAlbum(id: number) {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/albums/${id}`,
      {},
      { headers: this.getHeaders() }
    );
  }

  deleteFavoriAlbum(id: number) {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/albums/${id}`,
      { headers: this.getHeaders() }
    );
  }

  // ==========================
  // MORCEAUX FAVORIS
  // ==========================

  getFavorisMorceaux() {
    return this.http.get<any[]>(
      `${this.apiUrl}/morceaux`,
      { headers: this.getHeaders() }
    );
  }

  addFavoriMorceau(id: number) {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/morceaux/${id}`,
      {},
      { headers: this.getHeaders() }
    );
  }

  deleteFavoriMorceau(id: number) {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/morceaux/${id}`,
      { headers: this.getHeaders() }
    );
  }
}