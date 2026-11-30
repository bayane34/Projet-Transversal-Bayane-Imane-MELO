import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { AuthService, Utilisateur } from '../../services/auth';

interface ProfilUtilisateur extends Utilisateur {
  date_inscription?: string;
}

@Component({
  selector: 'app-profil',
  imports: [RouterLink, DatePipe],
  templateUrl: './profil.html',
  styleUrl: './profil.css'
})
export class Profil implements OnInit {

  private auth = inject(AuthService);

  utilisateur = signal<ProfilUtilisateur | null>(null);
  chargement = signal(true);
  erreur = signal('');

  ngOnInit(): void {

    this.auth.getProfile().subscribe({
      next: (data) => {
        this.utilisateur.set(data);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger votre profil.');
        this.chargement.set(false);
      }
    });
  }
}