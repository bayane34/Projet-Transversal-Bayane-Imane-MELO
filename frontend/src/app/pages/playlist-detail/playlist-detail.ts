import {
  Component, inject, OnInit, signal, computed
} from '@angular/core';

import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import {
  PlaylistService,
  PlaylistDetail as PlaylistData
} from '../../services/playlist';

import { AuthService } from '../../services/auth';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-playlist-detail',
  imports: [RouterLink, FormsModule],
  templateUrl: './playlist-detail.html',
  styleUrls: ['../favoris-albums/favoris-albums.css', '../playlists/playlists.css', './playlist-presentation.css', './playlist-detail.css']
})
export class PlaylistDetail implements OnInit {

  private route = inject(ActivatedRoute);
  private service = inject(PlaylistService);
  private api = inject(ApiService);
  private auth = inject(AuthService);

  id = 0;

  playlist = signal<PlaylistData | null>(null);
  catalogue = signal<any[]>([]);

  chargement = signal(true);
  erreur = signal('');
  enCours = signal(false);

  ajoutOuvert = signal(false);
  recherche = signal('');

  estProprietaire = computed(() =>
    this.playlist()?.id_utilisateur ===
    this.auth.utilisateur()?.id_utilisateur
  );

  limite = signal(50);
  visibles = computed(() => this.morceauxDisponibles().slice(0, this.limite()));

  morceauxDisponibles = computed(() => {

    const recherche = this.recherche().toLowerCase().trim();

    const ids = new Set(this.playlist()?.morceaux.map(
      m => m.id_morceau
    ) ?? []);

    return this.catalogue().filter(m =>
      !ids.has(m.id_morceau) &&
      (
        m.titre_morceau.toLowerCase().includes(recherche) ||
        m.nom_artiste.toLowerCase().includes(recherche)
      )
    );
  });

  dureeTotale = computed(() =>
    this.playlist()?.morceaux.reduce(
      (total, m) => total + (m.duree || 0), 0
    ) ?? 0
  );

  ngOnInit(): void {

    this.id = Number(
      this.route.snapshot.paramMap.get('id')
    );

    this.chargerPlaylist();
  }

  chargerPlaylist(): void {

    this.chargement.set(true);

    this.service.getPlaylist(this.id).subscribe({
      next: data => {
        this.playlist.set(data);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger cette playlist.');
        this.chargement.set(false);
      }
    });
  }

  ouvrirAjout(): void {

    if (!this.estProprietaire()) return;

    this.ajoutOuvert.set(!this.ajoutOuvert());
    this.erreur.set('');

    if (this.ajoutOuvert()) {
      this.api.getMorceaux().subscribe({
        next: data => this.catalogue.set(data),
        error: () => {
          this.erreur.set('Impossible de charger le catalogue.');
        }
      });
    }
  }

  ajouterMorceau(idMorceau: number): void {

    if (this.enCours() || !this.estProprietaire()) return;

    this.enCours.set(true);
    this.erreur.set('');

    this.service.addMorceau(this.id, idMorceau).subscribe({
      next: () => {
        this.enCours.set(false);
        this.chargerPlaylist();
      },
      error: err => {
        this.erreur.set(
          err.error?.message ||
          'Impossible d’ajouter ce morceau.'
        );

        this.enCours.set(false);
      }
    });
  }

  retirerMorceau(idMorceau: number): void {

    if (this.enCours() || !this.estProprietaire()) return;

    this.enCours.set(true);
    this.erreur.set('');

    this.service.deleteMorceau(
      this.id, idMorceau
    ).subscribe({
      next: () => {
        this.enCours.set(false);
        this.chargerPlaylist();
      },
      error: () => {
        this.erreur.set('Impossible de retirer ce morceau.');
        this.enCours.set(false);
      }
    });
  }

  formatDuree(duree: number): string {

    const minutes = Math.floor(duree / 60);
    const secondes = duree % 60;

    return `${minutes}:${String(secondes).padStart(2, '0')}`;
  }
  deplacerMorceau(index: number, direction: number): void {

  const playlist = this.playlist();

  if (
    !playlist ||
    this.enCours() ||
    !this.estProprietaire()
  ) return;

  const morceaux = [...playlist.morceaux];
  const destination = index + direction;

  if (destination < 0 || destination >= morceaux.length) {
    return;
  }

  [morceaux[index], morceaux[destination]] =
    [morceaux[destination], morceaux[index]];

  this.enCours.set(true);
  this.erreur.set('');

  this.service.reorderMorceaux(
    this.id,
    morceaux.map(m => m.id_morceau)
  ).subscribe({

    next: () => {
      this.playlist.set({
        ...playlist,
        morceaux: morceaux.map((m, i) => ({
          ...m,
          position_: i + 1
        }))
      });

      this.enCours.set(false);
    },

    error: () => {
      this.erreur.set('Impossible de modifier l’ordre.');
      this.enCours.set(false);
    }

  });
}
}