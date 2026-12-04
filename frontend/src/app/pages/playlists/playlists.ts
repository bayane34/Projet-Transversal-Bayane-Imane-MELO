import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  PlaylistService,
  Playlist,
  PlaylistForm
} from '../../services/playlist';

@Component({
  selector: 'app-playlists',
  imports: [FormsModule, RouterLink],
  templateUrl: './playlists.html',
  styleUrls: ['../favoris-albums/favoris-albums.css', './playlists.css']
})
export class Playlists implements OnInit {

  private service = inject(PlaylistService);

  playlists = signal<Playlist[]>([]);
  chargement = signal(true);
  erreur = signal('');
  enCours = signal(false);

  formulaireOuvert = signal(false);
  edition = signal<number | null>(null);

  formulaire: PlaylistForm = {
    nom_playlist: '',
    description_playlist: '',
    visibilite: false
  };

  ngOnInit(): void {
    this.chargerPlaylists();
  }

  chargerPlaylists(): void {

    this.chargement.set(true);

    this.service.getMesPlaylists().subscribe({
      next: data => {
        this.playlists.set(data);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger vos playlists.');
        this.chargement.set(false);
      }
    });
  }

  nouvellePlaylist(): void {

    if (this.enCours()) return;

    this.edition.set(null);
    this.erreur.set('');

    this.formulaire = {
      nom_playlist: '',
      description_playlist: '',
      visibilite: false
    };

    this.formulaireOuvert.set(true);
  }

  modifier(playlist: Playlist): void {

    if (this.enCours()) return;

    this.edition.set(playlist.id_playlist);
    this.erreur.set('');

    this.formulaire = {
      nom_playlist: playlist.nom_playlist,
      description_playlist:
        playlist.description_playlist ?? '',
      visibilite: playlist.visibilite
    };

    this.formulaireOuvert.set(true);
  }

  fermerFormulaire(): void {
    this.formulaireOuvert.set(false);
    this.edition.set(null);
  }

  enregistrer(): void {

    if (this.enCours()) return;

    if (!this.formulaire.nom_playlist.trim()) {
      this.erreur.set('Le nom est obligatoire.');
      return;
    }

    this.enCours.set(true);
    this.erreur.set('');

    const id = this.edition();

    const requete = id !== null
      ? this.service.updatePlaylist(id, this.formulaire)
      : this.service.createPlaylist(this.formulaire);

    requete.subscribe({
      next: () => {
        this.enCours.set(false);
        this.fermerFormulaire();
        this.chargerPlaylists();
      },
      error: err => {
        this.erreur.set(
          err.error?.message ||
          'Impossible d’enregistrer la playlist.'
        );
        this.enCours.set(false);
      }
    });
  }

  supprimer(id: number): void {

    if (this.enCours()) return;

    if (!confirm('Supprimer définitivement cette playlist ?')) {
      return;
    }

    this.enCours.set(true);
    this.erreur.set('');

    this.service.deletePlaylist(id).subscribe({
      next: () => {
        this.playlists.update(playlists =>
          playlists.filter(p => p.id_playlist !== id)
        );

        if (this.edition() === id) {
          this.fermerFormulaire();
        }

        this.enCours.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de supprimer la playlist.');
        this.enCours.set(false);
      }
    });
  }
}