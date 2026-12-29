import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthStore } from '../auth-store';
import { ItemStore } from '../item-store';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  private readonly router = inject(Router);

  protected readonly auth = inject(AuthStore);
  protected readonly store = inject(ItemStore);

  protected async logOut(): Promise<void> {
    this.auth.logOut();
    await this.router.navigateByUrl('/');
  }
}
