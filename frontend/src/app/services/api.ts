import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';

  getArtistes() {
    return this.http.get<any[]>(`${this.apiUrl}/artistes`);
  }
  getArtisteById(id: number) {
    return this.http.get<any>(`${this.apiUrl}/artistes/${id}`);
  }
  getAlbums() {
    return this.http.get<any[]>(`${this.apiUrl}/albums`);
  }

  getAlbumById(id: number) {
    return this.http.get<any>(`${this.apiUrl}/albums/${id}`);
  }

  getMorceaux() {
    return this.http.get<any[]>(`${this.apiUrl}/morceaux`);
  }
}
