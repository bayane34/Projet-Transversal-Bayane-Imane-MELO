import { CoverFallback } from '../../components/cover-fallback';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-artiste-detail',
  imports: [CoverFallback, RouterLink, DatePipe],
  templateUrl: './artiste-detail.html',
  styleUrl: './artiste-detail.css'
})
export class ArtisteDetail implements OnInit {

  private api = inject(ApiService);
  private route = inject(ActivatedRoute);

  artiste = signal<any>(null);
  chargement = signal(true);
  erreur = signal('');

  ngOnInit(): void {

    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.api.getArtisteById(id).subscribe({
      next: (data) => {
        this.artiste.set(data);
        this.chargement.set(false);
      },
      error: (error) => {
        this.erreur.set(
          error.error?.message || 'Impossible de charger cet artiste.'
        );
        this.chargement.set(false);
      }
    });
  }
}
