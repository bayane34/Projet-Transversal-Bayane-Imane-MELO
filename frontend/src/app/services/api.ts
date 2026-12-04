import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import rapArtists from '../rap-fr.json';
import { HttpClient } from '@angular/common/http';

const selection = new Set(rapArtists.map(name => name.toLocaleLowerCase('fr')));
function rapFrancais(rows: any[]) {
  return rows.filter(row => selection.has(row.nom_artiste.toLocaleLowerCase('fr')));
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';

  getArtistes() {
    return this.http.get<any[]>(`${this.apiUrl}/artistes`).pipe(map(rapFrancais));
  }
  getArtisteById(id: number) {
    return this.http.get<any>(`${this.apiUrl}/artistes/${id}`);
  }
  getAlbums() {
    return this.http.get<any[]>(`${this.apiUrl}/albums`).pipe(map(rapFrancais));
  }

  getAlbumById(id: number) {
    return this.http.get<any>(`${this.apiUrl}/albums/${id}`);
  }

  getMorceaux() {
    return this.http.get<any[]>(`${this.apiUrl}/morceaux`).pipe(map(rapFrancais));
  }
}
