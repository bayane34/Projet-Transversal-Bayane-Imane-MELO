import { CoverFallback } from '../../components/cover-fallback';
﻿import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ApiService } from '../../services/api';
import { FavorisService } from '../../services/favoris';
import { AuthService } from '../../services/auth';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-albums',
  imports: [CoverFallback, RouterLink],
  templateUrl: './albums.html',
  styleUrl: './albums.css'
})
export class Albums implements OnInit {

  private api = inject(ApiService);

  albums = signal<any[]>([]);
  recherche = signal('');
  genreSelectionne = signal('');
  chargement = signal(true);
  erreur = signal('');

  genres = computed(() =>
    [...new Set(this.albums().map(album => album.nom_genre))].sort()
  );

  albumsFiltres = computed(() => {
    const recherche = this.recherche().toLowerCase().trim();

    return this.albums().filter(album => {

      const correspondRecherche =
        album.titre_album.toLowerCase().includes(recherche) ||
        album.nom_artiste.toLowerCase().includes(recherche);

      const correspondGenre =
        this.genreSelectionne() === '' ||
        album.nom_genre === this.genreSelectionne();

      return correspondRecherche && correspondGenre;
    });
  });

  ngOnInit(): void {
    this.api.getAlbums().subscribe({
      next: (data) => {
        this.albums.set(data);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger les albums.');
        this.chargement.set(false);
      }
    });
    
    this.chargerFavoris();
  }
  private favorisService = inject(FavorisService);
private auth = inject(AuthService);
private router = inject(Router);

favorisIds = signal<number[]>([]);
favorisEnCours = signal<number[]>([]);
erreurFavoris = signal('');

chargerFavoris(): void {

  if (!this.auth.estConnecte()) {
    this.favorisIds.set([]);
    return;
  }

  this.favorisService.getFavorisAlbums().subscribe({
    next: (data) => {
      this.favorisIds.set(
        data.map(album => album.id_album)
      );
    },
    error: () => {
      this.erreurFavoris.set(
        'Impossible de charger vos favoris.'
      );
    }
  });
}
estFavori(id: number): boolean {
  return this.favorisIds().includes(id);
}

toggleFavori(id: number, event: Event): void {

  event.preventDefault();
  event.stopPropagation();

  if (!this.auth.estConnecte()) {
    this.router.navigate(['/connexion']);
    return;
  }

  if (this.favorisEnCours().includes(id)) return;

  this.erreurFavoris.set('');

  this.favorisEnCours.update(ids => [...ids, id]);

  const dejaFavori = this.estFavori(id);

  const requete = dejaFavori
    ? this.favorisService.deleteFavoriAlbum(id)
    : this.favorisService.addFavoriAlbum(id);

  requete.subscribe({
    next: () => {

      this.favorisIds.update(ids =>
        dejaFavori
          ? ids.filter(favori => favori !== id)
          : [...ids, id]
      );

      this.favorisEnCours.update(ids =>
        ids.filter(favori => favori !== id)
      );
    },

    error: () => {

      this.erreurFavoris.set(
        'Impossible de modifier vos favoris.'
      );

      this.favorisEnCours.update(ids =>
        ids.filter(favori => favori !== id)
      );
    }
  });
}
}
