import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApiService } from './api';

describe('Sélection rap francophone', () => {
  it('filtre les trois catalogues et conserve l’accès direct aux anciennes fiches', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const api = TestBed.inject(ApiService);
    const http = TestBed.inject(HttpTestingController);
    const rows = [{ nom_artiste: 'Radiohead' }, { nom_artiste: 'PNL' }, { nom_artiste: 'WeRenoi' }];
    for (const [path, list] of [
      ['albums', api.getAlbums()], ['artistes', api.getArtistes()], ['morceaux', api.getMorceaux()]
    ] as const) {
      let result: unknown;
      list.subscribe(data => result = data);
      http.expectOne('http://localhost:3000/api/' + path).flush(rows);
      expect(result).toEqual(rows.slice(1));
    }
    let album: unknown;
    api.getAlbumById(7).subscribe(data => album = data);
    http.expectOne('http://localhost:3000/api/albums/7').flush(rows[0]);
    expect(album).toEqual(rows[0]);
    http.verify();
  });
});
