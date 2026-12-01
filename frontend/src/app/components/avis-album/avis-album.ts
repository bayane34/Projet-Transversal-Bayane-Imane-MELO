import {
  Component, inject, input, signal, effect, computed
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { AvisService, Avis } from '../../services/avis';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-avis-album',
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './avis-album.html',
  styleUrl: './avis-album.css'
})
export class AvisAlbum {

  private service = inject(AvisService);
  auth = inject(AuthService);

  idAlbum = input.required<number>();

  avis = signal<Avis[]>([]);
  moyenne = signal<number | null>(null);
  nombreAvis = signal(0);

  note = signal(0);
  commentaire = '';
  erreur = signal('');
  chargement = signal(true);
  enCours = signal(false);

  etoiles = [1, 2, 3, 4, 5];

  monAvis = computed(() =>
    this.avis().find(
      a => a.id_utilisateur ===
        this.auth.utilisateur()?.id_utilisateur
    )
  );

  constructor() {
    effect(() => {
      this.chargerAvis(this.idAlbum());
    });
  }

  chargerAvis(id: number): void {
    this.chargement.set(true);
    this.erreur.set('');

    this.service.getAvisAlbum(id).subscribe({
      next: data => {
        if (id !== this.idAlbum()) return;

        this.avis.set(data);

        const avis = this.monAvis();

        this.note.set(avis?.note ?? 0);
        this.commentaire = avis?.commentaire ?? '';
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger les avis.');
        this.chargement.set(false);
      }
    });

    this.service.getStatsAlbum(id).subscribe({
      next: data => {
        if (id !== this.idAlbum()) return;

        this.moyenne.set(data.moyenne);
        this.nombreAvis.set(data.nombre_avis);
      },
      error: () => {
        this.erreur.set('Impossible de charger la moyenne.');
      }
    });
  }

  publier(): void {
    if (this.enCours() || this.chargement()) return;

    if (!this.auth.estConnecte()) return;

    if (this.note() < 1 || this.note() > 5) {
      this.erreur.set('Choisissez une note.');
      return;
    }

    this.enCours.set(true);
    this.erreur.set('');

    const avis = this.monAvis();

    const requete = avis
      ? this.service.updateAvis(
          avis.id_avis, this.note(), this.commentaire
        )
      : this.service.addAvis(
          this.idAlbum(), this.note(), this.commentaire
        );

    requete.subscribe({
      next: () => {
        this.enCours.set(false);
        this.chargerAvis(this.idAlbum());
      },
      error: err => {
        this.erreur.set(
          err.error?.message || 'Impossible de publier.'
        );
        this.enCours.set(false);
      }
    });
  }

  supprimer(): void {
    const avis = this.monAvis();

    if (!avis || this.enCours()) return;

    this.enCours.set(true);

    this.service.deleteAvis(avis.id_avis).subscribe({
      next: () => {
        this.enCours.set(false);
        this.chargerAvis(this.idAlbum());
      },
      error: () => {
        this.erreur.set('Impossible de supprimer cet avis.');
        this.enCours.set(false);
      }
    });
  }
}