import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Artistes } from './pages/artistes/artistes';
import { Albums } from './pages/albums/albums';
import { Morceaux } from './pages/morceaux/morceaux';
import { Connexion } from './pages/connexion/connexion';
import { Inscription } from './pages/inscription/inscription';
import { Profil } from './pages/profil/profil';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'artistes', component: Artistes },
    { path: 'albums', component: Albums },
    { path: 'morceaux', component: Morceaux },
    { path: 'connexion', component: Connexion },
    { path: 'inscription', component: Inscription },
    { path: 'profil', component: Profil, canActivate: [authGuard]},
];