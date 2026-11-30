import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {

  auth = inject(AuthService);
  private router = inject(Router);

  menuOpen = false;

  deconnexion(): void {
    this.auth.logout();
    this.menuOpen = false;
    this.router.navigate(['/']);
  }
}