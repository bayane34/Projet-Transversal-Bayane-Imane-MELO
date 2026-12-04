import { CoverFallback } from '../../components/cover-fallback';
﻿import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ApiService } from '../../services/api';
import { AuthService } from '../../services/auth';
import { FavorisService } from '../../services/favoris';
import { PlaylistService, Playlist } from '../../services/playlist';
import { AvisAlbum } from '../../components/avis-album/avis-album';

@Component({
  selector: 'app-album-detail',
  imports: [CoverFallback, RouterLink, DatePipe, AvisAlbum],
  templateUrl: './album-detail.html',
  styleUrl: './album-detail.css'
})
export class AlbumDetail implements OnInit {

  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private favorisService = inject(FavorisService);
  private playlistService = inject(PlaylistService);

  album = signal<any>(null);
  chargement = signal(true);
  erreur = signal('');

  favorisAlbums = signal<number[]>([]);
  favorisMorceaux = signal<number[]>([]);
  favorisEnCours = signal<string[]>([]);
  favorisAlbumsCharges = signal(false);
  favorisMorceauxCharges = signal(false);
  erreurFavoris = signal('');

  playlists = signal<Playlist[]>([]);
  morceauSelectionne = signal<number | null>(null);
  modalPlaylist = signal(false);
  chargementPlaylists = signal(false);
  ajoutEnCours = signal(false);
  erreurPlaylist = signal('');
  succesPlaylist = signal('');

  ngOnInit(): void {

    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));

      this.album.set(null);
      this.chargement.set(true);
      this.erreur.set('');

      if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
        this.erreur.set('Identifiant album invalide.');
        this.chargement.set(false);
        return;
      }

      this.api.getAlbumById(id).subscribe({
        next: data => {
          if (Number(this.route.snapshot.paramMap.get('id')) !== id) return;
          this.album.set(data);
          this.chargement.set(false);
        },
        error: err => {
          if (Number(this.route.snapshot.paramMap.get('id')) !== id) return;
          this.erreur.set(
            err.status === 404
              ? 'Album introuvable.'
              : 'Impossible de charger cet album.'
          );
          this.chargement.set(false);
        }
      });
    });

    this.chargerFavoris();
  }

  formatDuree(duree: number | null): string {
    if (duree === null || !Number.isFinite(duree) || duree < 0) {
      return '--:--';
    }

    const total = Math.floor(duree);
    const minutes = Math.floor(total / 60);
    const secondes = total % 60;

    return `${minutes}:${secondes.toString().padStart(2, '0')}`;
  }

  chargerFavoris(): void {

    if (!this.auth.estConnecte()) return;

    this.favorisService.getFavorisAlbums().subscribe({
      next: data => {
        this.favorisAlbums.set(data.map(a => a.id_album));
        this.favorisAlbumsCharges.set(true);
      },
      error: () => this.erreurFavoris.set(
        'Impossible de charger les albums favoris.'
      )
    });

    this.favorisService.getFavorisMorceaux().subscribe({
      next: data => {
        this.favorisMorceaux.set(data.map(m => m.id_morceau));
        this.favorisMorceauxCharges.set(true);
      },
      error: () => this.erreurFavoris.set(
        'Impossible de charger les morceaux favoris.'
      )
    });
  }

  estAlbumFavori(id: number): boolean {
    return this.auth.estConnecte() && this.favorisAlbums().includes(id);
  }

  estMorceauFavori(id: number): boolean {
    return this.auth.estConnecte() && this.favorisMorceaux().includes(id);
  }

  toggleFavori(id: number, type: 'album' | 'morceau'): void {

    if (!this.auth.estConnecte()) {
      this.router.navigate(['/connexion']);
      return;
    }

    if (type === 'album' && !this.favorisAlbumsCharges()) return;
    if (type === 'morceau' && !this.favorisMorceauxCharges()) return;

    const cle = `${type}-${id}`;

    if (this.favorisEnCours().includes(cle)) return;

    this.erreurFavoris.set('');
    this.favorisEnCours.update(ids => [...ids, cle]);

    const favoris = type === 'album'
      ? this.favorisAlbums
      : this.favorisMorceaux;

    const dejaFavori = favoris().includes(id);

    const requete = type === 'album'
      ? (dejaFavori
          ? this.favorisService.deleteFavoriAlbum(id)
          : this.favorisService.addFavoriAlbum(id))
      : (dejaFavori
          ? this.favorisService.deleteFavoriMorceau(id)
          : this.favorisService.addFavoriMorceau(id));

    requete.subscribe({
      next: () => {
        favoris.update(ids =>
          dejaFavori
            ? ids.filter(f => f !== id)
            : [...ids, id]
        );

        this.favorisEnCours.update(ids =>
          ids.filter(f => f !== cle)
        );
      },

      error: () => {
        this.erreurFavoris.set(
          'Impossible de modifier vos favoris.'
        );

        this.favorisEnCours.update(ids =>
          ids.filter(f => f !== cle)
        );
      }
    });
  }

  ouvrirPlaylists(id: number): void {

    if (!this.auth.estConnecte()) {
      this.router.navigate(['/connexion']);
      return;
    }

    this.morceauSelectionne.set(id);
    this.playlists.set([]);
    this.erreurPlaylist.set('');
    this.succesPlaylist.set('');
    this.modalPlaylist.set(true);
    this.chargementPlaylists.set(true);

    this.playlistService.getMesPlaylists().subscribe({
      next: data => {
        if (this.morceauSelectionne() !== id) return;
        this.playlists.set(data);
        this.chargementPlaylists.set(false);
      },
      error: () => {
        if (this.morceauSelectionne() !== id) return;
        this.erreurPlaylist.set(
          'Impossible de charger vos playlists.'
        );
        this.chargementPlaylists.set(false);
      }
    });
  }

  fermerPlaylists(): void {
    if (this.ajoutEnCours()) return;

    this.modalPlaylist.set(false);
    this.morceauSelectionne.set(null);
  }

  ajouterDansPlaylist(idPlaylist: number): void {

    const idMorceau = this.morceauSelectionne();

    if (idMorceau === null || this.ajoutEnCours()) return;

    this.ajoutEnCours.set(true);
    this.erreurPlaylist.set('');

    this.playlistService.addMorceau(
      idPlaylist, idMorceau
    ).subscribe({

      next: () => {
        this.ajoutEnCours.set(false);
        this.fermerPlaylists();
        this.succesPlaylist.set(
          'Morceau ajouté à la playlist !'
        );
      },

      error: err => {
        this.erreurPlaylist.set(
          err.error?.message ||
          'Impossible d’ajouter le morceau.'
        );

        this.ajoutEnCours.set(false);
      }
    });
  }
}
