import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth';

const sections = [
  { key: 'artistes', label: 'Artistes', id: 'id_artiste', fields: ['nom_artiste', 'pays', 'biographie', 'photo_artiste'] },
  { key: 'genres', label: 'Genres', id: 'id_genre', fields: ['nom_genre'] },
  { key: 'albums', label: 'Albums', id: 'id_album', fields: ['titre_album', 'id_artiste', 'id_genre', 'date_sortie', 'pochette', 'description_album'] },
  { key: 'morceaux', label: 'Morceaux', id: 'id_morceau', fields: ['titre_morceau', 'id_album', 'duree', 'numero_piste'] },
  { key: 'utilisateurs', label: 'Utilisateurs', id: 'id_utilisateur', fields: [] },
  { key: 'playlists', label: 'Playlists publiques', id: 'id_playlist', fields: [] },
  { key: 'avis', label: 'Avis', id: 'id_avis', fields: [] }
];

type Row = Record<string, string | number | boolean | null>;

@Component({
  imports: [FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private base = 'http://localhost:3000/api/admin';
  sections = sections;
  section = sections[0];
  stats: Partial<Record<string, number>> = {};
  get maximumCatalogue() {
    return Math.max(1, ...this.sections.slice(0, 4).map(s => this.stats[s.key] ?? 0));
  }
  rows: Row[] = [];
  form: Record<string, string> | null = null;
  editId: Row[string] = null;
  musicQuery = '';
  musicBusy = false;
  musicResults: Array<{ id: string; nom_artiste: string; pays: string; precision: string }> = [];
  musicSearched = false;
  page = 1;
  busy = false;
  error = '';
  confirmId: Row[string] = null;

  constructor() {
    this.refreshStats();
    this.load();
  }

  private options() {
    return { headers: { Authorization: 'Bearer ' + this.auth.getToken() } };
  }

  private failure(error: HttpErrorResponse) {
    this.busy = false;
    this.changeDetector.markForCheck();
    this.error = error.error?.message || 'Opération impossible. Vérifiez la connexion et les données.';
  }

  private refreshStats() {
    this.http.get<Record<string, number>>(this.base + '/stats', this.options())
      .pipe(finalize(() => this.changeDetector.markForCheck()))
      .subscribe({ next: stats => this.stats = stats, error: error => this.failure(error) });
  }

  load() {
    this.busy = true;
    this.error = '';
    this.rows = [];
    this.confirmId = null;
    this.http.get<Row[]>(this.base + '/' + this.section.key + '?page=' + this.page, this.options())
      .pipe(finalize(() => this.changeDetector.markForCheck()))
      .subscribe({ next: rows => { this.rows = rows; this.busy = false; }, error: error => this.failure(error) });
  }

  select(section: typeof sections[number]) {
    this.section = section;
    this.form = null;
    this.page = 1;
    this.load();
  }

  searchMusicBrainz() {
    this.musicBusy = true;
    this.musicSearched = false;
    this.musicResults = [];
    this.error = '';
    this.http.get<typeof this.musicResults>(this.base + '/musicbrainz/artistes', {
      ...this.options(), params: { nom: this.musicQuery.trim() }
    }).pipe(finalize(() => this.changeDetector.markForCheck())).subscribe({
      next: results => {
        this.musicResults = results;
        this.musicBusy = false;
        this.musicSearched = true;
      },
      error: error => {
        this.musicBusy = false;
        this.failure(error);
      }
    });
  }

  chooseArtist(artist: typeof this.musicResults[number]) {
    this.open();
    Object.assign(this.form!, { nom_artiste: artist.nom_artiste, pays: artist.pays });
    this.musicResults = [];
    this.musicSearched = false;
  }
  open(row?: Row) {
    this.editId = row?.[this.section.id] ?? null;
    this.form = Object.fromEntries(this.section.fields.map(field => {
      const value = String(row?.[field] ?? '');
      return [field, field === 'date_sortie' ? value.slice(0, 10) : value];
    }));
  }

  save() {
    this.busy = true;
    this.error = '';
    const url = this.base + '/' + this.section.key;
    const request = this.editId === null
      ? this.http.post(url, this.form, this.options())
      : this.http.put(url + '/' + this.editId, this.form, this.options());
    request.subscribe({ next: () => { this.form = null; this.load(); this.refreshStats(); }, error: error => this.failure(error) });
  }

  remove(id: Row[string]) {
    this.busy = true;
    this.error = '';
    this.http.delete(this.base + '/' + this.section.key + '/' + id, this.options())
      .subscribe({ next: () => { this.form = null; this.load(); this.refreshStats(); }, error: error => this.failure(error) });
  }

  label(row: Row) {
    return row['nom_artiste'] ?? row['nom_genre'] ?? row['titre_album'] ??
      row['titre_morceau'] ?? row['pseudo'] ?? row['nom_playlist'] ?? ('Avis ' + row['id_avis']);
  }
}
