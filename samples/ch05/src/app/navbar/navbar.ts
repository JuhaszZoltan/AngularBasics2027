import { Component, inject } from '@angular/core';
import { ItemStore } from '../item-store';

@Component({
  imports: [],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  protected readonly store = inject(ItemStore);
}
