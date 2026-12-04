import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavorisService } from '../../services/favoris';

@Component({
  selector: 'app-favoris-morceaux',
  imports: [RouterLink],
  templateUrl: './favoris-morceaux.html',
  styleUrls: ['../favoris-albums/favoris-albums.css', '../morceaux/selection-playlist.css', '../morceaux/morceaux.css', './favoris-morceaux.css']
})
export class FavorisMorceaux implements OnInit {

  private favorisService = inject(FavorisService);

  morceaux = signal<any[]>([]);
  chargement = signal(true);
  erreur = signal('');
  suppressionEnCours = signal<number[]>([]);

  ngOnInit(): void {
    this.chargerFavoris();
  }

  chargerFavoris(): void {

    this.chargement.set(true);
    this.erreur.set('');

    this.favorisService.getFavorisMorceaux().subscribe({
      next: (data) => {
        this.morceaux.set(data);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger vos morceaux favoris.');
        this.chargement.set(false);
      }
    });
  }

  retirerFavori(id: number): void {

    if (this.suppressionEnCours().includes(id)) return;

    this.erreur.set('');
    this.suppressionEnCours.update(ids => [...ids, id]);

    this.favorisService.deleteFavoriMorceau(id).subscribe({
      next: () => {

        this.morceaux.update(morceaux =>
          morceaux.filter(morceau => morceau.id_morceau !== id)
        );

        this.suppressionEnCours.update(ids =>
          ids.filter(favori => favori !== id)
        );
      },

      error: () => {

        this.erreur.set('Impossible de retirer ce morceau.');

        this.suppressionEnCours.update(ids =>
          ids.filter(favori => favori !== id)
        );
      }
    });
  }

  formatDuree(duree: number): string {
    if (!duree) return '--:--';

    const minutes = Math.floor(duree / 60);
    const secondes = duree % 60;

    return `${minutes}:${secondes.toString().padStart(2, '0')}`;
  }
}