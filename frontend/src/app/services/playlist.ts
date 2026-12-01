import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth';

export interface Playlist {
  id_playlist: number;
  nom_playlist: string;
  description_playlist: string | null;
  visibilite: boolean;
  date_creation: string;
  id_utilisateur: number;
  nombre_morceaux?: number;
  pseudo?: string;
}

export interface MorceauPlaylist {
  id_morceau: number;
  titre_morceau: string;
  titre_album: string;
  nom_artiste: string;
  duree: number;
  position_: number;
  pochette?: string;
}

export interface PlaylistDetail extends Playlist {
  morceaux: MorceauPlaylist[];
}

export interface PlaylistForm {
  nom_playlist: string;
  description_playlist: string;
  visibilite: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class PlaylistService {

  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private apiUrl = 'http://localhost:3000/api/playlists';

  private headers() {
    return new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken()}`
    });
  }

  getMesPlaylists() {
    return this.http.get<Playlist[]>(
      `${this.apiUrl}/mes-playlists`,
      { headers: this.headers() }
    );
  }

  getPlaylistsPubliques() {
    return this.http.get<Playlist[]>(
      `${this.apiUrl}/publiques`,
      { headers: this.headers() }
    );
  }

  getPlaylist(id: number) {
    return this.http.get<PlaylistDetail>(
      `${this.apiUrl}/${id}`,
      { headers: this.headers() }
    );
  }

  createPlaylist(data: PlaylistForm) {
    return this.http.post<{
      message: string;
      id_playlist: number;
    }>(
      this.apiUrl,
      data,
      { headers: this.headers() }
    );
  }

  updatePlaylist(id: number, data: PlaylistForm) {
    return this.http.put(
      `${this.apiUrl}/${id}`,
      data,
      { headers: this.headers() }
    );
  }

  deletePlaylist(id: number) {
    return this.http.delete(
      `${this.apiUrl}/${id}`,
      { headers: this.headers() }
    );
  }

  addMorceau(id: number, morceau: number) {
    return this.http.post(
      `${this.apiUrl}/${id}/morceaux/${morceau}`,
      {},
      { headers: this.headers() }
    );
  }

  deleteMorceau(id: number, morceau: number) {
    return this.http.delete(
      `${this.apiUrl}/${id}/morceaux/${morceau}`,
      { headers: this.headers() }
    );
  }
  reorderMorceaux(id: number, morceaux: number[]) {
  return this.http.put(
    `${this.apiUrl}/${id}/ordre`,
    { morceaux },
    { headers: this.headers() }
  );
}
}