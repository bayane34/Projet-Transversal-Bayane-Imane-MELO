import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-connexion',
  imports: [FormsModule, RouterLink],
  templateUrl: './connexion.html',
  styleUrl: './connexion.css'
})
export class Connexion {

  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  motDePasse = '';

  erreur = signal('');
  chargement = signal(false);
  afficherMotDePasse = signal(false);

  connexion(): void {

    if (this.chargement()) return;

    this.erreur.set('');

    if (!this.email.trim() || !this.motDePasse) {
      this.erreur.set('Veuillez remplir tous les champs.');
      return;
    }

    this.chargement.set(true);

    this.auth.login(this.email, this.motDePasse).subscribe({
      next: () => {
        this.chargement.set(false);
        this.router.navigate(['/']);
      },
      error: (error) => {
        this.erreur.set(
          error.error?.message || 'Impossible de se connecter.'
        );
        this.chargement.set(false);
      }
    });
  }
}