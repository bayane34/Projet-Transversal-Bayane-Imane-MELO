import {
  Component, inject, OnInit, signal, computed
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  PlaylistService,
  Playlist
} from '../../services/playlist';

@Component({
  selector: 'app-playlists-publiques',
  imports: [RouterLink],
  templateUrl: './playlists-publiques.html',
  styleUrls: ['../favoris-albums/favoris-albums.css', '../playlists/playlists.css', './playlists-publiques.css']
})
export class PlaylistsPubliques implements OnInit {

  private service = inject(PlaylistService);

  playlists = signal<Playlist[]>([]);
  recherche = signal('');
  chargement = signal(true);
  erreur = signal('');

  playlistsFiltrees = computed(() => {

    const recherche = this.recherche().toLowerCase().trim();

    return this.playlists().filter(p =>
      p.nom_playlist.toLowerCase().includes(recherche) ||
      (p.pseudo ?? '').toLowerCase().includes(recherche)
    );
  });

  ngOnInit(): void {

    this.service.getPlaylistsPubliques().subscribe({
      next: data => {
        this.playlists.set(data);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger les playlists.');
        this.chargement.set(false);
      }
    });
  }
}