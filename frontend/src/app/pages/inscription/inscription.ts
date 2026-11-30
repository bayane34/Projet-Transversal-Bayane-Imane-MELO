import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-inscription',
  imports: [FormsModule, RouterLink],
  templateUrl: './inscription.html',
  styleUrl: '../connexion/connexion.css'
})
export class Inscription {

  private auth = inject(AuthService);
  private router = inject(Router);

  pseudo = '';
  email = '';
  motDePasse = '';
  confirmationMotDePasse = '';

  erreur = signal('');
  chargement = signal(false);
  afficherMotDePasse = signal(false);

  inscription(): void {

    if (this.chargement()) return;

    this.erreur.set('');

    if (!this.pseudo.trim() || !this.email.trim()
        || !this.motDePasse || !this.confirmationMotDePasse) {
      this.erreur.set('Veuillez remplir tous les champs.');
      return;
    }

    if (this.pseudo.trim().length < 3) {
      this.erreur.set('Le pseudo doit contenir au moins 3 caractères.');
      return;
    }

    if (this.motDePasse.length < 8) {
      this.erreur.set('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (this.motDePasse !== this.confirmationMotDePasse) {
      this.erreur.set('Les mots de passe ne correspondent pas.');
      return;
    }

    this.chargement.set(true);

    this.auth.register(
      this.pseudo.trim(),
      this.email.trim(),
      this.motDePasse
    ).subscribe({
      next: () => {
        this.chargement.set(false);
        this.router.navigate(['/connexion']);
      },
      error: (error) => {
        this.erreur.set(
          error.error?.message || "Impossible de créer le compte."
        );
        this.chargement.set(false);
      }
    });
  }
}