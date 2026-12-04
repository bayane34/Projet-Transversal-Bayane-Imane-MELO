import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ApiService } from '../../services/api';
import { FavorisService } from '../../services/favoris';
import { AuthService } from '../../services/auth';
import { Router } from '@angular/router';
import { PlaylistService, Playlist } from '../../services/playlist';

@Component({
  selector: 'app-morceaux',
  imports: [],
  templateUrl: './morceaux.html',
  styleUrls: ['./selection-playlist.css', './morceaux.css']
})
export class Morceaux implements OnInit {

  private api = inject(ApiService);

  morceaux = signal<any[]>([]);
  recherche = signal('');
  chargement = signal(true);
  erreur = signal('');

  limite = signal(50);
  visibles = computed(() => this.morceauxFiltres().slice(0, this.limite()));

  morceauxFiltres = computed(() => {
    const recherche = this.recherche().toLowerCase().trim();

    return this.morceaux().filter(morceau =>
      morceau.titre_morceau.toLowerCase().includes(recherche) ||
      morceau.nom_artiste.toLowerCase().includes(recherche) ||
      morceau.titre_album.toLowerCase().includes(recherche)
    );
  });

  ngOnInit(): void {
    this.api.getMorceaux().subscribe({
      next: (data) => {
        this.morceaux.set(data);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger les morceaux.');
        this.chargement.set(false);
      }
    });
    this.chargerFavoris();
  }

  formatDuree(duree: number): string {
    const minutes = Math.floor(duree / 60);
    const secondes = duree % 60;

    return `${minutes}:${secondes.toString().padStart(2, '0')}`;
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

  this.favorisService.getFavorisMorceaux().subscribe({
    next: (data) => {
      this.favorisIds.set(
        data.map(morceau => morceau.id_morceau)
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
    ? this.favorisService.deleteFavoriMorceau(id)
    : this.favorisService.addFavoriMorceau(id);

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
private playlistService = inject(PlaylistService);

playlists = signal<Playlist[]>([]);
morceauSelectionne = signal<number | null>(null);
modalPlaylist = signal(false);
ajoutEnCours = signal(false);
erreurPlaylist = signal('');
succesPlaylist = signal('');

ouvrirPlaylists(id: number): void {

  if (!this.auth.estConnecte()) {
    this.router.navigate(['/connexion']);
    return;
  }

  this.morceauSelectionne.set(id);
  this.erreurPlaylist.set('');
  this.succesPlaylist.set('');
  this.playlists.set([]);
  this.modalPlaylist.set(true);

  this.playlistService.getMesPlaylists().subscribe({
    next: data => this.playlists.set(data),
    error: () => {
      this.erreurPlaylist.set(
        'Impossible de charger vos playlists.'
      );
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
  this.succesPlaylist.set('');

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