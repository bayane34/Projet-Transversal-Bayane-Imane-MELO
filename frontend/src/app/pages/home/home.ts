import { CoverFallback } from '../../components/cover-fallback';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-home',
  imports: [CoverFallback, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements OnInit {
  private readonly une = ['Ninho', 'PNL', 'SCH', 'Damso', 'Booba', 'Niska'];

  private aLaUne(rows: any[]) {
    const artistes = new Set<string>();
    const ordered = [...this.une.flatMap(nom => rows.filter(r => r.nom_artiste === nom)), ...rows];
    return ordered.filter(row => {
      if (artistes.has(row.nom_artiste)) return false;
      artistes.add(row.nom_artiste);
      return true;
    }).slice(0, 4);
  }

  private api = inject(ApiService);

  titres = signal<any[]>([]);
  private readonly essentiels = [
    ['PNL', 'Dans la légende', 'Naha'],
    ['Ninho', 'Destin', "La vie qu'on mène"],
    ['Niska', 'Commando', 'Réseaux'],
    ['SCH', 'JVLIVS', 'Otto'],
    ['Damso', 'Lithopédion', 'Feu de bois'],
    ['Booba', 'Ouest Side', 'Boulbi']
  ];

  albums = signal<any[]>([]);
  artistes = signal<any[]>([]);
  erreur = signal('');

  ngOnInit(): void {

    this.api.getMorceaux().subscribe({
      next: rows => this.titres.set(this.essentiels.flatMap(([artist, album, title]) =>
        rows.filter(row => row.nom_artiste === artist && row.titre_album === album && row.titre_morceau === title).slice(0, 1)
      )),
      error: () => this.erreur.set('Les morceaux sont indisponibles.')
    });

    this.api.getAlbums().subscribe({
      next: (data) => this.albums.set(this.aLaUne(data)),
      error: () => this.erreur.set('Le catalogue est indisponible.')
    });

    this.api.getArtistes().subscribe({
      next: (data) => this.artistes.set(this.aLaUne(data)),
      error: () => this.erreur.set('Le catalogue est indisponible.')
    });

  }
  auth = inject(AuthService);
}