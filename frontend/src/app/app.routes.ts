import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Artistes } from './pages/artistes/artistes';
import { ArtisteDetail } from './pages/artiste-detail/artiste-detail';
import { Albums } from './pages/albums/albums';
import { AlbumDetail } from './pages/album-detail/album-detail';
import { Morceaux } from './pages/morceaux/morceaux';
import { Connexion } from './pages/connexion/connexion';
import { Inscription } from './pages/inscription/inscription';
import { Profil } from './pages/profil/profil';
import { authGuard } from './guards/auth.guard';
import { FavorisAlbums } from './pages/favoris-albums/favoris-albums';
import { FavorisMorceaux } from './pages/favoris-morceaux/favoris-morceaux';
import { MesAvis } from './pages/mes-avis/mes-avis';
import { Playlists } from './pages/playlists/playlists';
import { PlaylistDetail } from './pages/playlist-detail/playlist-detail';
import { PlaylistsPubliques } from './pages/playlists-publiques/playlists-publiques';
import { guestGuard } from './guards/guest.guard';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'artistes', component: Artistes },
    { path: 'artistes/:id', component: ArtisteDetail },
    { path: 'albums', component: Albums },
    { path: 'albums/:id', component: AlbumDetail },
    { path: 'morceaux', component: Morceaux },
    {
  path: 'connexion',
  component: Connexion,
  canActivate: [guestGuard]
},
{
  path: 'inscription',
  component: Inscription,
  canActivate: [guestGuard]
},
    { path: 'profil', component: Profil, canActivate: [authGuard]},
    {
  path: 'profil/favoris/albums',
  component: FavorisAlbums,
  canActivate: [authGuard]
},
{
  path: 'profil/favoris/morceaux',
  component: FavorisMorceaux,
  canActivate: [authGuard]
},
{
  path: 'profil/mes-avis',
  component: MesAvis,
  canActivate: [authGuard]
},
{
  path: 'profil/playlists',
  component: Playlists,
  canActivate: [authGuard]
},
{
  path: 'playlists/:id',
  component: PlaylistDetail,
  canActivate: [authGuard]
},
{
  path: 'playlists-publiques',
  component: PlaylistsPubliques,
  canActivate: [authGuard]
},
];
