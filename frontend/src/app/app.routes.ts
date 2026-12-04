import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './services/auth';
import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { authGuard } from './guards/auth.guard';
import { guestGuard } from './guards/guest.guard';

export const routes: Routes = [
    { path: '', component: Home },
    {
      path: 'administration',
      loadComponent: () => import('./pages/admin/admin').then(module => module.Admin),
      canActivate: [authGuard, () => inject(AuthService).estAdmin() || inject(Router).createUrlTree(['/profil'])]
    },
    { path: 'artistes', loadComponent: () => import('./pages/artistes/artistes').then(m => m.Artistes) },
    { path: 'artistes/:id', loadComponent: () => import('./pages/artiste-detail/artiste-detail').then(m => m.ArtisteDetail) },
    { path: 'albums', loadComponent: () => import('./pages/albums/albums').then(m => m.Albums) },
    { path: 'albums/:id', loadComponent: () => import('./pages/album-detail/album-detail').then(m => m.AlbumDetail) },
    { path: 'morceaux', loadComponent: () => import('./pages/morceaux/morceaux').then(m => m.Morceaux) },
    {
  path: 'connexion',
  loadComponent: () => import('./pages/connexion/connexion').then(m => m.Connexion),
  canActivate: [guestGuard]
},
{
  path: 'inscription',
  loadComponent: () => import('./pages/inscription/inscription').then(m => m.Inscription),
  canActivate: [guestGuard]
},
    { path: 'profil', loadComponent: () => import('./pages/profil/profil').then(m => m.Profil), canActivate: [authGuard]},
    {
  path: 'profil/favoris/albums',
  loadComponent: () => import('./pages/favoris-albums/favoris-albums').then(m => m.FavorisAlbums),
  canActivate: [authGuard]
},
{
  path: 'profil/favoris/morceaux',
  loadComponent: () => import('./pages/favoris-morceaux/favoris-morceaux').then(m => m.FavorisMorceaux),
  canActivate: [authGuard]
},
{
  path: 'profil/mes-avis',
  loadComponent: () => import('./pages/mes-avis/mes-avis').then(m => m.MesAvis),
  canActivate: [authGuard]
},
{
  path: 'profil/playlists',
  loadComponent: () => import('./pages/playlists/playlists').then(m => m.Playlists),
  canActivate: [authGuard]
},
{
  path: 'playlists/:id',
  loadComponent: () => import('./pages/playlist-detail/playlist-detail').then(m => m.PlaylistDetail)
},
{
  path: 'playlists-publiques',
  loadComponent: () => import('./pages/playlists-publiques/playlists-publiques').then(m => m.PlaylistsPubliques)
},
];
