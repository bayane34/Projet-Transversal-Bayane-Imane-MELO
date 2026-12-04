import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavorisService } from '../../services/favoris';

@Component({
  selector: 'app-favoris-albums',
  imports: [RouterLink],
  templateUrl: './favoris-albums.html',
  styleUrls: ['./cartes-albums.css', './favoris-albums.css']
})
export class FavorisAlbums implements OnInit {

  private favorisService = inject(FavorisService);

  albums = signal<any[]>([]);
  chargement = signal(true);
  erreur = signal('');
  suppressionEnCours = signal<number[]>([]);

  ngOnInit(): void {
    this.chargerFavoris();
  }

  chargerFavoris(): void {

    this.chargement.set(true);
    this.erreur.set('');

    this.favorisService.getFavorisAlbums().subscribe({
      next: (data) => {
        this.albums.set(data);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger vos albums favoris.');
        this.chargement.set(false);
      }
    });
  }

  retirerFavori(id: number): void {

    if (this.suppressionEnCours().includes(id)) return;

    this.erreur.set('');

    this.suppressionEnCours.update(ids => [...ids, id]);

    this.favorisService.deleteFavoriAlbum(id).subscribe({
      next: () => {

        this.albums.update(albums =>
          albums.filter(album => album.id_album !== id)
        );

        this.suppressionEnCours.update(ids =>
          ids.filter(favori => favori !== id)
        );
      },

      error: () => {

        this.erreur.set('Impossible de retirer cet album.');

        this.suppressionEnCours.update(ids =>
          ids.filter(favori => favori !== id)
        );
      }
    });
  }
}