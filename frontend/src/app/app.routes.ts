import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Artistes } from './pages/artistes/artistes';
import { Albums } from './pages/albums/albums';
import { Morceaux } from './pages/morceaux/morceaux';
import { Connexion } from './pages/connexion/connexion';
import { Inscription } from './pages/inscription/inscription';
import { Profil } from './pages/profil/profil';
import { authGuard } from './guards/auth.guard';
import { FavorisAlbums } from './pages/favoris-albums/favoris-albums';
import { FavorisMorceaux } from './pages/favoris-morceaux/favoris-morceaux';
import { MesAvis } from './pages/mes-avis/mes-avis';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'artistes', component: Artistes },
    { path: 'albums', component: Albums },
    { path: 'morceaux', component: Morceaux },
    { path: 'connexion', component: Connexion },
    { path: 'inscription', component: Inscription },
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
];