import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AvisService, Avis } from '../../services/avis';

@Component({
  selector: 'app-mes-avis',
  imports: [RouterLink, DatePipe, FormsModule],
  templateUrl: './mes-avis.html',
  styleUrl: './mes-avis.css'
})
export class MesAvis implements OnInit {

  private service = inject(AvisService);

  avis = signal<Avis[]>([]);
  chargement = signal(true);
  erreur = signal('');
  enCours = signal(false);

  edition = signal<number | null>(null);
  note = 5;
  commentaire = '';

  ngOnInit(): void {
    this.chargerAvis();
  }

  chargerAvis(): void {
    this.chargement.set(true);

    this.service.getMesAvis().subscribe({
      next: data => {
        this.avis.set(data);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger vos avis.');
        this.chargement.set(false);
      }
    });
  }

  modifier(avis: Avis): void {
    if (this.enCours()) return;

    this.edition.set(avis.id_avis);
    this.note = avis.note;
    this.commentaire = avis.commentaire ?? '';
    this.erreur.set('');
  }

  annuler(): void {
    this.edition.set(null);
  }

  enregistrer(id: number): void {
    if (this.enCours()) return;

    if (!Number.isInteger(this.note) ||
        this.note < 1 || this.note > 5) {
      this.erreur.set('La note doit être comprise entre 1 et 5.');
      return;
    }

    this.enCours.set(true);
    this.erreur.set('');

    this.service.updateAvis(
      id, this.note, this.commentaire
    ).subscribe({
      next: () => {
        this.edition.set(null);
        this.enCours.set(false);
        this.chargerAvis();
      },
      error: () => {
        this.erreur.set('Impossible de modifier cet avis.');
        this.enCours.set(false);
      }
    });
  }

  supprimer(id: number): void {
    if (this.enCours()) return;

    if (!confirm('Supprimer définitivement cet avis ?')) return;

    this.enCours.set(true);
    this.erreur.set('');

    this.service.deleteAvis(id).subscribe({
      next: () => {
        this.avis.update(avis =>
          avis.filter(a => a.id_avis !== id)
        );

        this.edition.set(null);
        this.enCours.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de supprimer cet avis.');
        this.enCours.set(false);
      }
    });
  }
}