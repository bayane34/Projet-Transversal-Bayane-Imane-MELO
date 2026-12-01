import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth';

export interface Avis {
  id_avis: number;
  id_album: number;
  id_utilisateur: number;
  note: number;
  commentaire: string | null;
  date_publication: string;
  pseudo?: string;
  titre_album?: string;
  nom_artiste?: string;
  pochette?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AvisService {

  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private apiUrl = 'http://localhost:3000/api/avis';

  private headers() {
    return new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken()}`
    });
  }

  getAvisAlbum(id: number) {
    return this.http.get<Avis[]>(
      `${this.apiUrl}/album/${id}`
    );
  }

  getStatsAlbum(id: number) {
    return this.http.get<{
      moyenne: number | null;
      nombre_avis: number;
    }>(`${this.apiUrl}/album/${id}/stats`);
  }

  getMesAvis() {
    return this.http.get<Avis[]>(
      `${this.apiUrl}/mes-avis`,
      { headers: this.headers() }
    );
  }

  addAvis(id: number, note: number, commentaire: string) {
    return this.http.post(
      `${this.apiUrl}/album/${id}`,
      { note, commentaire },
      { headers: this.headers() }
    );
  }

  updateAvis(id: number, note: number, commentaire: string) {
    return this.http.put(
      `${this.apiUrl}/${id}`,
      { note, commentaire },
      { headers: this.headers() }
    );
  }

  deleteAvis(id: number) {
    return this.http.delete(
      `${this.apiUrl}/${id}`,
      { headers: this.headers() }
    );
  }
}